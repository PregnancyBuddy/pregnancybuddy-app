"""Delete old data (privacy, GDPR): a pregnancy is deleted about 12 months after the due date.

delete_after is set when the pregnancy is created (due date + 12 months, rounded up to the
first day of the next month). The database deletes the tasks, their reminders and the
follow links together with the pregnancy (ON DELETE CASCADE).
"""
from datetime import date

from sqlalchemy.orm import Session

from app.models import Pregnancy


def delete_expired_pregnancies(db: Session, today: date | None = None) -> int:
    """Delete every pregnancy with delete_after on or before today; return how many.

    Only flushes: the caller commits (the daily job).
    """
    today = today or date.today()
    deleted = (
        db.query(Pregnancy)
        .filter(Pregnancy.delete_after.is_not(None), Pregnancy.delete_after <= today)
        .delete(synchronize_session=False)
    )
    db.flush()
    return deleted
