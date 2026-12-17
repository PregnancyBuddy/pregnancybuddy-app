"""Chatbot endpoints (Marwan): everyday questions, answered only from checked sources."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.chat import answer_question, list_topics
from app.chat_content import SOURCES
from app.database import get_db
from app.models import Source
from app.schemas.chat import ChatAnswer, ChatCategory, ChatRequest, Language

router = APIRouter(prefix="/api/v1/chat", tags=["chat"])


@router.post("", response_model=ChatAnswer)
def chat(request: ChatRequest, db: Session = Depends(get_db)) -> ChatAnswer:
    """Answer a question. Alarm signs -> 112, medical questions -> midwife/GP/gynaecologist.

    The question is not stored or logged, because it can contain health data.
    The source comes from the `sources` table. Alarm and medical answers have no source and
    never touch the database, so they also work when the database is down.
    503 if the source is missing: we never show information without its source.
    """
    result = answer_question(request.question, request.language)
    source = None
    if result["source"]:
        name = SOURCES[result["source"]]["guideline_name"]
        source = db.query(Source).filter_by(guideline_name=name).first()
        if source is None:
            raise HTTPException(status_code=503, detail="Chat sources not loaded: run python -m app.seed")
    return ChatAnswer(kind=result["kind"], answer=result["answer"], source=source)


@router.get("/topics", response_model=list[ChatCategory])
def topics(language: Language = "nl") -> list[ChatCategory]:
    """Return the categories and their example questions; the app shows them as buttons."""
    return [ChatCategory(**category) for category in list_topics(language)]
