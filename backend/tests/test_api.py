"""API tests: call the real endpoints with FastAPI's TestClient.

These tests use the real database (the db container), so run them inside Docker:
    docker compose exec api pytest

Each test creates its own user and pregnancy and deletes them afterwards,
so the tests never depend on the seed data or on each other.
"""
import uuid
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import Pregnancy, User

client = TestClient(app)


@pytest.fixture
def make_pregnancy():
    """Create a test user + pregnancy; everything is deleted after the test."""
    created = []

    def _make(due_date=None, last_period_date=None):
        with SessionLocal() as db:
            user = User(
                id=uuid.uuid4(),
                email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
                password_hash="not-a-real-hash",
                role="pregnant",
                language="nl",
                status="active",
            )
            pregnancy = Pregnancy(
                id=uuid.uuid4(),
                user_id=user.id,
                due_date=due_date,
                last_period_date=last_period_date,
                status="active",
                born=False,
            )
            db.add(user)
            db.flush()  # insert the user first (foreign key)
            db.add(pregnancy)
            db.commit()
            created.append((user.id, pregnancy.id))
            return pregnancy.id

    yield _make

    with SessionLocal() as db:
        for user_id, pregnancy_id in created:
            db.delete(db.get(Pregnancy, pregnancy_id))
            db.flush()
            db.delete(db.get(User, user_id))
        db.commit()


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_health_db():
    response = client.get("/health/db")
    assert response.status_code == 200
    assert response.json() == {"database": "ok"}


def test_week_endpoint_returns_week_14(make_pregnancy):
    # Due date chosen so that today is day 101 of the pregnancy (week 14).
    due_date = date.today() + timedelta(days=280 - 101)
    pregnancy_id = make_pregnancy(due_date=due_date)

    response = client.get(f"/pregnancies/{pregnancy_id}/week")

    assert response.status_code == 200
    body = response.json()
    assert body["week"] == 14
    assert body["trimester"] == 2
    assert body["days_pregnant"] == 101
    assert body["days_left"] == 179
    assert body["progress"] == 36


def test_week_endpoint_uses_last_period_date(make_pregnancy):
    # Only the last period is known: the API calculates the due date itself.
    last_period = date.today() - timedelta(days=70)
    pregnancy_id = make_pregnancy(last_period_date=last_period)

    response = client.get(f"/pregnancies/{pregnancy_id}/week")

    assert response.status_code == 200
    assert response.json()["week"] == 10
    assert response.json()["due_date"] == (last_period + timedelta(days=280)).isoformat()


def test_week_endpoint_unknown_id_gives_404():
    response = client.get(f"/pregnancies/{uuid.uuid4()}/week")
    assert response.status_code == 404


def test_week_endpoint_invalid_id_gives_422():
    response = client.get("/pregnancies/not-a-uuid/week")
    assert response.status_code == 422


def test_week_endpoint_without_dates_gives_422(make_pregnancy):
    pregnancy_id = make_pregnancy()
    response = client.get(f"/pregnancies/{pregnancy_id}/week")
    assert response.status_code == 422


def test_cors_allows_expo_web():
    response = client.get("/health", headers={"Origin": "http://localhost:8081"})
    assert response.headers.get("access-control-allow-origin") == "http://localhost:8081"


def test_cors_blocks_other_websites():
    response = client.get("/health", headers={"Origin": "http://evil.example"})
    assert "access-control-allow-origin" not in response.headers
