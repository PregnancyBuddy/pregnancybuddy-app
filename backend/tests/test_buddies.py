"""API tests for the helper endpoints (organisations, buddies and midwives).

These tests use the real database, so run them inside Docker:
    docker compose exec api pytest

Each test registers its own users (make_account in conftest.py) and vzw's;
everything is deleted again afterwards.
"""
import uuid

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import BuddyProfile, Organisation

client = TestClient(app)

# Postal code that the seed data does not use, so the list tests only see their own buddies.
TEST_POSTAL_CODE = "1999"


# --- Fixtures ---------------------------------------------------------------------


@pytest.fixture
def organisations():
    """Collect the ids of created vzw's; deleted after the test, with the profiles that use them."""
    created = []
    yield created

    with SessionLocal() as db:
        db.query(BuddyProfile).filter(BuddyProfile.organisation_id.in_(created)).delete(
            synchronize_session=False
        )
        db.query(Organisation).filter(Organisation.id.in_(created)).delete(synchronize_session=False)
        db.commit()


@pytest.fixture
def organisation_id(organisations, admin):
    """Create a test vzw through the API and return its id."""
    response = client.post("/organisations", json={"name": f"Test vzw {uuid.uuid4()}"}, headers=admin.headers)
    new_id = uuid.UUID(response.json()["id"])
    organisations.append(new_id)
    return new_id


@pytest.fixture
def viewer(make_account):
    """A logged-in pregnant woman who looks at the helpers."""
    return make_account("pregnant")


def profile_body(organisation_id, help_types=("groceries",), postal_code=TEST_POSTAL_CODE):
    """The body of POST /buddies."""
    return {
        "organisation_id": str(organisation_id) if organisation_id else None,
        "postal_code": postal_code,
        "help_types": list(help_types),
    }


@pytest.fixture
def make_buddy(make_account, organisation_id, admin):
    """Register a helper and create her profile through the API; returns the profile as JSON."""

    def _make(help_types=("groceries",), recognized=False, role="buddy", with_organisation=True):
        account = make_account(role)
        body = profile_body(organisation_id if with_organisation else None, help_types)
        profile = client.post("/buddies", json=body, headers=account.headers).json()
        if recognized:
            profile = client.patch(f"/buddies/{profile['id']}/recognize", headers=admin.headers).json()
        return profile

    return _make


# --- Organisations ----------------------------------------------------------------


def test_create_organisation_gives_201(organisations, admin):
    name = f"Test vzw {uuid.uuid4()}"
    body = {"name": name, "contact_email": "info@vzw.test"}
    response = client.post("/organisations", json=body, headers=admin.headers)

    assert response.status_code == 201
    organisations.append(uuid.UUID(response.json()["id"]))
    assert response.json()["name"] == name


def test_create_organisation_twice_gives_409(organisations, admin):
    name = f"Test vzw {uuid.uuid4()}"
    first = client.post("/organisations", json={"name": name}, headers=admin.headers)
    organisations.append(uuid.UUID(first.json()["id"]))

    second = client.post("/organisations", json={"name": name}, headers=admin.headers)
    assert second.status_code == 409


@pytest.mark.parametrize("role", ["pregnant", "buddy", "midwife"])
def test_only_an_admin_can_add_an_organisation(make_account, role):
    body = {"name": f"Test vzw {uuid.uuid4()}"}
    assert client.post("/organisations", json=body).status_code == 401
    assert client.post("/organisations", json=body, headers=make_account(role).headers).status_code == 403
    assert body["name"] not in [o["name"] for o in client.get("/organisations").json()]


def test_list_organisations_contains_new_one(organisation_id):
    ids = [o["id"] for o in client.get("/organisations").json()]
    assert str(organisation_id) in ids


# --- POST /buddies ----------------------------------------------------------------


