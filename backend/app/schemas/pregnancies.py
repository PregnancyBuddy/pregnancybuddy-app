"""Schemas for creating and reading a pregnancy (POST /pregnancies, GET /pregnancies/{id})."""
import uuid
from datetime import date

from pydantic import BaseModel, ConfigDict, Field, model_validator


# --- Request: what the app sends -------------------------------------------------


class PregnancyCreate(BaseModel):
    """Request of POST /pregnancies: the user gives exactly one of the two dates.

    The user_id is sent in the request for now; after the login it comes from the token.
    """

    user_id: uuid.UUID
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


# --- Response: what the API sends back -------------------------------------------


class PregnancyRead(BaseModel):
    """Response of POST /pregnancies and GET /pregnancies/{id}."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    due_date: date | None = Field(description="Expected birth date (given or calculated)")
    last_period_date: date | None = Field(description="First day of the last period, if given")
    status: str = Field(examples=["active"])
