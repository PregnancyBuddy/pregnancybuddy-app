"""Her own medical appointments (screen V23) and the questions she wants to ask there (screen V06).

GET    /pregnancies/{id}/medical-appointments  -> all appointments, the earliest first
POST   /pregnancies/{id}/medical-appointments  -> add an appointment
PATCH  /medical-appointments/{id}              -> change an appointment
DELETE /medical-appointments/{id}              -> delete an appointment
GET    /pregnancies/{id}/questions             -> all questions, the oldest first
POST   /pregnancies/{id}/questions             -> add a question
PATCH  /questions/{id}                         -> change the text, or mark it as asked
DELETE /questions/{id}                         -> delete a question

A question belongs to the pregnancy, not to one appointment: the app shows the open
questions with the next appointment.

Only for the owner of the pregnancy (token): 404 for someone else's.
Title, location and questions are encrypted in the database (EncryptedText). Never log them.
An appointment with a buddy or midwife of the app is something else: see help_requests.py.
"""
import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AppointmentQuestion, MedicalAppointment, Pregnancy, User
from app.schemas.medical_appointments import (
    MedicalAppointmentCreate,
    MedicalAppointmentRead,
    MedicalAppointmentUpdate,
    QuestionCreate,
    QuestionRead,
    QuestionUpdate,
)
from app.security import get_current_user

router = APIRouter(tags=["medical appointments"])


# --- Helpers ----------------------------------------------------------------------


def _check_pregnancy(db: Session, pregnancy_id: uuid.UUID, user: User) -> None:
    """404 if the pregnancy does not exist or is not of the logged-in user."""
    pregnancy = db.get(Pregnancy, pregnancy_id)
    if pregnancy is None or pregnancy.user_id != user.id:
        raise HTTPException(status_code=404, detail="Pregnancy not found")


def _get_appointment(db: Session, appointment_id: uuid.UUID, user: User) -> MedicalAppointment:
    """Load an appointment of the logged-in user, or answer 404 (also when it is not hers)."""
    appointment = (
        db.query(MedicalAppointment)
        .join(Pregnancy, MedicalAppointment.pregnancy_id == Pregnancy.id)
        .filter(MedicalAppointment.id == appointment_id, Pregnancy.user_id == user.id)
        .first()
    )
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


def _get_question(db: Session, question_id: uuid.UUID, user: User) -> AppointmentQuestion:
    """Load a question of the logged-in user, or answer 404 (also when it is not hers)."""
    question = (
        db.query(AppointmentQuestion)
        .join(Pregnancy, AppointmentQuestion.pregnancy_id == Pregnancy.id)
        .filter(AppointmentQuestion.id == question_id, Pregnancy.user_id == user.id)
        .first()
    )
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found")
    return question


# --- Appointments -----------------------------------------------------------------


@router.get("/pregnancies/{pregnancy_id}/medical-appointments", response_model=list[MedicalAppointmentRead])
def list_medical_appointments(
    pregnancy_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MedicalAppointment]:
    """Return all her appointments, the earliest first. Past ones are in the list too.

    401 without login, 404 if the pregnancy does not exist or is not hers.
    """
    _check_pregnancy(db, pregnancy_id, user)
    return (
        db.query(MedicalAppointment)
        .filter_by(pregnancy_id=pregnancy_id)
        .order_by(MedicalAppointment.starts_at, MedicalAppointment.created_at)
        .all()
    )


@router.post(
    "/pregnancies/{pregnancy_id}/medical-appointments",
    response_model=MedicalAppointmentRead,
    status_code=status.HTTP_201_CREATED,
)
def create_medical_appointment(
    pregnancy_id: uuid.UUID,
    data: MedicalAppointmentCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MedicalAppointment:
    """Add an appointment. 401 without login, 404 if the pregnancy is not hers."""
    _check_pregnancy(db, pregnancy_id, user)
    appointment = MedicalAppointment(pregnancy_id=pregnancy_id, **data.model_dump())
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    return appointment


@router.patch("/medical-appointments/{appointment_id}", response_model=MedicalAppointmentRead)
def update_medical_appointment(
    appointment_id: uuid.UUID,
    data: MedicalAppointmentUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MedicalAppointment:
    """Change an appointment. Only the fields that are sent change.

    401 without login, 404 if it does not exist or is not hers, 422 for an empty body.
    """
    appointment = _get_appointment(db, appointment_id, user)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(appointment, field, value)
    db.commit()
    db.refresh(appointment)
    return appointment


@router.delete("/medical-appointments/{appointment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_medical_appointment(
    appointment_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Delete an appointment. 401 without login, 404 if it does not exist or is not hers."""
    db.delete(_get_appointment(db, appointment_id, user))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Questions --------------------------------------------------------------------


@router.get("/pregnancies/{pregnancy_id}/questions", response_model=list[QuestionRead])
def list_questions(
    pregnancy_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AppointmentQuestion]:
    """Return all her questions, the oldest first. Asked ones are in the list too (asked=true).

    401 without login, 404 if the pregnancy does not exist or is not hers.
    """
    _check_pregnancy(db, pregnancy_id, user)
    return (
        db.query(AppointmentQuestion)
        .filter_by(pregnancy_id=pregnancy_id)
        .order_by(AppointmentQuestion.created_at, AppointmentQuestion.id)
        .all()
    )


@router.post(
    "/pregnancies/{pregnancy_id}/questions",
    response_model=QuestionRead,
    status_code=status.HTTP_201_CREATED,
)
def create_question(
    pregnancy_id: uuid.UUID,
    data: QuestionCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AppointmentQuestion:
    """Add a question. 401 without login, 404 if the pregnancy is not hers."""
    _check_pregnancy(db, pregnancy_id, user)
    question = AppointmentQuestion(pregnancy_id=pregnancy_id, text=data.text)
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.patch("/questions/{question_id}", response_model=QuestionRead)
def update_question(
    question_id: uuid.UUID,
    data: QuestionUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AppointmentQuestion:
    """Change the text, or mark the question as asked. Only the fields that are sent change.

    401 without login, 404 if it does not exist or is not hers, 422 for an empty body.
    """
    question = _get_question(db, question_id, user)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(question, field, value)
    db.commit()
    db.refresh(question)
    return question


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    question_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Delete a question. 401 without login, 404 if it does not exist or is not hers."""
    db.delete(_get_question(db, question_id, user))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
