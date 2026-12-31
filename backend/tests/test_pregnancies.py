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

    tasks = client.get(f"/pregnancies/{response.json()['id']}/tasks", headers=woman.headers).json()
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


# --- Onboarding answers (screen V01) ----------------------------------------------


def test_create_with_onboarding_answers(woman):
    response = create(
        woman, due_date="2027-06-01", first_child=True, work_situation="self_employed",
        municipality="Gent", postal_code="9000",
    )

    body = response.json()
    assert response.status_code == 201
    assert body["first_child"] is True
    assert body["work_situation"] == "self_employed"
    assert body["municipality"] == "Gent"
    assert body["postal_code"] == "9000"
    assert body["in_brussels"] is False


def test_create_without_onboarding_answers_leaves_them_empty(woman):
    body = create(woman, due_date="2027-06-01").json()

    assert body["first_child"] is None
    assert body["work_situation"] is None
    assert body["postal_code"] is None
    assert body["in_brussels"] is False


@pytest.mark.parametrize("postal_code, municipality, expected", [
    ("1070", None, True),             # Brussels postal code
    (None, "Sint-Gillis", True),      # no postal code yet: the municipality decides
    ("9400", "Ninove", False),
])
def test_in_brussels(woman, postal_code, municipality, expected):
    body = create(woman, due_date="2027-06-01", postal_code=postal_code, municipality=municipality).json()
    assert body["in_brussels"] is expected


@pytest.mark.parametrize("field, value", [
    ("work_situation", "astronaut"),  # not one of the fixed work situations
    ("postal_code", "94"),            # not 4 digits
    ("municipality", "x" * 101),      # too long
])
def test_create_with_invalid_onboarding_answer_gives_422(woman, field, value):
    assert create(woman, due_date="2027-06-01", **{field: value}).status_code == 422


def test_empty_postal_code_becomes_none(woman):
    assert create(woman, due_date="2027-06-01", postal_code="  ").json()["postal_code"] is None


# --- PATCH /me/pregnancy ----------------------------------------------------------


def patch(account, **body):
    """PATCH /me/pregnancy as this account."""
    return client.patch("/me/pregnancy", json=body, headers=account.headers)


def test_patch_changes_only_the_fields_that_are_sent(woman):
    create(woman, due_date="2027-06-01", first_child=True, municipality="Gent")

    response = patch(woman, postal_code="1000")

    body = response.json()
    assert response.status_code == 200
    assert body["postal_code"] == "1000"
    assert body["in_brussels"] is True
    assert body["first_child"] is True       # unchanged
    assert body["municipality"] == "Gent"    # unchanged
    assert body["due_date"] == "2027-06-01"  # dates do not change here


def test_patch_with_null_clears_a_field(woman):
    create(woman, due_date="2027-06-01", work_situation="student")

    assert patch(woman, work_situation=None).json()["work_situation"] is None


def test_patch_without_pregnancy_gives_404(woman):
    assert patch(woman, postal_code="1000").status_code == 404


def test_patch_as_helper_gives_403(make_account):
    assert patch(make_account("buddy"), postal_code="1000").status_code == 403


def test_patch_without_login_gives_401():
    assert client.patch("/me/pregnancy", json={"postal_code": "1000"}).status_code == 401
