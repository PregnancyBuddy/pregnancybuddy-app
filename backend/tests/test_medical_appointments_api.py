"""Tests for the endpoints of the medical appointments and the questions to ask there.

Real database: run inside Docker. make_account deletes the users and all their data again.
The tables themselves are tested in tests/test_medical_appointments.py.
"""
import uuid
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import get_args

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.main import app
from app.models import MEDICAL_APPOINTMENT_KINDS
from app.schemas.medical_appointments import (
    AppointmentKind,
    MedicalAppointmentCreate,
    MedicalAppointmentUpdate,
    QuestionCreate,
    QuestionUpdate,
)

client = TestClient(app)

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


# --- Endpoints: helpers -----------------------------------------------------------


@dataclass
class Owner:
    """A logged-in woman with a pregnancy."""

    headers: dict
    pregnancy_id: str


@pytest.fixture
def owner(make_account) -> Owner:
    account = make_account("pregnant")
    due_date = (date.today() + timedelta(days=179)).isoformat()
    response = client.post("/pregnancies", json={"due_date": due_date}, headers=account.headers)
    return Owner(account.headers, response.json()["id"])


@pytest.fixture
def stranger(make_account) -> dict:
    """Login of another pregnant woman: she may not see or change the owner's data."""
    return make_account("pregnant").headers


def appointments_path(owner: Owner) -> str:
    return f"/pregnancies/{owner.pregnancy_id}/medical-appointments"


def add_appointment(owner: Owner, **changes) -> dict:
    response = client.post(appointments_path(owner), json={**BLOOD_TEST, **changes}, headers=owner.headers)
    assert response.status_code == 201
    return response.json()


# --- Endpoints: list and create appointments --------------------------------------


def test_new_appointment_is_in_the_list(owner):
    assert client.get(appointments_path(owner), headers=owner.headers).json() == []

    created = add_appointment(owner)
    assert (created["kind"], created["title"], created["location"]) == (
        "blood_test", "Derde bloedafname", "Labo ziekenhuis"
    )
    # Same moment, whatever the time zone of the answer is.
    assert datetime.fromisoformat(created["starts_at"]) == datetime.fromisoformat(BLOOD_TEST["starts_at"])
    assert client.get(appointments_path(owner), headers=owner.headers).json() == [created]


def test_title_and_location_are_optional(owner):
    body = {"kind": "ultrasound", "starts_at": BLOOD_TEST["starts_at"]}
    response = client.post(appointments_path(owner), json=body, headers=owner.headers)
    assert response.status_code == 201
    assert (response.json()["title"], response.json()["location"]) == (None, None)


def test_earliest_appointment_first(owner):
    add_appointment(owner, title="Second", starts_at="2027-03-01T09:00:00+01:00")
    add_appointment(owner, title="First", starts_at="2027-02-01T09:00:00+01:00")
    answer = client.get(appointments_path(owner), headers=owner.headers).json()
    assert [a["title"] for a in answer] == ["First", "Second"]


def test_wrong_appointment_gives_422(owner):
    body = {**BLOOD_TEST, "starts_at": "2027-02-03T10:30:00"}  # no time zone
    assert client.post(appointments_path(owner), json=body, headers=owner.headers).status_code == 422


def test_list_and_create_only_for_the_owner(owner, stranger):
    path = appointments_path(owner)
    assert client.get(path).status_code == 401
    assert client.post(path, json=BLOOD_TEST).status_code == 401
    assert client.get(path, headers=stranger).status_code == 404
    assert client.post(path, json=BLOOD_TEST, headers=stranger).status_code == 404
    assert client.get(path, headers=owner.headers).json() == []


def test_unknown_pregnancy_gives_404(owner):
    path = f"/pregnancies/{uuid.uuid4()}/medical-appointments"
    assert client.get(path, headers=owner.headers).status_code == 404


# --- Endpoints: change and delete an appointment ----------------------------------


