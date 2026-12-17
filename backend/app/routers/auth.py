"""Login endpoints: register, log in, who am I, privacy consent.

POST /auth/register  -> new account (screen A02), returns a token
POST /auth/login     -> e-mail + password (screen A03), returns a token
GET  /auth/me        -> the logged-in user (needs the token)
POST /auth/consent   -> the user agrees to the privacy terms (screen A04, needs the token)
DELETE /auth/me      -> delete the account and all personal data (needs the token)
"""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.privacy import delete_account
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserRead
from app.security import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


# --- Helpers ----------------------------------------------------------------------


def _auth_response(user: User) -> AuthResponse:
    """Token + user, the answer of register and login."""
    return AuthResponse(access_token=create_access_token(user), user=UserRead.model_validate(user))


# --- Endpoints --------------------------------------------------------------------


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    """Create an account and log in at once. 409 if the e-mail address is already used.

    The password is stored only as an Argon2 hash.
    """
    # 1. The e-mail address must be free
    if db.query(User).filter_by(email=data.email).first() is not None:
        raise HTTPException(status_code=409, detail="E-mail address already registered")

    # 2. Save the user
    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        role=data.role,
        first_name=data.first_name,
        language=data.language,
        status="active",
        consent_at=datetime.now(timezone.utc) if data.consent else None,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:  # the same e-mail registered at the same moment
        db.rollback()
        raise HTTPException(status_code=409, detail="E-mail address already registered")
    db.refresh(user)

    # 3. Answer with a token, so the app is logged in right away
    return _auth_response(user)


@router.post("/login", response_model=AuthResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    """Log in with e-mail and password. 401 with the same message for a wrong e-mail or password."""
    user = db.query(User).filter_by(email=data.email).first()
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Wrong e-mail address or password")
    if user.status != "active":
        raise HTTPException(status_code=403, detail="This account is not active")
    return _auth_response(user)


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)) -> User:
    """Return the logged-in user. 401 without a valid token."""
    return user


@router.post("/consent", response_model=UserRead)
def give_consent(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> User:
    """Save that the logged-in user agrees to the privacy terms. The first date is kept."""
    if user.consent_at is None:
        user.consent_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(user)
    return user


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_me(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    """Delete the logged-in account and all its personal data (GDPR right to be forgotten).

    Appointments are only kept as anonymous counts. The token stops working.
    """
    delete_account(db, user)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
