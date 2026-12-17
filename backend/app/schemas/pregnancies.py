"""Schemas for creating, changing and reading a pregnancy (with the onboarding answers of screen V01)."""
import uuid
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, computed_field, field_validator, model_validator

from app.models import WORK_SITUATIONS
from app.regions import is_brussels

# Work situation of the pregnant woman: employee, self_employed, student, job_seeker or other.
WorkSituation = Literal[WORK_SITUATIONS]


# --- Onboarding answers (screen V01, all optional) --------------------------------


class OnboardingFields(BaseModel):
    """The answers of the onboarding screen V01. Every field is optional; empty text becomes None."""

    first_child: bool | None = Field(default=None, description="Is this her first child?")
    work_situation: WorkSituation | None = Field(default=None, examples=["employee"])
    municipality: str | None = Field(default=None, max_length=100, examples=["Anderlecht"])
    postal_code: str | None = Field(
        default=None, pattern=r"^\d{4}$", description="Belgian postal code (4 digits)", examples=["1070"]
    )

    @field_validator("municipality", "postal_code", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        """Remove spaces around the text; an empty text becomes None."""
        if isinstance(value, str):
            value = value.strip()
            return value or None
        return value


# --- Requests: what the app sends -------------------------------------------------


class PregnancyCreate(OnboardingFields):
    """Request of POST /pregnancies: exactly one of the two dates, plus the optional onboarding answers.

    The pregnancy belongs to the logged-in user (from the token).
    """

    due_date: date | None = Field(
        default=None, description="Expected birth date", examples=["2027-06-01"]
    )
    last_period_date: date | None = Field(
        default=None,
        description="First day of the last period (the API calculates the due date)",
        examples=["2026-08-25"],
    )

    @model_validator(mode="after")
    def exactly_one_date(self) -> "PregnancyCreate":
        """Reject a request with no date or with both dates (FastAPI turns this into a 422)."""
        if (self.due_date is None) == (self.last_period_date is None):
            raise ValueError("Give either due_date or last_period_date, not both and not none")
        return self


class PregnancyUpdate(OnboardingFields):
    """Request of PATCH /me/pregnancy: change some onboarding answers.

    Only the fields that are sent are changed; send null to clear a field.
    """


# --- Response: what the API sends back -------------------------------------------


class PregnancyRead(BaseModel):
    """Response of POST /pregnancies, GET /me/pregnancy, PATCH /me/pregnancy and GET /pregnancies/{id}."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    due_date: date | None = Field(description="Expected birth date (given or calculated)")
    last_period_date: date | None = Field(description="First day of the last period, if given")
    status: str = Field(examples=["active"])
    first_child: bool | None
    work_situation: str | None
    municipality: str | None
    postal_code: str | None

    @computed_field(description="True if she lives in the Brussels-Capital Region")
    @property
    def in_brussels(self) -> bool:
        """Not stored: worked out from the postal code, or else the municipality."""
        return is_brussels(self.postal_code, self.municipality)
