"""Planning endpoints: pregnancy week and trimester (later: tasks, reminders)."""
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Pregnancy
from app.planning import (
    days_left,
    days_pregnant,
    due_date_from_last_period,
    pregnancy_week,
    progress,
    trimester,
)
from app.schemas.planning import PregnancyWeek

router = APIRouter(prefix="/pregnancies", tags=["planning"])


@router.get("/{pregnancy_id}/week", response_model=PregnancyWeek)
def get_pregnancy_week(pregnancy_id: uuid.UUID, db: Session = Depends(get_db)) -> PregnancyWeek:
    """Return the current pregnancy week, trimester and progress.

    Uses due_date, or calculates it from last_period_date.
    404 if the pregnancy does not exist, 422 if it has no dates or has not started yet.
    """
    pregnancy = db.get(Pregnancy, pregnancy_id)
    if pregnancy is None:
        raise HTTPException(status_code=404, detail="Pregnancy not found")

    due_date = pregnancy.due_date
    if due_date is None and pregnancy.last_period_date is not None:
        due_date = due_date_from_last_period(pregnancy.last_period_date)
    if due_date is None:
        raise HTTPException(
            status_code=422, detail="Pregnancy has no due date or last period date"
        )

    today = date.today()
    try:
        week = pregnancy_week(due_date, today)
    except ValueError:
        raise HTTPException(status_code=422, detail="Pregnancy has not started yet")

    return PregnancyWeek(
        pregnancy_id=pregnancy.id,
        due_date=due_date,
        week=week,
        trimester=trimester(week),
        days_pregnant=days_pregnant(due_date, today),
        days_left=days_left(due_date, today),
        progress=progress(due_date, today),
    )
