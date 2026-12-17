"""Tests for the onboarding fields of pregnancies (task 18): the database checks.

Real database: run inside Docker. Nothing is committed: rollback removes everything.
"""
import uuid

import pytest
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models import WORK_SITUATIONS, Pregnancy, User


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
def user(db):
    """A saved pregnant user (inside the test transaction)."""
    new_user = User(
        id=uuid.uuid4(),
        email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
        password_hash="not-a-real-hash",
        role="pregnant",
        language="nl",
        status="active",
    )
    db.add(new_user)
    db.flush()
    return new_user


def test_old_pregnancy_without_onboarding_fields_is_valid(db, user):
    pregnancy = Pregnancy(user_id=user.id)
    db.add(pregnancy)
    db.flush()
    db.refresh(pregnancy)
    assert pregnancy.first_child is None
    assert pregnancy.work_situation is None
    assert pregnancy.municipality is None
    assert pregnancy.postal_code is None


def test_onboarding_fields_are_saved(db, user):
    pregnancy = Pregnancy(
        user_id=user.id,
        first_child=True,
        work_situation="employee",
        municipality="Anderlecht",
        postal_code="1070",
    )
    db.add(pregnancy)
    db.flush()
    db.refresh(pregnancy)
    assert pregnancy.first_child is True
    assert pregnancy.work_situation == "employee"
    assert pregnancy.municipality == "Anderlecht"
    assert pregnancy.postal_code == "1070"


@pytest.mark.parametrize("work_situation", WORK_SITUATIONS)
def test_every_work_situation_is_allowed(db, user, work_situation):
    db.add(Pregnancy(user_id=user.id, work_situation=work_situation))
    db.flush()


def test_unknown_work_situation_is_refused(db, user):
    db.add(Pregnancy(user_id=user.id, work_situation="werknemer"))  # the app must map it to "employee"
    with pytest.raises(IntegrityError):
        db.flush()


@pytest.mark.parametrize("postal_code", ["107", "10A0", "1 70"])  # "10700" is already too long for String(4)
def test_bad_postal_code_is_refused(db, user, postal_code):
    db.add(Pregnancy(user_id=user.id, postal_code=postal_code))
    with pytest.raises(IntegrityError):
        db.flush()
