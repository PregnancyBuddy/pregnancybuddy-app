"""Encryption of health data in the database (privacy, GDPR).

Health data (the pregnancy dates and the basic health settings) is stored encrypted: someone who reads the
database directly only sees random text, never the real value. We use Fernet from the
`cryptography` package (AES + a check that nobody changed the text).

The key comes from the environment variable ENCRYPTION_KEY (backend/.env, never committed).
Without the key the data cannot be read back, so never lose it and never share it publicly.

Make a new key once with:
    docker compose exec api python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
"""
import os
from datetime import date
from functools import lru_cache

from cryptography.fernet import Fernet
from sqlalchemy import Text
from sqlalchemy.types import TypeDecorator


@lru_cache
def get_fernet() -> Fernet:
    """Return the Fernet object made from ENCRYPTION_KEY. Read once, then remembered.

    Raises a clear error if the key is missing or not a valid Fernet key.
    """
    key = os.environ.get("ENCRYPTION_KEY")
    if not key:
        raise RuntimeError(
            "ENCRYPTION_KEY is not set. Add it to backend/.env (see app/encryption.py for how to make one)."
        )
    try:
        return Fernet(key.encode())
    except ValueError as error:
        raise RuntimeError("ENCRYPTION_KEY is not a valid Fernet key (32 url-safe base64 bytes).") from error


def encrypt_text(text: str) -> str:
    """Encrypt a text; the result is different every time, even for the same text."""
    return get_fernet().encrypt(text.encode()).decode()


def decrypt_text(token: str) -> str:
    """Decrypt a text made by encrypt_text(). Fails if the key is wrong or the text was changed."""
    return get_fernet().decrypt(token.encode()).decode()


class EncryptedDate(TypeDecorator):
    """Column type: a date in Python, encrypted text in the database.

    Use it in app/models.py instead of Date; the model still says Mapped[date | None],
    so the rest of the code (planning, routers) keeps working with normal dates.
    Note: the database cannot compare or sort these dates (it only sees random text).
    """

    impl = Text
    cache_ok = True  # the type has no settings, so SQLAlchemy may reuse it

    def process_bind_param(self, value: date | None, dialect) -> str | None:
        """Python -> database: '2027-06-01' encrypted."""
        if value is None:
            return None
        return encrypt_text(value.isoformat())

    def process_result_value(self, value: str | None, dialect) -> date | None:
        """Database -> Python: decrypt and turn back into a date."""
        if value is None:
            return None
        return date.fromisoformat(decrypt_text(value))


class EncryptedText(TypeDecorator):
    """Column type: a normal text in Python, encrypted text in the database.

    Used for the basic health settings (allergies, conditions, note). Same key as EncryptedDate.
    Note: the database cannot search in these texts (it only sees random text).
    """

    impl = Text
    cache_ok = True  # the type has no settings, so SQLAlchemy may reuse it

    def process_bind_param(self, value: str | None, dialect) -> str | None:
        """Python -> database: encrypt the text."""
        if value is None:
            return None
        return encrypt_text(value)

    def process_result_value(self, value: str | None, dialect) -> str | None:
        """Database -> Python: decrypt the text."""
        if value is None:
            return None
        return decrypt_text(value)
