"""Reminders for open tasks: which reminders must be sent today.

Rule (decided by Ismael, 14/12): the first reminder comes 7 days before the deadline.
If the task is still not done, a new reminder comes every day until the deadline.
Once the task is done, the reminders stop. Nothing is sent after the deadline.
A hidden task ("not for me") gets no reminders; a postponed task ("later") gets none before snoozed_until.

Two layers, like app/tasks.py:
- reminder_due(): pure logic, no database (easy to test);
- plan_reminders(): finds today's reminders in the database and saves them as notifications.
Sending them to the phones with Expo Push comes later, when the frontend is ready.
"""
from datetime import date, timedelta

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models import Device, Notification, Pregnancy, UserTask

REMINDER_DAYS_BEFORE = 7  # first reminder: 7 days before the deadline


def reminder_due(deadline: date, done: bool, today: date) -> bool:
    """True if a task with this deadline needs a reminder today.

    Example with deadline Sunday 21/06: reminders from Sunday 14/06 up to and including 21/06.
    """
    if done:
        return False
    return deadline - timedelta(days=REMINDER_DAYS_BEFORE) <= today <= deadline


def plan_reminders(db: Session, today: date | None = None) -> list[Notification]:
    """Create today's reminders (one per open task) and return the new ones.

    Only for active pregnancies of users with at least one phone (device),
    and never twice on the same day for the same task (safe to run more than once).
    Only flushes: the caller commits.
    """
    today = today or date.today()

    tasks = (
        db.query(UserTask)
        .join(Pregnancy, UserTask.pregnancy_id == Pregnancy.id)
        .filter(
            UserTask.done.is_(False),
            UserTask.hidden.is_(False),
            or_(UserTask.snoozed_until.is_(None), UserTask.snoozed_until <= today),
            UserTask.deadline >= today,
            UserTask.deadline <= today + timedelta(days=REMINDER_DAYS_BEFORE),
            Pregnancy.status == "active",
            # Only users who can get a push (at least one phone registered).
            db.query(Device).filter(Device.user_id == UserTask.user_id).exists(),
        )
        .all()
    )
    already_planned = {
        task_id
        for (task_id,) in db.query(Notification.user_task_id).filter(
            Notification.kind == "task_reminder", Notification.send_on == today
        )
    }

    new_notifications = [
        Notification(user_id=task.user_id, user_task_id=task.id, kind="task_reminder", send_on=today)
        for task in tasks
        if task.id not in already_planned and reminder_due(task.deadline, task.done, today)
    ]
    db.add_all(new_notifications)
    db.flush()
    return new_notifications
