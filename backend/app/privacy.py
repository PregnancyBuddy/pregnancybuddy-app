"""Privacy: delete pregnancy data 12 months after the due date (GDPR).

Every pregnancy has a delete_after date (due date + 12 months, rounded up to a month).
On that day the data is deleted:
- the pregnancy itself;
- its tasks, reminders and follow links (deleted by the database, ON DELETE CASCADE);
- the basic health settings of the woman, unless she still has another pregnancy.
The user account itself stays.

Two layers, like app/tasks.py:
- is_expired(): pure logic, no database (easy to test);
- delete_expired_data(): finds the expired pregnancies and deletes them.

Run it once a day (later automatically on Azure):
    docker compose exec api python -m app.privacy
"""
from datetime import date

from sqlalchemy import exists
from sqlalchemy.orm import Session

from app.models import HealthSettings, Pregnancy


def is_expired(delete_after: date | None, today: date) -> bool:
    """True if the data must be deleted today (on or after delete_after)."""
    return delete_after is not None and delete_after <= today


def delete_expired_data(db: Session, today: date | None = None) -> int:
    """Delete every pregnancy whose delete_after has come, and return how many were deleted.

    Only flushes: the caller commits.
    """
    today = today or date.today()

    # 1. Find the expired pregnancies
    expired = db.query(Pregnancy.id, Pregnancy.user_id).filter(Pregnancy.delete_after <= today).all()
    if not expired:
        return 0
    pregnancy_ids = [pregnancy_id for pregnancy_id, _ in expired]
    user_ids = {user_id for _, user_id in expired}

    # 2. Delete them (the database also deletes their tasks, reminders and follow links)
    db.query(Pregnancy).filter(Pregnancy.id.in_(pregnancy_ids)).delete(synchronize_session=False)

    # 3. Delete the health settings of the women who have no pregnancy left
    has_pregnancy = exists().where(Pregnancy.user_id == HealthSettings.user_id)
    db.query(HealthSettings).filter(
        HealthSettings.user_id.in_(user_ids), ~has_pregnancy
    ).delete(synchronize_session=False)

    db.flush()
    return len(pregnancy_ids)


if __name__ == "__main__":
    from app.database import SessionLocal

    with SessionLocal() as session:
        count = delete_expired_data(session)
        session.commit()
    print(f"Deleted {count} expired pregnancies")
