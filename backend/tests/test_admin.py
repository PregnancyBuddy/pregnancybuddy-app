"""Tests for the admin dashboard endpoints (real database: run inside Docker).

The database can hold other data (the seed), so the tests only look at their own rows,
or compare the numbers before and after a change.
"""
import uuid
from datetime import date, datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.admin_stats import admin_stats, last_mondays
from app.database import SessionLocal
from app.main import app
from app.models import AvailabilitySlot, BuddyProfile, HelpRequest, Organisation, Pregnancy, User

client = TestClient(app)


@pytest.fixture
def organisation():
    """A test vzw (id and name); deleted after the test, with the profiles that use it."""
    with SessionLocal() as db:
        new = Organisation(name=f"Test vzw {uuid.uuid4()}")
        db.add(new)
        db.commit()
        organisation_id, name = new.id, new.name
    yield organisation_id, name
    with SessionLocal() as db:
        db.query(BuddyProfile).filter_by(organisation_id=organisation_id).delete()
        db.query(Organisation).filter_by(id=organisation_id).delete()
        db.commit()


@pytest.fixture
def buddy(make_account, organisation):
    """A buddy who is not recognised yet; returns her profile."""
    body = {"organisation_id": str(organisation[0]), "postal_code": "1999", "help_types": ["groceries"]}
    return client.post("/buddies", json=body, headers=make_account("buddy").headers).json()


@pytest.mark.parametrize("path", ["/admin/buddies", "/admin/stats"])
def test_only_for_an_admin(make_account, path):
    assert client.get(path).status_code == 401
    for role in ("pregnant", "buddy", "midwife"):
        assert client.get(path, headers=make_account(role).headers).status_code == 403


# --- GET /admin/buddies -----------------------------------------------------------


def find(admin, buddy_id: str, **params) -> dict | None:
    """This helper in the admin list, or None."""
    answer = client.get("/admin/buddies", params=params, headers=admin.headers)
    assert answer.status_code == 200
    assert "@" not in answer.text  # no e-mail addresses
    return next((b for b in answer.json() if b["id"] == buddy_id), None)


def test_buddy_waits_for_recognition(admin, buddy, organisation):
    found = find(admin, buddy["id"], recognized=False)
    assert found.pop("registered_at")
    assert found == {
        "id": buddy["id"], "first_name": "Test", "helper_type": "buddy",
        "organisation": organisation[1], "recognized": False,
    }
    assert find(admin, buddy["id"], recognized=True) is None


def test_recognised_buddy_leaves_the_waiting_list(admin, buddy):
    client.patch(f"/buddies/{buddy['id']}/recognize", headers=admin.headers)
    assert find(admin, buddy["id"], recognized=False) is None
    assert find(admin, buddy["id"], recognized=True)["recognized"] is True
    assert find(admin, buddy["id"]) is not None  # without the filter: everyone


def test_independent_midwife_has_no_organisation(admin, make_account):
    midwife = make_account("midwife")
    body = {"postal_code": "1999", "help_types": ["medical_visit"]}
    profile = client.post("/buddies", json=body, headers=midwife.headers).json()
    found = find(admin, profile["id"])
    assert (found["helper_type"], found["organisation"]) == ("midwife", None)


def test_who_registered_first_comes_first(admin, buddy):
    dates = [b["registered_at"] for b in client.get("/admin/buddies", headers=admin.headers).json()]
    assert dates == sorted(dates)


# --- GET /admin/stats -------------------------------------------------------------


def test_last_mondays():
    assert last_mondays(date(2026, 12, 31), weeks=2) == [date(2026, 12, 21), date(2026, 12, 28)]
    assert last_mondays(date(2026, 12, 28), weeks=1) == [date(2026, 12, 28)]  # a Monday itself
    assert len(last_mondays(date(2027, 1, 3))) == 8


def test_stats_have_8_weeks_and_all_kinds_of_help(admin):
    answer = client.get("/admin/stats", headers=admin.headers)
    assert answer.status_code == 200
    stats = answer.json()
    assert len(stats["requests_per_week"]) == 8
    assert [t["help_type"] for t in stats["requests_per_help_type"]] == ["groceries", "accompaniment", "household"]
    # Both charts count the same requests.
    assert sum(w["count"] for w in stats["requests_per_week"]) == sum(
        t["count"] for t in stats["requests_per_help_type"]
    )


