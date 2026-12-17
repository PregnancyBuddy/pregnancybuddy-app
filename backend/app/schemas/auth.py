"""Schemas for registering, logging in and the logged-in user."""
import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

# Roles a person can choose when registering (admin is never chosen in the app).
#   pregnant = zwangere vrouw; buddy = mantelzorger van een vzw; midwife = vroedvrouw.
RegisterRole = Literal["pregnant", "buddy", "midwife"]


def _clean_email(value: str) -> str:
    """Lower case without spaces, and a simple check that it looks like an e-mail address."""
    value = value.strip().lower()
    name, _, domain = value.partition("@")
    if not name or "." not in domain or " " in value:
        raise ValueError("Not a valid e-mail address")
    return value


# --- Requests ---------------------------------------------------------------------


class RegisterRequest(BaseModel):
    """Request of POST /auth/register (screen A02).

    consent = True if the user already agreed to the privacy terms (screen A04).
    """

    first_name: str = Field(min_length=1, max_length=100, examples=["Sara"])
    email: str = Field(max_length=255, examples=["sara@example.com"])
    password: str = Field(min_length=8, max_length=128, description="At least 8 characters")
    role: RegisterRole = Field(examples=["pregnant"])
    language: Literal["nl", "fr", "en"] = "nl"
    consent: bool = False

    _email = field_validator("email")(_clean_email)

    @field_validator("first_name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        """Remove spaces around the first name; an empty name is refused."""
        value = value.strip()
        if not value:
            raise ValueError("First name is empty")
        return value


class LoginRequest(BaseModel):
    """Request of POST /auth/login (screen A03)."""

    email: str = Field(max_length=255, examples=["sara@example.com"])
    password: str = Field(max_length=128)

    @field_validator("email")
    @classmethod
    def normalise_email(cls, value: str) -> str:
        """Same form as at registration, so the e-mail is found."""
        return value.strip().lower()


# --- Responses --------------------------------------------------------------------


class UserRead(BaseModel):
    """The logged-in user, without the password hash."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    first_name: str | None
    role: str
    language: str
    consent_at: datetime | None = Field(description="When the user agreed to the privacy terms")
    created_at: datetime


class AuthResponse(BaseModel):
    """Response of register and login: the token and the user."""

    access_token: str = Field(description="Send it as: Authorization: Bearer <token>")
    token_type: Literal["bearer"] = "bearer"
    user: UserRead
