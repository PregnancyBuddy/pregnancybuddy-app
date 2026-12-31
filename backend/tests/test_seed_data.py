"""Checks on the example content in app/seed_data.py and on the seed script (app/seed.py).

The last tests run the real seed (database needed: run inside Docker). That is safe: the
seed skips everything that already exists, so it only adds the test data once.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import make_url

from app import seed as seed_module
from app.database import SessionLocal
from app.main import app
from app.models import BuddyProfile, Pregnancy, TaskRule, User
from app.seed import (
    APP_ACCOUNTS,
    APP_TEST_PASSWORD,
    LOCAL_DATABASE_HOSTS,
    TEST_BUDDY_USER_ID,
    TEST_USER_ID,
    account_password,
    fill,
    is_local_database,
    seed,
)
from app.security import verify_password
from app.seed_data import TASK_RULES, WEEK_INFO

client = TestClient(app)

TASK_TYPES = {"exam", "vaccine", "admin", "preparation"}


def test_task_rules_are_valid():
    titles = [rule["title"] for rule in TASK_RULES]
    assert len(titles) == len(set(titles))  # the seed script uses the title to skip existing rules
    for rule in TASK_RULES:
        assert rule["type"] in TASK_TYPES
        assert 0 <= rule["week_from"] <= rule["week_to"] <= 42
        assert isinstance(rule["important"], bool)


def test_week_info_is_unique_per_week_and_language():
    keys = [(info["week"], info["language"]) for info in WEEK_INFO]
    assert len(keys) == len(set(keys))  # same rule as the database (uq_week_info_week_language)
    for info in WEEK_INFO:
        assert info["language"] in {"nl", "fr"}
        assert 0 <= info["week"] <= 42


# --- The app test accounts (same as the mock accounts of the frontend) ---


def login(email: str):
    return client.post("/auth/login", json={"email": email, "password": APP_TEST_PASSWORD})


def test_after_the_seed_sarah_can_log_in():
    seed()
    response = login("sarah@voorbeeld.be")
    assert response.status_code == 200
    user = response.json()["user"]
    assert user["first_name"] == "Sarah"
    assert user["role"] == "pregnant"
    assert user["consent_at"] is not None


def test_after_the_seed_the_blocked_account_gets_403():
    seed()
    assert login("geblokkeerd@voorbeeld.be").status_code == 403


def test_after_the_seed_the_admin_can_log_in():
    seed()
    response = login("beheer@voorbeeld.be")
    assert response.status_code == 200
    assert response.json()["user"]["role"] == "admin"
    assert response.json()["user"]["consent_at"] is not None


def test_lien_has_no_consent_yet():
    seed()
    response = login("lien@voorbeeld.be")
    assert response.status_code == 200
    assert response.json()["user"]["consent_at"] is None


def test_running_the_seed_twice_creates_each_account_once():
    seed()
    seed()
    emails = [email for email, *_ in APP_ACCOUNTS]
    with SessionLocal() as db:
        users = db.query(User).filter(User.email.in_(emails)).all()
        assert sorted(u.email for u in users) == sorted(emails)
        sarah = next(u for u in users if u.email == "sarah@voorbeeld.be")
        youssef = next(u for u in users if u.email == "buddy@voorbeeld.be")
        assert db.query(Pregnancy).filter_by(user_id=sarah.id).count() == 1
        profile = db.query(BuddyProfile).filter_by(user_id=youssef.id).one()
        assert profile.recognized is True
        assert profile.postal_code == "1070"


# --- On a real server (Azure) ---


@pytest.mark.parametrize("host", LOCAL_DATABASE_HOSTS)
def test_your_own_pc_is_local(host):
    assert is_local_database(make_url(f"postgresql+psycopg://user:secret@{host}:5432/pregnancybuddy"))


@pytest.mark.parametrize("url", [
    "postgresql+psycopg://user:secret@pregnancybuddy.postgres.database.azure.com:5432/db?sslmode=require",
    "postgresql+psycopg://user:secret@db.example.com/db",  # only the exact name "db" is local
    "postgresql+psycopg:///db",  # no host at all: be careful
])
def test_every_other_database_is_a_real_server(url):
    assert not is_local_database(make_url(url))


@pytest.fixture
def empty_db():
    """The database as if the seed never ran: the seed users get another e-mail and the content of
    the seed another name. Nothing is committed: rollback puts everything back."""
    session = SessionLocal()
    try:
        for user in session.query(User).all():
            user.email = f"old-{user.id}@pregnancybuddy.test"
        for rule in session.query(TaskRule).all():
            rule.title = f"Old {rule.id}"
        session.flush()
        yield session
    finally:
        session.rollback()
        session.close()


def test_password_per_kind_of_database():
    secret = "a-long-secret-password"
    assert account_password(local=True, secret=None) == APP_TEST_PASSWORD
    assert account_password(local=True, secret=secret) == APP_TEST_PASSWORD
    assert account_password(local=False, secret=secret) == secret
    assert account_password(local=False, secret=None) is None
    assert account_password(local=False, secret="") is None


@pytest.mark.parametrize("secret", [APP_TEST_PASSWORD, "too-short"])
def test_public_or_short_password_is_refused_on_a_server(secret):
    with pytest.raises(ValueError):
        account_password(local=False, secret=secret)


def test_real_server_gets_the_content_but_no_users(empty_db):
    users_before = empty_db.query(User).count()

    fill(empty_db, local=False, password=None)

    assert empty_db.query(User).count() == users_before
    titles = {title for (title,) in empty_db.query(TaskRule.title)}
    assert {rule["title"] for rule in TASK_RULES} <= titles


def test_demo_on_a_server_uses_the_secret_password(empty_db, capsys):
    secret = "a-long-secret-password"
    users_before = empty_db.query(User).count()

    fill(empty_db, local=False, password=secret)

    accounts = [empty_db.query(User).filter_by(email=email).one() for email, *_ in APP_ACCOUNTS]
    assert empty_db.query(User).count() == users_before + len(accounts)  # not the users with fixed ids
    for account in accounts:
        assert verify_password(secret, account.password_hash)
        assert not verify_password(APP_TEST_PASSWORD, account.password_hash)
    assert secret not in capsys.readouterr().out  # never in the logs


def test_real_server_never_gets_the_users_with_fixed_ids(empty_db, monkeypatch):
    # The other tests cannot see this: the users with fixed ids are already in the local database.
    def only_on_your_own_pc(db):
        raise AssertionError("only on your own PC")

    monkeypatch.setattr(seed_module, "load_test_pregnancy", only_on_your_own_pc)
    monkeypatch.setattr(seed_module, "load_buddy", only_on_your_own_pc)

    fill(empty_db, local=False, password=None)
    fill(empty_db, local=False, password="a-long-secret-password")


def test_your_own_pc_gets_all_test_accounts(empty_db):
    fill(empty_db, local=True, password=APP_TEST_PASSWORD)

    emails = {email for (email,) in empty_db.query(User.email)}
    assert {email for email, *_ in APP_ACCOUNTS} <= emails
    assert empty_db.get(User, TEST_USER_ID) is not None
    assert empty_db.get(User, TEST_BUDDY_USER_ID) is not None
