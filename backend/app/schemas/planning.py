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


class SourceRead(BaseModel):
    """Where the information comes from, so the app can show the source."""

    partner: str = Field(description="Organisation behind the guideline", examples=["Kind en Gezin"])
    guideline_name: str = Field(description="Name of the guideline or page")
    url: str | None = Field(default=None, description="Link to the source")

    # Lets Pydantic read the fields straight from the SQLAlchemy Source object.
    model_config = {"from_attributes": True}


class PregnancyWeekInfo(BaseModel):
    """Response of GET /pregnancies/{id}/week-info: what happens this week (baby and body)."""

    pregnancy_id: uuid.UUID
    week: int = Field(description="Current pregnancy week, same as in /week", examples=[14])
    language: str = Field(description="Language of the texts: nl or fr", examples=["nl"])
    fruit: str | None = Field(default=None, description="Size of the baby compared to a fruit", examples=["citroen"])
    length_cm: float | None = Field(default=None, description="Approximate length of the baby in cm", examples=[8.7])
    weight_g: float | None = Field(default=None, description="Approximate weight of the baby in grams", examples=[43])
    baby_text: str | None = Field(default=None, description="How the baby develops this week")
    body_text: str | None = Field(default=None, description="What changes in the mother's body this week")
    source: SourceRead | None = Field(default=None, description="Where the information comes from")