def test_change_only_the_sent_fields(owner):
    created = add_appointment(owner)
    path = f"/medical-appointments/{created['id']}"

    changed = client.patch(path, json={"location": "Praktijk De Wieg"}, headers=owner.headers)
    assert changed.status_code == 200
    assert changed.json() == {**created, "location": "Praktijk De Wieg"}

    cleared = client.patch(path, json={"title": None}, headers=owner.headers).json()
    assert cleared["title"] is None  # null clears an optional field
    assert client.get(appointments_path(owner), headers=owner.headers).json() == [cleared]


def test_empty_change_gives_422(owner):
    created = add_appointment(owner)
    response = client.patch(f"/medical-appointments/{created['id']}", json={}, headers=owner.headers)
    assert response.status_code == 422


def test_delete_appointment(owner):
    path = f"/medical-appointments/{add_appointment(owner)['id']}"
    assert client.delete(path, headers=owner.headers).status_code == 204
    assert client.get(appointments_path(owner), headers=owner.headers).json() == []
    assert client.delete(path, headers=owner.headers).status_code == 404  # already gone


def test_change_and_delete_only_for_the_owner(owner, stranger):
    created = add_appointment(owner)
    path = f"/medical-appointments/{created['id']}"
    for headers, expected in ((None, 401), (stranger, 404)):
        assert client.patch(path, json={"title": "Spion"}, headers=headers).status_code == expected
        assert client.delete(path, headers=headers).status_code == expected
    assert client.get(appointments_path(owner), headers=owner.headers).json() == [created]  # nothing changed


# --- Endpoints: questions ---------------------------------------------------------


def questions_path(owner: Owner) -> str:
    return f"/pregnancies/{owner.pregnancy_id}/questions"


def add_question(owner: Owner, text: str = "Is mijn bloeddruk goed?") -> dict:
    response = client.post(questions_path(owner), json={"text": text}, headers=owner.headers)
    assert response.status_code == 201
    return response.json()


def test_questions_are_listed_the_oldest_first(owner):
    first = add_question(owner)
    second = add_question(owner, "  Mag ik nog sporten?  ")
    assert first["asked"] is False
    assert second["text"] == "Mag ik nog sporten?"
    assert client.get(questions_path(owner), headers=owner.headers).json() == [first, second]


def test_mark_question_as_asked_and_change_the_text(owner):
    question = add_question(owner)
    path = f"/questions/{question['id']}"

    asked = client.patch(path, json={"asked": True}, headers=owner.headers).json()
    assert asked == {**question, "asked": True}  # the text does not change
    changed = client.patch(path, json={"text": "Mag ik vliegen?"}, headers=owner.headers).json()
    assert changed == {**question, "asked": True, "text": "Mag ik vliegen?"}


def test_wrong_question_gives_422(owner):
    assert client.post(questions_path(owner), json={"text": "  "}, headers=owner.headers).status_code == 422
    path = f"/questions/{add_question(owner)['id']}"
    assert client.patch(path, json={}, headers=owner.headers).status_code == 422


def test_delete_question(owner):
    path = f"/questions/{add_question(owner)['id']}"
    assert client.delete(path, headers=owner.headers).status_code == 204
    assert client.get(questions_path(owner), headers=owner.headers).json() == []
    assert client.delete(path, headers=owner.headers).status_code == 404  # already gone


def test_questions_only_for_the_owner(owner, stranger):
    question = add_question(owner)
    path = f"/questions/{question['id']}"
    for headers, expected in ((None, 401), (stranger, 404)):
        assert client.get(questions_path(owner), headers=headers).status_code == expected
        assert client.post(questions_path(owner), json={"text": "Spion"}, headers=headers).status_code == expected
        assert client.patch(path, json={"asked": True}, headers=headers).status_code == expected
        assert client.delete(path, headers=headers).status_code == expected
    assert client.get(questions_path(owner), headers=owner.headers).json() == [question]  # nothing changed
