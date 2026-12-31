"""Tests for the daily job (app/daily_job.py), real database.

The deletion itself is tested in tests/test_privacy.py (Hassan); here only that the job calls it.

Pushes are never really sent: the tests give a fake send function.
"""
import uuid
from datetime import date, timedelta

import httpx
import pytest

from app.daily_job import run_daily_job
from app.database import SessionLocal
from app.models import Device, FollowLink, Notification, Pregnancy, TaskRule, User, UserTask
from app.push import PushResult, text_for

TODAY = date(2027, 6, 15)


@pytest.fixture
def db():
    """A session whose changes are never committed: rollback removes everything again."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


class FakeSend:
    """Remembers every push instead of sending it; can mark tokens as removed apps."""

    def __init__(self, invalid=()):
        self.calls = []
        self.invalid = list(invalid)

    def __call__(self, tokens, title, body):
        self.calls.append((list(tokens), title, body))
        return PushResult(sent=len(tokens), invalid_tokens=[t for t in tokens if t in self.invalid])


def add_user(db, language="nl", phone=True) -> tuple[User, str | None]:
    """A saved user (+ one phone); returns the user and the phone's token."""
    user = User(
        id=uuid.uuid4(), email=f"test-{uuid.uuid4()}@pregnancybuddy.test", password_hash="x",
        role="pregnant", language=language, status="active",
    )
    db.add(user)
    db.flush()
    token = None
    if phone:
        token = f"ExponentPushToken[{uuid.uuid4().hex}]"
        db.add(Device(user_id=user.id, push_token=token, platform="android"))
        db.flush()
    return user, token


def add_pregnancy(db, user, delete_after=None, task_deadlines=()) -> Pregnancy:
    """A pregnancy with open tasks on these deadlines and one follow link."""
    pregnancy = Pregnancy(
        id=uuid.uuid4(), user_id=user.id, due_date=date(2027, 9, 1), status="active",
        born=False, delete_after=delete_after,
    )
    db.add(pregnancy)
    db.flush()
    for deadline in task_deadlines:
        rule = TaskRule(id=uuid.uuid4(), title="Secret medical task", type="exam", week_from=1, week_to=2)
        db.add(rule)
        db.flush()
        db.add(UserTask(user_id=user.id, pregnancy_id=pregnancy.id, task_rule_id=rule.id, deadline=deadline))
    db.add(FollowLink(pregnancy_id=pregnancy.id, token=uuid.uuid4().hex, name="mama"))
    db.flush()
    return pregnancy


def pushes_to(fake: FakeSend, token: str) -> list:
    return [call for call in fake.calls if token in call[0]]


# --- daily job ---------------------------------------------------------------------------


def test_one_generic_push_per_user_even_with_two_tasks(db):
    user, token = add_user(db)
    add_pregnancy(db, user, task_deadlines=[TODAY + timedelta(days=2), TODAY + timedelta(days=5)])
    fake = FakeSend()

    run_daily_job(db, TODAY, send=fake)

    calls = pushes_to(fake, token)
    assert len(calls) == 1  # one message, not one per task
    assert calls[0][1:] == text_for("task_reminder", "nl")
    assert "Secret medical task" not in calls[0][2]  # never the task title
    assert db.query(Notification).filter_by(user_id=user.id, sent_at=None).count() == 0


def test_second_run_on_the_same_day_sends_nothing_new(db):
    user, token = add_user(db)
    add_pregnancy(db, user, task_deadlines=[TODAY + timedelta(days=2)])
    run_daily_job(db, TODAY, send=FakeSend())
    fake = FakeSend()

    run_daily_job(db, TODAY, send=fake)

    assert pushes_to(fake, token) == []


def test_text_in_the_users_language(db):
    user, token = add_user(db, language="fr")
    add_pregnancy(db, user, task_deadlines=[TODAY + timedelta(days=2)])
    fake = FakeSend()

    run_daily_job(db, TODAY, send=fake)

    assert pushes_to(fake, token)[0][1:] == text_for("task_reminder", "fr")


