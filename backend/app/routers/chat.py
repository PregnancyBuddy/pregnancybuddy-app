"""Chatbot endpoint (Marwan): everyday questions, answered only from checked sources."""
from fastapi import APIRouter

from app.chat import answer_question, list_topics
from app.schemas.chat import ChatAnswer, ChatCategory, ChatRequest

router = APIRouter(prefix="/api/v1/chat", tags=["chat"])


@router.post("", response_model=ChatAnswer)
def chat(request: ChatRequest) -> ChatAnswer:
    """Answer a question. Alarm signs -> 112, medical questions -> midwife/GP/gynaecologist.

    The question is not stored or logged, because it can contain health data.
    """
    return ChatAnswer(**answer_question(request.question))


@router.get("/topics", response_model=list[ChatCategory])
def topics() -> list[ChatCategory]:
    """Return the categories and their example questions; the app shows them as buttons."""
    return [ChatCategory(**category) for category in list_topics()]
