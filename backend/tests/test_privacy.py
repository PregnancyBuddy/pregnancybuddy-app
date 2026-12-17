"""Tests for app/privacy.py: delete pregnancy data 12 months after the due date.

The first tests check the pure rule (is_expired) without a database.
The other tests use the real database, so run everything inside Docker:
    docker compose exec api pytest
"""
import uuid
from datetime import date, timedelta

import pytest

from app.database import SessionLocal
from app.models import FollowLink, HealthSettings, Pregnancy, TaskRule, User, UserTask
from app.privacy import delete_expired_data, is_expired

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


def add_user(db) -> User:
    """A saved pregnant user (inside the test transaction)."""
    user = User(
        id=uuid.uuid4(),
        email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
        password_hash="not-a-real-hash",
        role="pregnant",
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
