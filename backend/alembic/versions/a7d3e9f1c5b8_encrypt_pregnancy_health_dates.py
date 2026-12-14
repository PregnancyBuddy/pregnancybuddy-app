"""Encrypt the health dates of a pregnancy (privacy, GDPR)

- pregnancies.due_date, last_period_date and birth_date: Date -> Text, encrypted with
  Fernet (app/encryption.py). Existing rows are encrypted here.
- pregnancies.delete_after stays a Date (the delete job compares it with today), but existing
  values are rounded up to the first day of the next month, so it does not reveal the due date.

Needs ENCRYPTION_KEY in the environment (backend/.env), the same key the app uses.
Downgrade decrypts the dates back to Date; the rounding of delete_after is not undone.

Written by hand (autogenerate cannot encrypt the existing data).

Revision ID: a7d3e9f1c5b8
Revises: f6c1a8e4b2d9
Create Date: 2026-12-14 13:50:00

"""
import os
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from cryptography.fernet import Fernet


# revision identifiers, used by Alembic.
revision: str = 'a7d3e9f1c5b8'
down_revision: Union[str, None] = 'f6c1a8e4b2d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# The columns that hold a health date.
COLUMNS = ("due_date", "last_period_date", "birth_date")


def _fernet() -> Fernet:
    """Fernet with the key from the environment (copied on purpose, not imported from app/,
    so this migration keeps working even if app/encryption.py changes later)."""
    key = os.environ.get("ENCRYPTION_KEY")
    if not key:
        raise RuntimeError("ENCRYPTION_KEY is not set: add it to backend/.env before running this migration.")
    return Fernet(key.encode())


def _convert_rows(convert) -> None:
    """Apply convert(text) to every non-empty health date of every pregnancy."""
    conn = op.get_bind()
    rows = conn.execute(sa.text(f"SELECT id, {', '.join(COLUMNS)} FROM pregnancies")).mappings().all()
    for row in rows:
        values = {column: convert(row[column]) for column in COLUMNS if row[column] is not None}
        if values:
            assignments = ", ".join(f"{column} = :{column}" for column in values)
            conn.execute(
                sa.text(f"UPDATE pregnancies SET {assignments} WHERE id = :id"), {**values, "id": row["id"]}
            )


def upgrade() -> None:
    fernet = _fernet()  # fail early, before changing anything, if the key is missing

    # 1. Date -> Text: '2027-06-01' stays readable for a moment ...
    for column in COLUMNS:
        op.alter_column(
            'pregnancies', column, existing_type=sa.Date(), type_=sa.Text(), postgresql_using=f'{column}::text'
        )
    # 2. ... and is encrypted right away, in the same transaction.
    _convert_rows(lambda text: fernet.encrypt(text.encode()).decode())

    # 3. delete_after: round up to the first day of the next month (15/06/2028 -> 01/07/2028).
    op.execute(
        "UPDATE pregnancies SET delete_after = (date_trunc('month', delete_after) + interval '1 month')::date "
        "WHERE delete_after IS NOT NULL"
    )


def downgrade() -> None:
    fernet = _fernet()

    # Decrypt to '2027-06-01' text, then turn the columns back into Date.
    _convert_rows(lambda token: fernet.decrypt(token.encode()).decode())
    for column in COLUMNS:
        op.alter_column(
            'pregnancies', column, existing_type=sa.Text(), type_=sa.Date(), postgresql_using=f'{column}::date'
        )
