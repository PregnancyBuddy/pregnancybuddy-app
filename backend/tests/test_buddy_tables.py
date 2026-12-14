"""Tests for the buddy tables (organisations, buddy_profiles, help_requests).

These check the database rules themselves (allowed values, one profile per user),
so the endpoints of Hassan can rely on them. Real database: run inside Docker.
"""
import uuid
from datetime import date

import pytest
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models import BuddyProfile, HelpRequest, Organisation, User


def new_user(role: str) -> User:
    """A user in memory (not saved yet) with a unique test email."""
    return User(
        id=uuid.uuid4(),
        email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
        password_hash="not-a-real-hash",
        role=role,
        language="nl",
        status="active",
    )


@pytest.fixture
def db():
    """A session whose changes are never committed: rollback removes everything again."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


@pytest.fixture
def buddy(db):
    """A saved vzw + buddy user + buddy profile (inside the test transaction)."""
    organisation = Organisation(id=uuid.uuid4(), name=f"Test vzw {uuid.uuid4()}")
    user = new_user("buddy")
    db.add_all([organisation, user])
    db.flush()
    profile = BuddyProfile(
        user_id=user.id,
        organisation_id=organisation.id,
        postal_code="9400",
        help_types=["groceries", "household"],
    )
    db.add(profile)
    db.flush()
    return profile


def test_buddy_profile_is_saved_and_not_recognized_yet(db, buddy):
    saved = db.get(BuddyProfile, buddy.id)
    assert saved.recognized is False  # the vzw still has to recognise her
    assert saved.help_types == ["groceries", "household"]
    assert saved.organisation.buddies == [saved]


def test_unknown_help_type_is_refused(db, buddy):
    buddy.help_types = ["medical_advice"]  # not in HELP_TYPES: buddies never give medical help
    with pytest.raises(IntegrityError):
        db.flush()


def test_one_profile_per_user(db, buddy):
    db.add(BuddyProfile(
        user_id=buddy.user_id,
        organisation_id=buddy.organisation_id,
        postal_code="1000",
        help_types=[],
    ))
    with pytest.raises(IntegrityError):
        db.flush()


def test_help_request_starts_open_without_buddy(db):
    pregnant = new_user("pregnant")
    db.add(pregnant)
    db.flush()
    request = HelpRequest(
        pregnant_user_id=pregnant.id, type="groceries", date=date(2027, 1, 10), postal_code="9400"
    )
    db.add(request)
    db.flush()
    db.refresh(request)
    assert request.status == "open"  # default from the database
    assert request.buddy_id is None


def test_help_request_with_unknown_type_is_refused(db):
    pregnant = new_user("pregnant")
    db.add(pregnant)
    db.flush()
    db.add(HelpRequest(
        pregnant_user_id=pregnant.id, type="babysitting", date=date(2027, 1, 10), postal_code="9400"
    ))
    with pytest.raises(IntegrityError):
        db.flush()


def test_help_request_with_unknown_status_is_refused(db):
    pregnant = new_user("pregnant")
    db.add(pregnant)
    db.flush()
    db.add(HelpRequest(
        pregnant_user_id=pregnant.id, type="household", date=date(2027, 1, 10),
        postal_code="9400", status="maybe",
    ))
    with pytest.raises(IntegrityError):
        db.flush()


# --- Helper types (buddy or midwife, decided 14/12) -------------------------------


def new_helper(db, helper_type: str, help_types: list[str], with_vzw: bool) -> BuddyProfile:
    """Add a helper profile (not flushed yet), with or without a vzw."""
    user = new_user(helper_type)  # role buddy or midwife
    db.add(user)
    organisation_id = None
    if with_vzw:
        organisation = Organisation(id=uuid.uuid4(), name=f"Test vzw {uuid.uuid4()}")
        db.add(organisation)
        organisation_id = organisation.id
    db.flush()
    profile = BuddyProfile(
        user_id=user.id,
        helper_type=helper_type,
        organisation_id=organisation_id,
        postal_code="9400",
        help_types=help_types,
    )
    db.add(profile)
    return profile


def test_buddy_without_vzw_is_refused(db):
    new_helper(db, "buddy", ["groceries"], with_vzw=False)  # a buddy always belongs to a vzw
    with pytest.raises(IntegrityError):
        db.flush()


def test_independent_midwife_without_vzw_is_accepted(db):
    profile = new_helper(db, "midwife", ["medical_visit"], with_vzw=False)
    db.flush()
    assert profile.organisation_id is None  # independent midwife (paid, simulated)


def test_buddy_with_medical_visit_is_refused(db):
    new_helper(db, "buddy", ["groceries", "medical_visit"], with_vzw=True)  # buddies never give medical help
    with pytest.raises(IntegrityError):
        db.flush()


def test_midwife_with_practical_help_is_refused(db):
    new_helper(db, "midwife", ["groceries"], with_vzw=True)  # midwives only give medical help
    with pytest.raises(IntegrityError):
        db.flush()


def test_unknown_helper_type_is_refused(db):
    new_helper(db, "nurse", [], with_vzw=True)  # not in HELPER_TYPES
    with pytest.raises(IntegrityError):
        db.flush()


def test_new_profile_is_a_buddy_by_default(db, buddy):
    assert buddy.helper_type == "buddy"  # model default, so old code keeps working
