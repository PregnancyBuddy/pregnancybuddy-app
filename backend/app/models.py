"""Database tables (SQLAlchemy models).

After changing this file, create a new Alembic migration:
    docker compose exec api alembic revision --autogenerate -m "<what changed>"
"""
import uuid
from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    false,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    """Everyone who uses the app: pregnant women, partners, helpers, midwives, admins."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20))  # pregnant, buddy, midwife, admin (no partner role: family follows via a follow link)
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
    # Deleting a pregnancy (e.g. after 12 months) also deletes its tasks, done by the database.
    tasks: Mapped[list["UserTask"]] = relationship(back_populates="pregnancy", passive_deletes=True)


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
    # Important tasks (e.g. a blood test) are also created when the user registers after week_to:
    # the app shows them as overdue. Not important ones are skipped. Decided by the midwife.
    important: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    source_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("sources.id"))  # where the info comes from
    approved_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"))


class UserTask(Base):
    """A task_rule applied to one user, with a real deadline date."""

    __tablename__ = "user_tasks"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    # The pregnancy this task belongs to; deleted together with the pregnancy.
    pregnancy_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("pregnancies.id", ondelete="CASCADE"), index=True
    )
    task_rule_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("task_rules.id"))
    deadline: Mapped[date] = mapped_column(Date)
    done: Mapped[bool] = mapped_column(Boolean, default=False)
    done_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    user: Mapped["User"] = relationship(back_populates="tasks")
    pregnancy: Mapped["Pregnancy"] = relationship(back_populates="tasks")
    task_rule: Mapped["TaskRule"] = relationship()


class CalendarFeed(Base):
    """Secret iCal link of a user: her tasks appear in Google, Outlook or Apple Calendar.

    The user adds the link once in her calendar app; the app then fetches it again by itself.
    Anyone with the link can read it, so the token is long and random, and it can be revoked.
    """

    __tablename__ = "calendar_feeds"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    token: Mapped[str] = mapped_column(String(64), unique=True)  # part of the secret URL
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))  # set = link stops working


class Source(Base):
    """A trusted source for content, e.g. a guideline of Kind en Gezin.

    Shared with the chatbot (Marwan): the app and the chatbot only show
    information that comes from one of these sources.
    """

    __tablename__ = "sources"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    partner: Mapped[str] = mapped_column(String(100))  # e.g. "Kind en Gezin"
    guideline_name: Mapped[str] = mapped_column(String(200))
    url: Mapped[str | None] = mapped_column(String(500))


class WeekInfo(Base):
    """Information shown for one pregnancy week in one language (baby and body).

    Example: week 14 in Dutch -> the baby is the size of a lemon, 8.7 cm.
    Content is only shown in the app once a midwife approved it (approved_by).
    """

    __tablename__ = "week_info"
    __table_args__ = (UniqueConstraint("week", "language", name="uq_week_info_week_language"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    week: Mapped[int] = mapped_column(Integer)  # 0-42
    language: Mapped[str] = mapped_column(String(2), default="nl")  # nl or fr
    fruit: Mapped[str | None] = mapped_column(String(50))  # size comparison, e.g. "lemon"
    length_cm: Mapped[float | None] = mapped_column(Float)
    weight_g: Mapped[float | None] = mapped_column(Float)
    baby_text: Mapped[str | None] = mapped_column(Text)  # how the baby develops this week
    body_text: Mapped[str | None] = mapped_column(Text)  # what changes in the mother's body
    source_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("sources.id"))
    approved_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"))

    # ORM link only (no new column, no migration): week_info.source gives the Source row.
    source: Mapped["Source | None"] = relationship()
