"""Schemas for the calendar feed endpoints."""
from pydantic import BaseModel, Field


class CalendarFeedRead(BaseModel):
    """Response of POST /users/{id}/calendar-feed: the secret link for the calendar app."""

    url: str = Field(
        description="Secret link; the user adds it once in Google, Outlook or Apple Calendar",
        examples=["http://localhost:8000/calendar/3q2-xyz.ics"],
    )
