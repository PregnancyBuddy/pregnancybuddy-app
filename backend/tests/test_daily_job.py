"""Tests for the daily job (app/daily_job.py) and the cleanup (app/cleanup.py), real database.

Pushes are never really sent: the tests give a fake send function.
"""
import uuid
from datetime import date, timedelta

import pytest

from app.cleanup import delete_expired_pregnancies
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


# --- cleanup -----------------------------------------------------------------------------


def test_expired_pregnancy_is_deleted_with_its_tasks_and_links(db):
    user, _ = add_user(db, phone=False)
    expired = add_pregnancy(db, user, delete_after=TODAY, task_deadlines=[TODAY])
    expired_id = expired.id

    delete_expired_pregnancies(db, TODAY)
    db.expunge_all()  # forget the objects in memory: read again from the database

    assert db.get(Pregnancy, expired_id) is None
    assert db.query(UserTask).filter_by(pregnancy_id=expired_id).count() == 0  # ON DELETE CASCADE
    assert db.query(FollowLink).filter_by(pregnancy_id=expired_id).count() == 0


def test_pregnancy_not_expired_yet_is_kept(db):
    user, _ = add_user(db, phone=False)
    kept = add_pregnancy(db, user, delete_after=TODAY + timedelta(days=1))
    no_date = add_pregnancy(db, user, delete_after=None)

    delete_expired_pregnancies(db, TODAY)
    db.expunge_all()  # forget the objects in memory: read again from the database

    assert db.get(Pregnancy, kept.id) is not None
    assert db.get(Pregnancy, no_date.id) is not None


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
