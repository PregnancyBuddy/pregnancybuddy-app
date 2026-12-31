"""Tests for the follow link endpoints (real database): family and friends follow the pregnancy.

Run inside Docker:
    docker compose exec api pytest
"""
import uuid
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import FollowLink, Pregnancy, TaskRule, User, UserTask
from app.security import create_access_token

client = TestClient(app)


def log_in(user: User) -> None:
    """Send the login token of this user with every request of this test (reset after the test)."""
    client.headers["Authorization"] = f"Bearer {create_access_token(user)}"


@pytest.fixture
def pregnancy_id():
    """User + pregnancy (week 14) + 2 tasks (one open, one done), logged in; everything deleted after the test."""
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
            due_date=date.today() + timedelta(days=179),  # day 101 = week 14
            last_period_date=date.today() - timedelta(days=101),
            status="active",
            born=False,
        )
        open_rule = TaskRule(id=uuid.uuid4(), title="Open follow task", type="exam", week_from=18, week_to=22)
        done_rule = TaskRule(id=uuid.uuid4(), title="Done follow task", type="exam", week_from=18, week_to=22)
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

    yield ids[1]

    client.headers.pop("Authorization", None)
    user_id, preg_id, *rule_ids = ids
    with SessionLocal() as db:
        # Its tasks and follow links are deleted by the database (ON DELETE CASCADE).
        db.delete(db.get(Pregnancy, preg_id))
        db.flush()
        for rule_id in rule_ids:
            db.delete(db.get(TaskRule, rule_id))
        db.delete(db.get(User, user_id))
        db.commit()


def create_link(pregnancy_id, **body) -> dict:
    """POST a follow link (name "mama" unless given) and return the JSON."""
    response = client.post(f"/pregnancies/{pregnancy_id}/follow-links", json={"name": "mama", **body})
    assert response.status_code == 201
    return response.json()


def follow_path(url: str) -> str:
    """The TestClient needs the path only: http://testserver/follow/abc -> /follow/abc"""
    return url[url.index("/follow/"):]


# --- Manage links (the pregnant woman) ---------------------------------------------


def test_create_link_gives_secret_url(pregnancy_id):
    link = create_link(pregnancy_id)

    with SessionLocal() as db:
        token = db.get(FollowLink, uuid.UUID(link["id"])).token
    assert link["url"].endswith(f"/follow/{token}")
    assert len(token) >= 40  # long and random: impossible to guess
    assert link["name"] == "mama"
    assert link["show_timeline"] is True  # default: week and progress only
    assert link["show_planning"] is False


def test_unknown_pregnancy_gives_404(make_account):
    unknown, headers = uuid.uuid4(), make_account().headers
    response = client.post(f"/pregnancies/{unknown}/follow-links", json={"name": "mama"}, headers=headers)
    assert response.status_code == 404
    assert client.get(f"/pregnancies/{unknown}/follow-links", headers=headers).status_code == 404


def test_empty_name_is_refused(pregnancy_id):
    response = client.post(f"/pregnancies/{pregnancy_id}/follow-links", json={"name": ""})
    assert response.status_code == 422


def test_list_shows_only_active_links(pregnancy_id):
    kept = create_link(pregnancy_id, name="mama")
    revoked = create_link(pregnancy_id, name="papa")
    client.delete(f"/follow-links/{revoked['id']}")

    links = client.get(f"/pregnancies/{pregnancy_id}/follow-links").json()

    assert [link["id"] for link in links] == [kept["id"]]


def test_revoked_link_stops_working(pregnancy_id):
    link = create_link(pregnancy_id)
    assert client.get(follow_path(link["url"])).status_code == 200

    assert client.delete(f"/follow-links/{link['id']}").status_code == 204
    assert client.get(follow_path(link["url"])).status_code == 404
    assert client.delete(f"/follow-links/{link['id']}").status_code == 404  # already revoked


def test_unknown_token_gives_404():
    assert client.get("/follow/not-a-real-token").status_code == 404


# --- Public view (family and friends) ----------------------------------------------


def test_view_with_timeline_only(pregnancy_id):
    link = create_link(pregnancy_id, show_timeline=True, show_planning=False)

    view = client.get(follow_path(link["url"])).json()

    assert view["name"] == "mama"
    assert view["timeline"] == {"week": 14, "trimester": 2, "progress": 36}
    assert view["tasks"] is None


def test_view_with_planning_only_shows_open_tasks(pregnancy_id):
    link = create_link(pregnancy_id, show_timeline=False, show_planning=True)

    view = client.get(follow_path(link["url"])).json()

    assert view["timeline"] is None
    assert [task["title"] for task in view["tasks"]] == ["Open follow task"]  # not the done one


def test_view_never_shows_health_dates(pregnancy_id):
    link = create_link(pregnancy_id, show_timeline=True, show_planning=True)

    text = client.get(follow_path(link["url"])).text

    assert "due_date" not in text
    assert "last_period" not in text
    assert (date.today() + timedelta(days=179)).isoformat() not in text  # the due date itself


def test_view_does_not_show_hidden_tasks(pregnancy_id):
    link = create_link(pregnancy_id, show_timeline=False, show_planning=True)
    with SessionLocal() as db:
        db.query(UserTask).filter_by(pregnancy_id=pregnancy_id).update({"hidden": True})
        db.commit()

    assert client.get(follow_path(link["url"])).json()["tasks"] == []
