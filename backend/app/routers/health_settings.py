"""Basic health settings endpoints: optional allergies, conditions and a note.

GET    /users/{id}/health-settings  -> the settings (empty fields if never filled in)
PUT    /users/{id}/health-settings  -> fill in or change the settings
DELETE /users/{id}/health-settings  -> remove the settings again

Only for a pregnant user. Everything is encrypted in the database (EncryptedText).
"""
import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import HealthSettings, User
from app.schemas.health_settings import HealthSettingsRead, HealthSettingsUpdate

router = APIRouter(tags=["health settings"])


# --- Helpers ----------------------------------------------------------------------


def _get_pregnant_user(db: Session, user_id: uuid.UUID) -> User:
    """Load the user: 404 if unknown, 422 if she is not a pregnant user."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role != "pregnant":
        raise HTTPException(status_code=422, detail="Only a pregnant user has health settings")
    return user


def _find_settings(db: Session, user_id: uuid.UUID) -> HealthSettings | None:
    """The settings row of this user, or None if she never filled them in."""
    return db.query(HealthSettings).filter_by(user_id=user_id).first()


def _to_read(user_id: uuid.UUID, settings: HealthSettings | None) -> HealthSettingsRead:
    """Build the response; empty fields when there is no settings row yet."""
    if settings is None:
        return HealthSettingsRead(
            user_id=user_id, allergies=None, conditions=None, note=None, updated_at=None
        )
    return HealthSettingsRead(
        user_id=user_id,
        allergies=settings.allergies,
        conditions=settings.conditions,
        note=settings.note,
        updated_at=settings.updated_at,
    )


# --- Endpoints --------------------------------------------------------------------


@router.get("/users/{user_id}/health-settings", response_model=HealthSettingsRead)
def get_health_settings(user_id: uuid.UUID, db: Session = Depends(get_db)) -> HealthSettingsRead:
    """Return the basic health settings of a user. 404 if the user does not exist."""
    _get_pregnant_user(db, user_id)
    return _to_read(user_id, _find_settings(db, user_id))


@router.put("/users/{user_id}/health-settings", response_model=HealthSettingsRead)
def put_health_settings(
    user_id: uuid.UUID, data: HealthSettingsUpdate, db: Session = Depends(get_db)
) -> HealthSettingsRead:
    """Fill in or replace the basic health settings. 404 if the user does not exist.

    Fields that are left out or empty become empty (the whole form is saved at once).
    """
    # 1. Check the user
    _get_pregnant_user(db, user_id)

    # 2. Create the row the first time, otherwise change it
    settings = _find_settings(db, user_id)
    if settings is None:
        settings = HealthSettings(user_id=user_id)
        db.add(settings)
    settings.allergies = data.allergies
    settings.conditions = data.conditions
    settings.note = data.note

    # 3. Save
    db.commit()
    db.refresh(settings)
    # Later: filling in the settings also saves the privacy consent (consents table).
    return _to_read(user_id, settings)


@router.delete("/users/{user_id}/health-settings", status_code=status.HTTP_204_NO_CONTENT)
def delete_health_settings(user_id: uuid.UUID, db: Session = Depends(get_db)) -> Response:
    """Remove the basic health settings (nothing happens if there are none). 404 if unknown user."""
    _get_pregnant_user(db, user_id)

    settings = _find_settings(db, user_id)
    if settings is not None:
        db.delete(settings)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
