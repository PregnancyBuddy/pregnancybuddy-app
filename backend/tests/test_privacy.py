"""Tests for app/privacy.py: retention periods and deleting data (GDPR).

The first tests check the pure rules without a database.
The other tests use the real database, so run everything inside Docker:
    docker compose exec api pytest
"""
import uuid
from datetime import date, datetime, timedelta, timezone

import pytest

from app.database import SessionLocal
from app.models import (
    AvailabilitySlot,
    BuddyProfile,
    FollowLink,
    HealthSettings,
    HelpRequest,
    HelpRequestStats,
    Notification,
    Organisation,
    Pregnancy,
    TaskRule,
    User,
    UserTask,
)
from app.privacy import delete_account, delete_expired_data, is_expired, month_of, region_of

TODAY = date(2028, 7, 1)


# --- Pure rule --------------------------------------------------------------------


def test_expired_on_the_day_itself():
    assert is_expired(TODAY, TODAY) is True


def test_expired_after_the_day():
    assert is_expired(TODAY - timedelta(days=1), TODAY) is True


def test_not_expired_before_the_day():
    assert is_expired(TODAY + timedelta(days=1), TODAY) is False


def test_no_date_is_never_expired():
    assert is_expired(None, TODAY) is False


def test_month_of_gives_first_day_of_the_month():
    assert month_of(datetime(2027, 3, 14, 10, 0, tzinfo=timezone.utc)) == date(2027, 3, 1)


def test_region_is_first_two_digits_of_postal_code():
    assert region_of("9400") == "94"


# --- Database ---------------------------------------------------------------------


