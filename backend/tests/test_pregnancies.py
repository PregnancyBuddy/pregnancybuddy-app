"""API tests for POST /pregnancies, GET /me/pregnancy and GET /pregnancies/{id}.

These tests use the real database, so run them inside Docker:
    docker compose exec api pytest

Each test registers its own users (make_account in conftest.py), deleted again afterwards.
"""
import uuid
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import Pregnancy, TaskRule, UserTask

client = TestClient(app)


# --- Fixtures ---------------------------------------------------------------------


@pytest.fixture
def woman(make_account):
    """A logged-in pregnant user."""
    return make_account("pregnant")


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


def create(account, **body):
    """POST /pregnancies as this account."""
    return client.post("/pregnancies", json=body, headers=account.headers)


# --- POST /pregnancies ------------------------------------------------------------


def test_create_with_due_date_gives_201(woman):
    response = create(woman, due_date="2027-06-01")

    assert response.status_code == 201
    body = response.json()
    assert body["user_id"] == str(woman.id)  # from the token
    assert body["due_date"] == "2027-06-01"
    assert body["last_period_date"] is None
    assert body["status"] == "active"


def test_create_with_last_period_calculates_due_date(woman):
    response = create(woman, last_period_date="2026-08-25")

    assert response.status_code == 201
    assert response.json()["due_date"] == "2027-06-01"  # 280 days later
    assert response.json()["last_period_date"] == "2026-08-25"


def test_create_sets_delete_after_twelve_months_later_rounded_up(woman):
    response = create(woman, due_date="2027-06-01")

    with SessionLocal() as db:
        pregnancy = db.get(Pregnancy, uuid.UUID(response.json()["id"]))
        # 01/06/2028 rounded up to the first day of the next month: hides the exact due date.
        assert pregnancy.delete_after == date(2028, 7, 1)


def test_create_without_date_gives_422(woman):
    assert create(woman).status_code == 422


def test_create_with_both_dates_gives_422(woman):
    assert create(woman, due_date="2027-06-01", last_period_date="2026-08-25").status_code == 422


def test_create_without_login_gives_401():
    assert client.post("/pregnancies", json={"due_date": "2027-06-01"}).status_code == 401


def test_create_as_helper_gives_403(make_account):
    assert create(make_account("buddy"), due_date="2027-06-01").status_code == 403


def test_create_also_creates_tasks(woman, task_rule_id):
    # Due date in 179 days = today is week 14, so weeks 30-32 are still to come.
    due_date = (date.today() + timedelta(days=179)).isoformat()
    response = create(woman, due_date=due_date)

    tasks = client.get(f"/pregnancies/{response.json()['id']}/tasks").json()
    assert any(task["week_to"] == 32 for task in tasks)


# --- GET /me/pregnancy ------------------------------------------------------------


def test_my_pregnancy(woman):
    created = create(woman, due_date="2027-06-01").json()

    response = client.get("/me/pregnancy", headers=woman.headers)

    assert response.status_code == 200
    assert response.json() == created


def test_my_pregnancy_without_one_gives_404(woman):
    assert client.get("/me/pregnancy", headers=woman.headers).status_code == 404


# --- GET /pregnancies/{id} --------------------------------------------------------


def test_get_own_pregnancy(woman):
    created = create(woman, due_date="2027-06-01").json()

    response = client.get(f"/pregnancies/{created['id']}", headers=woman.headers)

    assert response.status_code == 200
    assert response.json() == created


def test_get_pregnancy_of_someone_else_gives_404(woman, make_account):
    created = create(woman, due_date="2027-06-01").json()
    other = make_account("pregnant")

    assert client.get(f"/pregnancies/{created['id']}", headers=other.headers).status_code == 404


def test_get_unknown_id_gives_404(woman):
    assert client.get(f"/pregnancies/{uuid.uuid4()}", headers=woman.headers).status_code == 404


def test_get_without_login_gives_401():
    assert client.get(f"/pregnancies/{uuid.uuid4()}").status_code == 401
