"""Agenda and appointment endpoints. All need the login token.

A helper puts free periods in an agenda. A pregnant woman picks a helper nearby,
chooses a free period and books it. The helper accepts or declines.

Agenda (availability slots):
POST   /me/slots                    -> the logged-in helper adds a free period
GET    /me/slots                    -> her own coming periods (free or booked)
GET    /buddies/{id}/slots          -> free periods of a helper (in the future, not booked)
DELETE /slots/{id}                  -> the helper removes one of her free periods

Appointments (help requests):
POST   /help-requests               -> the logged-in pregnant woman books a slot  -> requested
GET    /me/help-requests            -> her appointments (woman) or the requests to her (helper)
POST   /help-requests/{id}/accept   -> the chosen helper confirms                 -> accepted
POST   /help-requests/{id}/decline  -> the chosen helper declines (slot is free)  -> declined
PATCH  /help-requests/{id}          -> done or cancelled (the woman or the chosen helper)

  requested -> accepted -> done
      |            |
      v            v
  declined     cancelled   (requested can also become cancelled)
"""
import uuid
from datetime import date, datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import exists
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    ACTIVE_HELP_REQUEST_STATUSES,
    HELP_REQUEST_STATUSES,
    AvailabilitySlot,
    BuddyProfile,
    HelpRequest,
    Notification,
    User,
)
from app.routers.buddies import ALLOWED_HELP_TYPES
from app.schemas.help_requests import (
    HelpRequestCreate,
    HelpRequestRead,
    HelpRequestUpdate,
    SlotCreate,
    SlotRead,
)
from app.security import get_current_user, require_role

router = APIRouter(tags=["appointments"])


# --- Helpers ----------------------------------------------------------------------


def _now() -> datetime:
    """The current time with a time zone, to compare with slot times."""
    return datetime.now(timezone.utc)


def _slot_is_booked(db: Session, slot_id: uuid.UUID) -> bool:
    """True if the slot has a requested or accepted appointment."""
    active = HelpRequest.status.in_(ACTIVE_HELP_REQUEST_STATUSES)
    return db.query(exists().where(HelpRequest.slot_id == slot_id, active)).scalar()


def _my_profile(db: Session, user: User) -> BuddyProfile | None:
    """The helper profile of the logged-in user, or None."""
    return db.query(BuddyProfile).filter_by(user_id=user.id).first()


def _require_my_profile(db: Session, user: User) -> BuddyProfile:
    """The helper profile of the logged-in user; 403 if she is not a helper with a profile."""
    profile = _my_profile(db, user)
    if profile is None:
        raise HTTPException(status_code=403, detail="Only a helper with a profile can do this")
    return profile


def _get_request(db: Session, request_id: uuid.UUID) -> HelpRequest:
    """Load the appointment or answer 404."""
    request = db.get(HelpRequest, request_id)
    if request is None:
        raise HTTPException(status_code=404, detail="Help request not found")
    return request


def _answer_as_helper(db: Session, request: HelpRequest, user: User) -> None:
    """Only the chosen helper may answer (403), and only while the request is requested (409)."""
    profile = _my_profile(db, user)
    if profile is None or request.buddy_id != profile.id:
        raise HTTPException(status_code=403, detail="Only the chosen helper can answer")
    if request.status != "requested":
        raise HTTPException(status_code=409, detail=f"Help request is already {request.status}")


# --- Agenda -----------------------------------------------------------------------


