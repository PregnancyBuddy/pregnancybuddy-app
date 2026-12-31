"""Tests for the endpoints of the medical appointments and the questions to ask there.

Real database: run inside Docker. make_account deletes the users and all their data again.
The tables themselves are tested in tests/test_medical_appointments.py.
"""
from typing import get_args

import pytest
from pydantic import ValidationError

from app.models import MEDICAL_APPOINTMENT_KINDS
from app.schemas.medical_appointments import (
    AppointmentKind,
    MedicalAppointmentCreate,
    MedicalAppointmentUpdate,
    QuestionCreate,
    QuestionUpdate,
)

BLOOD_TEST = {
    "kind": "blood_test",
    "starts_at": "2027-02-03T10:30:00+01:00",
    "title": "Derde bloedafname",
    "location": "Labo ziekenhuis",
}

# --- Schemas (no database) --------------------------------------------------------


def test_kinds_are_the_same_as_in_the_database():
    assert get_args(AppointmentKind) == MEDICAL_APPOINTMENT_KINDS


def test_spaces_are_removed_and_empty_text_becomes_none():
    appointment = MedicalAppointmentCreate(**{**BLOOD_TEST, "title": "  Echo  ", "location": "   "})
    assert appointment.title == "Echo"
    assert appointment.location is None


@pytest.mark.parametrize("change", [
    {"kind": "echo"},  # must be "ultrasound"
    {"starts_at": "2027-02-03T10:30:00"},  # no time zone
    {"title": "x" * 201},
    {"location": "x" * 201},
])
def test_wrong_appointment_is_refused(change):
    with pytest.raises(ValidationError):
        MedicalAppointmentCreate(**{**BLOOD_TEST, **change})


@pytest.mark.parametrize("body", [{}, {"kind": None}, {"starts_at": None}, {"starts_at": "2027-02-03T10:30:00"}])
def test_wrong_appointment_change_is_refused(body):
    with pytest.raises(ValidationError):
        MedicalAppointmentUpdate(**body)


@pytest.mark.parametrize("text", ["", "   ", "x" * 1001])
def test_wrong_question_is_refused(text):
    with pytest.raises(ValidationError):
        QuestionCreate(text=text)


@pytest.mark.parametrize("body", [{}, {"text": None}, {"asked": None}, {"text": " "}])
def test_wrong_question_change_is_refused(body):
    with pytest.raises(ValidationError):
        QuestionUpdate(**body)