@pytest.fixture
def db():
    """A session whose changes are never committed: rollback removes everything again."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


def add_user(db, role="pregnant") -> User:
    """A saved user (inside the test transaction)."""
    user = User(
        id=uuid.uuid4(),
        email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
        password_hash="not-a-real-hash",
        role=role,
        language="nl",
        status="active",
    )
    db.add(user)
    db.flush()
    return user


def add_pregnancy(db, user, delete_after) -> Pregnancy:
    """A saved pregnancy with one task and one follow link."""
    pregnancy = Pregnancy(
        id=uuid.uuid4(), user_id=user.id, due_date=date(2027, 6, 1), status="active",
        born=False, delete_after=delete_after,
    )
    rule = TaskRule(id=uuid.uuid4(), title="Test rule", type="exam", week_from=18, week_to=22)
    db.add_all([pregnancy, rule])
    db.flush()
    db.add(UserTask(
        user_id=user.id, pregnancy_id=pregnancy.id, task_rule_id=rule.id, deadline=date(2027, 1, 1)
    ))
    db.add(FollowLink(pregnancy_id=pregnancy.id, token=uuid.uuid4().hex, name="mama"))
    db.flush()
    return pregnancy


def add_health_settings(db, user) -> None:
    """Saved health settings for this user."""
    db.add(HealthSettings(user_id=user.id, allergies="nuts"))
    db.flush()


def count(db, model, **filters) -> int:
    """How many rows of a table match the filters."""
    return db.query(model).filter_by(**filters).count()


def test_expired_pregnancy_and_its_data_are_deleted(db):
    user = add_user(db)
    pregnancy_id = add_pregnancy(db, user, delete_after=TODAY).id
    user_id = user.id
    add_health_settings(db, user)

    deleted = delete_expired_data(db, today=TODAY)
    db.expire_all()

    assert deleted >= 1
    assert count(db, Pregnancy, id=pregnancy_id) == 0
    assert count(db, UserTask, pregnancy_id=pregnancy_id) == 0
    assert count(db, FollowLink, pregnancy_id=pregnancy_id) == 0
    assert count(db, HealthSettings, user_id=user_id) == 0
    assert count(db, User, id=user_id) == 1  # the account itself stays


def test_pregnancy_that_is_not_expired_stays(db):
    user = add_user(db)
    pregnancy_id = add_pregnancy(db, user, delete_after=TODAY + timedelta(days=1)).id
    user_id = user.id
    add_health_settings(db, user)

    delete_expired_data(db, today=TODAY)
    db.expire_all()

    assert count(db, Pregnancy, id=pregnancy_id) == 1
    assert count(db, UserTask, pregnancy_id=pregnancy_id) == 1
    assert count(db, HealthSettings, user_id=user_id) == 1


def test_health_settings_stay_when_another_pregnancy_remains(db):
    user = add_user(db)
    old_id = add_pregnancy(db, user, delete_after=TODAY).id
    new_id = add_pregnancy(db, user, delete_after=TODAY + timedelta(days=300)).id
    user_id = user.id
    add_health_settings(db, user)

    delete_expired_data(db, today=TODAY)
    db.expire_all()

    assert count(db, Pregnancy, id=old_id) == 0
    assert count(db, Pregnancy, id=new_id) == 1
    assert count(db, HealthSettings, user_id=user_id) == 1


def test_nothing_expired_deletes_nothing(db):
    # Far in the past: no pregnancy can be expired yet on that day.
    assert delete_expired_data(db, today=date(2000, 1, 1)) == 0


# --- Appointments, notifications and time slots -----------------------------------

# Region that the other tests and the seed data do not use, so the counts are only ours.
POSTAL_CODE = "1999"
APPOINTMENT = datetime(2027, 3, 10, 9, 0, tzinfo=timezone.utc)


def add_helper(db) -> BuddyProfile:
    """A saved, recognised buddy with a vzw."""
    organisation = Organisation(id=uuid.uuid4(), name=f"Test vzw {uuid.uuid4()}")
    user = add_user(db, role="buddy")
    db.add(organisation)
    db.flush()
    profile = BuddyProfile(
        id=uuid.uuid4(), user_id=user.id, organisation_id=organisation.id, helper_type="buddy",
        recognized=True, postal_code=POSTAL_CODE, help_types=["groceries"],
    )
    db.add(profile)
    db.flush()
    return profile


def add_slot(db, helper, starts_at) -> AvailabilitySlot:
    """A saved one-hour slot of a helper."""
    slot = AvailabilitySlot(
        id=uuid.uuid4(), helper_id=helper.id, starts_at=starts_at, ends_at=starts_at + timedelta(hours=1)
    )
    db.add(slot)
    db.flush()
    return slot


def add_request(db, user, helper, slot, status="done") -> HelpRequest:
    """A saved appointment of a pregnant woman with a helper."""
    request = HelpRequest(
        id=uuid.uuid4(), pregnant_user_id=user.id, buddy_id=helper.id, slot_id=slot.id,
        type="groceries", postal_code=POSTAL_CODE, status=status,
    )
    db.add(request)
    db.flush()
    return request


def stats_count(db, status="done") -> int:
    """The anonymous count for our test region in March 2027."""
    row = db.query(HelpRequestStats).filter_by(
        month=date(2027, 3, 1), region="19", help_type="groceries", status=status
    ).first()
    return row.count if row else 0


def test_appointments_of_expired_pregnancy_are_counted_and_deleted(db):
    user = add_user(db)
    add_pregnancy(db, user, delete_after=TODAY)
    helper = add_helper(db)
    request_id = add_request(db, user, helper, add_slot(db, helper, APPOINTMENT)).id
    before = stats_count(db)

    delete_expired_data(db, today=TODAY)
    db.expire_all()

    assert count(db, HelpRequest, id=request_id) == 0
    assert stats_count(db) == before + 1  # still counted, without any personal data


def test_counts_are_added_to_an_existing_row(db):
    helper = add_helper(db)
    for hour in (9, 11):
        user = add_user(db)
        add_pregnancy(db, user, delete_after=TODAY)
        add_request(db, user, helper, add_slot(db, helper, APPOINTMENT.replace(hour=hour)))
    before = stats_count(db)

    delete_expired_data(db, today=TODAY)
    db.expire_all()

    assert stats_count(db) == before + 2


def test_old_notifications_are_deleted_and_recent_ones_stay(db):
    user = add_user(db)
    db.add_all([
        Notification(user_id=user.id, kind="booking_request", send_on=TODAY - timedelta(days=31)),
        Notification(user_id=user.id, kind="booking_request", send_on=TODAY - timedelta(days=30)),
    ])
    db.flush()

    delete_expired_data(db, today=TODAY)
    db.expire_all()

    assert [n.send_on for n in db.query(Notification).filter_by(user_id=user.id)] == [
        TODAY - timedelta(days=30)
    ]


def test_free_slots_that_are_over_are_deleted(db):
    helper = add_helper(db)
    over = add_slot(db, helper, datetime(2028, 6, 1, 9, tzinfo=timezone.utc)).id
    coming = add_slot(db, helper, datetime(2028, 8, 1, 9, tzinfo=timezone.utc)).id

    delete_expired_data(db, today=TODAY)
    db.expire_all()

    assert count(db, AvailabilitySlot, id=over) == 0
    assert count(db, AvailabilitySlot, id=coming) == 1


def test_slot_with_an_appointment_stays(db):
    user = add_user(db)
    add_pregnancy(db, user, delete_after=TODAY + timedelta(days=300))  # not expired
    helper = add_helper(db)
    slot_id = add_slot(db, helper, datetime(2028, 6, 1, 9, tzinfo=timezone.utc)).id
    add_request(db, user, helper, db.get(AvailabilitySlot, slot_id))

    delete_expired_data(db, today=TODAY)
    db.expire_all()

    assert count(db, AvailabilitySlot, id=slot_id) == 1


# --- Delete an account ------------------------------------------------------------


def test_delete_account_of_a_pregnant_woman(db):
    user = add_user(db)
    user_id = user.id
    pregnancy_id = add_pregnancy(db, user, delete_after=TODAY + timedelta(days=300)).id
    add_health_settings(db, user)
    helper = add_helper(db)
    request_id = add_request(db, user, helper, add_slot(db, helper, APPOINTMENT)).id
    before = stats_count(db)

    delete_account(db, user)
    db.expire_all()

    assert count(db, User, id=user_id) == 0
    assert count(db, Pregnancy, id=pregnancy_id) == 0
    assert count(db, HealthSettings, user_id=user_id) == 0
    assert count(db, HelpRequest, id=request_id) == 0
    assert stats_count(db) == before + 1


def test_delete_account_of_a_helper(db):
    helper = add_helper(db)
    helper_id, helper_user_id = helper.id, helper.user_id
    slot_id = add_slot(db, helper, APPOINTMENT).id
    woman = add_user(db)
    add_request(db, woman, helper, db.get(AvailabilitySlot, slot_id))

    delete_account(db, db.get(User, helper_user_id))
    db.expire_all()

    assert count(db, User, id=helper_user_id) == 0
    assert count(db, BuddyProfile, id=helper_id) == 0
    assert count(db, AvailabilitySlot, id=slot_id) == 0
    assert count(db, HelpRequest, buddy_id=helper_id) == 0
    assert count(db, User, id=woman.id) == 1  # the woman herself stays


def test_approved_content_stays_without_the_name(db):
    midwife = add_user(db, role="midwife")
    rule = TaskRule(id=uuid.uuid4(), title="Test rule", type="exam", week_from=18, week_to=22,
                    approved_by=midwife.id)
    db.add(rule)
    db.flush()
    rule_id = rule.id

    delete_account(db, midwife)
    db.expire_all()

    assert db.get(TaskRule, rule_id).approved_by is None
