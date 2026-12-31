"""Seed script: fills the database with the content of the app and, only on your own PC, with test data.

Run it with:
    docker compose exec api python -m app.seed

The test user and pregnancy always get the same ids, so the frontend
and the team can use the same URLs, for example:
    GET /pregnancies/22222222-2222-2222-2222-222222222222/week

Running it twice is safe: existing rows are not created again.
Also loads the example task_rules and week_info from app/seed_data.py
and creates the tasks of the test pregnancy.

It also creates the test accounts of the app (APP_ACCOUNTS, the same as the mock accounts in
frontend/src/services/auth.ts), so the app works the same with or without the mock.

On a real server (Azure) only the content is loaded: task rules, week info and the sources of
the chatbot. The password of the test accounts is public and one of them is an admin, so they
must never exist there. The script looks at the database it writes to (is_local_database).
For a demo on the server, set SEED_PASSWORD: then the same accounts are made with that secret
password. Accounts that exist already keep their password.
"""
import os
import uuid
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import URL

from app.chat_content import SOURCES
from app.database import SessionLocal, engine
from app.models import BuddyProfile, Organisation, Pregnancy, Source, TaskRule, User, WeekInfo
from app.routers.pregnancies import delete_after_date
from app.security import hash_password
from app.seed_data import BUDDY, ORGANISATION, SOURCE, TASK_RULES, WEEK_INFO
from app.tasks import generate_user_tasks

TEST_USER_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
TEST_PREGNANCY_ID = uuid.UUID("22222222-2222-2222-2222-222222222222")
TEST_DUE_DATE = date(2027, 6, 1)
# Fixed ids for the example buddy, so Hassan and the frontend can use them in URLs.
TEST_BUDDY_USER_ID = uuid.UUID("33333333-3333-3333-3333-333333333333")
TEST_BUDDY_PROFILE_ID = uuid.UUID("44444444-4444-4444-4444-444444444444")
# Own email, so it never clashes with test users made by hand (e.g. test@example.com)
TEST_EMAIL = "seed@pregnancybuddy.test"

# Test accounts of the app (same as the mock accounts in frontend/src/services/auth.ts).
# This password is public (the repository too), so it only works on your own PC: see account_password().
APP_TEST_PASSWORD = "Wachtwoord12"
APP_ACCOUNTS = [
    # e-mail, first name, role, consent given, status
    ("sarah@voorbeeld.be", "Sarah", "pregnant", True, "active"),  # with a pregnancy (see load_app_accounts)
    ("lien@voorbeeld.be", "Lien", "pregnant", False, "active"),  # sees the consent screen first
    ("buddy@voorbeeld.be", "Youssef", "buddy", True, "active"),  # recognised buddy in 1070 Anderlecht
    ("geblokkeerd@voorbeeld.be", "Eva", "pregnant", True, "blocked"),  # login gives 403
    # Admin dashboard. The only way to get an admin: nobody can register with this role.
    ("beheer@voorbeeld.be", "Hassan", "admin", True, "active"),
]
# Sarah's pregnancy, like the mock in frontend/src/services/zwangerschap.ts.
SARAH_DAYS_UNTIL_DUE = 140

# The database on your own PC: "db" is its name in docker-compose.yml. Every other host is a real
# server, so a new or unknown server is always treated as the careful case.
LOCAL_DATABASE_HOSTS = ("db", "localhost", "127.0.0.1")
MIN_SEED_PASSWORD_LENGTH = 12


def is_local_database(url: URL) -> bool:
    """True if this is the database on your own PC, False for a server like Azure."""
    return url.host in LOCAL_DATABASE_HOSTS


def account_password(local: bool, secret: str | None) -> str | None:
    """The password for the test accounts, or None if they must not be created.

    On your own PC always the public test password. On a server only a secret one (SEED_PASSWORD);
    a short password or the public one is refused with a ValueError.
    """
    if local:
        return APP_TEST_PASSWORD
    if not secret:
        return None
    if len(secret) < MIN_SEED_PASSWORD_LENGTH or secret == APP_TEST_PASSWORD:
        raise ValueError(
            f"SEED_PASSWORD must have at least {MIN_SEED_PASSWORD_LENGTH} characters"
            " and cannot be the public test password"
        )
    return secret


def seed() -> None:
    """Fill the database this script is connected to."""
    local = is_local_database(engine.url)
    password = account_password(local, os.environ.get("SEED_PASSWORD"))  # wrong: stop before writing anything
    with SessionLocal() as db:
        fill(db, local, password)
        db.commit()


def fill(db, local: bool, password: str | None) -> None:
    """Load the content, the test accounts (if there is a password) and, only on a local
    database, the test pregnancy and buddy with fixed ids. The caller commits."""
    load_content(db)
    load_chat_sources(db)
    if local:
        load_test_pregnancy(db)
        load_buddy(db)
    if password is None:
        print("Real server without SEED_PASSWORD: no test accounts")
    else:
        load_app_accounts(db, password)


