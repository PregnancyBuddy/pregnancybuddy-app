"""Seed script: fills the local database with fixed test data.

Run it with:
    docker compose exec api python -m app.seed

The test user and pregnancy always get the same ids, so the frontend
and the team can use the same URLs, for example:
    GET /pregnancies/22222222-2222-2222-2222-222222222222/week

Running it twice is safe: existing rows are not created again.
Also loads the example task_rules and week_info from app/seed_data.py
and creates the tasks of the test pregnancy.
"""
import uuid
from datetime import date

from app.database import SessionLocal
from app.models import Pregnancy, Source, TaskRule, User, WeekInfo
from app.seed_data import SOURCE, TASK_RULES, WEEK_INFO
from app.tasks import generate_user_tasks

TEST_USER_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
TEST_PREGNANCY_ID = uuid.UUID("22222222-2222-2222-2222-222222222222")
TEST_DUE_DATE = date(2027, 6, 1)
# Own email, so it never clashes with test users made by hand (e.g. test@example.com)
TEST_EMAIL = "seed@pregnancybuddy.test"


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
                    delete_after=date(TEST_DUE_DATE.year + 1, TEST_DUE_DATE.month, TEST_DUE_DATE.day),
                    born=False,
                )
            )
            print("Created test pregnancy")
        else:
            print("Test pregnancy already exists")

        db.flush()  # the user and pregnancy must exist before the tasks
        load_content(db)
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


if __name__ == "__main__":
    seed()
    print(f"Done. Try: http://localhost:8000/pregnancies/{TEST_PREGNANCY_ID}/week")
