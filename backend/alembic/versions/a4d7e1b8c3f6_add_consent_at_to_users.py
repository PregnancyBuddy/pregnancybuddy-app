"""Add users.consent_at (when the user agreed to the privacy terms)

Saved by Hassan's registration/login endpoints (consent screen A04 in the app).
Empty (NULL) = no consent yet; existing test users stay empty.

Written by hand.

Revision ID: a4d7e1b8c3f6
Revises: f3c6d9e2a5b7
Create Date: 2026-12-17 11:05:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a4d7e1b8c3f6'
down_revision: Union[str, None] = 'f3c6d9e2a5b7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('users', sa.Column('consent_at', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'consent_at')
