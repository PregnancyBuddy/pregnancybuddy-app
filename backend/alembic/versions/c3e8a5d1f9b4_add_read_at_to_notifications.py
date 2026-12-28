"""Add read_at to notifications (the bell on Home, screen V09)

read_at = when the user opened the notification in the app; empty = not read yet.
Existing notifications stay unread.

Written by hand.

Revision ID: c3e8a5d1f9b4
Revises: b7d2f4a8c1e6
Create Date: 2026-12-28 16:50:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c3e8a5d1f9b4'
down_revision: Union[str, None] = 'b7d2f4a8c1e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('notifications', sa.Column('read_at', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column('notifications', 'read_at')
