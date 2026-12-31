"""Database tables (SQLAlchemy models).

After changing this file, create a new Alembic migration:
    docker compose exec api alembic revision --autogenerate -m "<what changed>"
"""
import uuid
from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    false,
    func,
    text,
    true,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.encryption import EncryptedDate, EncryptedText

# --- Fixed lists (decided 14/12) ------------------------------------------------
# Two kinds of helpers (decided 14/12):
#   buddy   = mantelzorger: only practical help, always belongs to a vzw, free;
#   midwife = vroedvrouw: only medical help (home visit), with a vzw or independent.
# An independent midwife (no organisation) is paid; this is simulated and not stored separately.
HELPER_TYPES = ("buddy", "midwife")
# Practical help, only given by buddies.
PRACTICAL_HELP_TYPES = ("groceries", "accompaniment", "household")
# Medical help, only given by midwives.
MEDICAL_HELP_TYPES = ("medical_visit",)
# Every kind of help a helper can give or a pregnant woman can ask for.
HELP_TYPES = PRACTICAL_HELP_TYPES + MEDICAL_HELP_TYPES
# Life cycle of a help request (an appointment in a time slot of a helper, decided 14/12):
# requested -> accepted -> done, or declined (by the helper) / cancelled.
HELP_REQUEST_STATUSES = ("requested", "accepted", "declined", "done", "cancelled")
# Statuses that keep a time slot booked; after 'declined' or 'cancelled' the slot is free again.
ACTIVE_HELP_REQUEST_STATUSES = ("requested", "accepted")
# --- Reminders (task 5) ---
# Phones that can get push notifications (Expo Push works for iOS and Android).
DEVICE_PLATFORMS = ("ios", "android")
# Kinds of notifications. The push text is always generic (privacy): never the task title.
#   task_reminder   = an open task (user_task_id is set);
#   booking_request = a helper got a new booking of one of her time slots (user_task_id is empty).
NOTIFICATION_KINDS = ("task_reminder", "booking_request")
# --- Onboarding (screen V01, task 18) ---
# Work situation of the pregnant woman. The app maps werknemer/zelfstandige/student/werkzoekend/andere to these.
WORK_SITUATIONS = ("employee", "self_employed", "student", "job_seeker", "other")
# --- Own medical appointments (screen V23) ---
# The app maps vroedvrouw/gynaecoloog/echo/bloedafname/andere to these.
MEDICAL_APPOINTMENT_KINDS = ("midwife", "gynaecologist", "ultrasound", "blood_test", "other")


def _in_list(column: str, values: tuple) -> str:
    """SQL check that a column only holds one of the given values, e.g. type IN ('a', 'b')."""
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


def _sql_array(values: tuple) -> str:
    """A PostgreSQL text array, e.g. ARRAY['a', 'b']::varchar[] (used in the array checks)."""
    return "ARRAY[" + ", ".join(repr(v) for v in values) + "]::varchar[]"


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
    # When the user agreed to the privacy terms (consent screen A04, saved at registration).
    # Empty = no consent yet.
    consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    pregnancies: Mapped[list["Pregnancy"]] = relationship(back_populates="user")
    tasks: Mapped[list["UserTask"]] = relationship(back_populates="user")


