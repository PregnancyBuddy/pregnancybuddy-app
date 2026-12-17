"""Schemas for the optional basic health settings (allergies, conditions, note)."""
import uuid
from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class HealthSettingsUpdate(BaseModel):
    """Request of PUT /users/{id}/health-settings: every field is optional.

    An empty text is saved as "not filled in" (None).
    """

    allergies: str | None = Field(default=None, max_length=500, examples=["penicillin, nuts"])
    conditions: str | None = Field(default=None, max_length=500, examples=["diabetes type 1"])
    note: str | None = Field(default=None, max_length=1000, examples=["I take insulin in the morning."])

    @field_validator("allergies", "conditions", "note")
    @classmethod
    def empty_to_none(cls, value: str | None) -> str | None:
        """Remove spaces around the text; an empty text becomes None."""
        if value is None:
            return None
        value = value.strip()
        return value or None


class HealthSettingsRead(BaseModel):
    """Response of GET and PUT /users/{id}/health-settings (decrypted for the user herself)."""

    user_id: uuid.UUID
    allergies: str | None
    conditions: str | None
    note: str | None
    updated_at: datetime | None = Field(description="Empty if the settings were never filled in")
