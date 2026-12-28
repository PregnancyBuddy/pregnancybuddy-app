"""Follow link endpoints: family and friends follow the pregnancy with a secret link.

POST   /pregnancies/{id}/follow-links  -> create a link (name + what they may see)
GET    /pregnancies/{id}/follow-links  -> the active links of the pregnancy
DELETE /follow-links/{id}              -> revoke a link (it stops working)
GET    /follow/{token}                 -> public view for the followers (no account, the token is the key)

For now the pregnancy id is in the URL (no login yet); later only the owner may manage her links.
"""
import secrets
import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import FollowLink, Pregnancy, UserTask
from app.planning import due_date_from_last_period, pregnancy_week, progress, trimester
from app.schemas.follow_links import (
    FollowLinkCreate,
    FollowLinkRead,
    FollowTask,
    FollowTimeline,
    FollowView,
)

router = APIRouter(tags=["follow links"])


# --- Helpers ----------------------------------------------------------------------


def _get_pregnancy(db: Session, pregnancy_id: uuid.UUID) -> Pregnancy:
    """Load the pregnancy or answer 404."""
    pregnancy = db.get(Pregnancy, pregnancy_id)
    if pregnancy is None:
        raise HTTPException(status_code=404, detail="Pregnancy not found")
    return pregnancy


def _to_read(request: Request, link: FollowLink) -> FollowLinkRead:
    """The link with its full secret URL (localhost now, Azure later)."""
    return FollowLinkRead(
        id=link.id,
        name=link.name,
        url=str(request.url_for("get_follow_view", token=link.token)),
        show_timeline=link.show_timeline,
        show_planning=link.show_planning,
        created_at=link.created_at,
    )


def _timeline(pregnancy: Pregnancy, today: date) -> FollowTimeline | None:
    """Week, trimester and progress of today; None if there are no dates or it has not started."""
    due_date = pregnancy.due_date
    if due_date is None and pregnancy.last_period_date is not None:
        due_date = due_date_from_last_period(pregnancy.last_period_date)
    if due_date is None:
        return None
    try:
        week = pregnancy_week(due_date, today)
    except ValueError:  # pregnancy has not started yet
        return None
    return FollowTimeline(week=week, trimester=trimester(week), progress=progress(due_date, today))


# --- Endpoints for the pregnant woman ---------------------------------------------


@router.post(
    "/pregnancies/{pregnancy_id}/follow-links",
    response_model=FollowLinkRead,
    status_code=status.HTTP_201_CREATED,
)
def create_follow_link(
    pregnancy_id: uuid.UUID, data: FollowLinkCreate, request: Request, db: Session = Depends(get_db)
) -> FollowLinkRead:
    """Create a new secret follow link. 404 if the pregnancy does not exist."""
    _get_pregnancy(db, pregnancy_id)
    link = FollowLink(
        pregnancy_id=pregnancy_id,
        # 32 random bytes -> about 43 URL-safe characters: impossible to guess.
        token=secrets.token_urlsafe(32),
        name=data.name,
        show_timeline=data.show_timeline,
        show_planning=data.show_planning,
    )
    db.add(link)
    db.commit()
    db.refresh(link)
    return _to_read(request, link)


@router.get("/pregnancies/{pregnancy_id}/follow-links", response_model=list[FollowLinkRead])
def list_follow_links(
    pregnancy_id: uuid.UUID, request: Request, db: Session = Depends(get_db)
) -> list[FollowLinkRead]:
    """Return the active (not revoked) links of the pregnancy, the oldest first. 404 if no pregnancy."""
    _get_pregnancy(db, pregnancy_id)
    links = (
        db.query(FollowLink)
        .filter(FollowLink.pregnancy_id == pregnancy_id, FollowLink.revoked_at.is_(None))
        .order_by(FollowLink.created_at)
        .all()
    )
    return [_to_read(request, link) for link in links]


@router.delete("/follow-links/{link_id}", status_code=204)
def revoke_follow_link(link_id: uuid.UUID, db: Session = Depends(get_db)) -> Response:
    """Revoke a link: the followers can no longer open it. 404 if unknown or already revoked."""
    link = db.get(FollowLink, link_id)
    if link is None or link.revoked_at is not None:
        raise HTTPException(status_code=404, detail="Follow link not found")
    link.revoked_at = datetime.now(timezone.utc)
    db.commit()
    return Response(status_code=204)


# --- Public endpoint for the followers --------------------------------------------


@router.get("/follow/{token}", response_model=FollowView, name="get_follow_view")
def get_follow_view(token: str, db: Session = Depends(get_db)) -> FollowView:
    """What family and friends see: only what the pregnant woman allowed.

    timeline = week, trimester and progress (no dates); tasks = open tasks (title + deadline).
    Never health data (no due date, no last period). 404 for an unknown or revoked token.
    """
    link = db.query(FollowLink).filter_by(token=token).first()
    if link is None or link.revoked_at is not None:
        raise HTTPException(status_code=404, detail="Follow link not found")

    view = FollowView(name=link.name)
    if link.show_timeline:
        view.timeline = _timeline(link.pregnancy, date.today())
    if link.show_planning:
        tasks = (
            db.query(UserTask)
            .options(joinedload(UserTask.task_rule))
            .filter(
                UserTask.pregnancy_id == link.pregnancy_id,
                UserTask.done.is_(False),
                UserTask.hidden.is_(False),  # "not for me"
            )
            .order_by(UserTask.deadline)
            .all()
        )
        view.tasks = [FollowTask(title=t.task_rule.title, deadline=t.deadline) for t in tasks]
    return view
