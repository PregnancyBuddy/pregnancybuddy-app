"""API tests for the agenda (slots) and the appointments (help requests).

These tests use the real database, so run them inside Docker:
    docker compose exec api pytest

Each test creates its own users, vzw, helpers, slots and appointments and deletes them afterwards.
"""
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import AvailabilitySlot, BuddyProfile, HelpRequest, Notification, Organisation, User

client = TestClient(app)


def in_days(days: int, hour: int = 9) -> datetime:
    """A moment some days from now at a fixed hour (UTC), for slots in the future or past."""
    day = datetime.now(timezone.utc) + timedelta(days=days)
    return day.replace(hour=hour, minute=0, second=0, microsecond=0)


# --- Fixtures ---------------------------------------------------------------------


@pytest.fixture
def cleanup():
    """Collect created user and vzw ids; delete everything that belongs to them after the test."""
    created = {"users": [], "organisations": []}
    yield created

    with SessionLocal() as db:
        helper_ids = [
            p.id for p in db.query(BuddyProfile).filter(BuddyProfile.user_id.in_(created["users"]))
        ]
        db.query(HelpRequest).filter(
            HelpRequest.pregnant_user_id.in_(created["users"]) | HelpRequest.buddy_id.in_(helper_ids)
        ).delete(synchronize_session=False)
        db.query(AvailabilitySlot).filter(AvailabilitySlot.helper_id.in_(helper_ids)).delete(
            synchronize_session=False
        )
        db.query(BuddyProfile).filter(BuddyProfile.id.in_(helper_ids)).delete(synchronize_session=False)
        db.query(User).filter(User.id.in_(created["users"])).delete(synchronize_session=False)
        db.query(Organisation).filter(Organisation.id.in_(created["organisations"])).delete(
            synchronize_session=False
        )
        db.commit()


@pytest.fixture
def make_user(cleanup):
    """Create a user with the given role and return its id."""

    def _make(role):
        with SessionLocal() as db:
            user = User(
                id=uuid.uuid4(),
                email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
                password_hash="not-a-real-hash",
                role=role,
                language="nl",
                status="active",
            )
            db.add(user)
            db.commit()
            cleanup["users"].append(user.id)
            return user.id

    return _make


@pytest.fixture
def pregnant_id(make_user):
    """A pregnant user."""
    return make_user("pregnant")


@pytest.fixture
def make_helper(make_user, cleanup):
    """Create a helper (buddy or midwife) through the API and return the profile id."""

    def _make(role="buddy", recognized=True):
        organisation = client.post("/organisations", json={"name": f"Test vzw {uuid.uuid4()}"}).json()
        cleanup["organisations"].append(uuid.UUID(organisation["id"]))
        help_types = ["medical_visit"] if role == "midwife" else ["groceries", "household"]
        profile = client.post("/buddies", json={
            "user_id": str(make_user(role)), "organisation_id": organisation["id"],
            "postal_code": "9400", "help_types": help_types,
        }).json()
        if recognized:
            client.patch(f"/buddies/{profile['id']}/recognize")
        return profile["id"]

    return _make


@pytest.fixture
def helper_id(make_helper):
    """A recognised buddy (mantelzorger)."""
    return make_helper()


def add_slot(helper, days=3, hour=9):
    """Add a one-hour slot to the agenda of a helper and return its id."""
    response = client.post(f"/buddies/{helper}/slots", json={
        "starts_at": in_days(days, hour).isoformat(),
        "ends_at": in_days(days, hour + 1).isoformat(),
    })
    assert response.status_code == 201
    return response.json()["id"]


def book(pregnant, slot, help_type="groceries"):
    """Book a slot for a pregnant woman and return the response."""
    return client.post("/help-requests", json={
        "pregnant_user_id": str(pregnant), "slot_id": slot, "type": help_type, "postal_code": "9400",
    })


# --- Agenda -----------------------------------------------------------------------


def test_add_slot_and_see_it_as_free(helper_id):
    slot = add_slot(helper_id)

    slots = client.get(f"/buddies/{helper_id}/slots").json()
    assert [s["id"] for s in slots] == [slot]


def test_slot_in_the_past_gives_422(helper_id):
    response = client.post(f"/buddies/{helper_id}/slots", json={
        "starts_at": in_days(-1).isoformat(), "ends_at": in_days(-1, 10).isoformat(),
    })
    assert response.status_code == 422


