import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Pregnancy
from app.planning import due_date_from_last_period, pregnancy_week, trimester

router = APIRouter(prefix="/pregnancies", tags=["planning"])


@router.get("/{pregnancy_id}/week")
def get_pregnancy_week(pregnancy_id: uuid.UUID, db: Session = Depends(get_db)):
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

    try:
        week = pregnancy_week(due_date, date.today())
    except ValueError:
        raise HTTPException(status_code=422, detail="Pregnancy has not started yet")

    return {
        "pregnancy_id": pregnancy.id,
        "due_date": due_date,
        "week": week,
        "trimester": trimester(week),
    }
