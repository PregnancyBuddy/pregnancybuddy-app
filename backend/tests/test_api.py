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
from app.models import Pregnancy, Source, User, WeekInfo
from app.security import create_access_token

client = TestClient(app)


def log_in(user: User) -> None:
    """Send the login token of this user with every request of this test (reset after the test)."""
    client.headers["Authorization"] = f"Bearer {create_access_token(user)}"


@pytest.fixture
def make_pregnancy():
    """Create a test user + pregnancy and log in as her; everything is deleted after the test."""
    created = []

    def _make(due_date=None, last_period_date=None, language="nl"):
        with SessionLocal() as db:
            user = User(
                id=uuid.uuid4(),
                email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
                password_hash="not-a-real-hash",
                role="pregnant",
                language=language,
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
            log_in(user)
            return pregnancy.id

    yield _make

    client.headers.pop("Authorization", None)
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


def test_week_endpoint_unknown_id_gives_404(make_account):
    response = client.get(f"/pregnancies/{uuid.uuid4()}/week", headers=make_account().headers)
    assert response.status_code == 404


def test_week_endpoint_invalid_id_gives_422(make_account):
    response = client.get("/pregnancies/not-a-uuid/week", headers=make_account().headers)
    assert response.status_code == 422


def test_week_endpoint_without_dates_gives_422(make_pregnancy):
    pregnancy_id = make_pregnancy()
    response = client.get(f"/pregnancies/{pregnancy_id}/week")
    assert response.status_code == 422


# --- /week-info ------------------------------------------------------------------
# We test with week 42 (two weeks after the due date): real content will rarely have
# a row for that week, so the test rows never clash with the seed data
# (week + language is unique in week_info).

WEEK_INFO_WEEK = 42


def due_date_for_week_42() -> date:
    """Due date 14 days ago = day 294 of the pregnancy = week 42."""
    return date.today() - timedelta(days=14)


@pytest.fixture
def make_week_info():
    """Create a test source + week_info row; everything is deleted after the test."""
    created = []

    def _make(language="nl", baby_text="Test baby text"):
        with SessionLocal() as db:
            source = Source(id=uuid.uuid4(), partner="Test partner", guideline_name="Test guideline")
            info = WeekInfo(
                id=uuid.uuid4(),
                week=WEEK_INFO_WEEK,
                language=language,
                fruit="watermeloen",
                length_cm=51.0,
                weight_g=3500,
                baby_text=baby_text,
                body_text="Test body text",
                source_id=source.id,
            )
            db.add(source)
            db.flush()  # insert the source first (foreign key)
            db.add(info)
            db.commit()
            created.append((info.id, source.id))

    yield _make

    with SessionLocal() as db:
        for info_id, source_id in created:
            db.delete(db.get(WeekInfo, info_id))
            db.flush()
            db.delete(db.get(Source, source_id))
        db.commit()


def test_week_info_returns_info_and_source(make_pregnancy, make_week_info):
    make_week_info(language="nl")
    pregnancy_id = make_pregnancy(due_date=due_date_for_week_42())

    response = client.get(f"/pregnancies/{pregnancy_id}/week-info")

    assert response.status_code == 200
    body = response.json()
    assert body["week"] == WEEK_INFO_WEEK
    assert body["language"] == "nl"
    assert body["fruit"] == "watermeloen"
    assert body["baby_text"] == "Test baby text"
    assert body["source"]["partner"] == "Test partner"


def test_week_info_uses_language_of_user(make_pregnancy, make_week_info):
    make_week_info(language="nl", baby_text="Nederlandse tekst")
    make_week_info(language="fr", baby_text="Texte en fran\u00e7ais")
    pregnancy_id = make_pregnancy(due_date=due_date_for_week_42(), language="fr")

    response = client.get(f"/pregnancies/{pregnancy_id}/week-info")

    assert response.status_code == 200
    assert response.json()["language"] == "fr"
    assert response.json()["baby_text"] == "Texte en fran\u00e7ais"


def test_week_info_falls_back_to_dutch(make_pregnancy, make_week_info):
    # Only a Dutch text exists: a French user gets the Dutch one instead of a 404.
    make_week_info(language="nl")
    pregnancy_id = make_pregnancy(due_date=due_date_for_week_42(), language="fr")

    response = client.get(f"/pregnancies/{pregnancy_id}/week-info")

    assert response.status_code == 200
    assert response.json()["language"] == "nl"


def test_week_info_without_info_gives_404(make_pregnancy):
    # No week_info row for week 42 (we created none).
    pregnancy_id = make_pregnancy(due_date=due_date_for_week_42())

    response = client.get(f"/pregnancies/{pregnancy_id}/week-info")

    assert response.status_code == 404
    assert response.json()["detail"] == f"No week info for week {WEEK_INFO_WEEK} yet"


def test_week_info_unknown_pregnancy_gives_404(make_account):
    response = client.get(f"/pregnancies/{uuid.uuid4()}/week-info", headers=make_account().headers)
    assert response.status_code == 404


def test_cors_allows_expo_web():
    response = client.get("/health", headers={"Origin": "http://localhost:8081"})
    assert response.headers.get("access-control-allow-origin") == "http://localhost:8081"


def test_cors_blocks_other_websites():
    response = client.get("/health", headers={"Origin": "http://evil.example"})
    assert "access-control-allow-origin" not in response.headers
