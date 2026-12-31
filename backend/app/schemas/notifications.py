"""Schemas for the list behind the bell (screen V09)."""
import uuid
from datetime import date

from pydantic import BaseModel, Field


class NotificationRead(BaseModel):
    """One notification. No task title and no other health data: the app looks up the task with task_id."""

    id: uuid.UUID
    kind: str = Field(description="task_reminder or booking_request", examples=["task_reminder"])
    task_id: uuid.UUID | None = Field(description="The task to open; null if it is not about a task")
    send_on: date = Field(description="The day of the notification")
    read: bool = Field(description="false = new: the app shows a dot on the bell")
