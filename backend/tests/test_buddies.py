"""API tests for the helper endpoints (organisations, buddies and midwives).

These tests use the real database, so run them inside Docker:
    docker compose exec api pytest

Each test creates its own users and vzw's and deletes everything again afterwards.
"""
import uuid

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import BuddyProfile, Organisation, User

client = TestClient(app)

# Postal code that the seed data does not use, so the list tests only see their own buddies.
TEST_POSTAL_CODE = "1999"


# --- Fixtures ---------------------------------------------------------------------


@pytest.fixture
def cleanup():
    """Collect the ids of created users and vzw's; delete them (and their profiles) after the test."""
    created = {"users": [], "organisations": []}
    yield created

    with SessionLocal() as db:
        db.query(BuddyProfile).filter(BuddyProfile.user_id.in_(created["users"])).delete()
        db.query(User).filter(User.id.in_(created["users"])).delete()
        db.query(Organisation).filter(Organisation.id.in_(created["organisations"])).delete()
        db.commit()


@pytest.fixture
def make_user(cleanup):
    """Create a user with the given role and return its id."""

    def _make(role="buddy"):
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
def organisation_id(cleanup):
    """Create a test vzw through the API and return its id."""
    response = client.post("/organisations", json={"name": f"Test vzw {uuid.uuid4()}"})
    new_id = uuid.UUID(response.json()["id"])
    cleanup["organisations"].append(new_id)
    return new_id


@pytest.fixture
def make_buddy(make_user, organisation_id):
    """Create a helper user + profile through the API and return the profile as JSON."""

    def _make(help_types=("groceries",), recognized=False, role="buddy", with_organisation=True):
        body = {
            "user_id": str(make_user(role)),
            "organisation_id": str(organisation_id) if with_organisation else None,
            "postal_code": TEST_POSTAL_CODE,
            "help_types": list(help_types),
        }
        profile = client.post("/buddies", json=body).json()
        if recognized:
            profile = client.patch(f"/buddies/{profile['id']}/recognize").json()
        return profile

    return _make


# --- Organisations ----------------------------------------------------------------


def test_create_organisation_gives_201(cleanup):
    name = f"Test vzw {uuid.uuid4()}"
    response = client.post("/organisations", json={"name": name, "contact_email": "info@vzw.test"})

    assert response.status_code == 201
    cleanup["organisations"].append(uuid.UUID(response.json()["id"]))
    assert response.json()["name"] == name


def test_create_organisation_twice_gives_409(cleanup):
    name = f"Test vzw {uuid.uuid4()}"
    first = client.post("/organisations", json={"name": name})
    cleanup["organisations"].append(uuid.UUID(first.json()["id"]))

    response = client.post("/organisations", json={"name": name})
    assert response.status_code == 409


def test_list_organisations_contains_new_one(organisation_id):
    ids = [o["id"] for o in client.get("/organisations").json()]
    assert str(organisation_id) in ids


# --- POST /buddies ----------------------------------------------------------------


def test_create_buddy_gives_201_not_recognized(make_user, organisation_id):
    user_id = make_user("buddy")
    response = client.post("/buddies", json={
        "user_id": str(user_id),
        "organisation_id": str(organisation_id),
        "postal_code": "9400",
        "help_types": ["groceries", "household", "groceries"],
    })

    assert response.status_code == 201
    body = response.json()
    assert body["user_id"] == str(user_id)
    assert body["recognized"] is False
    assert body["recognized_at"] is None
    assert body["helper_type"] == "buddy"
    assert body["paid"] is False
    assert body["help_types"] == ["groceries", "household"]  # duplicate removed


def test_create_buddy_for_unknown_user_gives_404(organisation_id):
    response = client.post("/buddies", json={
        "user_id": str(uuid.uuid4()), "organisation_id": str(organisation_id),
        "postal_code": "9400", "help_types": ["groceries"],
    })
    assert response.status_code == 404


def test_create_buddy_for_pregnant_user_gives_422(make_user, organisation_id):
    response = client.post("/buddies", json={
        "user_id": str(make_user("pregnant")), "organisation_id": str(organisation_id),
        "postal_code": "9400", "help_types": ["groceries"],
    })
    assert response.status_code == 422


def test_create_buddy_for_unknown_organisation_gives_404(make_user):
    response = client.post("/buddies", json={
        "user_id": str(make_user("buddy")), "organisation_id": str(uuid.uuid4()),
        "postal_code": "9400", "help_types": ["groceries"],
    })
    assert response.status_code == 404


