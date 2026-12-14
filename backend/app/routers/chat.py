"""Chatbot endpoint (Marwan): everyday questions, answered only from checked sources."""
from fastapi import APIRouter

from app.chat import answer_question
from app.schemas.chat import ChatAnswer, ChatRequest

router = APIRouter(prefix="/api/v1/chat", tags=["chat"])


@router.post("", response_model=ChatAnswer)
def chat(request: ChatRequest) -> ChatAnswer:
    """Answer a question. Alarm signs -> 112, medical questions -> midwife/GP/gynaecologist.

    The question is not stored or logged, because it can contain health data.
    """
    return ChatAnswer(**answer_question(request.question))
