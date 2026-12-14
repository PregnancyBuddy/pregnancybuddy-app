"""Tests for the encryption of health dates (app/encryption.py), with the real database.

Run inside Docker (needs ENCRYPTION_KEY in backend/.env):
    docker compose exec api pytest
"""
import uuid
from datetime import date

import pytest
from cryptography.fernet import Fernet
from sqlalchemy import text

from app.database import SessionLocal
from app.encryption import encrypt_text, get_fernet
from app.models import Pregnancy, User

DUE_DATE = date(2027, 6, 1)
BIRTH_DATE = date(2027, 5, 28)


@pytest.fixture
def pregnancy_id():
    """A saved user + pregnancy with a due date and a birth date; deleted after the test."""
    with SessionLocal() as db:
        user = User(
            id=uuid.uuid4(),
            email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
            password_hash="not-a-real-hash",
            role="pregnant",
            language="nl",
            status="active",
        )
        pregnancy = Pregnancy(
            id=uuid.uuid4(), user_id=user.id, due_date=DUE_DATE, birth_date=BIRTH_DATE,
            status="active", born=True,
        )
        db.add(user)
        db.flush()
        db.add(pregnancy)
        db.commit()
        ids = (user.id, pregnancy.id)

    yield ids[1]

    with SessionLocal() as db:
        db.delete(db.get(Pregnancy, ids[1]))
        db.flush()
        db.delete(db.get(User, ids[0]))
        db.commit()


def raw_value(pregnancy_id, column: str) -> str:
    """What the database itself stores, without the ORM decrypting it (plain SQL)."""
    with SessionLocal() as db:
        return db.execute(
            text(f"SELECT {column} FROM pregnancies WHERE id = :id"), {"id": pregnancy_id}
        ).scalar_one()


# --- In the database ----------------------------------------------------------------


def test_database_stores_ciphertext_not_the_date(pregnancy_id):
    stored = raw_value(pregnancy_id, "due_date")
    assert stored.startswith("gAAAAA")  # every Fernet token starts like this
    with pytest.raises(ValueError):
        date.fromisoformat(stored)  # someone reading the database does not see a date


def test_birth_date_is_encrypted_too(pregnancy_id):
    assert raw_value(pregnancy_id, "birth_date").startswith("gAAAAA")


def test_orm_gives_the_same_date_back(pregnancy_id):
    with SessionLocal() as db:
        pregnancy = db.get(Pregnancy, pregnancy_id)
        assert pregnancy.due_date == DUE_DATE  # a normal date again in Python
        assert pregnancy.birth_date == BIRTH_DATE


# --- Encryption itself ----------------------------------------------------------------


def test_same_date_encrypted_twice_gives_different_text():
    # Fernet adds randomness, so equal dates cannot be recognised in the database.
    assert encrypt_text("2027-06-01") != encrypt_text("2027-06-01")


@pytest.fixture
def fresh_key_cache():
    """get_fernet() remembers the key: forget it before and after the test (monkeypatch restores the env)."""
    get_fernet.cache_clear()
    yield
    get_fernet.cache_clear()


def test_missing_key_gives_clear_error(monkeypatch, fresh_key_cache):
    monkeypatch.delenv("ENCRYPTION_KEY", raising=False)
    with pytest.raises(RuntimeError, match="ENCRYPTION_KEY is not set"):
        get_fernet()


def test_invalid_key_gives_clear_error(monkeypatch, fresh_key_cache):
    monkeypatch.setenv("ENCRYPTION_KEY", "not-a-valid-key")
    with pytest.raises(RuntimeError, match="not a valid Fernet key"):
        get_fernet()


def test_valid_key_works(monkeypatch, fresh_key_cache):
    monkeypatch.setenv("ENCRYPTION_KEY", Fernet.generate_key().decode())
    fernet = get_fernet()
    assert fernet.decrypt(fernet.encrypt(b"2027-06-01")) == b"2027-06-01"
