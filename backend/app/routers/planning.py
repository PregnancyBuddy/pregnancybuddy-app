"""Planning endpoints: pregnancy week and week info.

Login needed: only the owner of the pregnancy (404 for someone else's).
"""
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Pregnancy, User, WeekInfo
from app.planning import (
    days_left,
    days_pregnant,
    due_date_from_last_period,
    pregnancy_week,
    progress,
    trimester,
)
from app.schemas.planning import PregnancyWeek, PregnancyWeekInfo
from app.security import get_current_user

router = APIRouter(prefix="/pregnancies", tags=["planning"])


# --- Helpers shared by the endpoints below -------------------------------------


def _get_pregnancy(db: Session, pregnancy_id: uuid.UUID, user: User) -> Pregnancy:
    """Load the pregnancy of the logged-in user, or answer 404 (also when it is not hers)."""
    pregnancy = db.get(Pregnancy, pregnancy_id)
    if pregnancy is None or pregnancy.user_id != user.id:
        raise HTTPException(status_code=404, detail="Pregnancy not found")
    return pregnancy


def _get_due_date(pregnancy: Pregnancy) -> date:
    """Return the due date, calculated from the last period if needed. 422 if both are missing."""
    due_date = pregnancy.due_date
    if due_date is None and pregnancy.last_period_date is not None:
        due_date = due_date_from_last_period(pregnancy.last_period_date)
    if due_date is None:
        raise HTTPException(
            status_code=422, detail="Pregnancy has no due date or last period date"
        )
    return due_date


def _get_week(due_date: date, today: date) -> int:
    """Return the current pregnancy week. 422 if the pregnancy has not started yet."""
    try:
        return pregnancy_week(due_date, today)
    except ValueError:
        raise HTTPException(status_code=422, detail="Pregnancy has not started yet")


@router.get("/{pregnancy_id}/week", response_model=PregnancyWeek)
def get_pregnancy_week(
    pregnancy_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PregnancyWeek:
    """Return the current pregnancy week, trimester and progress.

    Uses due_date, or calculates it from last_period_date.
    401 without login, 404 if the pregnancy does not exist or is not hers,
    422 if it has no dates or has not started yet.
    """
    pregnancy = _get_pregnancy(db, pregnancy_id, user)
    due_date = _get_due_date(pregnancy)
    today = date.today()
    week = _get_week(due_date, today)

    return PregnancyWeek(
        pregnancy_id=pregnancy.id,
        due_date=due_date,
        week=week,
        trimester=trimester(week),
        days_pregnant=days_pregnant(due_date, today),
        days_left=days_left(due_date, today),
        progress=progress(due_date, today),
    )


@router.get("/{pregnancy_id}/week-info", response_model=PregnancyWeekInfo)
def get_pregnancy_week_info(
    pregnancy_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PregnancyWeekInfo:
    """Return the info for the current week (baby size, baby text, body text).

    The texts are in the language of the user (nl or fr). If there is no text
    in that language yet, we fall back to Dutch, because nl is written first.
    401 without login. 404 if the pregnancy does not exist or is not hers,
    or if there is no info for this week yet.
    """
    pregnancy = _get_pregnancy(db, pregnancy_id, user)
    week = _get_week(_get_due_date(pregnancy), date.today())

    # Language of the logged-in user (she owns the pregnancy); "nl" if unknown.
    language = user.language or "nl"

    # Try the user's language first, then Dutch as fallback.
    info = None
    for lang in dict.fromkeys([language, "nl"]):  # dict.fromkeys removes the duplicate if language is nl
        info = db.query(WeekInfo).filter_by(week=week, language=lang).first()
        if info is not None:
            break
    if info is None:
        raise HTTPException(status_code=404, detail=f"No week info for week {week} yet")

    return PregnancyWeekInfo(
        pregnancy_id=pregnancy.id,
        week=week,
        language=info.language,
        fruit=info.fruit,
        length_cm=info.length_cm,
        weight_g=info.weight_g,
        baby_text=info.baby_text,
        body_text=info.body_text,
        source=info.source,
    )
