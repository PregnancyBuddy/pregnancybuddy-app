"""Pregnancy endpoints: create a pregnancy and read it back.

POST /pregnancies       -> the first step in the app (due date or last period)
GET  /pregnancies/{id}  -> the pregnancy, e.g. for the profile screen
"""
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Pregnancy, User
from app.planning import due_date_from_last_period
from app.schemas.pregnancies import PregnancyCreate, PregnancyRead
from app.tasks import generate_user_tasks

router = APIRouter(prefix="/pregnancies", tags=["pregnancies"])


# --- Helpers ----------------------------------------------------------------------


def delete_after_date(due_date: date) -> date:
    """Day the pregnancy data may be deleted: 12 months after the due date, rounded UP
    to the first day of the next month.

    Example: due date 15/06/2027 -> 01/07/2028. Rounding hides the exact due date
    (delete_after is not encrypted, because the delete job must compare it with today).
    """
    year, month = due_date.year + 1, due_date.month + 1
    if month == 13:
        year, month = year + 1, 1
    return date(year, month, 1)


# --- Endpoints --------------------------------------------------------------------


@router.post("", response_model=PregnancyRead, status_code=status.HTTP_201_CREATED)
def create_pregnancy(data: PregnancyCreate, db: Session = Depends(get_db)) -> Pregnancy:
    """Create a pregnancy from a due date or from the first day of the last period.

    404 if the user does not exist. 422 (from the schema) if there is no date or both dates.
    delete_after = due date + 12 months, rounded up to the next month, so the data can be deleted later (privacy).
    The tasks of the pregnancy are created at once.
    """
    # 1. Check the user
    if db.get(User, data.user_id) is None:
        raise HTTPException(status_code=404, detail="User not found")

    # 2. Work out the due date
    due_date = data.due_date
    if due_date is None:
        due_date = due_date_from_last_period(data.last_period_date)

    # 3. Save the pregnancy
    pregnancy = Pregnancy(
        user_id=data.user_id,
        due_date=due_date,
        last_period_date=data.last_period_date,
        status="active",
        born=False,
        delete_after=delete_after_date(due_date),
    )
    db.add(pregnancy)
    db.flush()

    # 4. Create the tasks (saved together with the pregnancy in one commit)
    generate_user_tasks(db, pregnancy)
    db.commit()
    db.refresh(pregnancy)
    return pregnancy


@router.get("/{pregnancy_id}", response_model=PregnancyRead)
def get_pregnancy(pregnancy_id: uuid.UUID, db: Session = Depends(get_db)) -> Pregnancy:
    """Return one pregnancy. 404 if the id does not exist."""
    pregnancy = db.get(Pregnancy, pregnancy_id)
    if pregnancy is None:
        raise HTTPException(status_code=404, detail="Pregnancy not found")
    return pregnancy
