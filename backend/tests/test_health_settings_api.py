"""API tests for the basic health settings endpoints (GET, PUT, DELETE /users/{id}/health-settings).

These tests use the real database, so run them inside Docker:
    docker compose exec api pytest

Each test creates its own user and deletes it afterwards (the settings go with it).
"""
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.database import SessionLocal
from app.main import app
from app.models import User

client = TestClient(app)


# --- Fixtures ---------------------------------------------------------------------


@pytest.fixture
def make_user():
    """Create a user with the given role and return its id; deleted after the test."""
    created = []

    def _make(role="pregnant"):
        with SessionLocal() as db:
            user = User(
                id=uuid.uuid4(),
                email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
                password_hash="not-a-real-hash",
                role=role,
                language="nl",
                status="active",
            )
            db.add(user)
            db.commit()
            created.append(user.id)
            return user.id

    yield _make

    with SessionLocal() as db:
        db.query(User).filter(User.id.in_(created)).delete(synchronize_session=False)
        db.commit()


@pytest.fixture
def user_id(make_user):
    """A pregnant user."""
    return make_user()


def url(user):
    """The health settings URL of a user."""
    return f"/users/{user}/health-settings"


# --- GET --------------------------------------------------------------------------


def test_get_without_settings_gives_empty_fields(user_id):
    response = client.get(url(user_id))

    assert response.status_code == 200
    assert response.json() == {
        "user_id": str(user_id), "allergies": None, "conditions": None, "note": None, "updated_at": None,
    }


def test_get_unknown_user_gives_404():
    assert client.get(url(uuid.uuid4())).status_code == 404


def test_get_for_helper_gives_422(make_user):
    assert client.get(url(make_user("buddy"))).status_code == 422


# --- PUT --------------------------------------------------------------------------


def test_put_saves_and_get_returns_the_settings(user_id):
    body = {"allergies": "penicillin", "conditions": "diabetes type 1", "note": "insulin in the morning"}

    saved = client.put(url(user_id), json=body)

    assert saved.status_code == 200
    assert saved.json()["allergies"] == "penicillin"
    assert saved.json()["updated_at"] is not None
    assert client.get(url(user_id)).json() == saved.json()


def test_put_twice_changes_the_same_settings(user_id):
    client.put(url(user_id), json={"allergies": "nuts", "conditions": "asthma"})

    response = client.put(url(user_id), json={"allergies": "penicillin"})

    body = response.json()
    assert body["allergies"] == "penicillin"
    assert body["conditions"] is None  # the whole form is saved at once


def test_put_empty_text_becomes_none(user_id):
    response = client.put(url(user_id), json={"allergies": "   ", "note": ""})

    assert response.json()["allergies"] is None
    assert response.json()["note"] is None


def test_settings_are_encrypted_in_the_database(user_id):
    client.put(url(user_id), json={"conditions": "diabetes type 1"})

    with SessionLocal() as db:
        stored = db.execute(
            text("SELECT conditions FROM health_settings WHERE user_id = :id"), {"id": user_id}
        ).scalar_one()
    assert "diabetes" not in stored  # only random text in the database


def test_put_too_long_text_gives_422(user_id):
    response = client.put(url(user_id), json={"note": "x" * 1001})
    assert response.status_code == 422


def test_put_unknown_user_gives_404():
    response = client.put(url(uuid.uuid4()), json={"allergies": "nuts"})
    assert response.status_code == 404


# --- DELETE -----------------------------------------------------------------------


def test_delete_removes_the_settings(user_id):
    client.put(url(user_id), json={"allergies": "nuts"})

    assert client.delete(url(user_id)).status_code == 204
    assert client.get(url(user_id)).json()["allergies"] is None


def test_delete_without_settings_gives_204(user_id):
    assert client.delete(url(user_id)).status_code == 204


def test_delete_unknown_user_gives_404():
    assert client.delete(url(uuid.uuid4())).status_code == 404
