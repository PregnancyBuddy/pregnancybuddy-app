"""Database tables (SQLAlchemy models).

After changing this file, create a new Alembic migration:
    docker compose exec api alembic revision --autogenerate -m "<what changed>"
"""
import uuid
from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    """Everyone who uses the app: pregnant women, partners, helpers, midwives, admins."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20))  # pregnant, helper, midwife, admin, partner
    first_name: Mapped[str | None] = mapped_column(String(100))
    language: Mapped[str] = mapped_column(String(2), default="nl")  # nl or fr
    pseudonym: Mapped[str | None] = mapped_column(String(20), unique=True)
    status: Mapped[str] = mapped_column(String(20), default="active")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    pregnancies: Mapped[list["Pregnancy"]] = relationship(back_populates="user")
    tasks: Mapped[list["UserTask"]] = relationship(back_populates="user")


class Pregnancy(Base):
    """One pregnancy of a user. The planning engine starts from due_date."""

    __tablename__ = "pregnancies"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    due_date: Mapped[date | None] = mapped_column(Date)  # TODO: encrypt (health data)
    last_period_date: Mapped[date | None] = mapped_column(Date)  # TODO: encrypt
    status: Mapped[str] = mapped_column(String(20), default="active")
    delete_after: Mapped[date | None] = mapped_column(Date)  # due_date + 12 months
    born: Mapped[bool] = mapped_column(Boolean, default=False)
    birth_date: Mapped[date | None] = mapped_column(Date)
    baby_name: Mapped[str | None] = mapped_column(String(100))

    user: Mapped["User"] = relationship(back_populates="pregnancies")


class TaskRule(Base):
    """Template task for everyone, e.g. "Book the 20-week ultrasound" in weeks 18-22."""

    __tablename__ = "task_rules"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(200))
    type: Mapped[str] = mapped_column(String(30))  # exam, vaccine, admin, preparation
    week_from: Mapped[int] = mapped_column(Integer)
    week_to: Mapped[int] = mapped_column(Integer)
    after_birth: Mapped[bool] = mapped_column(Boolean, default=False)
    remind_after_days: Mapped[int | None] = mapped_column(Integer)
    approved_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"))


class UserTask(Base):
    """A task_rule applied to one user, with a real deadline date."""

    __tablename__ = "user_tasks"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    task_rule_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("task_rules.id"))
    deadline: Mapped[date] = mapped_column(Date)
    done: Mapped[bool] = mapped_column(Boolean, default=False)
    done_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    user: Mapped["User"] = relationship(back_populates="tasks")
    task_rule: Mapped["TaskRule"] = relationship()