# The tests below use a day far in the future, so the other rows in the database are not
# in "this month" or "the last 8 weeks". Nothing is committed: rollback removes everything.
TODAY = date(2040, 6, 14)  # a Thursday
THIS_MONTH = datetime(2040, 6, 4, 12, 0, tzinfo=timezone.utc)
LAST_MONTH = datetime(2040, 5, 31, 23, 59, tzinfo=timezone.utc)


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


def add_user(db, role: str, created_at: datetime = LAST_MONTH) -> User:
    user = User(
        id=uuid.uuid4(), email=f"test-{uuid.uuid4()}@pregnancybuddy.test", password_hash="x",
        role=role, language="nl", status="active", created_at=created_at,
    )
    db.add(user)
    db.flush()
    return user


def add_helper(db, recognized_at: datetime | None, helper_type: str = "buddy") -> BuddyProfile:
    organisation = Organisation(name=f"Test vzw {uuid.uuid4()}")
    db.add(organisation)
    db.flush()
    profile = BuddyProfile(
        user_id=add_user(db, helper_type).id, helper_type=helper_type, organisation_id=organisation.id,
        postal_code="1999", help_types=["groceries"] if helper_type == "buddy" else ["medical_visit"],
        recognized=recognized_at is not None, recognized_at=recognized_at,
    )
    db.add(profile)
    db.flush()
    return profile


def add_request(db, helper: BuddyProfile, woman: User, created_at: datetime, help_type: str) -> None:
    start = created_at + timedelta(days=3)
    slot = AvailabilitySlot(helper_id=helper.id, starts_at=start, ends_at=start + timedelta(hours=1))
    db.add(slot)
    db.flush()
    db.add(HelpRequest(
        pregnant_user_id=woman.id, buddy_id=helper.id, slot_id=slot.id, type=help_type,
        postal_code="1999", created_at=created_at,
    ))
    db.flush()


def test_women_with_an_active_pregnancy_count_once(db):
    before = admin_stats(db, TODAY)
    old, new = add_user(db, "pregnant"), add_user(db, "pregnant", THIS_MONTH)
    for user, status in ((old, "active"), (old, "active"), (new, "closed")):
        db.add(Pregnancy(user_id=user.id, status=status))
    db.flush()

    after = admin_stats(db, TODAY)
    assert after.active_pregnant_users == before.active_pregnant_users + 1
    assert (before.new_pregnant_users_this_month, after.new_pregnant_users_this_month) == (0, 1)


def test_only_recognised_buddies_count(db):
    before = admin_stats(db, TODAY)
    add_helper(db, recognized_at=LAST_MONTH)
    add_helper(db, recognized_at=THIS_MONTH)
    add_helper(db, recognized_at=None)
    add_helper(db, recognized_at=THIS_MONTH, helper_type="midwife")

    after = admin_stats(db, TODAY)
    assert after.recognized_buddies == before.recognized_buddies + 2
    assert (before.new_buddies_this_month, after.new_buddies_this_month) == (0, 1)


def test_requests_per_week_and_per_kind_of_help(db):
    woman, buddy = add_user(db, "pregnant"), add_helper(db, LAST_MONTH)
    midwife = add_helper(db, LAST_MONTH, helper_type="midwife")
    monday = datetime(2040, 6, 11, 0, 0, tzinfo=timezone.utc)
    add_request(db, buddy, woman, monday, "groceries")
    add_request(db, buddy, woman, monday - timedelta(seconds=1), "household")  # Sunday: the week before
    add_request(db, buddy, woman, monday - timedelta(weeks=7), "groceries")  # the oldest week in the chart
    add_request(db, buddy, woman, monday - timedelta(weeks=7, seconds=1), "groceries")  # too old
    add_request(db, midwife, woman, monday, "medical_visit")  # a midwife: not counted

    stats = admin_stats(db, TODAY)
    assert [w.count for w in stats.requests_per_week] == [1, 0, 0, 0, 0, 0, 1, 1]
    assert (stats.requests_per_week[-1].week, stats.requests_per_week[-1].week_start) == (24, date(2040, 6, 11))
    assert {t.help_type: t.count for t in stats.requests_per_help_type} == {
        "groceries": 2, "accompaniment": 0, "household": 1,
    }