def test_slot_that_ends_before_it_starts_gives_422(helper_id):
    response = client.post(f"/buddies/{helper_id}/slots", json={
        "starts_at": in_days(3, 10).isoformat(), "ends_at": in_days(3, 9).isoformat(),
    })
    assert response.status_code == 422


def test_same_slot_twice_gives_409(helper_id):
    add_slot(helper_id)
    response = client.post(f"/buddies/{helper_id}/slots", json={
        "starts_at": in_days(3).isoformat(), "ends_at": in_days(3, 10).isoformat(),
    })
    assert response.status_code == 409


def post_slot(helper, start_hour, end_hour, days=3):
    """Try to add a slot from start_hour to end_hour and return the response."""
    return client.post(f"/buddies/{helper}/slots", json={
        "starts_at": in_days(days, start_hour).isoformat(), "ends_at": in_days(days, end_hour).isoformat(),
    })


def test_overlapping_slot_gives_409(helper_id):
    assert post_slot(helper_id, 9, 11).status_code == 201
    response = post_slot(helper_id, 10, 12)  # 10-11 is already taken
    assert response.status_code == 409
    assert response.json()["detail"] == "This period overlaps another slot"


def test_slot_inside_another_slot_gives_409(helper_id):
    assert post_slot(helper_id, 9, 12).status_code == 201
    assert post_slot(helper_id, 10, 11).status_code == 409


def test_touching_slot_is_allowed(helper_id):
    assert post_slot(helper_id, 9, 10).status_code == 201
    assert post_slot(helper_id, 10, 11).status_code == 201  # starts when the other one ends


def test_slot_for_unknown_helper_gives_404():
    response = client.post(f"/buddies/{uuid.uuid4()}/slots", json={
        "starts_at": in_days(3).isoformat(), "ends_at": in_days(3, 10).isoformat(),
    })
    assert response.status_code == 404


def test_booked_slot_is_not_free_anymore(helper_id, pregnant_id):
    booked = add_slot(helper_id, hour=9)
    free = add_slot(helper_id, hour=11)
    book(pregnant_id, booked)

    slots = client.get(f"/buddies/{helper_id}/slots").json()
    assert [s["id"] for s in slots] == [free]


def test_delete_free_slot(helper_id):
    slot = add_slot(helper_id)

    assert client.delete(f"/slots/{slot}").status_code == 204
    assert client.get(f"/buddies/{helper_id}/slots").json() == []


def test_delete_booked_slot_gives_409(helper_id, pregnant_id):
    slot = add_slot(helper_id)
    book(pregnant_id, slot)

    assert client.delete(f"/slots/{slot}").status_code == 409


# --- Booking ----------------------------------------------------------------------


def test_book_slot_gives_201_requested(helper_id, pregnant_id):
    slot = add_slot(helper_id)

    response = book(pregnant_id, slot)

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "requested"
    assert body["buddy_id"] == helper_id
    assert body["slot_id"] == slot


def test_booking_plans_notification_for_helper(helper_id, pregnant_id):
    book(pregnant_id, add_slot(helper_id))

    with SessionLocal() as db:
        helper_user = db.get(BuddyProfile, uuid.UUID(helper_id)).user_id
        kinds = [n.kind for n in db.query(Notification).filter_by(user_id=helper_user)]
    assert kinds == ["booking_request"]


def test_book_same_slot_twice_gives_409(helper_id, pregnant_id, make_user):
    slot = add_slot(helper_id)
    book(pregnant_id, slot)

    response = book(make_user("pregnant"), slot)
    assert response.status_code == 409


def test_book_as_non_pregnant_user_gives_422(helper_id, make_user):
    slot = add_slot(helper_id)
    response = book(make_user("buddy"), slot)
    assert response.status_code == 422


def test_book_unknown_slot_gives_404(pregnant_id):
    response = book(pregnant_id, str(uuid.uuid4()))
    assert response.status_code == 404


def test_book_not_recognised_helper_gives_422(make_helper, pregnant_id):
    slot = add_slot(make_helper(recognized=False))
    response = book(pregnant_id, slot)
    assert response.status_code == 422


