"""The notifications of the logged-in user, for the bell in the app (screen V09).

GET  /me/notifications       -> the list, the newest first
POST /me/notifications/read  -> mark all of them as read (she opened the list)

The rows are made by the daily job (task reminders, app/reminders.py) and by
POST /help-requests (a new request for a helper). They are deleted after 30 days (app/privacy.py).
"""
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Query, Session

from app.database import get_db
from app.models import Notification, User
from app.schemas.notifications import NotificationRead
from app.security import get_current_user

router = APIRouter(tags=["notifications"])


# --- Helpers ----------------------------------------------------------------------


def _my_notifications(db: Session, user: User) -> Query:
    """Her notifications up to today. Also those not sent as a push, e.g. because she has no phone saved."""
    return db.query(Notification).filter(
        Notification.user_id == user.id, Notification.send_on <= date.today()
    )


# --- Endpoints --------------------------------------------------------------------


@router.get("/me/notifications", response_model=list[NotificationRead])
def list_notifications(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[NotificationRead]:
    """Return the notifications of the logged-in user, the newest first. 401 without login."""
    notifications = _my_notifications(db, user).order_by(
        Notification.send_on.desc(), Notification.created_at.desc(), Notification.id
    )
    return [
        NotificationRead(
            id=n.id,
            kind=n.kind,
            task_id=n.user_task_id,
            send_on=n.send_on,
            read=n.read_at is not None,
        )
        for n in notifications
    ]


@router.post("/me/notifications/read", status_code=status.HTTP_204_NO_CONTENT)
def mark_notifications_read(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> Response:
    """Mark all her notifications as read; the first time of reading is kept. 401 without login."""
    _my_notifications(db, user).filter(Notification.read_at.is_(None)).update(
        {"read_at": datetime.now(timezone.utc)}, synchronize_session=False
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
