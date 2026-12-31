"""Tests for the notifications of the logged-in user (the bell, screen V09).

Real database: run inside Docker. make_account deletes the users and all their data again.
"""
import uuid
from datetime import date, datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import Notification, TaskRule, UserTask

client = TestClient(app)

PATH = "/me/notifications"
TODAY = date.today()


def add_notification(user_id: uuid.UUID, days_ago: int = 0, kind: str = "booking_request", **fields) -> str:
    """Save a notification for this user; returns its id."""
    with SessionLocal() as db:
        notification = Notification(
            user_id=user_id, kind=kind, send_on=TODAY - timedelta(days=days_ago), **fields
        )
        db.add(notification)
        db.commit()
        return str(notification.id)


# --- List -------------------------------------------------------------------------


def test_login_is_needed():
    assert client.get(PATH).status_code == 401


def test_newest_first_and_only_until_today(make_account):
    account = make_account()
    old = add_notification(account.id, days_ago=3)
    new = add_notification(account.id)
    add_notification(account.id, days_ago=-1)  # planned for tomorrow: not in the list yet

    answer = client.get(PATH, headers=account.headers)
    assert answer.status_code == 200
    assert answer.json() == [
        {"id": new, "kind": "booking_request", "task_id": None, "send_on": TODAY.isoformat(), "read": False},
        {
            "id": old, "kind": "booking_request", "task_id": None,
            "send_on": (TODAY - timedelta(days=3)).isoformat(), "read": False,
        },
    ]


def test_only_my_own_notifications(make_account):
    mine, other = make_account(), make_account()
    add_notification(other.id)
    assert client.get(PATH, headers=mine.headers).json() == []


def test_reminder_gives_the_task_but_not_its_title(make_account):
    account = make_account()
    due_date = (TODAY + timedelta(days=179)).isoformat()
    pregnancy = client.post("/pregnancies", json={"due_date": due_date}, headers=account.headers).json()
    with SessionLocal() as db:
        rule = TaskRule(title="Secret medical task", type="exam", week_from=30, week_to=32)
        db.add(rule)
        db.flush()
        task = UserTask(
            user_id=account.id, pregnancy_id=uuid.UUID(pregnancy["id"]), task_rule_id=rule.id, deadline=TODAY
        )
        db.add(task)
        db.commit()
        rule_id, task_id = rule.id, task.id
    try:
        add_notification(account.id, kind="task_reminder", user_task_id=task_id)
        answer = client.get(PATH, headers=account.headers)
        assert [(n["kind"], n["task_id"]) for n in answer.json()] == [("task_reminder", str(task_id))]
        assert "Secret" not in answer.text
    finally:
        with SessionLocal() as db:
            db.query(UserTask).filter_by(task_rule_id=rule_id).delete()  # also deletes the notification
            db.query(TaskRule).filter_by(id=rule_id).delete()
            db.commit()


# --- Mark as read -----------------------------------------------------------------


def read_at(notification_id: str) -> datetime | None:
    with SessionLocal() as db:
        return db.get(Notification, uuid.UUID(notification_id)).read_at


def test_mark_as_read_needs_login():
    assert client.post(f"{PATH}/read").status_code == 401


def test_all_my_notifications_become_read(make_account):
    account = make_account()
    add_notification(account.id)
    add_notification(account.id, days_ago=2)

    assert client.post(f"{PATH}/read", headers=account.headers).status_code == 204
    assert [n["read"] for n in client.get(PATH, headers=account.headers).json()] == [True, True]

    add_notification(account.id)  # a new one after reading is unread again
    assert [n["read"] for n in client.get(PATH, headers=account.headers).json()] == [False, True, True]


def test_other_users_future_and_already_read_ones_do_not_change(make_account):
    mine, other = make_account(), make_account()
    first_read = datetime(2026, 12, 1, 8, 0, tzinfo=timezone.utc)
    already_read = add_notification(mine.id, read_at=first_read)
    tomorrow = add_notification(mine.id, days_ago=-1)
    of_other = add_notification(other.id)

    client.post(f"{PATH}/read", headers=mine.headers)

    assert read_at(already_read) == first_read
    assert read_at(tomorrow) is None
    assert read_at(of_other) is None