def test_second_profile_for_same_user_gives_409(make_user, organisation_id):
    body = {
        "user_id": str(make_user("buddy")), "organisation_id": str(organisation_id),
        "postal_code": "9400", "help_types": ["groceries"],
    }
    client.post("/buddies", json=body)

    response = client.post("/buddies", json=body)
    assert response.status_code == 409


@pytest.mark.parametrize("postal_code, help_types", [
    ("94", ["groceries"]),            # postal code is not 4 digits
    ("9400", ["medical_advice"]),     # buddies never give medical help
    ("9400", []),                     # at least one kind of help
])
def test_create_buddy_with_invalid_data_gives_422(make_user, organisation_id, postal_code, help_types):
    response = client.post("/buddies", json={
        "user_id": str(make_user("buddy")), "organisation_id": str(organisation_id),
        "postal_code": postal_code, "help_types": help_types,
    })
    assert response.status_code == 422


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


def test_buddy_without_organisation_gives_422(make_user):
    response = client.post("/buddies", json={
        "user_id": str(make_user("buddy")), "organisation_id": None,
        "postal_code": "9400", "help_types": ["groceries"],
    })
    assert response.status_code == 422


@pytest.mark.parametrize("role, help_types", [
    ("buddy", ["medical_visit"]),              # a buddy never gives medical help
    ("midwife", ["groceries"]),                # a midwife only gives medical help
    ("midwife", ["medical_visit", "household"]),
])
def test_help_type_that_does_not_fit_helper_gives_422(make_user, organisation_id, role, help_types):
    response = client.post("/buddies", json={
        "user_id": str(make_user(role)), "organisation_id": str(organisation_id),
        "postal_code": "9400", "help_types": help_types,
    })
    assert response.status_code == 422


# --- GET /buddies/{id} ------------------------------------------------------------


def test_get_one_buddy(make_buddy):
    buddy = make_buddy()

    response = client.get(f"/buddies/{buddy['id']}")

    assert response.status_code == 200
    assert response.json() == buddy


def test_get_unknown_buddy_gives_404():
    response = client.get(f"/buddies/{uuid.uuid4()}")
    assert response.status_code == 404


# --- PATCH /buddies/{id}/recognize ------------------------------------------------


def test_recognize_buddy(make_buddy):
    buddy = make_buddy()

    response = client.patch(f"/buddies/{buddy['id']}/recognize")

    assert response.status_code == 200
    assert response.json()["recognized"] is True
    assert response.json()["recognized_at"] is not None


def test_recognize_twice_keeps_first_date(make_buddy):
    buddy = make_buddy(recognized=True)

    again = client.patch(f"/buddies/{buddy['id']}/recognize").json()
    assert again["recognized_at"] == buddy["recognized_at"]


def test_recognize_unknown_buddy_gives_404():
    response = client.patch(f"/buddies/{uuid.uuid4()}/recognize")
    assert response.status_code == 404


# --- GET /buddies -----------------------------------------------------------------


def test_list_shows_only_recognized_buddies(make_buddy):
    recognized = make_buddy(recognized=True)
    not_recognized = make_buddy()

    ids = [b["id"] for b in client.get("/buddies", params={"postal_code": TEST_POSTAL_CODE}).json()]

    assert recognized["id"] in ids
    assert not_recognized["id"] not in ids


def test_list_filters_on_help_type(make_buddy):
    groceries = make_buddy(help_types=["groceries"], recognized=True)
    household = make_buddy(help_types=["household"], recognized=True)

    response = client.get("/buddies", params={"postal_code": TEST_POSTAL_CODE, "help_type": "household"})
    ids = [b["id"] for b in response.json()]

    assert household["id"] in ids
    assert groceries["id"] not in ids


def test_list_filters_on_helper_type(make_buddy):
    buddy = make_buddy(recognized=True)
    midwife = make_buddy(help_types=["medical_visit"], role="midwife", recognized=True)

    response = client.get("/buddies", params={"postal_code": TEST_POSTAL_CODE, "helper_type": "midwife"})
    ids = [b["id"] for b in response.json()]

    assert midwife["id"] in ids
    assert buddy["id"] not in ids


def test_list_with_unknown_help_type_gives_422():
    response = client.get("/buddies", params={"help_type": "medical_advice"})
    assert response.status_code == 422
