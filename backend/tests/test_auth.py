"""API tests for the login endpoints (register, login, me, consent).

These tests use the real database, so run them inside Docker
(needs JWT_SECRET in backend/.env):
    docker compose exec api pytest

Each test uses its own e-mail addresses and deletes those users afterwards.
"""
import uuid
import jwt
import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import User
from app.security import JWT_ALGORITHM, _secret

client = TestClient(app)

PASSWORD = "veilig-wachtwoord-123"


# --- Fixtures ---------------------------------------------------------------------


@pytest.fixture
def emails():
    """A list of test e-mail addresses; the users with these addresses are deleted afterwards."""
    used = []
    yield used

    with SessionLocal() as db:
        db.query(User).filter(User.email.in_(used)).delete(synchronize_session=False)
        db.commit()


@pytest.fixture
def new_email(emails):
    """A fresh test e-mail address."""

    def _new():
        email = f"test-{uuid.uuid4()}@pregnancybuddy.test"
        emails.append(email)
        return email

    return _new


def register(email, role="pregnant", password=PASSWORD, **extra):
    """Register a user and return the response."""
    body = {"first_name": "Sara", "email": email, "password": password, "role": role, **extra}
    return client.post("/auth/register", json=body)


def bearer(token):
    """The header with the login token."""
    return {"Authorization": f"Bearer {token}"}


# --- Register ---------------------------------------------------------------------


def test_register_gives_201_with_token_and_user(new_email):
    email = new_email()

    response = register(email)

    assert response.status_code == 201
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["email"] == email
    assert body["user"]["role"] == "pregnant"
    assert body["user"]["consent_at"] is None
    assert "password_hash" not in body["user"]


def test_password_is_stored_as_argon2_hash(new_email):
    email = new_email()
    register(email)

    with SessionLocal() as db:
        stored = db.query(User).filter_by(email=email).one().password_hash
    assert stored.startswith("$argon2")
    assert PASSWORD not in stored


@pytest.mark.parametrize("role", ["buddy", "midwife"])
def test_register_as_helper(new_email, role):
    response = register(new_email(), role=role)
    assert response.json()["user"]["role"] == role


def test_register_with_consent_saves_the_date(new_email):
    response = register(new_email(), consent=True)
    assert response.json()["user"]["consent_at"] is not None


def test_same_email_twice_gives_409(new_email):
    email = new_email()
    register(email)

    response = register(email.upper())  # e-mail addresses are not case sensitive
    assert response.status_code == 409


@pytest.mark.parametrize("field, value", [
    ("password", "kort"),          # shorter than 8 characters
    ("role", "admin"),             # nobody can register as admin
    ("email", "geen-email"),       # not an e-mail address
    ("first_name", "   "),         # empty first name
])
def test_register_with_invalid_data_gives_422(new_email, field, value):
    body = {"first_name": "Sara", "email": new_email(), "password": PASSWORD, "role": "pregnant"}
    body[field] = value
    assert client.post("/auth/register", json=body).status_code == 422


# --- Login ------------------------------------------------------------------------


def test_login_gives_a_token(new_email):
    email = new_email()
    register(email)

    response = client.post("/auth/login", json={"email": f"  {email.upper()} ", "password": PASSWORD})

    assert response.status_code == 200
    assert response.json()["user"]["email"] == email


def test_login_with_wrong_password_gives_401(new_email):
    email = new_email()
    register(email)

    response = client.post("/auth/login", json={"email": email, "password": "fout-wachtwoord"})
    assert response.status_code == 401


def test_login_with_unknown_email_gives_401():
    body = {"email": "niemand@pregnancybuddy.test", "password": PASSWORD}
    response = client.post("/auth/login", json=body)
    assert response.status_code == 401


# --- Me and consent ---------------------------------------------------------------


def test_me_with_token(new_email):
    email = new_email()
    token = register(email).json()["access_token"]

    response = client.get("/auth/me", headers=bearer(token))

    assert response.status_code == 200
    assert response.json()["email"] == email


def test_me_without_token_gives_401():
    assert client.get("/auth/me").status_code == 401


def test_me_with_invalid_token_gives_401():
    assert client.get("/auth/me", headers=bearer("geen-echt-token")).status_code == 401


def test_me_with_expired_token_gives_401(new_email):
    user_id = register(new_email()).json()["user"]["id"]
    expired = jwt.encode({"sub": user_id, "exp": 0}, _secret(), algorithm=JWT_ALGORITHM)
    assert client.get("/auth/me", headers=bearer(expired)).status_code == 401


def test_consent_saves_the_date_once(new_email):
    token = register(new_email()).json()["access_token"]

    first = client.post("/auth/consent", headers=bearer(token)).json()
    second = client.post("/auth/consent", headers=bearer(token)).json()

    assert first["consent_at"] is not None
    assert second["consent_at"] == first["consent_at"]  # the first date is kept


def test_consent_without_token_gives_401():
    assert client.post("/auth/consent").status_code == 401


# --- Delete account ---------------------------------------------------------------


def test_delete_me_removes_the_account(new_email):
    email = new_email()
    token = register(email).json()["access_token"]

    assert client.delete("/auth/me", headers=bearer(token)).status_code == 204
    assert client.get("/auth/me", headers=bearer(token)).status_code == 401  # token stops working
    login = client.post("/auth/login", json={"email": email, "password": PASSWORD})
    assert login.status_code == 401


def test_delete_me_without_token_gives_401():
    assert client.delete("/auth/me").status_code == 401