class Pregnancy(Base):
    """One pregnancy of a user. The planning engine starts from due_date."""

    __tablename__ = "pregnancies"
    __table_args__ = (
        CheckConstraint(_in_list("work_situation", WORK_SITUATIONS), name="ck_pregnancies_work_situation"),
        CheckConstraint("postal_code ~ '^[0-9]{4}$'", name="ck_pregnancies_postal_code"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    # Health dates: encrypted in the database (EncryptedDate), normal dates in Python.
    due_date: Mapped[date | None] = mapped_column(EncryptedDate())
    last_period_date: Mapped[date | None] = mapped_column(EncryptedDate())
    status: Mapped[str] = mapped_column(String(20), default="active")
    # Not encrypted: the delete job must compare it with today. Rounded up to the first day
    # of the next month, so it does not reveal the exact due date (see delete_after_date()).
    delete_after: Mapped[date | None] = mapped_column(Date)
    born: Mapped[bool] = mapped_column(Boolean, default=False)
    birth_date: Mapped[date | None] = mapped_column(EncryptedDate())  # the baby's birth date (encrypted)
    baby_name: Mapped[str | None] = mapped_column(String(100))
    # Answers of the onboarding screen V01 (all optional, so older pregnancies stay valid).
    # Whether she lives in Brussels is NOT stored: use is_brussels() in app/regions.py.
    first_child: Mapped[bool | None] = mapped_column(Boolean)
    work_situation: Mapped[str | None] = mapped_column(String(20))  # one of WORK_SITUATIONS
    municipality: Mapped[str | None] = mapped_column(String(100))  # as typed in the app, e.g. "Anderlecht"
    postal_code: Mapped[str | None] = mapped_column(String(4))  # Belgian, 4 digits (filled later by the app)

    user: Mapped["User"] = relationship(back_populates="pregnancies")
    # Deleting a pregnancy (e.g. after 12 months) also deletes its tasks, done by the database.
    tasks: Mapped[list["UserTask"]] = relationship(back_populates="pregnancy", passive_deletes=True)
    # Follow links of this pregnancy; also deleted by the database together with the pregnancy.
    follow_links: Mapped[list["FollowLink"]] = relationship(back_populates="pregnancy", passive_deletes=True)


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
    # "Not for me": no reminders, not in the calendar feed or the follow link. She can put it back.
    hidden: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    # "Later": no reminders before this day. Empty = not postponed. ("Other date" changes deadline.)
    snoozed_until: Mapped[date | None] = mapped_column(Date)

    user: Mapped["User"] = relationship(back_populates="tasks")
    pregnancy: Mapped["Pregnancy"] = relationship(back_populates="tasks")
    task_rule: Mapped["TaskRule"] = relationship()


class MedicalAppointment(Base):
    """An appointment the woman adds herself (screen V23), e.g. an ultrasound or a blood test.

    Not an appointment with a buddy or midwife of the app: that is a HelpRequest.
    Title and location are encrypted. starts_at is not: the database must sort on it.
    Deleted together with the pregnancy (ON DELETE CASCADE).
    """

    __tablename__ = "medical_appointments"
    __table_args__ = (
        CheckConstraint(_in_list("kind", MEDICAL_APPOINTMENT_KINDS), name="ck_medical_appointments_kind"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    pregnancy_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("pregnancies.id", ondelete="CASCADE"), index=True
    )
    kind: Mapped[str] = mapped_column(String(20))  # one of MEDICAL_APPOINTMENT_KINDS
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    title: Mapped[str | None] = mapped_column(EncryptedText())  # empty = the app shows the kind
    location: Mapped[str | None] = mapped_column(EncryptedText())  # as typed, e.g. "Praktijk De Wieg"
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    # Set again by SQLAlchemy every time the row is changed.
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class AppointmentQuestion(Base):
    """A question the woman wants to ask at her next appointment (screen V06).

    Belongs to the pregnancy, not to one appointment: the app shows the open questions
    with the next appointment. The text is encrypted. Deleted together with the pregnancy.
    """

    __tablename__ = "appointment_questions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    pregnancy_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("pregnancies.id", ondelete="CASCADE"), index=True
    )
    text: Mapped[str] = mapped_column(EncryptedText())
    asked: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())  # crossed out in the app
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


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


class FollowLink(Base):
    """Secret link so family and friends can follow the pregnancy, without an account.

    The pregnant woman creates one link per person or group (name, e.g. "mama") and
    chooses what they may see. Anyone with the link can open it, so the token is long
    and random, and the link can be revoked. Never shows health data.
    """

    __tablename__ = "follow_links"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # Deleted together with the pregnancy (ON DELETE CASCADE, e.g. after 12 months).
    pregnancy_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("pregnancies.id", ondelete="CASCADE"), index=True
    )
    token: Mapped[str] = mapped_column(String(64), unique=True)  # part of the secret URL
    name: Mapped[str] = mapped_column(String(50))  # who the link is for, e.g. "mama"
    # What the followers may see: timeline = week + progress; planning = open tasks.
    show_timeline: Mapped[bool] = mapped_column(Boolean, default=True, server_default=true())
    show_planning: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))  # set = link stops working

    pregnancy: Mapped["Pregnancy"] = relationship(back_populates="follow_links")


