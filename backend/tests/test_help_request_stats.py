"""Tests for the help_request_stats table (anonymous monthly counts, task 15).

These check the database rules themselves, so app/privacy.py (Hassan) can rely on them.
Real database: run inside Docker. Nothing is committed: rollback removes everything.
"""
from datetime import date

import pytest
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models import HelpRequestStats


@pytest.fixture
def db():
    """A session whose changes are never committed: rollback removes everything again."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


def new_stats(**changes) -> HelpRequestStats:
    """A valid row in memory; a test changes one value to break one rule."""
    values = {
        "month": date(2099, 3, 1),  # far in the future: never clashes with real data
        "region": "94",
        "help_type": "groceries",
        "status": "done",
    }
    values.update(changes)
    return HelpRequestStats(**values)


def test_count_starts_at_zero(db):
    stats = new_stats()
    db.add(stats)
    db.flush()
    db.refresh(stats)
    assert stats.count == 0
    assert stats.created_at is not None


def test_same_month_region_type_and_status_twice_is_refused(db):
    db.add(new_stats())
    db.flush()
    db.add(new_stats())
    with pytest.raises(IntegrityError):
        db.flush()


def test_other_status_in_same_month_is_allowed(db):
    db.add_all([new_stats(), new_stats(status="cancelled")])
    db.flush()


@pytest.mark.parametrize("region", ["9", "A4", "9 "])  # "9400" is already too long for String(2)
def test_bad_region_is_refused(db, region):
    db.add(new_stats(region=region))
    with pytest.raises(IntegrityError):
        db.flush()


def test_unknown_help_type_is_refused(db):
    db.add(new_stats(help_type="babysitting"))
    with pytest.raises(IntegrityError):
        db.flush()


def test_unknown_status_is_refused(db):
    db.add(new_stats(status="lost"))
    with pytest.raises(IntegrityError):
        db.flush()


def test_negative_count_is_refused(db):
    db.add(new_stats(count=-1))
    with pytest.raises(IntegrityError):
        db.flush()
