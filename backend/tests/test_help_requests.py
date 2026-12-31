"""API tests for the agenda (slots) and the appointments (help requests).

These tests use the real database, so run them inside Docker:
    docker compose exec api pytest

Each test registers its own users (make_account in conftest.py) and vzw's;
everything is deleted again afterwards.
"""
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import BuddyProfile, HelpRequest, Notification, Organisation

client = TestClient(app)


def in_days(days: int, hour: int = 9) -> datetime:
    """A moment some days from now at a fixed hour (UTC), for slots in the future or past."""
    day = datetime.now(timezone.utc) + timedelta(days=days)
    return day.replace(hour=hour, minute=0, second=0, microsecond=0)


@dataclass
class Helper:
    """A logged-in helper: her account headers and her profile id."""

    user_id: uuid.UUID
    headers: dict
    profile_id: str


# --- Fixtures ---------------------------------------------------------------------


@pytest.fixture
def organisations():
    """Collect the ids of created vzw's; deleted after the test, with the profiles that use them."""
    created = []
    yield created

    with SessionLocal() as db:
        profiles = db.query(BuddyProfile.id).filter(BuddyProfile.organisation_id.in_(created))
        db.query(HelpRequest).filter(HelpRequest.buddy_id.in_(profiles)).delete(synchronize_session=False)
        db.query(BuddyProfile).filter(BuddyProfile.organisation_id.in_(created)).delete(
            synchronize_session=False
        )
        db.query(Organisation).filter(Organisation.id.in_(created)).delete(synchronize_session=False)
        db.commit()


@pytest.fixture
def make_helper(make_account, organisations, admin):
    """Register a helper (buddy or midwife) with a profile; recognised unless asked otherwise."""

    def _make(role="buddy", recognized=True) -> Helper:
        body = {"name": f"Test vzw {uuid.uuid4()}"}
        organisation = client.post("/organisations", json=body, headers=admin.headers).json()
        organisations.append(uuid.UUID(organisation["id"]))
        account = make_account(role)
        help_types = ["medical_visit"] if role == "midwife" else ["groceries", "household"]
        profile = client.post("/buddies", headers=account.headers, json={
            "organisation_id": organisation["id"], "postal_code": "9400", "help_types": help_types,
        }).json()
        if recognized:
            client.patch(f"/buddies/{profile['id']}/recognize", headers=admin.headers)
        return Helper(user_id=account.id, headers=account.headers, profile_id=profile["id"])

    return _make


@pytest.fixture
def helper(make_helper):
    """A recognised buddy (mantelzorger)."""
    return make_helper()


@pytest.fixture
def woman(make_account):
    """A logged-in pregnant woman."""
    return make_account("pregnant")


def post_slot(helper, start_hour, end_hour, days=3):
    """Try to add a slot to the agenda of the helper and return the response."""
    return client.post("/me/slots", headers=helper.headers, json={
        "starts_at": in_days(days, start_hour).isoformat(), "ends_at": in_days(days, end_hour).isoformat(),
    })


def add_slot(helper, days=3, hour=9):
    """Add a one-hour slot to the agenda of the helper and return its id."""
    response = post_slot(helper, hour, hour + 1, days)
    assert response.status_code == 201
    return response.json()["id"]


def book(woman, slot, help_type="groceries"):
    """Book a slot as this pregnant woman and return the response."""
    return client.post("/help-requests", headers=woman.headers, json={
        "slot_id": slot, "type": help_type, "postal_code": "9400",
    })


def free_slot_ids(helper, viewer):
    """The free slots of a helper, as the viewer sees them."""
    return [s["id"] for s in client.get(f"/buddies/{helper.profile_id}/slots", headers=viewer.headers).json()]


def answer(helper, request_id, action):
    """The helper accepts or declines a request."""
    return client.post(f"/help-requests/{request_id}/{action}", headers=helper.headers)


# --- Agenda -----------------------------------------------------------------------


def test_add_slot_and_see_it_as_free(helper, woman):
    slot = add_slot(helper)
    assert free_slot_ids(helper, woman) == [slot]


