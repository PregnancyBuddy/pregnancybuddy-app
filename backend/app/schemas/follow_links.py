"""Schemas for the follow link endpoints (family and friends follow the pregnancy)."""
import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field


# --- For the pregnant woman (manage her links) -----------------------------------


class FollowLinkCreate(BaseModel):
    """Body of POST /pregnancies/{id}/follow-links: who the link is for and what they may see."""

    name: str = Field(min_length=1, max_length=50, description="Who the link is for", examples=["mama"])
    show_timeline: bool = Field(default=True, description="Show the week and the progress")
    show_planning: bool = Field(default=False, description="Show the open tasks")


class FollowLinkRead(BaseModel):
    """One follow link, as the pregnant woman sees it in her list."""

    id: uuid.UUID
    name: str = Field(examples=["mama"])
    url: str = Field(
        description="Secret link to send to family or friends",
        examples=["http://localhost:8000/follow/3q2-xyz"],
    )
    show_timeline: bool
    show_planning: bool
    created_at: datetime


# --- For the followers (public view, no account) ---------------------------------


class FollowTimeline(BaseModel):
    """Where the pregnancy is today. No dates: only the week and the progress."""

    week: int = Field(description="Completed weeks of pregnancy", examples=[14])
    trimester: int = Field(description="1, 2 or 3", examples=[2])
    progress: int = Field(description="Progress in percent (0-100)", examples=[36])


class FollowTask(BaseModel):
    """An open task, without anything personal: only the title and the deadline."""

    title: str = Field(examples=["Eerste echo plannen"])
    deadline: date


class FollowView(BaseModel):
    """Response of GET /follow/{token}: only what the pregnant woman allowed. Never health data.

    timeline is empty (null) when show_timeline is off, tasks when show_planning is off.
    """

    name: str = Field(description="Who the link is for", examples=["mama"])
    timeline: FollowTimeline | None = None
    tasks: list[FollowTask] | None = None
