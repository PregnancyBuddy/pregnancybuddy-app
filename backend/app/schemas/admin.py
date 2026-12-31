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


class WeekCount(BaseModel):
    """Number of help requests in one week."""

    week: int = Field(description="ISO week number of the year", examples=[50])
    week_start: date = Field(description="The Monday of this week")
    count: int


class HelpTypeCount(BaseModel):
    """Number of help requests of one kind."""

    help_type: str = Field(description="groceries, accompaniment or household")
    count: int


class AdminStats(BaseModel):
    """The numbers on the dashboard. Only counts: nobody can be recognised in them."""

    active_pregnant_users: int = Field(description="Women with an active pregnancy")
    new_pregnant_users_this_month: int = Field(description="Pregnant women who registered this month")
    recognized_buddies: int = Field(description="Buddies of a vzw; midwives are not counted")
    new_buddies_this_month: int = Field(description="Buddies who were recognised this month")
    requests_per_week: list[WeekCount] = Field(description="The last 8 weeks, the oldest first, also weeks with 0")
    requests_per_help_type: list[HelpTypeCount] = Field(description="The same requests, per kind of help")