def test_helper_sees_her_own_slots(helper):
    slot = add_slot(helper)
    response = client.get("/me/slots", headers=helper.headers)
    assert [s["id"] for s in response.json()] == [slot]


def test_slot_in_the_past_gives_422(helper):
    assert post_slot(helper, 9, 10, days=-1).status_code == 422


def test_slot_that_ends_before_it_starts_gives_422(helper):
    assert post_slot(helper, 10, 9).status_code == 422


def test_same_slot_twice_gives_409(helper):
    add_slot(helper)
    assert post_slot(helper, 9, 10).status_code == 409


def test_overlapping_slot_gives_409(helper):
    assert post_slot(helper, 9, 11).status_code == 201
    response = post_slot(helper, 10, 12)  # 10-11 is already taken
    assert response.status_code == 409
    assert response.json()["detail"] == "This period overlaps another slot"


def test_slot_inside_another_slot_gives_409(helper):
    assert post_slot(helper, 9, 12).status_code == 201
    assert post_slot(helper, 10, 11).status_code == 409


def test_touching_slot_is_allowed(helper):
    assert post_slot(helper, 9, 10).status_code == 201
    assert post_slot(helper, 10, 11).status_code == 201  # starts when the other one ends


def test_slot_without_helper_profile_gives_403(woman):
    assert post_slot(woman, 9, 10).status_code == 403


def test_slot_without_login_gives_401():
    response = client.post("/me/slots", json={
        "starts_at": in_days(3).isoformat(), "ends_at": in_days(3, 10).isoformat(),
    })
    assert response.status_code == 401


def test_slots_of_unknown_helper_gives_404(woman):
    assert client.get(f"/buddies/{uuid.uuid4()}/slots", headers=woman.headers).status_code == 404


def test_booked_slot_is_not_free_anymore(helper, woman):
    booked = add_slot(helper, hour=9)
    free = add_slot(helper, hour=11)
    book(woman, booked)

    assert free_slot_ids(helper, woman) == [free]


def test_delete_free_slot(helper, woman):
    slot = add_slot(helper)

    assert client.delete(f"/slots/{slot}", headers=helper.headers).status_code == 204
    assert free_slot_ids(helper, woman) == []


def test_delete_slot_of_another_helper_gives_404(helper, make_helper):
    slot = add_slot(helper)
    other = make_helper()
    assert client.delete(f"/slots/{slot}", headers=other.headers).status_code == 404


def test_delete_booked_slot_gives_409(helper, woman):
    slot = add_slot(helper)
    book(woman, slot)

    assert client.delete(f"/slots/{slot}", headers=helper.headers).status_code == 409


# --- Booking ----------------------------------------------------------------------


def test_book_slot_gives_201_requested(helper, woman):
    slot = add_slot(helper)

    response = book(woman, slot)

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "requested"
    assert body["pregnant_user_id"] == str(woman.id)  # from the token
    assert body["buddy_id"] == helper.profile_id
    assert body["slot_id"] == slot


def test_booking_plans_notification_for_helper(helper, woman):
    book(woman, add_slot(helper))

    with SessionLocal() as db:
        kinds = [n.kind for n in db.query(Notification).filter_by(user_id=helper.user_id)]
    assert kinds == ["booking_request"]


def test_book_same_slot_twice_gives_409(helper, woman, make_account):
    slot = add_slot(helper)
    book(woman, slot)

    assert book(make_account("pregnant"), slot).status_code == 409


def test_book_as_helper_gives_403(helper, make_helper):
    slot = add_slot(helper)
    assert book(make_helper(), slot).status_code == 403


def test_book_without_login_gives_401(helper):
    response = client.post("/help-requests", json={
        "slot_id": add_slot(helper), "type": "groceries", "postal_code": "9400",
    })
    assert response.status_code == 401


def test_book_unknown_slot_gives_404(woman):
    assert book(woman, str(uuid.uuid4())).status_code == 404


def test_book_not_recognised_helper_gives_422(make_helper, woman):
    slot = add_slot(make_helper(recognized=False))
    assert book(woman, slot).status_code == 422


