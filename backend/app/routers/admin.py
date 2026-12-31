"""Endpoints for the admin dashboard. Every endpoint here needs a login with the role admin.

GET /admin/buddies  -> the helpers with their vzw, e.g. those who still wait for recognition
GET /admin/stats    -> the numbers of the dashboard (only counts)

Recognising a helper is PATCH /buddies/{id}/recognize (app/routers/buddies.py).
Privacy: never show names, addresses or health data of pregnant women here.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.admin_stats import admin_stats
from app.database import get_db
from app.models import BuddyProfile, User
from app.schemas.admin import AdminBuddyRead, AdminStats
from app.security import get_current_user, require_role


def _check_admin(user: User = Depends(get_current_user)) -> None:
    """401 without login, 403 if the logged-in user is not an admin."""
    require_role(user, "admin")


# The check is on the router, so a new endpoint in this file can never forget it.
router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(_check_admin)])


@router.get("/buddies", response_model=list[AdminBuddyRead])
def list_all_buddies(recognized: bool | None = None, db: Session = Depends(get_db)) -> list[AdminBuddyRead]:
    """Return the helpers, who registered first comes first.

    recognized=false gives only the helpers who still wait for recognition.
    """
    query = (
        db.query(BuddyProfile)
        .join(BuddyProfile.user)
        .options(joinedload(BuddyProfile.user), joinedload(BuddyProfile.organisation))
    )
    if recognized is not None:
        query = query.filter(BuddyProfile.recognized.is_(recognized))
    return [
        AdminBuddyRead(
            id=profile.id,
            first_name=profile.first_name,
            helper_type=profile.helper_type,
            organisation=profile.organisation.name if profile.organisation else None,
            recognized=profile.recognized,
            registered_at=profile.user.created_at,
        )
        for profile in query.order_by(User.created_at, BuddyProfile.id)
    ]


@router.get("/stats", response_model=AdminStats)
def get_stats(db: Session = Depends(get_db)) -> AdminStats:
    """Return the numbers of the dashboard. Only counts, no personal data."""
    return admin_stats(db)