@pytest.mark.parametrize("role, help_type", [
    ("buddy", "medical_visit"),   # a buddy never gives medical help
    ("midwife", "groceries"),     # a midwife only gives medical help
])
def test_book_help_that_does_not_fit_helper_gives_422(make_helper, pregnant_id, role, help_type):
    slot = add_slot(make_helper(role=role))
    response = book(pregnant_id, slot, help_type)
    assert response.status_code == 422


def test_book_midwife_for_medical_visit(make_helper, pregnant_id):
    slot = add_slot(make_helper(role="midwife"))
    response = book(pregnant_id, slot, "medical_visit")
    assert response.status_code == 201


# --- Accept, decline, done, cancel ------------------------------------------------


def test_helper_accepts(helper_id, pregnant_id):
    request = book(pregnant_id, add_slot(helper_id)).json()

    response = client.post(f"/help-requests/{request['id']}/accept", json={"buddy_id": helper_id})

    assert response.status_code == 200
    assert response.json()["status"] == "accepted"
    assert response.json()["accepted_at"] is not None


def test_other_helper_cannot_accept_gives_403(helper_id, pregnant_id, make_helper):
    request = book(pregnant_id, add_slot(helper_id)).json()

    response = client.post(f"/help-requests/{request['id']}/accept", json={"buddy_id": make_helper()})
    assert response.status_code == 403


def test_accept_twice_gives_409(helper_id, pregnant_id):
    request = book(pregnant_id, add_slot(helper_id)).json()
    client.post(f"/help-requests/{request['id']}/accept", json={"buddy_id": helper_id})

    response = client.post(f"/help-requests/{request['id']}/accept", json={"buddy_id": helper_id})
    assert response.status_code == 409


def test_accept_unknown_request_gives_404(helper_id):
    response = client.post(f"/help-requests/{uuid.uuid4()}/accept", json={"buddy_id": helper_id})
    assert response.status_code == 404


def test_decline_makes_slot_free_again(helper_id, pregnant_id):
    slot = add_slot(helper_id)
    request = book(pregnant_id, slot).json()

    response = client.post(f"/help-requests/{request['id']}/decline", json={"buddy_id": helper_id})

    assert response.json()["status"] == "declined"
    assert [s["id"] for s in client.get(f"/buddies/{helper_id}/slots").json()] == [slot]


def test_done_after_accept(helper_id, pregnant_id):
    request = book(pregnant_id, add_slot(helper_id)).json()
    client.post(f"/help-requests/{request['id']}/accept", json={"buddy_id": helper_id})

    response = client.patch(f"/help-requests/{request['id']}", json={"status": "done"})
    assert response.json()["status"] == "done"


def test_done_before_accept_gives_409(helper_id, pregnant_id):
    request = book(pregnant_id, add_slot(helper_id)).json()

    response = client.patch(f"/help-requests/{request['id']}", json={"status": "done"})
    assert response.status_code == 409


def test_cancel_after_accept_makes_slot_free_again(helper_id, pregnant_id):
    slot = add_slot(helper_id)
    request = book(pregnant_id, slot).json()
    client.post(f"/help-requests/{request['id']}/accept", json={"buddy_id": helper_id})

    response = client.patch(f"/help-requests/{request['id']}", json={"status": "cancelled"})

    assert response.json()["status"] == "cancelled"
    assert [s["id"] for s in client.get(f"/buddies/{helper_id}/slots").json()] == [slot]


def test_cancel_declined_request_gives_409(helper_id, pregnant_id):
    request = book(pregnant_id, add_slot(helper_id)).json()
    client.post(f"/help-requests/{request['id']}/decline", json={"buddy_id": helper_id})

    response = client.patch(f"/help-requests/{request['id']}", json={"status": "cancelled"})
    assert response.status_code == 409


# --- Lists ------------------------------------------------------------------------


def test_helper_sees_requests_to_answer(helper_id, pregnant_id):
    request = book(pregnant_id, add_slot(helper_id)).json()

    response = client.get("/help-requests", params={"buddy_id": helper_id, "status": "requested"})
    assert [r["id"] for r in response.json()] == [request["id"]]


def test_pregnant_woman_sees_her_requests(helper_id, pregnant_id):
    request = book(pregnant_id, add_slot(helper_id)).json()

    response = client.get("/help-requests", params={"pregnant_user_id": str(pregnant_id)})
    assert [r["id"] for r in response.json()] == [request["id"]]


def test_list_without_filter_gives_422():
    assert client.get("/help-requests").status_code == 422
