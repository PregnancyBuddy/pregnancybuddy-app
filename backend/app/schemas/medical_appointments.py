"""Schemas for her own medical appointments (screen V23) and the questions to ask there (screen V06)."""
import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints, model_validator

# Same values as MEDICAL_APPOINTMENT_KINDS in app/models.py (a test checks this).
AppointmentKind = Literal["midwife", "gynaecologist", "ultrasound", "blood_test", "other"]


def _with_time_zone(value: datetime) -> datetime:
    """Refuse a time without a time zone: 10:30 in Brussels is not 10:30 on the server (UTC)."""
    if value.tzinfo is None:
        raise ValueError("Give the time with a time zone, e.g. 2027-01-04T10:30:00+01:00")
    return value


def _empty_to_none(value: str) -> str | None:
    """An empty text box means: not filled in."""
    return value or None


StartsAt = Annotated[datetime, AfterValidator(_with_time_zone)]
# Optional free text: spaces around it are removed, an empty text becomes null.
ShortText = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=200), AfterValidator(_empty_to_none)
]
QuestionText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]


def _check_changes(body: BaseModel, required: tuple[str, ...]) -> None:
    """For PATCH: refuse an empty body, and null for a field that cannot be empty."""
    if not body.model_fields_set:
        raise ValueError("Send at least one field")
    for field in required:
        if field in body.model_fields_set and getattr(body, field) is None:
            raise ValueError(f"{field} cannot be null")


# --- Appointments -----------------------------------------------------------------


class MedicalAppointmentCreate(BaseModel):
    """Request of POST /pregnancies/{id}/medical-appointments."""

    kind: AppointmentKind = Field(examples=["blood_test"])
    starts_at: StartsAt = Field(
        description="Day and time, with a time zone", examples=["2027-01-04T10:30:00+01:00"]
    )
    title: ShortText | None = Field(
        default=None, description="Own title; empty = the app shows the kind", examples=["Derde bloedafname"]
    )
    location: ShortText | None = Field(default=None, examples=["Labo ziekenhuis"])


class MedicalAppointmentUpdate(BaseModel):
    """Request of PATCH /medical-appointments/{id}. Only the fields that are sent change.

    Send null to clear title or location.
    """

    kind: AppointmentKind | None = None
    starts_at: StartsAt | None = Field(default=None, examples=["2027-01-05T09:00:00+01:00"])
    title: ShortText | None = None
    location: ShortText | None = None

    @model_validator(mode="after")
    def check_changes(self) -> "MedicalAppointmentUpdate":
        """422 for an empty body, or for null in kind or starts_at."""
        _check_changes(self, required=("kind", "starts_at"))
        return self


class MedicalAppointmentRead(BaseModel):
    """Response of the medical appointment endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    kind: str
    starts_at: datetime = Field(description="In UTC: the app shows it in the time zone of the phone")
    title: str | None
    location: str | None


# --- Questions --------------------------------------------------------------------


class QuestionCreate(BaseModel):
    """Request of POST /pregnancies/{id}/questions."""

    text: QuestionText = Field(examples=["Is mijn bloeddruk goed?"])


class QuestionUpdate(BaseModel):
    """Request of PATCH /questions/{id}. Only the fields that are sent change."""

    text: QuestionText | None = None
    asked: bool | None = Field(default=None, description="true = asked, crossed out in the app", examples=[True])

    @model_validator(mode="after")
    def check_changes(self) -> "QuestionUpdate":
        """422 for an empty body, or for null in text or asked."""
        _check_changes(self, required=("text", "asked"))
        return self


class QuestionRead(BaseModel):
    """Response of the question endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    text: str
    asked: bool
