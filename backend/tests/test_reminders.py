"""Tests for the reminders: the pure rule (no database) and plan_reminders() (real database).

Run inside Docker:
    docker compose exec api pytest
"""
import uuid
from datetime import date, timedelta

import pytest

from app.database import SessionLocal
from app.models import Device, Notification, Pregnancy, TaskRule, User, UserTask
from app.reminders import plan_reminders, reminder_due

DEADLINE = date(2027, 6, 20)


# --- reminder_due (no database) --------------------------------------------------------


def test_no_reminder_8_days_before():
    assert reminder_due(DEADLINE, done=False, today=DEADLINE - timedelta(days=8)) is False


def test_first_reminder_7_days_before():
    assert reminder_due(DEADLINE, done=False, today=DEADLINE - timedelta(days=7)) is True


def test_reminder_every_day_until_the_deadline():
    for days_before in range(0, 8):
        assert reminder_due(DEADLINE, done=False, today=DEADLINE - timedelta(days=days_before)) is True


def test_no_reminder_after_the_deadline():
    assert reminder_due(DEADLINE, done=False, today=DEADLINE + timedelta(days=1)) is False


def test_no_reminder_when_done():
    assert reminder_due(DEADLINE, done=True, today=DEADLINE - timedelta(days=3)) is False


# --- plan_reminders (real database) ------------------------------------------------------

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


def add_user_with_task(db, deadline: date, done: bool = False, with_phone: bool = True) -> UserTask:
    """User (+ phone) + active pregnancy + one task with this deadline (not committed)."""
    user = User(
        id=uuid.uuid4(),
        email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
        password_hash="not-a-real-hash",
        role="pregnant",
        language="nl",
        status="active",
    )
    rule = TaskRule(id=uuid.uuid4(), title="Reminder test task", type="exam", week_from=18, week_to=22)
    db.add_all([user, rule])
    db.flush()
    pregnancy = Pregnancy(id=uuid.uuid4(), user_id=user.id, due_date=date(2027, 9, 1), status="active", born=False)
    db.add(pregnancy)
    if with_phone:
        db.add(Device(user_id=user.id, push_token=f"ExponentPushToken[{uuid.uuid4().hex}]", platform="ios"))
    db.flush()
    task = UserTask(user_id=user.id, pregnancy_id=pregnancy.id, task_rule_id=rule.id, deadline=deadline, done=done)
    db.add(task)
    db.flush()
    return task


def planned_task_ids(notifications) -> set:
    return {n.user_task_id for n in notifications}


def test_plan_creates_reminder_for_open_task(db):
    task = add_user_with_task(db, deadline=TODAY + timedelta(days=5))
    assert task.id in planned_task_ids(plan_reminders(db, TODAY))


def test_plan_skips_done_task_and_far_deadline(db):
    done = add_user_with_task(db, deadline=TODAY + timedelta(days=5), done=True)
    far = add_user_with_task(db, deadline=TODAY + timedelta(days=30))

    planned = planned_task_ids(plan_reminders(db, TODAY))

    assert done.id not in planned
    assert far.id not in planned


def test_plan_skips_user_without_phone(db):
    task = add_user_with_task(db, deadline=TODAY + timedelta(days=5), with_phone=False)
    assert task.id not in planned_task_ids(plan_reminders(db, TODAY))


def test_plan_twice_on_the_same_day_creates_nothing_new(db):
    task = add_user_with_task(db, deadline=TODAY + timedelta(days=5))
    plan_reminders(db, TODAY)

    assert task.id not in planned_task_ids(plan_reminders(db, TODAY))


def test_plan_again_the_next_day(db):
    task = add_user_with_task(db, deadline=TODAY + timedelta(days=5))
    plan_reminders(db, TODAY)

    assert task.id in planned_task_ids(plan_reminders(db, TODAY + timedelta(days=1)))
    count = db.query(Notification).filter_by(user_task_id=task.id).count()
    assert count == 2  # one reminder per day


# --- Hidden and postponed tasks ------------------------------------------------------------


def test_new_task_is_not_hidden_or_postponed(db):
    task = add_user_with_task(db, deadline=TODAY + timedelta(days=5))
    db.refresh(task)
    assert task.hidden is False
    assert task.snoozed_until is None


def test_plan_skips_hidden_task(db):
    task = add_user_with_task(db, deadline=TODAY + timedelta(days=5))
    task.hidden = True
    db.flush()
    assert task.id not in planned_task_ids(plan_reminders(db, TODAY))


def test_plan_waits_until_the_postponed_day(db):
    task = add_user_with_task(db, deadline=TODAY + timedelta(days=5))
    task.snoozed_until = TODAY + timedelta(days=3)
    db.flush()

    assert task.id not in planned_task_ids(plan_reminders(db, TODAY + timedelta(days=2)))
    assert task.id in planned_task_ids(plan_reminders(db, TODAY + timedelta(days=3)))


def test_new_reminder_is_unread(db):
    task = add_user_with_task(db, deadline=TODAY + timedelta(days=5))
    plan_reminders(db, TODAY)
    assert db.query(Notification).filter_by(user_task_id=task.id).one().read_at is None
