"""Privacy: how long we keep data, and deleting it (GDPR).

Retention periods (decided by the team, 17/12):
- pregnancy, tasks, reminders, follow links: 12 months after the due date (delete_after,
  rounded up to a month). The user account itself stays.
- basic health settings: together with the last pregnancy of the woman.
- appointments (help_requests): together with the pregnancy. Before they are deleted,
  they are added to help_request_stats (anonymous counts only), so reports stay possible.
- notifications: 30 days.
- free time slots that are over: deleted (they are of no use any more).
- account: deleted at once when the user asks for it (DELETE /auth/me).

Two layers, like app/tasks.py:
- is_expired(), month_of() and region_of(): pure logic, no database (easy to test);
- delete_expired_data() and delete_account(): find the data in the database and delete it.

The daily job (app/daily_job.py) calls delete_expired_data() every day. By hand:
    docker compose exec api python -m app.privacy
"""
from collections import Counter
from datetime import date, datetime, time, timedelta, timezone

from sqlalchemy import exists, func
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models import (
    AvailabilitySlot,
    BuddyProfile,
    CalendarFeed,
    HealthSettings,
    HelpRequest,
    HelpRequestStats,
    Notification,
    Pregnancy,
    TaskRule,
    User,
    WeekInfo,
)

NOTIFICATION_DAYS = 30  # notifications are kept 30 days


# --- Pure rules -------------------------------------------------------------------


def is_expired(delete_after: date | None, today: date) -> bool:
    """True if the data must be deleted today (on or after delete_after)."""
    return delete_after is not None and delete_after <= today


def month_of(moment: datetime) -> date:
    """The first day of the month of a moment, e.g. 2027-03-14 10:00 -> 2027-03-01."""
    return moment.date().replace(day=1)


def region_of(postal_code: str) -> str:
    """Only the first 2 digits of a postal code, e.g. "9400" -> "94" (anonymous enough)."""
    return postal_code[:2]


def _start_of(day: date) -> datetime:
    """Midnight (UTC) at the start of a day, to compare dates with times."""
    return datetime.combine(day, time.min, tzinfo=timezone.utc)


# --- Appointments: count, then delete ---------------------------------------------


def _count_and_delete_help_requests(db: Session, requests: list[HelpRequest]) -> int:
    """Add the appointments to the anonymous counts, then delete them. Returns how many."""
    if not requests:
        return 0

    # 1. Count per month, region, kind of help and status
    counts = Counter(
        (month_of(r.slot.starts_at), region_of(r.postal_code), r.type, r.status) for r in requests
    )

    # 2. Add the counts to help_request_stats (a new row, or + count on the existing one)
    for (month, region, help_type, status), number in counts.items():
        statement = insert(HelpRequestStats).values(
            month=month, region=region, help_type=help_type, status=status, count=number
        )
        statement = statement.on_conflict_do_update(
            constraint="uq_help_request_stats_group",
            set_={"count": HelpRequestStats.count + statement.excluded.count, "updated_at": func.now()},
        )
        db.execute(statement)

    # 3. Delete the appointments themselves
    ids = [r.id for r in requests]
    db.query(HelpRequest).filter(HelpRequest.id.in_(ids)).delete(synchronize_session=False)
    return len(ids)


# --- Daily clean-up ---------------------------------------------------------------


def delete_expired_data(db: Session, today: date | None = None) -> int:
    """Delete everything whose retention period is over, and return how many pregnancies were deleted.

    Also: the appointments of those pregnancies (counted first), notifications older than
    30 days and free time slots that are over. Only flushes: the caller commits.
    """
    today = today or date.today()

    # 1. Expired pregnancies, with their appointments (made before delete_after)
    expired = db.query(Pregnancy.id, Pregnancy.user_id, Pregnancy.delete_after).filter(
        Pregnancy.delete_after <= today
    ).all()
    for _, user_id, delete_after in expired:
        requests = (
            db.query(HelpRequest)
            .join(AvailabilitySlot, HelpRequest.slot_id == AvailabilitySlot.id)
            .filter(
                HelpRequest.pregnant_user_id == user_id,
                AvailabilitySlot.starts_at < _start_of(delete_after),
            )
            .all()
        )
        _count_and_delete_help_requests(db, requests)

    if expired:
        # The database also deletes their tasks, reminders and follow links (ON DELETE CASCADE).
        pregnancy_ids = [pregnancy_id for pregnancy_id, _, _ in expired]
        db.query(Pregnancy).filter(Pregnancy.id.in_(pregnancy_ids)).delete(synchronize_session=False)

        # Health settings of the women who have no pregnancy left
        user_ids = {user_id for _, user_id, _ in expired}
        has_pregnancy = exists().where(Pregnancy.user_id == HealthSettings.user_id)
        db.query(HealthSettings).filter(
            HealthSettings.user_id.in_(user_ids), ~has_pregnancy
        ).delete(synchronize_session=False)

    # 2. Notifications older than 30 days
    db.query(Notification).filter(
        Notification.send_on < today - timedelta(days=NOTIFICATION_DAYS)
    ).delete(synchronize_session=False)

    # 3. Free time slots that are over (a slot with an appointment stays until that is deleted)
    has_request = exists().where(HelpRequest.slot_id == AvailabilitySlot.id)
    db.query(AvailabilitySlot).filter(
        AvailabilitySlot.ends_at < _start_of(today), ~has_request
    ).delete(synchronize_session=False)

    db.flush()
    return len(expired)


# --- Delete an account ------------------------------------------------------------


def delete_account(db: Session, user: User) -> None:
    """Delete a user and all her personal data (right to be forgotten). Only flushes.

    Appointments are counted in help_request_stats first. Content she approved as a
    midwife (task rules, week info) stays, but without her name (approved_by = empty).
    """
    profile = db.query(BuddyProfile).filter_by(user_id=user.id).first()

    # 1. Her appointments: as a pregnant woman, and as a helper
    condition = HelpRequest.pregnant_user_id == user.id
    if profile is not None:
        condition = condition | (HelpRequest.buddy_id == profile.id)
    _count_and_delete_help_requests(db, db.query(HelpRequest).filter(condition).all())

    # 2. Pregnancies (with tasks, reminders, follow links) and the calendar link
    db.query(Pregnancy).filter_by(user_id=user.id).delete(synchronize_session=False)
    db.query(CalendarFeed).filter_by(user_id=user.id).delete(synchronize_session=False)

    # 3. Helper profile (with its time slots)
    if profile is not None:
        db.query(BuddyProfile).filter_by(id=profile.id).delete(synchronize_session=False)

    # 4. Keep approved content, without her name
    for model in (TaskRule, WeekInfo):
        db.query(model).filter_by(approved_by=user.id).update(
            {"approved_by": None}, synchronize_session=False
        )

    # 5. The user (the database also deletes her phones, notifications and health settings)
    db.query(User).filter_by(id=user.id).delete(synchronize_session=False)
    db.flush()


if __name__ == "__main__":
    from app.database import SessionLocal

    with SessionLocal() as session:
        count = delete_expired_data(session)
        session.commit()
    print(f"Deleted {count} expired pregnancies (and old notifications and time slots)")
