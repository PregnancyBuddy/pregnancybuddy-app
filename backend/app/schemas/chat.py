"""Schemas for the chatbot endpoint (POST /api/v1/chat)."""
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.planning import SourceRead


class ChatRequest(BaseModel):
    """A question of the pregnant woman. Not stored (privacy)."""

    question: str = Field(min_length=1, max_length=500, examples=["Mag ik koffie drinken?"])


class ChatAnswer(BaseModel):
    """The answer of the chatbot, always with its source when it gives information."""

    kind: Literal["info", "medical", "alarm", "unknown"] = Field(
        description="info = answer from a source; medical = ask your midwife/doctor; "
        "alarm = call 112; unknown = no checked information yet"
    )
    answer: str
    source: SourceRead | None = Field(default=None, description="Only filled when kind is info")
