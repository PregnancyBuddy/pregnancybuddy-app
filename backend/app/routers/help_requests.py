"""Agenda and appointment endpoints.

A helper puts free periods in an agenda. A pregnant woman picks a helper nearby,
chooses a free period and books it. The helper accepts or declines.

Agenda (availability slots):
POST   /buddies/{id}/slots          -> helper adds a free period
GET    /buddies/{id}/slots          -> free periods of a helper (in the future, not booked)
DELETE /slots/{id}                  -> helper removes a free period that is not booked

Appointments (help requests):
POST   /help-requests               -> pregnant woman books a slot     -> requested
GET    /help-requests               -> list, for the woman or for the helper
POST   /help-requests/{id}/accept   -> helper confirms                 -> accepted
POST   /help-requests/{id}/decline  -> helper declines (slot is free)  -> declined
PATCH  /help-requests/{id}          -> done or cancelled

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
    HelperAction,
    HelpRequestCreate,
    HelpRequestRead,
    HelpRequestUpdate,
    SlotCreate,
    SlotRead,
)

router = APIRouter(tags=["appointments"])

# --- Helpers ----------------------------------------------------------------------


def _now() -> datetime:
    """The current time with a time zone, to compare with slot times."""
    return datetime.now(timezone.utc)


def _slot_is_booked(db: Session, slot_id: uuid.UUID) -> bool:
    """True if the slot has a requested or accepted appointment."""
    active = HelpRequest.status.in_(ACTIVE_HELP_REQUEST_STATUSES)
    return db.query(exists().where(HelpRequest.slot_id == slot_id, active)).scalar()


def _get_helper(db: Session, buddy_id: uuid.UUID) -> BuddyProfile:
    """Load the helper profile or answer 404."""
    helper = db.get(BuddyProfile, buddy_id)
    if helper is None:
        raise HTTPException(status_code=404, detail="Buddy not found")
    return helper


def _get_request(db: Session, request_id: uuid.UUID) -> HelpRequest:
    """Load the appointment or answer 404."""
    request = db.get(HelpRequest, request_id)
    if request is None:
        raise HTTPException(status_code=404, detail="Help request not found")
    return request


def _answer_as_helper(request: HelpRequest, action: HelperAction) -> None:
    """Only the chosen helper may answer (403), and only while the request is requested (409)."""
    if request.buddy_id != action.buddy_id:
        raise HTTPException(status_code=403, detail="Only the chosen helper can answer")
    if request.status != "requested":
        raise HTTPException(status_code=409, detail=f"Help request is already {request.status}")


# --- Agenda -----------------------------------------------------------------------


@router.post("/buddies/{buddy_id}/slots", response_model=SlotRead, status_code=status.HTTP_201_CREATED)
def create_slot(buddy_id: uuid.UUID, data: SlotCreate, db: Session = Depends(get_db)) -> AvailabilitySlot:
    """Add a free period to the agenda of a helper.

    404 if the helper does not exist, 422 if the period is in the past,
    409 if the helper already has a period that starts at the same time
    or that overlaps the new period (e.g. 9-11 and 10-12). Touching periods (9-10 and 10-11) are fine.
    """
    _get_helper(db, buddy_id)
    if data.starts_at <= _now():
        raise HTTPException(status_code=422, detail="A slot must start in the future")

    # Two periods overlap when each one starts before the other one ends.
    overlap = exists().where(
        AvailabilitySlot.helper_id == buddy_id,
        AvailabilitySlot.starts_at < data.ends_at,
        AvailabilitySlot.ends_at > data.starts_at,
    )
    if db.query(overlap).scalar():
        raise HTTPException(status_code=409, detail="This period overlaps another slot")

    slot = AvailabilitySlot(helper_id=buddy_id, starts_at=data.starts_at, ends_at=data.ends_at)
    db.add(slot)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A slot at this time already exists")
    db.refresh(slot)
    return slot


@router.get("/buddies/{buddy_id}/slots", response_model=list[SlotRead])
def list_free_slots(buddy_id: uuid.UUID, db: Session = Depends(get_db)) -> list[AvailabilitySlot]:
    """Return the free periods of a helper: in the future and not booked, sorted by time."""
    _get_helper(db, buddy_id)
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
def delete_slot(slot_id: uuid.UUID, db: Session = Depends(get_db)) -> Response:
    """Remove a free period. 404 if unknown, 409 if it is booked or was ever used."""
    slot = db.get(AvailabilitySlot, slot_id)
    if slot is None:
        raise HTTPException(status_code=404, detail="Slot not found")
    if db.query(exists().where(HelpRequest.slot_id == slot_id)).scalar():
        raise HTTPException(status_code=409, detail="Slot has appointments and cannot be removed")

    db.delete(slot)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Appointments -----------------------------------------------------------------


@router.post("/help-requests", response_model=HelpRequestRead, status_code=status.HTTP_201_CREATED)
def create_help_request(data: HelpRequestCreate, db: Session = Depends(get_db)) -> HelpRequest:
    """A pregnant woman books a free slot of a helper. The status becomes requested.

    404 if the user or the slot does not exist; 422 if the user is not pregnant,
    the slot is in the past, the helper is not recognised or the help does not fit the helper;
    409 if the slot is already booked.
    """
    # 1. Check the pregnant woman
    user = db.get(User, data.pregnant_user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role != "pregnant":
        raise HTTPException(status_code=422, detail="Only a pregnant user can book help")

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
        pregnant_user_id=data.pregnant_user_id,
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


@router.get("/help-requests", response_model=list[HelpRequestRead])
def list_help_requests(
    buddy_id: uuid.UUID | None = None,
    pregnant_user_id: uuid.UUID | None = None,
    status_filter: Literal[HELP_REQUEST_STATUSES] | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
) -> list[HelpRequest]:
    """Return appointments of a helper (buddy_id) or of a pregnant woman (pregnant_user_id).

    Optionally only one status, e.g. status=requested for the requests a helper must answer.
    422 if neither buddy_id nor pregnant_user_id is given.
    """
    if buddy_id is None and pregnant_user_id is None:
        raise HTTPException(status_code=422, detail="Give buddy_id or pregnant_user_id")

    query = db.query(HelpRequest)
    if buddy_id is not None:
        query = query.filter(HelpRequest.buddy_id == buddy_id)
    if pregnant_user_id is not None:
        query = query.filter(HelpRequest.pregnant_user_id == pregnant_user_id)
    if status_filter is not None:
        query = query.filter(HelpRequest.status == status_filter)
    return query.order_by(HelpRequest.created_at).all()


@router.post("/help-requests/{request_id}/accept", response_model=HelpRequestRead)
def accept_help_request(
    request_id: uuid.UUID, action: HelperAction, db: Session = Depends(get_db)
) -> HelpRequest:
    """The chosen helper confirms the appointment. 404, 403 (other helper) or 409 (not requested)."""
    request = _get_request(db, request_id)
    _answer_as_helper(request, action)

    request.status = "accepted"
    request.accepted_at = _now()
    db.commit()
    db.refresh(request)
    return request


@router.post("/help-requests/{request_id}/decline", response_model=HelpRequestRead)
def decline_help_request(
    request_id: uuid.UUID, action: HelperAction, db: Session = Depends(get_db)
) -> HelpRequest:
    """The chosen helper declines; the slot is free again. 404, 403 or 409."""
    request = _get_request(db, request_id)
    _answer_as_helper(request, action)

    request.status = "declined"
    db.commit()
    db.refresh(request)
    return request


@router.patch("/help-requests/{request_id}", response_model=HelpRequestRead)
def update_help_request(
    request_id: uuid.UUID, data: HelpRequestUpdate, db: Session = Depends(get_db)
) -> HelpRequest:
    """Mark an appointment as done (only after accepted) or cancelled (requested or accepted).

    404 if unknown, 409 if the status cannot change like that.
    """
    request = _get_request(db, request_id)

    if data.status == "done" and request.status != "accepted":
        raise HTTPException(status_code=409, detail="Only an accepted appointment can be done")
    if data.status == "cancelled" and request.status not in ACTIVE_HELP_REQUEST_STATUSES:
        raise HTTPException(status_code=409, detail=f"Help request is already {request.status}")

    request.status = data.status
    db.commit()
    db.refresh(request)
    return request
