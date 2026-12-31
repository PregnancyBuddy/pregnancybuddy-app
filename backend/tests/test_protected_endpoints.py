"""Task 21: the endpoints that used to work without login.

For every endpoint: her own data works, 401 without a token, 404 (not 403) for the data
of another user, so nobody can find out which ids exist. Real database: run inside Docker.
The public links (GET /follow/{token}, GET /calendar/{token}.ics) stay without login.
"""
import uuid
from dataclasses import dataclass
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import TaskRule, UserTask

client = TestClient(app)

NO_ID = "00000000-0000-0000-0000-000000000000"
# Every protected endpoint, with a body that would be valid.
PROTECTED = [
    ("get", f"/pregnancies/{NO_ID}/tasks", None),
    ("patch", f"/tasks/{NO_ID}", {"done": True}),
    ("get", f"/pregnancies/{NO_ID}/week", None),
    ("get", f"/pregnancies/{NO_ID}/week-info", None),
    ("post", f"/pregnancies/{NO_ID}/follow-links", {"name": "mama"}),
    ("get", f"/pregnancies/{NO_ID}/follow-links", None),
    ("delete", f"/follow-links/{NO_ID}", None),
    ("post", f"/users/{NO_ID}/calendar-feed", None),
    ("delete", f"/users/{NO_ID}/calendar-feed", None),
    ("post", "/devices", {"push_token": "ExponentPushToken[test]", "platform": "android"}),
]


def call(method: str, path: str, body=None, headers=None):
    if body is None:
        return client.request(method, path, headers=headers)
    return client.request(method, path, json=body, headers=headers)


@pytest.mark.parametrize("method, path, body", PROTECTED)
def test_without_login_gives_401(method, path, body):
    assert call(method, path, body).status_code == 401


@dataclass
class Owner:
    """A logged-in pregnant woman with a pregnancy (week 14) and one task."""

    id: uuid.UUID
    headers: dict
    pregnancy_id: str
    task_id: str


@pytest.fixture
def owner(make_account):
    account = make_account("pregnant")
    due_date = (date.today() + timedelta(days=179)).isoformat()  # today = week 14
    response = client.post("/pregnancies", json={"due_date": due_date}, headers=account.headers)
    assert response.status_code == 201
    pregnancy_id = response.json()["id"]

    with SessionLocal() as db:
        rule = TaskRule(title=f"Protect test {uuid.uuid4()}", type="exam", week_from=30, week_to=32)
        db.add(rule)
        db.flush()
        task = UserTask(
            user_id=account.id,
            pregnancy_id=uuid.UUID(pregnancy_id),
            task_rule_id=rule.id,
            deadline=date.today() + timedelta(days=100),
        )
        db.add(task)
        db.commit()
        rule_id, task_id = rule.id, task.id

    yield Owner(account.id, account.headers, pregnancy_id, str(task_id))

    # The rule is ours: delete its task first, then the rule (the account is deleted by make_account).
    with SessionLocal() as db:
        db.query(UserTask).filter_by(task_rule_id=rule_id).delete()
        db.query(TaskRule).filter_by(id=rule_id).delete()
        db.commit()


@pytest.fixture
def stranger(make_account):
    """Another logged-in pregnant woman: she may not see or change the owner's data."""
    return make_account("pregnant").headers


# --- Tasks ------------------------------------------------------------------------


def test_tasks_own_works_and_stranger_gets_404(owner, stranger):
    path = f"/pregnancies/{owner.pregnancy_id}/tasks"
    assert owner.task_id in [t["id"] for t in client.get(path, headers=owner.headers).json()]
    assert client.get(path, headers=stranger).status_code == 404


def test_tick_task_own_works_and_stranger_gets_404(owner, stranger):
    path = f"/tasks/{owner.task_id}"
    assert client.patch(path, json={"done": True}, headers=stranger).status_code == 404
    response = client.patch(path, json={"done": True}, headers=owner.headers)
    assert response.status_code == 200
    assert response.json()["done"] is True


# --- Planning ---------------------------------------------------------------------


def test_week_own_works_and_stranger_gets_404(owner, stranger):
    path = f"/pregnancies/{owner.pregnancy_id}/week"
    response = client.get(path, headers=owner.headers)
    assert response.status_code == 200
    assert response.json()["week"] == 14
    assert client.get(path, headers=stranger).status_code == 404


def test_week_info_stranger_gets_404(owner, stranger):
    # Her own week info is tested in test_api.py (it needs a week_info row).
    response = client.get(f"/pregnancies/{owner.pregnancy_id}/week-info", headers=stranger)
    assert response.status_code == 404
    assert response.json()["detail"] == "Pregnancy not found"


# --- Follow links -----------------------------------------------------------------


def test_follow_links_own_works_and_stranger_gets_404(owner, stranger):
    path = f"/pregnancies/{owner.pregnancy_id}/follow-links"
    created = client.post(path, json={"name": "mama"}, headers=owner.headers)
    assert created.status_code == 201
    assert [link["id"] for link in client.get(path, headers=owner.headers).json()] == [created.json()["id"]]

    assert client.post(path, json={"name": "spion"}, headers=stranger).status_code == 404
    assert client.get(path, headers=stranger).status_code == 404


def test_revoke_follow_link_only_by_the_owner(owner, stranger):
    link = client.post(
        f"/pregnancies/{owner.pregnancy_id}/follow-links", json={"name": "mama"}, headers=owner.headers
    ).json()
    public_path = link["url"][link["url"].index("/follow/"):]

    assert client.delete(f"/follow-links/{link['id']}", headers=stranger).status_code == 404
    assert client.get(public_path).status_code == 200  # still works, and without login

    assert client.delete(f"/follow-links/{link['id']}", headers=owner.headers).status_code == 204
    assert client.get(public_path).status_code == 404


# --- Calendar feed ----------------------------------------------------------------


def test_calendar_feed_own_works_and_stranger_gets_404(owner, stranger):
    path = f"/users/{owner.id}/calendar-feed"
    assert client.post(path, headers=stranger).status_code == 404
    assert client.delete(path, headers=stranger).status_code == 404

    url = client.post(path, headers=owner.headers).json()["url"]
    feed_path = url[url.index("/calendar/"):]
    assert client.get(feed_path).status_code == 200  # the .ics link works without login

    assert client.delete(path, headers=owner.headers).status_code == 204
    assert client.get(feed_path).status_code == 404


# --- Devices ----------------------------------------------------------------------


def test_device_is_saved_for_the_logged_in_user(owner):
    body = {"push_token": f"ExponentPushToken[{uuid.uuid4().hex}]", "platform": "ios"}
    response = client.post("/devices", json=body, headers=owner.headers)
    assert response.status_code == 200
    assert response.json()["user_id"] == str(owner.id)