class Device(Base):
    """A phone of a user that can receive push notifications (reminders).

    The app sends its Expo push token once after login (POST /devices).
    Deleted together with the user.
    """

    __tablename__ = "devices"
    __table_args__ = (
        CheckConstraint(_in_list("platform", DEVICE_PLATFORMS), name="ck_devices_platform"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # e.g. "ExponentPushToken[xxxxxxxx]"; unique: one phone belongs to one user at a time.
    push_token: Mapped[str] = mapped_column(String(255), unique=True)
    platform: Mapped[str] = mapped_column(String(10))  # ios or android
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    # Updated every time the app sends the token again; old phones can be cleaned up later.
    last_seen_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Notification(Base):
    """One reminder for one user: planned for a day (send_on), sent or not yet (sent_at).

    For now only reminders for open tasks. The text of the push is generic, so it is
    not stored here and never shows health information on the lock screen.
    """

    __tablename__ = "notifications"
    __table_args__ = (
        CheckConstraint(_in_list("kind", NOTIFICATION_KINDS), name="ck_notifications_kind"),
        # At most one reminder of a kind per task per day (daily reminders, decided 14/12).
        UniqueConstraint("user_task_id", "kind", "send_on", name="uq_notifications_user_task_kind_send_on"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # The task this reminder is about; deleted together with the task (and so with the pregnancy).
    user_task_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("user_tasks.id", ondelete="CASCADE")
    )
    kind: Mapped[str] = mapped_column(String(30), default="task_reminder")
    send_on: Mapped[date] = mapped_column(Date, index=True)  # the day the reminder must be sent
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))  # empty = not sent yet
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))  # empty = not read in the app yet
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class HealthSettings(Base):
    """Optional basic health settings of a user (team decision 7/12), e.g. an allergy or diabetes.

    Meant for professionals (midwife) later. Everything is optional and encrypted in the
    database (EncryptedText). One row per user; deleted together with the user.
    """

    __tablename__ = "health_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    allergies: Mapped[str | None] = mapped_column(EncryptedText())  # e.g. "penicillin, nuts"
    conditions: Mapped[str | None] = mapped_column(EncryptedText())  # e.g. "diabetes type 1"
    note: Mapped[str | None] = mapped_column(EncryptedText())  # free text from the user
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    # Set again by SQLAlchemy every time the row is changed.
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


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


# --- Buddies (main goal, decided 7/12) -------------------------------------------
# A helper is a user with role "buddy" or "midwife" and one buddy_profile.
# A buddy is recognised by a non-profit (vzw). A midwife works for a vzw or independently.
# In the project the recognition is simulated: an admin sets recognized = True.


class Organisation(Base):
    """The non-profit (vzw) that trains, recognises and insures its buddies."""

    __tablename__ = "organisations"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), unique=True)
    contact_email: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    buddies: Mapped[list["BuddyProfile"]] = relationship(back_populates="organisation")


class BuddyProfile(Base):
    """Extra info of a helper (buddy or midwife): which vzw, recognised or not,
    where and with what she can help."""

    __tablename__ = "buddy_profiles"
    __table_args__ = (
        # Only help types from the fixed list: <@ means "every element is in this list".
        CheckConstraint(
            f"help_types <@ {_sql_array(HELP_TYPES)}",
            name="ck_buddy_profiles_help_types",
        ),
        CheckConstraint(_in_list("helper_type", HELPER_TYPES), name="ck_buddy_profiles_helper_type"),
        # A buddy always belongs to a vzw; only a midwife can be independent (no organisation).
        CheckConstraint(
            "helper_type = 'midwife' OR organisation_id IS NOT NULL",
            name="ck_buddy_profiles_organisation",
        ),
        # A buddy only gives practical help, a midwife only medical help.
        CheckConstraint(
            f"(helper_type = 'buddy' AND help_types <@ {_sql_array(PRACTICAL_HELP_TYPES)})"
            f" OR (helper_type = 'midwife' AND help_types <@ {_sql_array(MEDICAL_HELP_TYPES)})",
            name="ck_buddy_profiles_helper_help_types",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # One profile per user (unique).
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), unique=True)
    # "buddy" (practical help) or "midwife" (medical help); see HELPER_TYPES.
    helper_type: Mapped[str] = mapped_column(String(20), default="buddy")
    # Empty only for an independent midwife (checked by ck_buddy_profiles_organisation).
    organisation_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("organisations.id"))
    recognized: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    recognized_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Belgian postal code (4 digits), e.g. "9400"; used to find buddies nearby.
    postal_code: Mapped[str] = mapped_column(String(4), index=True)
    # e.g. ["groceries", "household"] for a buddy, ["medical_visit"] for a midwife.
    help_types: Mapped[list[str]] = mapped_column(ARRAY(String(20)), default=list)

    user: Mapped["User"] = relationship()
    organisation: Mapped["Organisation | None"] = relationship(back_populates="buddies")

    @property
    def first_name(self) -> str | None:
        """First name of the helper (from her account), so the app can show who comes to help."""
        return self.user.first_name