def test_booking_request_is_sent_to_the_helper(db):
    helper, token = add_user(db)
    db.add(Notification(user_id=helper.id, kind="booking_request", send_on=TODAY))
    db.flush()
    fake = FakeSend()

    run_daily_job(db, TODAY, send=fake)

    assert pushes_to(fake, token)[0][1:] == text_for("booking_request", "nl")


def test_device_of_removed_app_is_deleted(db):
    user, token = add_user(db)
    add_pregnancy(db, user, task_deadlines=[TODAY + timedelta(days=2)])

    run_daily_job(db, TODAY, send=FakeSend(invalid=[token]))

    assert db.query(Device).filter_by(push_token=token).count() == 0


def test_job_also_deletes_expired_pregnancies(db):
    user, _ = add_user(db, phone=False)
    expired = add_pregnancy(db, user, delete_after=TODAY)
    expired_id = expired.id

    summary = run_daily_job(db, TODAY, send=FakeSend())
    db.expunge_all()  # forget the objects in memory: read again from the database

    assert summary["pregnancies_deleted"] >= 1
    assert db.get(Pregnancy, expired_id) is None


def test_expo_down_does_not_crash_the_job(db):
    user, token = add_user(db)
    add_pregnancy(db, user, task_deadlines=[TODAY + timedelta(days=2)])
    expired = add_pregnancy(db, user, delete_after=TODAY)
    expired_id = expired.id

    def broken_send(tokens, title, body):
        raise httpx.ConnectError("Expo not reachable")

    summary = run_daily_job(db, TODAY, send=broken_send)
    db.expunge_all()  # forget the objects in memory: read again from the database

    assert summary["push_errors"] >= 1
    assert db.query(Notification).filter_by(user_id=user.id, sent_at=None).count() == 1  # goes tomorrow
    assert db.get(Pregnancy, expired_id) is None  # old data is still deleted


# --- old unsent reminders ----------------------------------------------------------------


def unsent_reminder(db, days_until_deadline=2) -> tuple[UserTask, str]:
    """A task with a reminder of yesterday that was never sent; returns the task and the phone's token."""
    user, token = add_user(db)
    pregnancy = add_pregnancy(db, user, task_deadlines=[TODAY + timedelta(days=days_until_deadline)])
    task = db.query(UserTask).filter_by(pregnancy_id=pregnancy.id).one()
    db.add(Notification(
        user_id=user.id, user_task_id=task.id, kind="task_reminder", send_on=TODAY - timedelta(days=1)
    ))
    db.flush()
    return task, token


def test_old_reminder_of_an_open_task_is_still_sent(db):
    _, token = unsent_reminder(db)
    fake = FakeSend()

    run_daily_job(db, TODAY, send=fake)

    assert len(pushes_to(fake, token)) == 1


@pytest.mark.parametrize("change", [
    {"done": True},
    {"hidden": True},
    {"snoozed_until": TODAY + timedelta(days=1)},
    {"deadline": TODAY + timedelta(days=30)},  # she chose another date
    {"deadline": TODAY - timedelta(days=1)},  # nothing is sent after the deadline
])
def test_old_reminder_is_dropped_when_not_needed_anymore(db, change):
    task, token = unsent_reminder(db)
    for field, value in change.items():
        setattr(task, field, value)
    db.flush()
    fake = FakeSend()

    summary = run_daily_job(db, TODAY, send=fake)

    assert pushes_to(fake, token) == []
    assert summary["reminders_dropped"] >= 1
    assert db.query(Notification).filter_by(user_task_id=task.id).count() == 0


def test_old_reminder_is_dropped_when_the_pregnancy_is_closed(db):
    task, token = unsent_reminder(db)
    task.pregnancy.status = "closed"
    db.flush()
    fake = FakeSend()

    run_daily_job(db, TODAY, send=fake)

    assert pushes_to(fake, token) == []


def test_sent_reminders_are_kept(db):
    task, _ = unsent_reminder(db)
    run_daily_job(db, TODAY, send=FakeSend())
    task.done = True
    db.flush()

    run_daily_job(db, TODAY, send=FakeSend())

    assert db.query(Notification).filter_by(user_task_id=task.id).count() == 2  # yesterday's and today's
