"""Tests for the buddy tables (organisations, buddy_profiles, availability_slots, help_requests).

These check the database rules themselves (allowed values, one profile per user),
so the endpoints of Hassan can rely on them. Real database: run inside Docker.
"""
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models import AvailabilitySlot, BuddyProfile, HelpRequest, Organisation, User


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


# --- Time slots and bookings (appointments, decided 14/12) --------------------------

MONDAY_9 = datetime(2027, 1, 11, 9, 0, tzinfo=timezone.utc)


def new_slot(db, helper: BuddyProfile, starts_at=MONDAY_9, hours: int = 2) -> AvailabilitySlot:
    """A saved free slot of this helper, e.g. 9:00-11:00."""
    slot = AvailabilitySlot(helper_id=helper.id, starts_at=starts_at, ends_at=starts_at + timedelta(hours=hours))
    db.add(slot)
    db.flush()
    return slot


@pytest.fixture
def pregnant(db):
    """A saved pregnant user (inside the test transaction)."""
    user = new_user("pregnant")
    db.add(user)
    db.flush()
    return user


def book(db, pregnant: User, helper: BuddyProfile, slot: AvailabilitySlot, **extra) -> HelpRequest:
    """Add a booking of this slot with this helper (not flushed yet)."""
    request = HelpRequest(
        pregnant_user_id=pregnant.id, buddy_id=helper.id, slot_id=slot.id,
        type="groceries", postal_code="9400", **extra,
    )
    db.add(request)
    return request


def test_slot_that_ends_before_it_starts_is_refused(db, buddy):
    db.add(AvailabilitySlot(helper_id=buddy.id, starts_at=MONDAY_9, ends_at=MONDAY_9 - timedelta(hours=1)))
    with pytest.raises(IntegrityError):
        db.flush()


def test_two_slots_with_same_start_for_one_helper_are_refused(db, buddy):
    new_slot(db, buddy)
    with pytest.raises(IntegrityError):
        new_slot(db, buddy)


def test_booking_starts_as_requested(db, buddy, pregnant):
    request = book(db, pregnant, buddy, new_slot(db, buddy))
    db.flush()
    db.refresh(request)
    assert request.status == "requested"  # default from the database
    assert request.slot.starts_at == MONDAY_9


def test_booking_a_slot_of_another_helper_is_refused(db, buddy, pregnant):
    other = BuddyProfile(
        user_id=new_user_id(db, "buddy"), organisation_id=buddy.organisation_id,
        postal_code="9400", help_types=["groceries"],
    )
    db.add(other)
    db.flush()
    book(db, pregnant, other, new_slot(db, buddy))  # slot of buddy, helper is other
    with pytest.raises(IntegrityError):
        db.flush()


def test_same_slot_cannot_be_booked_twice(db, buddy, pregnant):
    slot = new_slot(db, buddy)
    book(db, pregnant, buddy, slot)
    db.flush()
    book(db, pregnant, buddy, slot)
    with pytest.raises(IntegrityError):
        db.flush()


def test_slot_is_free_again_after_declined(db, buddy, pregnant):
    slot = new_slot(db, buddy)
    first = book(db, pregnant, buddy, slot)
    db.flush()
    first.status = "declined"
    db.flush()
    book(db, pregnant, buddy, slot)
    db.flush()  # no error: a declined booking does not block the slot


def test_booked_slot_cannot_be_deleted(db, buddy, pregnant):
    slot = new_slot(db, buddy)
    book(db, pregnant, buddy, slot)
    db.flush()
    db.delete(slot)
    with pytest.raises(IntegrityError):
        db.flush()


def test_help_request_with_unknown_type_is_refused(db, buddy, pregnant):
    book(db, pregnant, buddy, new_slot(db, buddy)).type = "babysitting"
    with pytest.raises(IntegrityError):
        db.flush()


def test_help_request_with_unknown_status_is_refused(db, buddy, pregnant):
    book(db, pregnant, buddy, new_slot(db, buddy), status="maybe")
    with pytest.raises(IntegrityError):
        db.flush()


def new_user_id(db, role: str):
    """Save a new user with this role and return its id."""
    user = new_user(role)
    db.add(user)
    db.flush()
    return user.id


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