def test_create_buddy_gives_201_not_recognized(make_account, organisation_id):
    account = make_account("buddy")
    body = profile_body(organisation_id, ["groceries", "household", "groceries"], "9400")

    response = client.post("/buddies", json=body, headers=account.headers)

    assert response.status_code == 201
    body = response.json()
    assert body["user_id"] == str(account.id)  # from the token
    assert body["recognized"] is False
    assert body["recognized_at"] is None
    assert body["helper_type"] == "buddy"
    assert body["paid"] is False
    assert body["help_types"] == ["groceries", "household"]  # duplicate removed


def test_create_buddy_without_login_gives_401(organisation_id):
    assert client.post("/buddies", json=profile_body(organisation_id)).status_code == 401


def test_create_buddy_as_pregnant_user_gives_403(make_account, organisation_id):
    account = make_account("pregnant")
    response = client.post("/buddies", json=profile_body(organisation_id), headers=account.headers)
    assert response.status_code == 403


def test_create_buddy_for_unknown_organisation_gives_404(make_account):
    account = make_account("buddy")
    response = client.post("/buddies", json=profile_body(uuid.uuid4()), headers=account.headers)
    assert response.status_code == 404


def test_second_profile_for_same_user_gives_409(make_account, organisation_id):
    account = make_account("buddy")
    client.post("/buddies", json=profile_body(organisation_id), headers=account.headers)

    response = client.post("/buddies", json=profile_body(organisation_id), headers=account.headers)
    assert response.status_code == 409


@pytest.mark.parametrize("postal_code, help_types", [
    ("94", ["groceries"]),            # postal code is not 4 digits
    ("9400", ["medical_advice"]),     # buddies never give medical help
    ("9400", []),                     # at least one kind of help
])
def test_create_buddy_with_invalid_data_gives_422(make_account, organisation_id, postal_code, help_types):
    account = make_account("buddy")
    body = profile_body(organisation_id, help_types, postal_code)
    assert client.post("/buddies", json=body, headers=account.headers).status_code == 422


# --- Midwives ---------------------------------------------------------------------


def test_create_independent_midwife_is_paid(make_buddy):
    midwife = make_buddy(help_types=["medical_visit"], role="midwife", with_organisation=False)

    assert midwife["helper_type"] == "midwife"
    assert midwife["organisation_id"] is None
    assert midwife["paid"] is True


def test_create_midwife_with_organisation_is_free(make_buddy):
    midwife = make_buddy(help_types=["medical_visit"], role="midwife")

    assert midwife["organisation_id"] is not None
    assert midwife["paid"] is False


def test_buddy_without_organisation_gives_422(make_account):
    account = make_account("buddy")
    response = client.post("/buddies", json=profile_body(None), headers=account.headers)
    assert response.status_code == 422


@pytest.mark.parametrize("role, help_types", [
    ("buddy", ["medical_visit"]),              # a buddy never gives medical help
    ("midwife", ["groceries"]),                # a midwife only gives medical help
    ("midwife", ["medical_visit", "household"]),
])
def test_help_type_that_does_not_fit_helper_gives_422(make_account, organisation_id, role, help_types):
    account = make_account(role)
    body = profile_body(organisation_id, help_types)
    assert client.post("/buddies", json=body, headers=account.headers).status_code == 422


# --- GET /me/buddy-profile --------------------------------------------------------


def test_my_buddy_profile(make_account, organisation_id):
    account = make_account("buddy")
    created = client.post("/buddies", json=profile_body(organisation_id), headers=account.headers).json()

    response = client.get("/me/buddy-profile", headers=account.headers)

    assert response.status_code == 200
    assert response.json() == created


def test_my_buddy_profile_without_one_gives_404(make_account):
    assert client.get("/me/buddy-profile", headers=make_account("buddy").headers).status_code == 404


# --- GET /buddies/{id} ------------------------------------------------------------