@router.post("/me/slots", response_model=SlotRead, status_code=status.HTTP_201_CREATED)
def create_slot(
    data: SlotCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AvailabilitySlot:
    """Add a free period to the agenda of the logged-in helper.

    403 if she has no helper profile, 422 if the period is in the past,
    409 if she already has a period that starts at the same time
    or that overlaps the new period (e.g. 9-11 and 10-12). Touching periods (9-10 and 10-11) are fine.
    """
    helper = _require_my_profile(db, user)
    if data.starts_at <= _now():
        raise HTTPException(status_code=422, detail="A slot must start in the future")

    # Two periods overlap when each one starts before the other one ends.
    overlap = exists().where(
        AvailabilitySlot.helper_id == helper.id,
        AvailabilitySlot.starts_at < data.ends_at,
        AvailabilitySlot.ends_at > data.starts_at,
    )
    if db.query(overlap).scalar():
        raise HTTPException(status_code=409, detail="This period overlaps another slot")

    slot = AvailabilitySlot(helper_id=helper.id, starts_at=data.starts_at, ends_at=data.ends_at)
    db.add(slot)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A slot at this time already exists")
    db.refresh(slot)
    return slot


@router.get("/me/slots", response_model=list[SlotRead])
def list_my_slots(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[AvailabilitySlot]:
    """Return the coming periods of the logged-in helper (free or booked), sorted by time.

    403 if she has no helper profile.
    """
    helper = _require_my_profile(db, user)
    return (
        db.query(AvailabilitySlot)
        .filter(AvailabilitySlot.helper_id == helper.id, AvailabilitySlot.ends_at > _now())
        .order_by(AvailabilitySlot.starts_at)
        .all()
    )


@router.get("/buddies/{buddy_id}/slots", response_model=list[SlotRead])
def list_free_slots(
    buddy_id: uuid.UUID,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AvailabilitySlot]:
    """Return the free periods of a helper: in the future and not booked, sorted by time. 404 if unknown."""
    if db.get(BuddyProfile, buddy_id) is None:
        raise HTTPException(status_code=404, detail="Buddy not found")
    booked = exists().where(
        HelpRequest.slot_id == AvailabilitySlot.id, HelpRequest.status.in_(ACTIVE_HELP_REQUEST_STATUSES)
    )
    return (
        db.query(AvailabilitySlot)
        .filter(AvailabilitySlot.helper_id == buddy_id, AvailabilitySlot.starts_at > _now(), ~booked)
        .order_by(AvailabilitySlot.starts_at)
        .all()
    )


@router.delete("/slots/{slot_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_slot(
    slot_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Remove one of your own free periods. 404 if unknown or not yours, 409 if it has appointments."""
    slot = db.get(AvailabilitySlot, slot_id)
    profile = _my_profile(db, user)
    if slot is None or profile is None or slot.helper_id != profile.id:
        raise HTTPException(status_code=404, detail="Slot not found")
    if db.query(exists().where(HelpRequest.slot_id == slot_id)).scalar():
        raise HTTPException(status_code=409, detail="Slot has appointments and cannot be removed")

    db.delete(slot)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Appointments -----------------------------------------------------------------


@router.post("/help-requests", response_model=HelpRequestRead, status_code=status.HTTP_201_CREATED)
def create_help_request(
    data: HelpRequestCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HelpRequest:
    """The logged-in pregnant woman books a free slot of a helper. The status becomes requested.

    403 if she is not pregnant; 404 if the slot does not exist; 422 if the slot is in the past,
    the helper is not recognised or the help does not fit the helper; 409 if the slot is booked.
    """
    # 1. Check the pregnant woman
    require_role(user, "pregnant")

    # 2. Check the slot and its helper
    slot = db.get(AvailabilitySlot, data.slot_id)
    if slot is None:
        raise HTTPException(status_code=404, detail="Slot not found")
    if slot.starts_at <= _now():
        raise HTTPException(status_code=422, detail="This slot is in the past")
    helper = slot.helper
    if not helper.recognized:
        raise HTTPException(status_code=422, detail="This helper is not recognised yet")
    if data.type not in ALLOWED_HELP_TYPES[helper.helper_type]:
        raise HTTPException(status_code=422, detail=f"A {helper.helper_type} cannot give this help")
    if _slot_is_booked(db, slot.id):
        raise HTTPException(status_code=409, detail="This slot is already booked")

    # 3. Save the appointment
    request = HelpRequest(
        pregnant_user_id=user.id,
        buddy_id=helper.id,
        slot_id=slot.id,
        type=data.type,
        description=data.description,
        postal_code=data.postal_code,
        status="requested",
    )
    db.add(request)

    # 4. Plan a notification for the helper (sent later with a generic text, no health info)
    db.add(Notification(user_id=helper.user_id, kind="booking_request", send_on=date.today()))
    try:
        db.commit()
    except IntegrityError:  # someone else booked the same slot at the same moment
        db.rollback()
        raise HTTPException(status_code=409, detail="This slot is already booked")
    db.refresh(request)
    return request


@router.get("/me/help-requests", response_model=list[HelpRequestRead])
def list_my_help_requests(
    status_filter: Literal[HELP_REQUEST_STATUSES] | None = Query(default=None, alias="status"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[HelpRequest]:
    """Return the appointments of the logged-in user, oldest first.

    A pregnant woman sees the appointments she booked; a helper sees the requests to her.
    Optionally only one status, e.g. status=requested for the requests a helper must answer.
    """
    if user.role == "pregnant":
        query = db.query(HelpRequest).filter(HelpRequest.pregnant_user_id == user.id)
    else:
        profile = _my_profile(db, user)
        if profile is None:
            return []
        query = db.query(HelpRequest).filter(HelpRequest.buddy_id == profile.id)
    if status_filter is not None:
        query = query.filter(HelpRequest.status == status_filter)
    return query.order_by(HelpRequest.created_at).all()


@router.post("/help-requests/{request_id}/accept", response_model=HelpRequestRead)
def accept_help_request(
    request_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HelpRequest:
    """The chosen helper confirms the appointment. 404, 403 (not the chosen helper) or 409 (not requested)."""
    request = _get_request(db, request_id)
    _answer_as_helper(db, request, user)

    request.status = "accepted"
    request.accepted_at = _now()
    db.commit()
    db.refresh(request)
    return request


@router.post("/help-requests/{request_id}/decline", response_model=HelpRequestRead)
def decline_help_request(
    request_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HelpRequest:
    """The chosen helper declines; the slot is free again. 404, 403 or 409."""
    request = _get_request(db, request_id)
    _answer_as_helper(db, request, user)

    request.status = "declined"
    db.commit()
    db.refresh(request)
    return request


@router.patch("/help-requests/{request_id}", response_model=HelpRequestRead)
def update_help_request(
    request_id: uuid.UUID,
    data: HelpRequestUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HelpRequest:
    """Mark an appointment as done (only after accepted) or cancelled (requested or accepted).

    Only the woman who booked it or the chosen helper. 404 if unknown or not yours,
    409 if the status cannot change like that.
    """
    request = _get_request(db, request_id)
    profile = _my_profile(db, user)
    is_mine = request.pregnant_user_id == user.id or (profile is not None and request.buddy_id == profile.id)
    if not is_mine:
        raise HTTPException(status_code=404, detail="Help request not found")

    if data.status == "done" and request.status != "accepted":
        raise HTTPException(status_code=409, detail="Only an accepted appointment can be done")
    if data.status == "cancelled" and request.status not in ACTIVE_HELP_REQUEST_STATUSES:
        raise HTTPException(status_code=409, detail=f"Help request is already {request.status}")

    request.status = data.status
    db.commit()
    db.refresh(request)
    return request
