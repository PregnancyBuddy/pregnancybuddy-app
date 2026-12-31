"""Calendar feed endpoints: create or revoke the secret iCal link, and serve the .ics file.

Creating and revoking the link needs a login, and user_id must be the logged-in user
(404 for someone else). GET /calendar/{token}.ics stays public: the secret token is the key.
"""
import secrets
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session, joinedload

from app.calendar_feed import build_ics
from app.database import get_db
from app.models import CalendarFeed, User, UserTask
from app.schemas.calendar import CalendarFeedRead
from app.security import get_current_user

router = APIRouter(tags=["calendar"])


def _active_feed(db: Session, user_id: uuid.UUID) -> CalendarFeed | None:
    """The user's link that is not revoked, if there is one."""
    return (
        db.query(CalendarFeed)
        .filter(CalendarFeed.user_id == user_id, CalendarFeed.revoked_at.is_(None))
        .first()
    )


def _check_own(user_id: uuid.UUID, user: User) -> None:
    """404 if the user_id in the URL is not the logged-in user (we do not tell who exists)."""
    if user_id != user.id:
        raise HTTPException(status_code=404, detail="User not found")


def _feed_url(request: Request, token: str) -> str:
    """Full URL of the feed, with the address the API is running on (localhost now, Azure later)."""
    return str(request.url_for("get_calendar_feed", token=token))


@router.post("/users/{user_id}/calendar-feed", response_model=CalendarFeedRead)
def create_calendar_feed(
    user_id: uuid.UUID,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CalendarFeedRead:
    """Return the user's secret calendar link; creates one if she has none yet.

    401 without login, 404 if user_id is not the logged-in user.
    """
    _check_own(user_id, user)

    feed = _active_feed(db, user_id)
    if feed is None:
        # 32 random bytes -> about 43 URL-safe characters: impossible to guess.
        feed = CalendarFeed(user_id=user_id, token=secrets.token_urlsafe(32))
        db.add(feed)
        db.commit()
    return CalendarFeedRead(url=_feed_url(request, feed.token))


@router.delete("/users/{user_id}/calendar-feed", status_code=204)
def revoke_calendar_feed(
    user_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Revoke the link (e.g. when it was shared by mistake); the calendar stops updating.

    A new POST then creates a new link. 401 without login, 404 if user_id is not the
    logged-in user or if she has no active link.
    """
    _check_own(user_id, user)
    feed = _active_feed(db, user_id)
    if feed is None:
        raise HTTPException(status_code=404, detail="No active calendar feed")
    feed.revoked_at = datetime.now(timezone.utc)
    db.commit()
    return Response(status_code=204)


@router.get("/calendar/{token}.ics", name="get_calendar_feed")
def get_calendar_feed(token: str, db: Session = Depends(get_db)) -> Response:
    """The .ics file the calendar app downloads. Only open tasks, one event per deadline.

    No login: the secret token is the key. 404 for an unknown or revoked token.
    """
    feed = db.query(CalendarFeed).filter_by(token=token).first()
    if feed is None or feed.revoked_at is not None:
        raise HTTPException(status_code=404, detail="Calendar feed not found")

    tasks = (
        db.query(UserTask)
        .options(joinedload(UserTask.task_rule))
        .filter(
            UserTask.user_id == feed.user_id,
            UserTask.done.is_(False),
            UserTask.hidden.is_(False),  # "not for me"
        )
        .order_by(UserTask.deadline)
        .all()
    )
    ics = build_ics([(str(t.id), t.task_rule.title, t.deadline) for t in tasks])
    return Response(content=ics, media_type="text/calendar; charset=utf-8")