def test_get_one_buddy(make_buddy, viewer):
    buddy = make_buddy()

    response = client.get(f"/buddies/{buddy['id']}", headers=viewer.headers)

    assert response.status_code == 200
    assert response.json() == buddy


def test_get_unknown_buddy_gives_404(viewer):
    assert client.get(f"/buddies/{uuid.uuid4()}", headers=viewer.headers).status_code == 404


def test_get_buddy_without_login_gives_401(make_buddy):
    assert client.get(f"/buddies/{make_buddy()['id']}").status_code == 401


# --- PATCH /buddies/{id}/recognize ------------------------------------------------


def test_recognize_buddy(make_buddy, admin):
    buddy = make_buddy()

    response = client.patch(f"/buddies/{buddy['id']}/recognize", headers=admin.headers)

    assert response.status_code == 200
    assert response.json()["recognized"] is True
    assert response.json()["recognized_at"] is not None


def test_recognize_twice_keeps_first_date(make_buddy, admin):
    buddy = make_buddy(recognized=True)

    again = client.patch(f"/buddies/{buddy['id']}/recognize", headers=admin.headers).json()
    assert again["recognized_at"] == buddy["recognized_at"]


def test_recognize_unknown_buddy_gives_404(admin):
    response = client.patch(f"/buddies/{uuid.uuid4()}/recognize", headers=admin.headers)
    assert response.status_code == 404


@pytest.mark.parametrize("role", ["pregnant", "buddy", "midwife"])
def test_only_an_admin_can_recognize(make_buddy, make_account, role):
    buddy = make_buddy()
    path = f"/buddies/{buddy['id']}/recognize"
    viewer = make_account(role)
    assert client.patch(path).status_code == 401
    assert client.patch(path, headers=viewer.headers).status_code == 403
    assert client.get(f"/buddies/{buddy['id']}", headers=viewer.headers).json()["recognized"] is False


# --- GET /buddies -----------------------------------------------------------------


def test_first_name_in_the_list_and_the_profile_but_no_email(make_buddy, viewer):
    buddy = make_buddy(recognized=True)
    params = {"postal_code": TEST_POSTAL_CODE}
    listed = client.get("/buddies", params=params, headers=viewer.headers)
    profile = client.get(f"/buddies/{buddy['id']}", headers=viewer.headers)

    assert [b["first_name"] for b in listed.json()] == ["Test"]  # the name of make_account
    assert profile.json()["first_name"] == "Test"
    assert "@" not in listed.text + profile.text


def list_ids(viewer, **params):
    """The ids of the helpers in GET /buddies, for our test postal code."""
    params = {"postal_code": TEST_POSTAL_CODE, **params}
    return [b["id"] for b in client.get("/buddies", params=params, headers=viewer.headers).json()]


def test_list_shows_only_recognized_buddies(make_buddy, viewer):
    recognized = make_buddy(recognized=True)
    not_recognized = make_buddy()

    ids = list_ids(viewer)

    assert recognized["id"] in ids
    assert not_recognized["id"] not in ids


def test_list_filters_on_help_type(make_buddy, viewer):
    groceries = make_buddy(help_types=["groceries"], recognized=True)
    household = make_buddy(help_types=["household"], recognized=True)

    ids = list_ids(viewer, help_type="household")

    assert household["id"] in ids
    assert groceries["id"] not in ids


def test_list_filters_on_helper_type(make_buddy, viewer):
    buddy = make_buddy(recognized=True)
    midwife = make_buddy(help_types=["medical_visit"], role="midwife", recognized=True)

    ids = list_ids(viewer, helper_type="midwife")

    assert midwife["id"] in ids
    assert buddy["id"] not in ids


def test_list_with_unknown_help_type_gives_422(viewer):
    response = client.get("/buddies", params={"help_type": "medical_advice"}, headers=viewer.headers)
    assert response.status_code == 422


def test_list_without_login_gives_401():
    assert client.get("/buddies").status_code == 401
