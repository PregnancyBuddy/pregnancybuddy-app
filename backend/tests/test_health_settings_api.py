"""API tests for the basic health settings endpoints (GET, PUT, DELETE /me/health-settings).

These tests use the real database, so run them inside Docker:
    docker compose exec api pytest

Each test registers its own users (make_account in conftest.py), deleted again afterwards.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.database import SessionLocal
from app.main import app

client = TestClient(app)

URL = "/me/health-settings"


@pytest.fixture
def woman(make_account):
    """A logged-in pregnant user."""
    return make_account("pregnant")


# --- GET --------------------------------------------------------------------------


def test_get_without_settings_gives_empty_fields(woman):
    response = client.get(URL, headers=woman.headers)

    assert response.status_code == 200
    assert response.json() == {
        "user_id": str(woman.id), "allergies": None, "conditions": None, "note": None, "updated_at": None,
    }


def test_get_without_login_gives_401():
    assert client.get(URL).status_code == 401


def test_get_for_helper_gives_403(make_account):
    assert client.get(URL, headers=make_account("buddy").headers).status_code == 403


# --- PUT --------------------------------------------------------------------------


def test_put_saves_and_get_returns_the_settings(woman):
    body = {"allergies": "penicillin", "conditions": "diabetes type 1", "note": "insulin in the morning"}

    saved = client.put(URL, json=body, headers=woman.headers)

    assert saved.status_code == 200
    assert saved.json()["allergies"] == "penicillin"
    assert saved.json()["updated_at"] is not None
    assert client.get(URL, headers=woman.headers).json() == saved.json()


def test_put_twice_changes_the_same_settings(woman):
    client.put(URL, json={"allergies": "nuts", "conditions": "asthma"}, headers=woman.headers)

    body = client.put(URL, json={"allergies": "penicillin"}, headers=woman.headers).json()

    assert body["allergies"] == "penicillin"
    assert body["conditions"] is None  # the whole form is saved at once


def test_settings_of_one_woman_are_not_seen_by_another(woman, make_account):
    client.put(URL, json={"allergies": "nuts"}, headers=woman.headers)
    other = make_account("pregnant")

    assert client.get(URL, headers=other.headers).json()["allergies"] is None


def test_put_empty_text_becomes_none(woman):
    body = client.put(URL, json={"allergies": "   ", "note": ""}, headers=woman.headers).json()

    assert body["allergies"] is None
    assert body["note"] is None


def test_settings_are_encrypted_in_the_database(woman):
    client.put(URL, json={"conditions": "diabetes type 1"}, headers=woman.headers)

    with SessionLocal() as db:
        stored = db.execute(
            text("SELECT conditions FROM health_settings WHERE user_id = :id"), {"id": woman.id}
        ).scalar_one()
    assert "diabetes" not in stored  # only random text in the database


def test_put_too_long_text_gives_422(woman):
    assert client.put(URL, json={"note": "x" * 1001}, headers=woman.headers).status_code == 422


def test_put_without_login_gives_401():
    assert client.put(URL, json={"allergies": "nuts"}).status_code == 401


# --- DELETE -----------------------------------------------------------------------


def test_delete_removes_the_settings(woman):
    client.put(URL, json={"allergies": "nuts"}, headers=woman.headers)

    assert client.delete(URL, headers=woman.headers).status_code == 204
    assert client.get(URL, headers=woman.headers).json()["allergies"] is None


def test_delete_without_settings_gives_204(woman):
    assert client.delete(URL, headers=woman.headers).status_code == 204


def test_delete_without_login_gives_401():
    assert client.delete(URL).status_code == 401
