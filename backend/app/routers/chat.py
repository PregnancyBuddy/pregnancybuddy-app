"""Chatbot endpoints (Marwan): everyday questions, answered only from checked sources."""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.chat import answer_question, list_topics
from app.chat_content import SOURCES
from app.database import get_db
from app.models import ChatFeedback, Source
from app.schemas.chat import ChatAnswer, ChatCategory, ChatFeedbackCreate, ChatRequest, Language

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
    return ChatAnswer(**{**result, "source": source})


@router.post("/feedback", status_code=204)
def feedback(request: ChatFeedbackCreate, db: Session = Depends(get_db)) -> None:
    """Count whether an answer was useful, per month. Anonymous: no user and no question.

    shortcut: no login, so one person can vote more than once; add the JWT user check if it is abused.
    """
    statement = insert(ChatFeedback).values(
        month=date.today().replace(day=1), topic=request.topic, useful=request.useful, count=1
    )
    db.execute(
        statement.on_conflict_do_update(
            constraint="uq_chat_feedback_group", set_={"count": ChatFeedback.count + 1}
        )
    )
    db.commit()


@router.get("/topics", response_model=list[ChatCategory])
def topics(language: Language = "nl") -> list[ChatCategory]:
    """Return the categories and their example questions; the app shows them as buttons."""
    return [ChatCategory(**category) for category in list_topics(language)]
