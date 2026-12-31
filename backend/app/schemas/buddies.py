"""Schemas for the helper endpoints: organisations (vzw) and helper profiles.

Two kinds of helpers share one profile (buddy_profiles):
- buddy   = mantelzorger: only practical help, always belongs to a vzw, free;
- midwife = vroedvrouw: only medical help (home visit), with a vzw or independent (then paid).
"""
import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, computed_field

from app.models import HELP_TYPES, HELPER_TYPES

# One of the fixed kinds of help: groceries, accompaniment, household or medical_visit.
HelpType = Literal[HELP_TYPES]
# The kind of helper: buddy or midwife.
HelperType = Literal[HELPER_TYPES]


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


# --- Helper profiles --------------------------------------------------------------


class BuddyCreate(BaseModel):
    """Request of POST /buddies: a profile for a user with the role buddy or midwife.

    The profile belongs to the logged-in user (from the token), and the kind of helper
    comes from her role. A buddy needs an organisation_id; a midwife without
    organisation_id is independent.
    """

    organisation_id: uuid.UUID | None = Field(
        default=None, description="The vzw; empty only for an independent midwife"
    )
    postal_code: str = Field(
        pattern=r"^\d{4}$", description="Belgian postal code (4 digits)", examples=["9400"]
    )
    help_types: list[HelpType] = Field(
        min_length=1,
        description="Buddy: groceries, accompaniment, household. Midwife: medical_visit.",
        examples=[["groceries", "household"]],
    )


class BuddyRead(BaseModel):
    """Response of the helper endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    first_name: str | None = Field(description="First name only, never the last name", examples=["Youssef"])
    helper_type: str = Field(description="buddy (practical help) or midwife (medical help)")
    organisation_id: uuid.UUID | None
    recognized: bool = Field(description="True once the helper is recognised")
    recognized_at: datetime | None
    postal_code: str
    help_types: list[str]

    @computed_field(description="True for an independent midwife (simulated payment)")
    @property
    def paid(self) -> bool:
        """An independent midwife (no vzw) is paid; every other helper is free."""
        return self.helper_type == "midwife" and self.organisation_id is None