def load_test_pregnancy(db) -> None:
    """Create the test user, her pregnancy and her tasks if they do not exist yet."""
    if db.get(User, TEST_USER_ID) is None:
        db.add(
            User(
                id=TEST_USER_ID,
                email=TEST_EMAIL,
                password_hash="not-a-real-hash",
                role="pregnant",
                first_name="Test",
                language="nl",
                status="active",
            )
        )
        print("Created test user")
    else:
        print("Test user already exists")

    if db.get(Pregnancy, TEST_PREGNANCY_ID) is None:
        db.add(
            Pregnancy(
                id=TEST_PREGNANCY_ID,
                user_id=TEST_USER_ID,
                due_date=TEST_DUE_DATE,
                status="active",
                delete_after=delete_after_date(TEST_DUE_DATE),
                born=False,
            )
        )
        print("Created test pregnancy")
    else:
        print("Test pregnancy already exists")

    db.flush()  # the user and pregnancy must exist before the tasks
    pregnancy = db.get(Pregnancy, TEST_PREGNANCY_ID)
    print(f"Created {len(generate_user_tasks(db, pregnancy))} task(s) for the test pregnancy")


def load_content(db) -> None:
    """Load the example source, task rules and week info; skip rows that already exist."""
    source = db.query(Source).filter_by(guideline_name=SOURCE["guideline_name"]).first()
    if source is None:
        source = Source(**SOURCE)
        db.add(source)
        db.flush()  # gives the source its id

    # Task rules have no unique key: the title decides whether one already exists.
    existing_titles = {title for (title,) in db.query(TaskRule.title)}
    new_rules = [
        TaskRule(**rule, source_id=source.id)
        for rule in TASK_RULES
        if rule["title"] not in existing_titles
    ]
    db.add_all(new_rules)

    # Week info is unique per week + language.
    existing_weeks = {(w, lang) for (w, lang) in db.query(WeekInfo.week, WeekInfo.language)}
    new_info = [
        WeekInfo(**info, source_id=source.id)
        for info in WEEK_INFO
        if (info["week"], info["language"]) not in existing_weeks
    ]
    db.add_all(new_info)
    db.flush()
    print(f"Added {len(new_rules)} task rule(s) and {len(new_info)} week info row(s)")


def load_chat_sources(db) -> None:
    """Add the sources of the chatbot, or update their partner and link if they already exist."""
    for source in SOURCES.values():
        row = db.query(Source).filter_by(guideline_name=source["guideline_name"]).first()
        if row is None:
            db.add(Source(**source))
        else:
            row.partner, row.url = source["partner"], source["url"]
    db.flush()


def load_organisation(db) -> Organisation:
    """Return the example vzw; create it if it does not exist yet."""
    organisation = db.query(Organisation).filter_by(name=ORGANISATION["name"]).first()
    if organisation is None:
        organisation = Organisation(**ORGANISATION)
        db.add(organisation)
        db.flush()
    return organisation


def load_buddy(db) -> None:
    """Create one recognised buddy of the example vzw, if she does not exist yet."""
    organisation = load_organisation(db)
    if db.get(User, TEST_BUDDY_USER_ID) is None:
        db.add(User(
            id=TEST_BUDDY_USER_ID,
            email="buddy@pregnancybuddy.test",
            password_hash="not-a-real-hash",
            role="buddy",
            first_name=BUDDY["first_name"],
            language="nl",
            status="active",
        ))
        db.flush()
        db.add(BuddyProfile(
            id=TEST_BUDDY_PROFILE_ID,
            user_id=TEST_BUDDY_USER_ID,
            organisation_id=organisation.id,
            recognized=True,  # simulated recognition by the vzw
            recognized_at=datetime.now(timezone.utc),
            postal_code=BUDDY["postal_code"],
            help_types=BUDDY["help_types"],
        ))
        print("Created example vzw and recognised buddy")
    else:
        print("Example buddy already exists")


def load_app_accounts(db, password: str) -> None:
    """Create the test accounts of the app (APP_ACCOUNTS); skip an account whose e-mail already exists."""
    organisation = load_organisation(db)
    created = 0
    for email, first_name, role, consent, status in APP_ACCOUNTS:
        if db.query(User).filter_by(email=email).first() is not None:
            continue
        user = User(
            email=email,
            password_hash=hash_password(password),
            role=role,
            first_name=first_name,
            language="nl",
            status=status,
            consent_at=datetime.now(timezone.utc) if consent else None,
        )
        db.add(user)
        db.flush()  # gives the user an id
        created += 1

        if email == "sarah@voorbeeld.be":
            due_date = date.today() + timedelta(days=SARAH_DAYS_UNTIL_DUE)
            pregnancy = Pregnancy(
                user_id=user.id,
                due_date=due_date,
                status="active",
                delete_after=delete_after_date(due_date),
                born=False,
                first_child=True,
                work_situation="employee",
                municipality="Anderlecht",
            )
            db.add(pregnancy)
            db.flush()
            generate_user_tasks(db, pregnancy)
        elif role == "buddy":
            db.add(BuddyProfile(
                user_id=user.id,
                organisation_id=organisation.id,
                recognized=True,  # simulated recognition by the vzw
                recognized_at=datetime.now(timezone.utc),
                postal_code="1070",
                help_types=BUDDY["help_types"],
            ))
    db.flush()
    # Never print a secret password: the output can end up in the logs of the server.
    shown = password if password == APP_TEST_PASSWORD else "from SEED_PASSWORD"
    print(f"Created {created} app test account(s) (password {shown})")


if __name__ == "__main__":
    seed()
    print("Done")
