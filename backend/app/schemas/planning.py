"""Schemas for the planning endpoints (pregnancy week and progress)."""
import uuid
from datetime import date

from pydantic import BaseModel, Field


class PregnancyWeek(BaseModel):
    """Response of GET /pregnancies/{id}/week: where the pregnancy is today."""

    pregnancy_id: uuid.UUID
    due_date: date = Field(description="Expected birth date (given or calculated from the last period)")
    week: int = Field(description="Completed weeks of pregnancy (0-40+)", examples=[14])
    trimester: int = Field(description="1, 2 or 3", examples=[2])
    days_pregnant: int = Field(description="Days since the first day of the last period", examples=[101])
    days_left: int = Field(description="Days until the due date (0 after it)", examples=[179])
    progress: int = Field(description="Progress in percent (0-100), for the progress bar in the app", examples=[36])
