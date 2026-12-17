"""Security: password hashing (Argon2), login tokens (JWT) and the current user.

- Passwords are never stored: only an Argon2 hash. Even with the database,
  nobody can read the passwords back.
- After login the app gets a token (JWT), signed with JWT_SECRET. The app sends it
  with every request in the header:  Authorization: Bearer <token>
- get_current_user() is a FastAPI dependency: it reads the token and returns the user,
  or answers 401. require_role() answers 403 when the user has another role.

JWT_SECRET comes from backend/.env (never committed). Make one with:
    python -c "import secrets; print(secrets.token_urlsafe(48))"
"""
import os
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User

JWT_ALGORITHM = "HS256"
TOKEN_LIFETIME = timedelta(days=7)  # the user stays logged in for a week on her phone

_hasher = PasswordHasher()
_bearer = HTTPBearer(auto_error=False)


# --- Passwords --------------------------------------------------------------------


def hash_password(password: str) -> str:
    """Return the Argon2 hash of a password (different every time, thanks to a random salt)."""
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    """True if the password belongs to the hash; never raises an error."""
    try:
        return _hasher.verify(password_hash, password)
    except (VerificationError, InvalidHashError):
        return False


# --- Tokens -----------------------------------------------------------------------


def _secret() -> str:
    """The JWT_SECRET from the environment; a clear error if it is missing."""
    secret = os.environ.get("JWT_SECRET")
    if not secret:
        raise RuntimeError("JWT_SECRET is not set. Add it to backend/.env (see app/security.py).")
    return secret


def create_access_token(user: User) -> str:
    """Make a signed token with the user id and role, valid for TOKEN_LIFETIME."""
    now = datetime.now(timezone.utc)
    payload = {"sub": str(user.id), "role": user.role, "iat": now, "exp": now + TOKEN_LIFETIME}
    return jwt.encode(payload, _secret(), algorithm=JWT_ALGORITHM)


def read_access_token(token: str) -> uuid.UUID:
    """Return the user id inside a token. Raises ValueError if the token is invalid or expired."""
    try:
        payload = jwt.decode(token, _secret(), algorithms=[JWT_ALGORITHM])
        return uuid.UUID(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError) as error:
        raise ValueError("Invalid token") from error


# --- Current user -----------------------------------------------------------------


def _unauthorized() -> HTTPException:
    """The 401 answer, with the header that tells the client to send a Bearer token."""
    return HTTPException(
        status_code=401, detail="Not logged in", headers={"WWW-Authenticate": "Bearer"}
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> User:
    """FastAPI dependency: the logged-in user. 401 without a valid token or for an inactive user."""
    if credentials is None:
        raise _unauthorized()
    try:
        user_id = read_access_token(credentials.credentials)
    except ValueError:
        raise _unauthorized()

    user = db.get(User, user_id)
    if user is None or user.status != "active":
        raise _unauthorized()
    return user


def require_role(user: User, *roles: str) -> None:
    """403 if the logged-in user does not have one of these roles."""
    if user.role not in roles:
        raise HTTPException(status_code=403, detail="Not allowed for your role")
