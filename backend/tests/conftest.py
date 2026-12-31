"""Shared test fixtures.

make_account registers a real user through POST /auth/register and gives back her id
and the headers with her login token. After the test every account is deleted again,
with all its data (app/privacy.py delete_account). admin is such an account with the role admin.
"""
import uuid
from dataclasses import dataclass

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import BuddyProfile, HelpRequest, User
from app.privacy import delete_account

client = TestClient(app)


@dataclass
class Account:
    """A registered test user: her id and the header with her token."""

    id: uuid.UUID
    headers: dict


@pytest.fixture
def make_account():
    """Register test users with a role; all are deleted again after the test."""
    created = []

    def _make(role: str = "pregnant") -> Account:
        body = {
            "first_name": "Test",
            "email": f"test-{uuid.uuid4()}@pregnancybuddy.test",
            "password": "test-password-123",
            "role": role,
        }
        answer = client.post("/auth/register", json=body).json()
        account = Account(
            id=uuid.UUID(answer["user"]["id"]),
            headers={"Authorization": f"Bearer {answer['access_token']}"},
        )
        created.append(account.id)
        return account

    yield _make

    with SessionLocal() as db:
        # Test appointments are deleted directly, so they do not end up in the real statistics.
        profile_ids = [p.id for p in db.query(BuddyProfile).filter(BuddyProfile.user_id.in_(created))]
        db.query(HelpRequest).filter(
            HelpRequest.pregnant_user_id.in_(created) | HelpRequest.buddy_id.in_(profile_ids)
        ).delete(synchronize_session=False)
        for user in db.query(User).filter(User.id.in_(created)).all():
            delete_account(db, user)
        db.commit()


@pytest.fixture
def admin(make_account) -> Account:
    """A logged-in admin. Nobody can register as admin, so the role is changed in the database."""
    account = make_account()
    with SessionLocal() as db:
        db.get(User, account.id).role = "admin"
        db.commit()
    return account
