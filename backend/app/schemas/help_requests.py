"""Schemas for the agenda (availability slots) and the appointments (help requests)."""
import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.buddies import HelpType


# --- Agenda: availability slots ---------------------------------------------------


class SlotCreate(BaseModel):
    """Request of POST /buddies/{id}/slots: a free period in the agenda of a helper."""

    starts_at: datetime = Field(examples=["2027-01-04T09:00:00+01:00"])
    ends_at: datetime = Field(examples=["2027-01-04T10:00:00+01:00"])

    @model_validator(mode="after")
    def end_after_start(self) -> "SlotCreate":
        """Reject a slot that ends before it starts (FastAPI turns this into a 422)."""
        if self.starts_at.tzinfo is None or self.ends_at.tzinfo is None:
            raise ValueError("Give the times with a time zone, e.g. 2027-01-04T09:00:00+01:00")
        if self.ends_at <= self.starts_at:
            raise ValueError("ends_at must be after starts_at")
        return self


class SlotRead(BaseModel):
    """Response of the agenda endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    helper_id: uuid.UUID
    starts_at: datetime
    ends_at: datetime


# --- Appointments: help requests --------------------------------------------------


class HelpRequestCreate(BaseModel):
    """Request of POST /help-requests: a pregnant woman books a free slot of a helper.

    The pregnant_user_id is sent in the request for now; after the login it comes from the token.
    """

    pregnant_user_id: uuid.UUID
    slot_id: uuid.UUID
    type: HelpType = Field(description="Kind of help; must fit the helper", examples=["groceries"])
    description: str | None = Field(default=None, max_length=1000)
    postal_code: str = Field(
        pattern=r"^\d{4}$", description="Postal code where the help is needed", examples=["9400"]
    )


class HelperAction(BaseModel):
    """Request of accept and decline: which helper answers (from the token after the login)."""

    buddy_id: uuid.UUID


class HelpRequestUpdate(BaseModel):
    """Request of PATCH /help-requests/{id}: the appointment is done or cancelled."""

    status: Literal["done", "cancelled"]


class HelpRequestRead(BaseModel):
    """Response of the appointment endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    pregnant_user_id: uuid.UUID
    buddy_id: uuid.UUID | None
    slot_id: uuid.UUID | None
    type: str
    description: str | None
    postal_code: str
    status: str = Field(description="requested, accepted, declined, done or cancelled")
    created_at: datetime
    accepted_at: datetime | None
