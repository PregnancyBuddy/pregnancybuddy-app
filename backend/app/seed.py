"""Seed script: fills the local database with fixed test data.

Run it with:
    docker compose exec api python -m app.seed

The test user and pregnancy always get the same ids, so the frontend
and the team can use the same URLs, for example:
    GET /pregnancies/22222222-2222-2222-2222-222222222222/week

Running it twice is safe: existing rows are not created again.
Also loads the example task_rules and week_info from app/seed_data.py
and creates the tasks of the test pregnancy.

It also creates the 4 test accounts of the app (the same as the mock accounts in
frontend/src/services/auth.ts), so the app works the same with or without the mock:
sarah@, lien@, buddy@ and geblokkeerd@voorbeeld.be, all with the password "Wachtwoord12".
Test data only: never run this seed for real users on Azure.
"""
import uuid
from datetime import date, datetime, timedelta, timezone

from app.chat_content import SOURCES
from app.database import SessionLocal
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
# Test data only: this password is public, so never use these accounts on a real server.
APP_TEST_PASSWORD = "Wachtwoord12"
APP_ACCOUNTS = [
    # e-mail, first name, role, consent given, status
    ("sarah@voorbeeld.be", "Sarah", "pregnant", True, "active"),  # with a pregnancy (see load_app_accounts)
    ("lien@voorbeeld.be", "Lien", "pregnant", False, "active"),  # sees the consent screen first
    ("buddy@voorbeeld.be", "Youssef", "buddy", True, "active"),  # recognised buddy in 1070 Anderlecht
    ("geblokkeerd@voorbeeld.be", "Eva", "pregnant", True, "blocked"),  # login gives 403
    # Admin dashboard. The only way to get an admin: nobody can register with this role.
    # The repository and the password are public, so this account must NEVER exist on Azure.
    ("beheer@voorbeeld.be", "Hassan", "admin", True, "active"),
]
# Sarah's pregnancy, like the mock in frontend/src/services/zwangerschap.ts.
SARAH_DAYS_UNTIL_DUE = 140


def seed() -> None:
    """Create the test user and the test pregnancy if they do not exist yet."""
    with SessionLocal() as db:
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
        load_content(db)
        load_chat_sources(db)
        load_buddy(db)
        load_app_accounts(db)
        pregnancy = db.get(Pregnancy, TEST_PREGNANCY_ID)
        print(f"Created {len(generate_user_tasks(db, pregnancy))} task(s) for the test pregnancy")

        db.commit()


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


def load_buddy(db) -> None:
    """Create the example vzw and one recognised buddy, if they do not exist yet."""
    organisation = db.query(Organisation).filter_by(name=ORGANISATION["name"]).first()
    if organisation is None:
        organisation = Organisation(**ORGANISATION)
        db.add(organisation)
        db.flush()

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



def load_app_accounts(db) -> None:
    """Create the test accounts of the app (APP_ACCOUNTS); skip an account whose e-mail already exists."""
    organisation = db.query(Organisation).filter_by(name=ORGANISATION["name"]).first()
    created = 0
    for email, first_name, role, consent, status in APP_ACCOUNTS:
        if db.query(User).filter_by(email=email).first() is not None:
            continue
        user = User(
            email=email,
            password_hash=hash_password(APP_TEST_PASSWORD),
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
    print(f"Created {created} app test account(s) (password {APP_TEST_PASSWORD})")


if __name__ == "__main__":
    seed()
    print(f"Done. Try: http://localhost:8000/pregnancies/{TEST_PREGNANCY_ID}/week")
