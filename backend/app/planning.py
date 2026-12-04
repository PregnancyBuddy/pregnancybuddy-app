"""Planning engine: date calculations for a pregnancy.

Week convention: weeks are counted from the first day of the last period
(day 0 = start of week 0). The due date is day 280, the start of week 40.
"""
from datetime import date, timedelta

PREGNANCY_DAYS = 280


def due_date_from_last_period(last_period_date: date) -> date:
    """Due date = first day of the last period + 280 days (Naegele's rule)."""
    return last_period_date + timedelta(days=PREGNANCY_DAYS)


def last_period_from_due_date(due_date: date) -> date:
    """First day of the last period = due date - 280 days."""
    return due_date - timedelta(days=PREGNANCY_DAYS)


def days_pregnant(due_date: date, today: date) -> int:
    """Number of days since the first day of the last period."""
    days = (today - last_period_from_due_date(due_date)).days
    if days < 0:
        raise ValueError("today is before the start of the pregnancy")
    return days


def days_left(due_date: date, today: date) -> int:
    """Days until the due date (0 on or after the due date)."""
    return max((due_date - today).days, 0)


def progress(due_date: date, today: date) -> int:
    """Pregnancy progress in percent (0-100), for the progress circle in the app."""
    return min(round(days_pregnant(due_date, today) * 100 / PREGNANCY_DAYS), 100)


def pregnancy_week(due_date: date, today: date) -> int:
    """Number of completed weeks of pregnancy on a given day."""
    return days_pregnant(due_date, today) // 7


def trimester(week: int) -> int:
    """Trimester 1: weeks 0-13, trimester 2: weeks 14-27, trimester 3: week 28+."""
    if week < 14:
        return 1
    if week < 28:
        return 2
    return 3


def task_start(due_date: date, week_from: int) -> date:
    """First day of week_from."""
    return last_period_from_due_date(due_date) + timedelta(weeks=week_from)


def task_deadline(due_date: date, week_to: int) -> date:
    """Last day of week_to (the task must be done before week_to + 1 starts)."""
    return last_period_from_due_date(due_date) + timedelta(weeks=week_to + 1, days=-1)
