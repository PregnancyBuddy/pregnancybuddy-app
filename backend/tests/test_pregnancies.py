"""API tests for POST /pregnancies and GET /pregnancies/{id}.

These tests use the real database, so run them inside Docker:
    docker compose exec api pytest

Each test creates its own user and deletes everything again afterwards.
"""
import uuid
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import Pregnancy, TaskRule, User, UserTask

client = TestClient(app)


# --- Fixtures ---------------------------------------------------------------------


@pytest.fixture
def user_id():
    """Create a test user; after the test, delete its pregnancies (and their tasks) and the user."""
    with SessionLocal() as db:
        user = User(
            id=uuid.uuid4(),
            email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
            password_hash="not-a-real-hash",
            role="pregnant",
            language="nl",
            status="active",
        )
        db.add(user)
        db.commit()
        new_id = user.id

    yield new_id

    with SessionLocal() as db:
        db.query(UserTask).filter_by(user_id=new_id).delete()
        db.query(Pregnancy).filter_by(user_id=new_id).delete()
        db.query(User).filter_by(id=new_id).delete()
        db.commit()


@pytest.fixture
def task_rule_id():
    """Create one task rule for weeks 30-32; deleted again after the test."""
    with SessionLocal() as db:
        rule = TaskRule(
            id=uuid.uuid4(),
            title="Test rule weeks 30-32",
            type="exam",
            week_from=30,
            week_to=32,
            after_birth=False,
        )
        db.add(rule)
        db.commit()
        rule_id = rule.id

    yield rule_id

    with SessionLocal() as db:
        db.query(UserTask).filter_by(task_rule_id=rule_id).delete()
        db.query(TaskRule).filter_by(id=rule_id).delete()
        db.commit()


# --- POST /pregnancies ------------------------------------------------------------


def test_create_with_due_date_gives_201(user_id):
    response = client.post("/pregnancies", json={"user_id": str(user_id), "due_date": "2027-06-01"})

    assert response.status_code == 201
    body = response.json()
    assert body["user_id"] == str(user_id)
    assert body["due_date"] == "2027-06-01"
    assert body["last_period_date"] is None
    assert body["status"] == "active"


def test_create_with_last_period_calculates_due_date(user_id):
    response = client.post(
        "/pregnancies", json={"user_id": str(user_id), "last_period_date": "2026-08-25"}
    )

    assert response.status_code == 201
    assert response.json()["due_date"] == "2027-06-01"  # 280 days later
    assert response.json()["last_period_date"] == "2026-08-25"


def test_create_sets_delete_after_twelve_months_later_rounded_up(user_id):
    response = client.post("/pregnancies", json={"user_id": str(user_id), "due_date": "2027-06-01"})

    with SessionLocal() as db:
        pregnancy = db.get(Pregnancy, uuid.UUID(response.json()["id"]))
        # 01/06/2028 rounded up to the first day of the next month: hides the exact due date.
        assert pregnancy.delete_after == date(2028, 7, 1)


def test_create_without_date_gives_422(user_id):
    response = client.post("/pregnancies", json={"user_id": str(user_id)})
    assert response.status_code == 422


def test_create_with_both_dates_gives_422(user_id):
    response = client.post(
        "/pregnancies",
        json={"user_id": str(user_id), "due_date": "2027-06-01", "last_period_date": "2026-08-25"},
    )
    assert response.status_code == 422


def test_create_for_unknown_user_gives_404():
    response = client.post("/pregnancies", json={"user_id": str(uuid.uuid4()), "due_date": "2027-06-01"})
    assert response.status_code == 404


def test_create_also_creates_tasks(user_id, task_rule_id):
    # Due date in 179 days = today is week 14, so weeks 30-32 are still to come.
    due_date = (date.today() + timedelta(days=179)).isoformat()
    response = client.post("/pregnancies", json={"user_id": str(user_id), "due_date": due_date})

    tasks = client.get(f"/pregnancies/{response.json()['id']}/tasks").json()
    assert any(task["week_to"] == 32 for task in tasks)


# --- GET /pregnancies/{id} --------------------------------------------------------


def test_get_existing_pregnancy(user_id):
    created = client.post("/pregnancies", json={"user_id": str(user_id), "due_date": "2027-06-01"}).json()

    response = client.get(f"/pregnancies/{created['id']}")

    assert response.status_code == 200
    assert response.json() == created


def test_get_unknown_id_gives_404():
    response = client.get(f"/pregnancies/{uuid.uuid4()}")
    assert response.status_code == 404
