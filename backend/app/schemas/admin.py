"""Schemas for the admin dashboard."""
import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field


class AdminBuddyRead(BaseModel):
    """One helper, as the admin sees her in the list "to recognise"."""

    id: uuid.UUID = Field(description="Id of the helper profile, for PATCH /buddies/{id}/recognize")
    first_name: str | None
    helper_type: str = Field(description="buddy or midwife")
    organisation: str | None = Field(description="Name of the vzw; null for an independent midwife")
    recognized: bool
    registered_at: datetime = Field(description="When she made her account")
