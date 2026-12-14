"""Buddy endpoints: the vzw (organisations) and the buddy profiles.

POST  /organisations            -> add a vzw
GET   /organisations            -> all vzw's, e.g. to choose one in the app
POST  /buddies                  -> buddy profile for a user with the role buddy (not recognised yet)
PATCH /buddies/{id}/recognize   -> simulated recognition by the vzw (admin)
GET   /buddies                  -> recognised buddies, optionally by postal code and kind of help

A buddy only gives practical help, never medical advice.
"""
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BuddyProfile, Organisation, User
from app.schemas.buddies import (
    BuddyCreate,
    BuddyRead,
    HelpType,
    OrganisationCreate,
    OrganisationRead,
)

router = APIRouter(tags=["buddies"])


# --- Organisations (vzw) ----------------------------------------------------------


@router.post("/organisations", response_model=OrganisationRead, status_code=status.HTTP_201_CREATED)
def create_organisation(data: OrganisationCreate, db: Session = Depends(get_db)) -> Organisation:
    """Add a vzw. 409 if a vzw with the same name already exists."""
    if db.query(Organisation).filter_by(name=data.name).first() is not None:
        raise HTTPException(status_code=409, detail="Organisation already exists")

    organisation = Organisation(name=data.name, contact_email=data.contact_email)
    db.add(organisation)
    db.commit()
    db.refresh(organisation)
    return organisation


@router.get("/organisations", response_model=list[OrganisationRead])
def list_organisations(db: Session = Depends(get_db)) -> list[Organisation]:
    """Return all vzw's, sorted by name."""
    return db.query(Organisation).order_by(Organisation.name).all()


# --- Buddy profiles ---------------------------------------------------------------


@router.post("/buddies", response_model=BuddyRead, status_code=status.HTTP_201_CREATED)
def create_buddy(data: BuddyCreate, db: Session = Depends(get_db)) -> BuddyProfile:
    """Create a buddy profile. It starts as not recognised.

    404 if the user or the vzw does not exist, 422 if the user does not have the role buddy,
    409 if the user already has a buddy profile.
    """
    # 1. Check the user
    user = db.get(User, data.user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role != "buddy":
        raise HTTPException(status_code=422, detail="User does not have the role buddy")
    if db.query(BuddyProfile).filter_by(user_id=data.user_id).first() is not None:
        raise HTTPException(status_code=409, detail="User already has a buddy profile")

    # 2. Check the vzw
    if db.get(Organisation, data.organisation_id) is None:
        raise HTTPException(status_code=404, detail="Organisation not found")

    # 3. Save the profile
    profile = BuddyProfile(
        user_id=data.user_id,
        organisation_id=data.organisation_id,
        postal_code=data.postal_code,
        help_types=list(dict.fromkeys(data.help_types)),  # without duplicates
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.patch("/buddies/{buddy_id}/recognize", response_model=BuddyRead)
def recognize_buddy(buddy_id: uuid.UUID, db: Session = Depends(get_db)) -> BuddyProfile:
    """Mark a buddy as recognised by her vzw (simulated, done by an admin). 404 if unknown.

    Recognising a buddy twice changes nothing: the first date is kept.
    """
    profile = db.get(BuddyProfile, buddy_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Buddy not found")

    if not profile.recognized:
        profile.recognized = True
        profile.recognized_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("/buddies", response_model=list[BuddyRead])
def list_buddies(
    postal_code: str | None = None,
    help_type: HelpType | None = None,
    db: Session = Depends(get_db),
) -> list[BuddyProfile]:
    """Return only recognised buddies, optionally filtered by postal code and kind of help."""
    query = db.query(BuddyProfile).filter(BuddyProfile.recognized.is_(True))
    if postal_code is not None:
        query = query.filter(BuddyProfile.postal_code == postal_code)
    if help_type is not None:
        query = query.filter(BuddyProfile.help_types.contains([help_type]))
    return query.order_by(BuddyProfile.postal_code).all()
