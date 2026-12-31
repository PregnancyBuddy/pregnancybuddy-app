"""Schemas for the task endpoints (list of tasks, mark a task as done)."""
import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field, model_validator


class UserTaskRead(BaseModel):
    """One task of a pregnancy, as the app shows it in the task list."""

    id: uuid.UUID
    title: str = Field(description="What to do", examples=["Eerste echo plannen"])
    type: str = Field(description="exam, vaccine, admin or preparation", examples=["exam"])
    week_from: int = Field(description="First week of the period for this task", examples=[11])
    week_to: int = Field(description="Last week of the period for this task", examples=[13])
    deadline: date = Field(
        description="Last day to do the task: last day of week_to, or the date she chose herself"
    )
    important: bool = Field(description="Important tasks are shown even when they are late")
    done: bool
    done_at: datetime | None = None
    overdue: bool = Field(description="Deadline has passed and the task is not done yet")
    hidden: bool = Field(description='"Not for me": the app does not show it in the normal list')
    snoozed_until: date | None = Field(
        default=None, description='"Later": no reminders before this day. Empty = not postponed'
    )


class UserTaskUpdate(BaseModel):
    """Body of PATCH /tasks/{id}: change one or more things of a task (screen V04).

    Only the fields that are sent change, so {"done": true} still only ticks the task.
    """

    done: bool | None = Field(default=None, description="Tick (true) or untick (false)", examples=[True])
    hidden: bool | None = Field(default=None, description='"Not for me" (true) or put it back (false)')
    snoozed_until: date | None = Field(
        default=None, description='"Later": no reminders before this day. Send null to stop postponing'
    )
    deadline: date | None = Field(default=None, description='"Other date": the day she wants to do it')

    # Shown in /docs: without this, the example would send all the fields at once.
    model_config = {"json_schema_extra": {"examples": [{"done": True}]}}

    @model_validator(mode="after")
    def check_fields(self) -> "UserTaskUpdate":
        """422 for an empty body, and for null in a field that cannot be empty."""
        if not self.model_fields_set:
            raise ValueError("Send at least one field")
        for field in ("done", "hidden", "deadline"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self
