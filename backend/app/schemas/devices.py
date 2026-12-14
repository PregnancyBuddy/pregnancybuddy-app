"""Schemas for the device endpoint (push tokens for reminders)."""
import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class DeviceRegister(BaseModel):
    """Body of POST /devices: the app sends its Expo push token after login.

    The user_id is sent in the request for now; after the login it comes from the token.
    """

    user_id: uuid.UUID
    push_token: str = Field(
        max_length=255,
        pattern=r"^Expo(nent)?PushToken\[.+\]$",  # the format Expo gives to the app
        examples=["ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"],
    )
    platform: Literal["ios", "android"] = Field(examples=["android"])


class DeviceRead(BaseModel):
    """Response of POST /devices."""

    model_config = {"from_attributes": True}

    id: uuid.UUID
    user_id: uuid.UUID
    platform: str
    created_at: datetime
    last_seen_at: datetime
