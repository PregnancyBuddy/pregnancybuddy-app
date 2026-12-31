"""Tests for the calendar feed: the .ics builder (pure) and the endpoints (real database).

Run inside Docker:
    docker compose exec api pytest
"""
import uuid
from datetime import date, datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.calendar_feed import build_ics
from app.database import SessionLocal
from app.main import app
from app.models import CalendarFeed, Pregnancy, TaskRule, User, UserTask
from app.security import create_access_token

client = TestClient(app)
NOW = datetime(2026, 12, 8, 10, 0, tzinfo=timezone.utc)


# --- build_ics (no database) ----------------------------------------------------


def test_ics_has_one_all_day_event_per_task():
    ics = build_ics([("t1", "Eerste echo", date(2026, 11, 23))], now=NOW)

    assert ics.startswith("BEGIN:VCALENDAR\r\n")
    assert ics.endswith("END:VCALENDAR\r\n")
    assert ics.count("BEGIN:VEVENT") == 1
    assert "DTSTART;VALUE=DATE:20261123" in ics
    assert "DTEND;VALUE=DATE:20261124" in ics  # all-day event ends the next day
    assert "UID:t1@pregnancybuddy" in ics
    assert "SUMMARY:Eerste echo" in ics


def test_ics_escapes_special_characters():
    ics = build_ics([("t1", "Bloed, urine; test", date(2026, 12, 1))], now=NOW)
    assert "SUMMARY:Bloed\\, urine\\; test" in ics


def test_ics_folds_long_lines():
    ics = build_ics([("t1", "x" * 200, date(2026, 12, 1))], now=NOW)
    # No line may be longer than 75 bytes; continuation lines start with a space.
    assert all(len(line.encode("utf-8")) <= 75 for line in ics.split("\r\n"))
    assert "\r\n x" in ics


def test_ics_without_tasks_is_still_valid():
    ics = build_ics([], now=NOW)
    assert "BEGIN:VEVENT" not in ics
    assert "END:VCALENDAR" in ics


# --- Endpoints (real database) ------------------------------------------------------


def log_in(user: User) -> None:
    """Send the login token of this user with every request of this test (reset after the test)."""
    client.headers["Authorization"] = f"Bearer {create_access_token(user)}"



@pytest.fixture
def user_with_tasks():
    """User + pregnancy + 2 tasks (one open, one done), logged in; everything deleted after the test."""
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
            due_date=date.today() + timedelta(days=179),
            status="active",
            born=False,
        )
        open_rule = TaskRule(id=uuid.uuid4(), title="Open test task", type="exam", week_from=18, week_to=22)
        done_rule = TaskRule(id=uuid.uuid4(), title="Done test task", type="exam", week_from=18, week_to=22)
        db.add_all([user, open_rule, done_rule])
        db.flush()
        db.add(pregnancy)
        db.flush()
        db.add_all([
            UserTask(user_id=user.id, pregnancy_id=pregnancy.id, task_rule_id=open_rule.id,
                     deadline=date.today() + timedelta(days=30)),
            UserTask(user_id=user.id, pregnancy_id=pregnancy.id, task_rule_id=done_rule.id,
                     deadline=date.today() + timedelta(days=30), done=True),
        ])
        db.commit()
        ids = (user.id, pregnancy.id, open_rule.id, done_rule.id)
        log_in(user)

    yield ids[0]

    client.headers.pop("Authorization", None)
    user_id, pregnancy_id, *rule_ids = ids
    with SessionLocal() as db:
        db.query(CalendarFeed).filter_by(user_id=user_id).delete()
        db.delete(db.get(Pregnancy, pregnancy_id))  # its tasks are deleted by the database (CASCADE)
        db.flush()
        for rule_id in rule_ids:
            db.delete(db.get(TaskRule, rule_id))
        db.delete(db.get(User, user_id))
        db.commit()


def feed_path(url: str) -> str:
    """The TestClient needs the path only: http://testserver/calendar/x.ics -> /calendar/x.ics"""
    return url[url.index("/calendar/"):]


def test_create_feed_gives_same_link_twice(user_with_tasks):
    first = client.post(f"/users/{user_with_tasks}/calendar-feed")
    second = client.post(f"/users/{user_with_tasks}/calendar-feed")

    assert first.status_code == 200
    assert first.json()["url"].endswith(".ics")
    assert first.json()["url"] == second.json()["url"]  # no new link while the old one works


def test_feed_shows_open_tasks_only(user_with_tasks):
    url = client.post(f"/users/{user_with_tasks}/calendar-feed").json()["url"]

    response = client.get(feed_path(url))

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/calendar")
    assert "SUMMARY:Open test task" in response.text
    assert "Done test task" not in response.text


def test_revoked_feed_gives_404_and_new_link_works(user_with_tasks):
    old_url = client.post(f"/users/{user_with_tasks}/calendar-feed").json()["url"]

    assert client.delete(f"/users/{user_with_tasks}/calendar-feed").status_code == 204
    assert client.get(feed_path(old_url)).status_code == 404

    new_url = client.post(f"/users/{user_with_tasks}/calendar-feed").json()["url"]
    assert new_url != old_url
    assert client.get(feed_path(new_url)).status_code == 200


def test_unknown_user_gives_404(make_account):
    headers = make_account().headers
    assert client.post(f"/users/{uuid.uuid4()}/calendar-feed", headers=headers).status_code == 404


def test_unknown_token_gives_404():
    assert client.get("/calendar/does-not-exist.ics").status_code == 404


def test_feed_does_not_show_hidden_tasks(user_with_tasks):
    url = client.post(f"/users/{user_with_tasks}/calendar-feed").json()["url"]
    with SessionLocal() as db:
        db.query(UserTask).filter_by(user_id=user_with_tasks).update({"hidden": True})
        db.commit()

    assert "BEGIN:VEVENT" not in client.get(feed_path(url)).text