@pytest.mark.parametrize("role, help_type", [
    ("buddy", "medical_visit"),   # a buddy never gives medical help
    ("midwife", "groceries"),     # a midwife only gives medical help
])
def test_book_help_that_does_not_fit_helper_gives_422(make_helper, woman, role, help_type):
    slot = add_slot(make_helper(role=role))
    assert book(woman, slot, help_type).status_code == 422


def test_book_midwife_for_medical_visit(make_helper, woman):
    slot = add_slot(make_helper(role="midwife"))
    assert book(woman, slot, "medical_visit").status_code == 201


# --- Accept, decline, done, cancel ------------------------------------------------


def test_helper_accepts(helper, woman):
    request = book(woman, add_slot(helper)).json()

    response = answer(helper, request["id"], "accept")

    assert response.status_code == 200
    assert response.json()["status"] == "accepted"
    assert response.json()["accepted_at"] is not None


def test_other_helper_cannot_accept_gives_403(helper, woman, make_helper):
    request = book(woman, add_slot(helper)).json()
    assert answer(make_helper(), request["id"], "accept").status_code == 403


def test_woman_cannot_accept_herself_gives_403(helper, woman):
    request = book(woman, add_slot(helper)).json()
    assert answer(woman, request["id"], "accept").status_code == 403


def test_accept_twice_gives_409(helper, woman):
    request = book(woman, add_slot(helper)).json()
    answer(helper, request["id"], "accept")

    assert answer(helper, request["id"], "accept").status_code == 409


def test_accept_unknown_request_gives_404(helper):
    assert answer(helper, uuid.uuid4(), "accept").status_code == 404


def test_decline_makes_slot_free_again(helper, woman):
    slot = add_slot(helper)
    request = book(woman, slot).json()

    response = answer(helper, request["id"], "decline")

    assert response.json()["status"] == "declined"
    assert free_slot_ids(helper, woman) == [slot]


def set_status(account, request_id, status):
    """The woman or the helper marks an appointment as done or cancelled."""
    return client.patch(f"/help-requests/{request_id}", json={"status": status}, headers=account.headers)


def test_done_after_accept(helper, woman):
    request = book(woman, add_slot(helper)).json()
    answer(helper, request["id"], "accept")

    assert set_status(helper, request["id"], "done").json()["status"] == "done"


def test_done_before_accept_gives_409(helper, woman):
    request = book(woman, add_slot(helper)).json()
    assert set_status(woman, request["id"], "done").status_code == 409


def test_cancel_after_accept_makes_slot_free_again(helper, woman):
    slot = add_slot(helper)
    request = book(woman, slot).json()
    answer(helper, request["id"], "accept")

    response = set_status(woman, request["id"], "cancelled")

    assert response.json()["status"] == "cancelled"
    assert free_slot_ids(helper, woman) == [slot]


def test_cancel_declined_request_gives_409(helper, woman):
    request = book(woman, add_slot(helper)).json()
    answer(helper, request["id"], "decline")

    assert set_status(woman, request["id"], "cancelled").status_code == 409


def test_someone_else_cannot_change_the_status_gives_404(helper, woman, make_account):
    request = book(woman, add_slot(helper)).json()
    other = make_account("pregnant")

    assert set_status(other, request["id"], "cancelled").status_code == 404


# --- Lists ------------------------------------------------------------------------


def test_helper_sees_requests_to_answer(helper, woman):
    request = book(woman, add_slot(helper)).json()

    response = client.get("/me/help-requests", params={"status": "requested"}, headers=helper.headers)
    assert [r["id"] for r in response.json()] == [request["id"]]


def test_pregnant_woman_sees_her_requests(helper, woman):
    request = book(woman, add_slot(helper)).json()

    response = client.get("/me/help-requests", headers=woman.headers)
    assert [r["id"] for r in response.json()] == [request["id"]]


def test_another_woman_does_not_see_them(helper, woman, make_account):
    book(woman, add_slot(helper))

    response = client.get("/me/help-requests", headers=make_account("pregnant").headers)
    assert response.json() == []


def test_list_without_login_gives_401():
    assert client.get("/me/help-requests").status_code == 401
