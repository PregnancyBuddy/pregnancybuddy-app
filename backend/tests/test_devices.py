"""Tests for POST /devices (push tokens for reminders), with the real database.

Run inside Docker:
    docker compose exec api pytest
"""
import uuid

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import Device, User
from app.security import create_access_token

client = TestClient(app)


def new_token() -> str:
    """A unique token in the Expo format."""
    return f"ExponentPushToken[{uuid.uuid4().hex}]"


@pytest.fixture
def user_ids():
    """Two saved users; deleted after the test (their devices are deleted by the database)."""
    with SessionLocal() as db:
        users = [
            User(
                id=uuid.uuid4(),
                email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
                password_hash="not-a-real-hash",
                role="pregnant",
                language="nl",
                status="active",
            )
            for _ in range(2)
        ]
        db.add_all(users)
        db.commit()
        ids = [user.id for user in users]

    yield ids

    with SessionLocal() as db:
        for user_id in ids:
            db.delete(db.get(User, user_id))
        db.commit()


def register(user_id, token, platform="android"):
    """POST /devices logged in as this user, and return the response."""
    user = User(id=user_id, role="pregnant")  # the token only needs the id and the role
    headers = {"Authorization": f"Bearer {create_access_token(user)}"}
    return client.post("/devices", json={"push_token": token, "platform": platform}, headers=headers)


def devices_with_token(token) -> list[Device]:
    with SessionLocal() as db:
        return db.query(Device).filter_by(push_token=token).all()


def test_register_saves_the_device(user_ids):
    token = new_token()

    response = register(user_ids[0], token)

    assert response.status_code == 200
    assert response.json()["user_id"] == str(user_ids[0])
    assert response.json()["platform"] == "android"
    assert "push_token" not in response.json()  # the token is not sent back
    assert len(devices_with_token(token)) == 1


def test_same_token_twice_is_saved_once(user_ids):
    token = new_token()
    first = register(user_ids[0], token).json()

    second = register(user_ids[0], token).json()

    assert second["id"] == first["id"]
    assert second["last_seen_at"] >= first["last_seen_at"]
    assert len(devices_with_token(token)) == 1


def test_token_moves_to_the_new_user(user_ids):
    token = new_token()
    register(user_ids[0], token)

    response = register(user_ids[1], token, platform="ios")

    assert response.json()["user_id"] == str(user_ids[1])  # one phone = one user at a time
    assert len(devices_with_token(token)) == 1


def test_without_login_gives_401():
    response = client.post("/devices", json={"push_token": new_token(), "platform": "android"})
    assert response.status_code == 401


def test_user_id_in_the_body_is_ignored(user_ids):
    # An old app version may still send user_id: the phone is saved for the logged-in user.
    user = User(id=user_ids[0], role="pregnant")
    headers = {"Authorization": f"Bearer {create_access_token(user)}"}
    body = {"user_id": str(user_ids[1]), "push_token": new_token(), "platform": "android"}

    response = client.post("/devices", json=body, headers=headers)

    assert response.status_code == 200
    assert response.json()["user_id"] == str(user_ids[0])


def test_wrong_platform_gives_422(user_ids):
    assert register(user_ids[0], new_token(), platform="windows").status_code == 422


def test_wrong_token_format_gives_422(user_ids):
    assert register(user_ids[0], "not-an-expo-token").status_code == 422
