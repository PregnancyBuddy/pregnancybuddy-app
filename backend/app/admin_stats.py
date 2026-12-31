"""The numbers for the admin dashboard. Only counts, never a name or any other personal data.

Two layers, like app/tasks.py:
- last_mondays(): pure logic, no database (easy to test);
- admin_stats(): counts in the database.

Weeks and months are in UTC, like every date in the backend.
Only help from buddies is counted (PRACTICAL_HELP_TYPES), not the visits of midwives.
"""
from datetime import date, datetime, time, timedelta, timezone

from sqlalchemy import Date, cast, func
from sqlalchemy.orm import Session

from app.models import PRACTICAL_HELP_TYPES, BuddyProfile, HelpRequest, Pregnancy, User
from app.schemas.admin import AdminStats, HelpTypeCount, WeekCount

WEEKS = 8  # the line chart shows the last 8 weeks


def last_mondays(today: date, weeks: int = WEEKS) -> list[date]:
    """The Mondays of the last weeks, the oldest first; the last one is of this week.

    Example: today = Thursday 31/12/2026, weeks = 2 -> [21/12/2026, 28/12/2026].
    """
    this_monday = today - timedelta(days=today.weekday())
    return [this_monday - timedelta(weeks=back) for back in reversed(range(weeks))]


def _midnight(day: date) -> datetime:
    """The start of a day in UTC, to compare a date with a moment."""
    return datetime.combine(day, time.min, tzinfo=timezone.utc)


def admin_stats(db: Session, today: date | None = None) -> AdminStats:
    """Count everything for the dashboard."""
    today = today or datetime.now(timezone.utc).date()
    month_start = _midnight(today.replace(day=1))
    mondays = last_mondays(today)

    # Help requests of the last weeks, per week and kind of help, counted by the database.
    week_start = cast(func.date_trunc("week", func.timezone("UTC", HelpRequest.created_at)), Date)
    rows = (
        db.query(week_start, HelpRequest.type, func.count())
        .filter(
            HelpRequest.created_at >= _midnight(mondays[0]),
            HelpRequest.type.in_(PRACTICAL_HELP_TYPES),
        )
        .group_by(week_start, HelpRequest.type)
        .all()
    )
    per_week = dict.fromkeys(mondays, 0)
    per_type = dict.fromkeys(PRACTICAL_HELP_TYPES, 0)
    for monday, help_type, count in rows:
        if monday in per_week:
            per_week[monday] += count
            per_type[help_type] += count

    buddies = db.query(BuddyProfile).filter(
        BuddyProfile.helper_type == "buddy", BuddyProfile.recognized.is_(True)
    )
    return AdminStats(
        # A woman with two active pregnancies counts once.
        active_pregnant_users=db.query(func.count(func.distinct(Pregnancy.user_id)))
        .filter(Pregnancy.status == "active")
        .scalar(),
        new_pregnant_users_this_month=db.query(User)
        .filter(User.role == "pregnant", User.created_at >= month_start)
        .count(),
        recognized_buddies=buddies.count(),
        new_buddies_this_month=buddies.filter(BuddyProfile.recognized_at >= month_start).count(),
        requests_per_week=[
            WeekCount(week=monday.isocalendar().week, week_start=monday, count=count)
            for monday, count in per_week.items()
        ],
        requests_per_help_type=[
            HelpTypeCount(help_type=help_type, count=count) for help_type, count in per_type.items()
        ],
    )
