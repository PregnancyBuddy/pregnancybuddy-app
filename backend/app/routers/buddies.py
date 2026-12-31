"""Helper endpoints: the vzw (organisations) and the helper profiles.

Two kinds of helpers:
- buddy   = mantelzorger: only practical help (groceries, accompaniment, household), always with a vzw;
- midwife = vroedvrouw: only medical help (home visit), with a vzw or independent (then paid).

POST  /organisations            -> add a vzw (only an admin, token)
GET   /organisations            -> all vzw's, e.g. to choose one in the app
POST  /buddies                  -> helper profile of the logged-in buddy or midwife (token)
GET   /me/buddy-profile         -> the helper profile of the logged-in helper (token)
PATCH /buddies/{id}/recognize   -> simulated recognition (only an admin, token)
GET   /buddies/{id}             -> one helper, e.g. when the pregnant woman clicks on her (token)
GET   /buddies                  -> recognised helpers, by postal code, kind of helper or help (token)
"""
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    HELPER_TYPES,
    MEDICAL_HELP_TYPES,
    PRACTICAL_HELP_TYPES,
    BuddyProfile,
    Organisation,
    User,
)
from app.security import get_current_user, require_role
from app.schemas.buddies import (
    BuddyCreate,
    BuddyRead,
    HelperType,
    HelpType,
    OrganisationCreate,
    OrganisationRead,
)

router = APIRouter(tags=["buddies"])

# Which kinds of help each kind of helper may give.
ALLOWED_HELP_TYPES = {"buddy": PRACTICAL_HELP_TYPES, "midwife": MEDICAL_HELP_TYPES}


# --- Organisations (vzw) ----------------------------------------------------------


@router.post("/organisations", response_model=OrganisationRead, status_code=status.HTTP_201_CREATED)
def create_organisation(
    data: OrganisationCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Organisation:
    """Add a vzw. 401 without login, 403 if the user is not an admin, 409 if the name already exists."""
    require_role(user, "admin")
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


# --- Helper profiles --------------------------------------------------------------


@router.post("/buddies", response_model=BuddyRead, status_code=status.HTTP_201_CREATED)
def create_buddy(
    data: BuddyCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BuddyProfile:
    """Create the helper profile of the logged-in buddy or midwife. It starts as not recognised.

    401 without login, 403 if the user is not a buddy or midwife, 404 if the vzw does not exist,
    409 if she already has a profile, 422 if a buddy has no vzw or a kind of help does not fit.
    """
    # 1. Check the user and find the kind of helper
    require_role(user, *HELPER_TYPES)
    helper_type = user.role
    if db.query(BuddyProfile).filter_by(user_id=user.id).first() is not None:
        raise HTTPException(status_code=409, detail="User already has a helper profile")

    # 2. Check the vzw
    if data.organisation_id is None:
        if helper_type == "buddy":
            raise HTTPException(status_code=422, detail="A buddy must belong to an organisation")
    elif db.get(Organisation, data.organisation_id) is None:
        raise HTTPException(status_code=404, detail="Organisation not found")

    # 3. Check the kinds of help
    not_allowed = [t for t in data.help_types if t not in ALLOWED_HELP_TYPES[helper_type]]
    if not_allowed:
        raise HTTPException(
            status_code=422, detail=f"A {helper_type} cannot give this help: {', '.join(not_allowed)}"
        )

    # 4. Save the profile
    profile = BuddyProfile(
        user_id=user.id,
        helper_type=helper_type,
        organisation_id=data.organisation_id,
        postal_code=data.postal_code,
        help_types=list(dict.fromkeys(data.help_types)),  # without duplicates
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/me/buddy-profile", response_model=BuddyRead)
def get_my_buddy_profile(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> BuddyProfile:
    """Return the helper profile of the logged-in user. 404 if she has none (yet)."""
    profile = db.query(BuddyProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="No helper profile yet")
    return profile


@router.patch("/buddies/{buddy_id}/recognize", response_model=BuddyRead)
def recognize_buddy(
    buddy_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BuddyProfile:
    """Mark a helper as recognised (simulated). 401 without login, 403 if not an admin, 404 if unknown.

    Recognising a helper twice changes nothing: the first date is kept.
    """
    require_role(user, "admin")
    profile = db.get(BuddyProfile, buddy_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Buddy not found")

    if not profile.recognized:
        profile.recognized = True
        profile.recognized_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("/buddies/{buddy_id}", response_model=BuddyRead)
def get_buddy(
    buddy_id: uuid.UUID,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BuddyProfile:
    """Return one helper profile. 404 if the id does not exist."""
    profile = db.get(BuddyProfile, buddy_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Buddy not found")
    return profile


@router.get("/buddies", response_model=list[BuddyRead])
def list_buddies(
    postal_code: str | None = None,
    helper_type: HelperType | None = None,
    help_type: HelpType | None = None,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BuddyProfile]:
    """Return only recognised helpers, optionally filtered by postal code, kind of helper or help."""
    query = (
        db.query(BuddyProfile)
        .options(joinedload(BuddyProfile.user))  # load the first names in the same query
        .filter(BuddyProfile.recognized.is_(True))
    )
    if postal_code is not None:
        query = query.filter(BuddyProfile.postal_code == postal_code)
    if helper_type is not None:
        query = query.filter(BuddyProfile.helper_type == helper_type)
    if help_type is not None:
        query = query.filter(BuddyProfile.help_types.contains([help_type]))
    return query.order_by(BuddyProfile.postal_code).all()
