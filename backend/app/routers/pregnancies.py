"""Pregnancy endpoints: create a pregnancy and read it back. All need the login token.

POST  /pregnancies       -> the first step in the app (due date or last period + onboarding answers)
GET   /me/pregnancy      -> the current pregnancy of the logged-in woman (e.g. after login)
PATCH /me/pregnancy      -> change onboarding answers later (e.g. the postal code)
GET   /pregnancies/{id}  -> one pregnancy, only her own
"""
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Pregnancy, User
from app.planning import due_date_from_last_period
from app.schemas.pregnancies import PregnancyCreate, PregnancyRead, PregnancyUpdate
from app.security import get_current_user, require_role
from app.tasks import generate_user_tasks

router = APIRouter(tags=["pregnancies"])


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


@router.post("/pregnancies", response_model=PregnancyRead, status_code=status.HTTP_201_CREATED)
def create_pregnancy(
    data: PregnancyCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Pregnancy:
    """Create a pregnancy for the logged-in woman, from a due date or the first day of the last period.

    401 without login, 403 if the user is not pregnant. 422 (from the schema) if there is
    no date or both dates. delete_after = due date + 12 months, rounded up to the next month,
    so the data can be deleted later (privacy). The tasks of the pregnancy are created at once.
    """
    # 1. Check the user
    require_role(user, "pregnant")

    # 2. Work out the due date
    due_date = data.due_date
    if due_date is None:
        due_date = due_date_from_last_period(data.last_period_date)

    # 3. Save the pregnancy
    pregnancy = Pregnancy(
        user_id=user.id,
        due_date=due_date,
        last_period_date=data.last_period_date,
        status="active",
        born=False,
        delete_after=delete_after_date(due_date),
        first_child=data.first_child,
        work_situation=data.work_situation,
        municipality=data.municipality,
        postal_code=data.postal_code,
    )
    db.add(pregnancy)
    db.flush()

    # 4. Create the tasks (saved together with the pregnancy in one commit)
    generate_user_tasks(db, pregnancy)
    db.commit()
    db.refresh(pregnancy)
    return pregnancy


def _my_pregnancy(db: Session, user: User) -> Pregnancy:
    """The current (active) pregnancy of the user; 404 if she has none yet."""
    pregnancy = (
        db.query(Pregnancy)
        .filter_by(user_id=user.id, status="active")
        .order_by(Pregnancy.delete_after.desc())
        .first()
    )
    if pregnancy is None:
        raise HTTPException(status_code=404, detail="No pregnancy yet")
    return pregnancy


@router.get("/me/pregnancy", response_model=PregnancyRead)
def get_my_pregnancy(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Pregnancy:
    """Return the current (active) pregnancy of the logged-in woman. 404 if she has none yet."""
    return _my_pregnancy(db, user)


@router.patch("/me/pregnancy", response_model=PregnancyRead)
def update_my_pregnancy(
    data: PregnancyUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Pregnancy:
    """Change onboarding answers of the current pregnancy. Only the fields that are sent change.

    403 if the user is not pregnant, 404 if she has no pregnancy yet.
    """
    require_role(user, "pregnant")
    pregnancy = _my_pregnancy(db, user)

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(pregnancy, field, value)
    db.commit()
    db.refresh(pregnancy)
    return pregnancy


@router.get("/pregnancies/{pregnancy_id}", response_model=PregnancyRead)
def get_pregnancy(
    pregnancy_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Pregnancy:
    """Return one pregnancy of the logged-in user. 404 if it does not exist or is not hers."""
    pregnancy = db.get(Pregnancy, pregnancy_id)
    if pregnancy is None or pregnancy.user_id != user.id:
        raise HTTPException(status_code=404, detail="Pregnancy not found")
    return pregnancy
