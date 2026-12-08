"""Schemas for the task endpoints (list of tasks, mark a task as done)."""
import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field


class UserTaskRead(BaseModel):
    """One task of a pregnancy, as the app shows it in the task list."""

    id: uuid.UUID
    title: str = Field(description="What to do", examples=["Eerste echo plannen"])
    type: str = Field(description="exam, vaccine, admin or preparation", examples=["exam"])
    week_from: int = Field(description="First week of the period for this task", examples=[11])
    week_to: int = Field(description="Last week of the period for this task", examples=[13])
    deadline: date = Field(description="Last day to do the task (last day of week_to)")
    important: bool = Field(description="Important tasks are shown even when they are late")
    done: bool
    done_at: datetime | None = None
    overdue: bool = Field(description="Deadline has passed and the task is not done yet")


class UserTaskUpdate(BaseModel):
    """Body of PATCH /tasks/{id}: tick or untick a task."""

    done: bool = Field(examples=[True])
