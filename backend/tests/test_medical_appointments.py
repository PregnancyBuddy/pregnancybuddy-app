"""Tests for the tables medical_appointments and appointment_questions.

Real database: run inside Docker. Nothing is committed: rollback removes everything.
"""
import uuid
from datetime import date, datetime, timezone

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models import (
    MEDICAL_APPOINTMENT_KINDS,
    AppointmentQuestion,
    MedicalAppointment,
    Pregnancy,
    User,
)
from app.privacy import delete_account, delete_expired_data

STARTS_AT = datetime(2027, 2, 3, 10, 30, tzinfo=timezone.utc)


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
def pregnancy(db):
    """A saved user with a pregnancy (inside the test transaction)."""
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
    new_pregnancy = Pregnancy(user_id=user.id, delete_after=date(2028, 7, 1))
    db.add(new_pregnancy)
    db.flush()
    return new_pregnancy


def add_both(db, pregnancy) -> tuple[uuid.UUID, uuid.UUID]:
    """One appointment and one question for this pregnancy; returns their ids."""
    appointment = MedicalAppointment(
        pregnancy_id=pregnancy.id, kind="blood_test", starts_at=STARTS_AT,
        title="Derde bloedafname", location="Labo ziekenhuis",
    )
    question = AppointmentQuestion(pregnancy_id=pregnancy.id, text="Is mijn bloeddruk goed?")
    db.add_all([appointment, question])
    db.flush()
    return appointment.id, question.id


def count_rows(db, pregnancy_id) -> int:
    """How many appointments and questions this pregnancy still has."""
    return sum(
        db.query(model).filter_by(pregnancy_id=pregnancy_id).count()
        for model in (MedicalAppointment, AppointmentQuestion)
    )


def test_appointment_and_question_are_saved(db, pregnancy):
    appointment_id, question_id = add_both(db, pregnancy)
    db.expire_all()

    appointment = db.get(MedicalAppointment, appointment_id)
    assert (appointment.kind, appointment.starts_at) == ("blood_test", STARTS_AT)
    assert (appointment.title, appointment.location) == ("Derde bloedafname", "Labo ziekenhuis")
    question = db.get(AppointmentQuestion, question_id)
    assert (question.text, question.asked) == ("Is mijn bloeddruk goed?", False)


def test_free_text_is_encrypted_in_the_database(db, pregnancy):
    appointment_id, question_id = add_both(db, pregnancy)

    title, location = db.execute(
        text("SELECT title, location FROM medical_appointments WHERE id = :id"), {"id": appointment_id}
    ).one()
    question = db.execute(
        text("SELECT text FROM appointment_questions WHERE id = :id"), {"id": question_id}
    ).scalar_one()
    assert "bloedafname" not in title
    assert "Labo" not in location
    assert "bloeddruk" not in question


@pytest.mark.parametrize("kind", MEDICAL_APPOINTMENT_KINDS)
def test_every_kind_is_allowed_without_title_and_location(db, pregnancy, kind):
    db.add(MedicalAppointment(pregnancy_id=pregnancy.id, kind=kind, starts_at=STARTS_AT))
    db.flush()


def test_unknown_kind_is_refused(db, pregnancy):
    db.add(MedicalAppointment(pregnancy_id=pregnancy.id, kind="echo", starts_at=STARTS_AT))  # must be "ultrasound"
    with pytest.raises(IntegrityError):
        db.flush()


def test_deleted_with_the_account(db, pregnancy):
    add_both(db, pregnancy)
    pregnancy_id = pregnancy.id
    delete_account(db, db.get(User, pregnancy.user_id))
    assert count_rows(db, pregnancy_id) == 0


def test_deleted_when_the_retention_period_is_over(db, pregnancy):
    add_both(db, pregnancy)
    pregnancy_id = pregnancy.id
    # A date far in the past for this row only, so no other data in the database is touched.
    pregnancy.delete_after = date(2000, 1, 1)
    db.flush()
    delete_expired_data(db, today=date(2000, 1, 2))
    assert count_rows(db, pregnancy_id) == 0
