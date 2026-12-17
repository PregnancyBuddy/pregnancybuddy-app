"""Basic health settings endpoints: optional allergies, conditions and a note.

GET    /me/health-settings  -> the settings (empty fields if never filled in)
PUT    /me/health-settings  -> fill in or change the settings
DELETE /me/health-settings  -> remove the settings again

Only for the logged-in pregnant woman herself (token). Everything is encrypted
in the database (EncryptedText).
"""
import uuid

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import HealthSettings, User
from app.schemas.health_settings import HealthSettingsRead, HealthSettingsUpdate
from app.security import get_current_user, require_role

router = APIRouter(tags=["health settings"])


# --- Helpers ----------------------------------------------------------------------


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


@router.get("/me/health-settings", response_model=HealthSettingsRead)
def get_health_settings(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> HealthSettingsRead:
    """Return the basic health settings of the logged-in woman. 403 if she is not pregnant."""
    require_role(user, "pregnant")
    return _to_read(user.id, _find_settings(db, user.id))


@router.put("/me/health-settings", response_model=HealthSettingsRead)
def put_health_settings(
    data: HealthSettingsUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HealthSettingsRead:
    """Fill in or replace the basic health settings. 403 if she is not pregnant.

    Fields that are left out or empty become empty (the whole form is saved at once).
    """
    # 1. Check the user
    require_role(user, "pregnant")

    # 2. Create the row the first time, otherwise change it
    settings = _find_settings(db, user.id)
    if settings is None:
        settings = HealthSettings(user_id=user.id)
        db.add(settings)
    settings.allergies = data.allergies
    settings.conditions = data.conditions
    settings.note = data.note

    # 3. Save
    db.commit()
    db.refresh(settings)
    return _to_read(user.id, settings)


@router.delete("/me/health-settings", status_code=status.HTTP_204_NO_CONTENT)
def delete_health_settings(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> Response:
    """Remove the basic health settings (nothing happens if there are none). 403 if not pregnant."""
    require_role(user, "pregnant")

    settings = _find_settings(db, user.id)
    if settings is not None:
        db.delete(settings)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
