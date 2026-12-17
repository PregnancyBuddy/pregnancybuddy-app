"""Schemas for the chatbot endpoint (POST /api/v1/chat)."""
from typing import Literal

from pydantic import BaseModel, Field

from app.chat_content import KNOWLEDGE
from app.schemas.planning import SourceRead


# Languages of the app; also checked by the endpoints
Language = Literal["nl", "fr", "en"]


class ChatRequest(BaseModel):
    """A question of the pregnant woman. Not stored (privacy)."""

    question: str = Field(min_length=1, max_length=500, examples=["Mag ik koffie drinken?"])
    language: Language = Field(default="nl", description="Language of the answer")


class ChatAnswer(BaseModel):
    """The answer of the chatbot, always with its source when it gives information."""

    kind: Literal["info", "medical", "alarm", "topic", "unknown"] = Field(
        description="info = answer from a source; medical = ask your midwife/doctor; "
        "alarm = call 112; topic = she typed a topic, show its questions; unknown = no checked information yet"
    )
    answer: str
    source: SourceRead | None = Field(default=None, description="Only filled when kind is info")
    category: str | None = Field(default=None, description="Id of the topic, only filled when kind is topic")
    topic: str | None = Field(default=None, description="Id of the answer for POST /chat/feedback, only for kind info")


class ChatFeedbackCreate(BaseModel):
    """Was this answer useful? Only the id of the fixed answer, never the question (privacy)."""

    topic: Literal[tuple(item["topic"] for item in KNOWLEDGE)]
    useful: bool


class ChatCategory(BaseModel):
    """A category with example questions, shown as buttons in the app."""

    id: str = Field(examples=["food"])
    label: str = Field(examples=["Voeding"])
    questions: list[str] = Field(examples=[["Mag ik vis en sushi eten?"]])