class AvailabilitySlot(Base):
    """A free time slot that a helper (buddy or midwife) publishes, e.g. Monday 9:00-11:00.

    A pregnant woman books one slot with a help request. Deleted together with the helper's
    profile, but a booked slot cannot be deleted (see HelpRequest).
    """

    __tablename__ = "availability_slots"
    __table_args__ = (
        CheckConstraint("ends_at > starts_at", name="ck_availability_slots_period"),
        # A helper cannot publish two slots that start at the same moment.
        UniqueConstraint("helper_id", "starts_at", name="uq_availability_slots_helper_start"),
        # Needed for the composite foreign key in help_requests (slot + its helper).
        UniqueConstraint("id", "helper_id", name="uq_availability_slots_id_helper"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    helper_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("buddy_profiles.id", ondelete="CASCADE"), index=True
    )
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    helper: Mapped["BuddyProfile"] = relationship()


class HelpRequest(Base):
    """A booking: a pregnant woman books one free slot of a helper (buddy or midwife).

    The helper accepts or declines it; afterwards it is done or cancelled.
    The database makes sure the slot belongs to the chosen helper and that a slot
    is never booked twice at the same time (only one 'requested' or 'accepted' request).
    """

    __tablename__ = "help_requests"
    __table_args__ = (
        CheckConstraint(_in_list("type", HELP_TYPES), name="ck_help_requests_type"),
        CheckConstraint(_in_list("status", HELP_REQUEST_STATUSES), name="ck_help_requests_status"),
        # The slot must belong to the chosen helper; a booked slot cannot be deleted (RESTRICT).
        ForeignKeyConstraint(
            ["slot_id", "buddy_id"],
            ["availability_slots.id", "availability_slots.helper_id"],
            name="fk_help_requests_slot_helper",
            ondelete="RESTRICT",
        ),
        # One slot is never booked twice: at most one active request per slot.
        Index(
            "uq_help_requests_active_slot",
            "slot_id",
            unique=True,
            postgresql_where=text(_in_list("status", ACTIVE_HELP_REQUEST_STATUSES)),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    pregnant_user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    # The helper the woman chose when she booked (buddy or midwife).
    buddy_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("buddy_profiles.id"))
    # The booked time slot of that helper (date and time are in the slot).
    slot_id: Mapped[uuid.UUID] = mapped_column()
    type: Mapped[str] = mapped_column(String(20))  # one of HELP_TYPES
    description: Mapped[str | None] = mapped_column(Text)
    postal_code: Mapped[str] = mapped_column(String(4), index=True)
    status: Mapped[str] = mapped_column(
        String(20), default="requested", server_default="requested", index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    pregnant_user: Mapped["User"] = relationship()
    buddy: Mapped["BuddyProfile"] = relationship()
    # Read only: set slot_id (and buddy_id) to book a slot.
    slot: Mapped["AvailabilitySlot"] = relationship(
        primaryjoin="HelpRequest.slot_id == AvailabilitySlot.id",
        foreign_keys=[slot_id],
        viewonly=True,
    )


class HelpRequestStats(Base):
    """Anonymous monthly counts of help requests (Hassan's retention plan, task 15).

    Only counts per month, region, help type and status: no user, helper, slot, description,
    full postal code or foreign key, so nobody can be found back in this table.
    Why: GDPR storage limitation says help_requests may not be kept forever, but the vzw's
    and the team still need reports (e.g. how many grocery requests in region 94 in March).
    app/privacy.py (Hassan) adds the old help_requests to these counts before deleting them.
    Rows here are never deleted.
    """

    __tablename__ = "help_request_stats"
    __table_args__ = (
        # Region = the first 2 digits of the Belgian postal code, e.g. "94" for 9400.
        CheckConstraint("region ~ '^[0-9]{2}$'", name="ck_help_request_stats_region"),
        CheckConstraint(_in_list("help_type", HELP_TYPES), name="ck_help_request_stats_help_type"),
        CheckConstraint(_in_list("status", HELP_REQUEST_STATUSES), name="ck_help_request_stats_status"),
        CheckConstraint("count >= 0", name="ck_help_request_stats_count"),
        # One counter per month + region + help type + status.
        UniqueConstraint(
            "month", "region", "help_type", "status", name="uq_help_request_stats_group"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    month: Mapped[date] = mapped_column(Date)  # first day of the month of the appointment
    region: Mapped[str] = mapped_column(String(2))
    help_type: Mapped[str] = mapped_column(String(20))  # one of HELP_TYPES
    status: Mapped[str] = mapped_column(String(20))  # one of HELP_REQUEST_STATUSES
    count: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    # Set again by SQLAlchemy every time the row is changed.
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class ChatFeedback(Base):
    """Anonymous monthly counts of "Was this useful?" under a chatbot answer (Marwan).

    Shows which fixed answers must be improved. Never the question, the user or a date,
    so nothing in this table can be linked to a person or their health.
    """

    __tablename__ = "chat_feedback"
    __table_args__ = (
        CheckConstraint("count >= 0", name="ck_chat_feedback_count"),
        # One counter per month + answer + useful or not.
        UniqueConstraint("month", "topic", "useful", name="uq_chat_feedback_group"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    month: Mapped[date] = mapped_column(Date)  # first day of the month
    topic: Mapped[str] = mapped_column(String(50))  # "topic" of an answer in app/chat_content.py
    useful: Mapped[bool] = mapped_column(Boolean)
    count: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
