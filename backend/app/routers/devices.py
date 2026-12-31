"""Device endpoint: the app registers the phone's push token, so it can get reminders.

POST /devices -> save the Expo push token (or refresh it if it is already known)

Login needed: the phone is saved for the logged-in user (from the token).
The pushes are sent by the daily job (app/daily_job.py, app/push.py).
"""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Device, User
from app.schemas.devices import DeviceRead, DeviceRegister
from app.security import get_current_user

router = APIRouter(tags=["devices"])


@router.post("/devices", response_model=DeviceRead)
def register_device(
    data: DeviceRegister,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Device:
    """Save the push token of a phone for the logged-in user. 401 without login.

    The app may call this every time it starts: a known token is not saved twice,
    only last_seen_at is updated. If another user logs in on the same phone,
    the token moves to that user (one phone = one user at a time).
    """
    device = db.query(Device).filter_by(push_token=data.push_token).first()
    if device is None:
        device = Device(push_token=data.push_token)
        db.add(device)
    device.user_id = user.id
    device.platform = data.platform
    device.last_seen_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(device)
    return device
