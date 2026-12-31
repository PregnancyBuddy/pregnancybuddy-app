"""Tests for the admin dashboard endpoints (real database: run inside Docker).

The database can hold other data (the seed), so the tests only look at their own rows,
or compare the numbers before and after a change.
"""
import uuid

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import BuddyProfile, Organisation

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


@pytest.mark.parametrize("path", ["/admin/buddies"])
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
