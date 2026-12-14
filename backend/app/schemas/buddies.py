"""Schemas for the buddy endpoints: organisations (vzw) and buddy profiles."""
import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models import HELP_TYPES

# One of the fixed kinds of practical help: groceries, accompaniment or household.
HelpType = Literal[HELP_TYPES]


# --- Organisations (vzw) ----------------------------------------------------------


class OrganisationCreate(BaseModel):
    """Request of POST /organisations: a new vzw."""

    name: str = Field(min_length=1, max_length=200, examples=["Voorbeeld-vzw"])
    contact_email: str | None = Field(default=None, max_length=255, examples=["info@vzw.be"])


class OrganisationRead(BaseModel):
    """Response of POST /organisations and GET /organisations."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    contact_email: str | None


# --- Buddy profiles ---------------------------------------------------------------


class BuddyCreate(BaseModel):
    """Request of POST /buddies: a buddy profile for a user with the role buddy.

    The user_id is sent in the request for now; after the login it comes from the token.
    """

    user_id: uuid.UUID
    organisation_id: uuid.UUID
    postal_code: str = Field(
        pattern=r"^\d{4}$", description="Belgian postal code (4 digits)", examples=["9400"]
    )
    help_types: list[HelpType] = Field(
        min_length=1, description="Kinds of practical help", examples=[["groceries", "household"]]
    )


class BuddyRead(BaseModel):
    """Response of the buddy endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    organisation_id: uuid.UUID
    recognized: bool = Field(description="True once the vzw recognised the buddy")
    recognized_at: datetime | None
    postal_code: str
    help_types: list[str]
