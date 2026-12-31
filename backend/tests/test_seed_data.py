"""Checks on the example content in app/seed_data.py and on the seed script (app/seed.py).

The last tests run the real seed (database needed: run inside Docker). That is safe: the
seed skips everything that already exists, so it only adds the test data once.
"""
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import BuddyProfile, Pregnancy, User
from app.seed import APP_ACCOUNTS, APP_TEST_PASSWORD, seed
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
