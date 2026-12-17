"""Tests for the health_settings table (optional basic health settings, encrypted).

Real database, run inside Docker (needs ENCRYPTION_KEY in backend/.env):
    docker compose exec api pytest
"""
import uuid

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models import HealthSettings, User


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


def add_settings(db, user, **values) -> HealthSettings:
    """Save health settings for this user and return them."""
    settings = HealthSettings(user_id=user.id, **values)
    db.add(settings)
    db.flush()
    return settings


def raw(db, settings, column: str):
    """What the database itself stores (plain SQL, no decryption)."""
    return db.execute(
        text(f"SELECT {column} FROM health_settings WHERE id = :id"), {"id": settings.id}
    ).scalar_one()


def test_texts_are_encrypted_in_the_database(db, user):
    settings = add_settings(db, user, allergies="penicillin", conditions="diabetes type 1", note="insulin")

    for column, value in [("allergies", "penicillin"), ("conditions", "diabetes type 1"), ("note", "insulin")]:
        stored = raw(db, settings, column)
        assert stored.startswith("gAAAAA")  # a Fernet token
        assert value not in stored


def test_texts_come_back_readable(db, user):
    settings = add_settings(db, user, allergies="penicillin", conditions="diabetes type 1")
    db.expire_all()  # read again from the database

    saved = db.get(HealthSettings, settings.id)
    assert saved.allergies == "penicillin"
    assert saved.conditions == "diabetes type 1"


def test_everything_is_optional(db, user):
    settings = add_settings(db, user)
    assert raw(db, settings, "allergies") is None  # empty stays empty, not an encrypted empty text
    assert settings.note is None


def test_one_row_per_user(db, user):
    add_settings(db, user, allergies="nuts")
    with pytest.raises(IntegrityError):
        add_settings(db, user, allergies="milk")


def test_deleted_together_with_the_user(db, user):
    settings = add_settings(db, user, allergies="nuts")
    settings_id = settings.id
    db.expunge(settings)  # let the database (ON DELETE CASCADE) do the work
    db.execute(text("DELETE FROM users WHERE id = :id"), {"id": user.id})

    count = db.execute(
        text("SELECT count(*) FROM health_settings WHERE id = :id"), {"id": settings_id}
    ).scalar_one()
    assert count == 0
