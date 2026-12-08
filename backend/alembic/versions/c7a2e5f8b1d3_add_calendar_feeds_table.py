"""Add calendar_feeds table (secret iCal link per user)

Written by hand (same result as --autogenerate, but with named constraints).

Revision ID: c7a2e5f8b1d3
Revises: b3e9c1d4a7f2
Create Date: 2026-12-08 10:45:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c7a2e5f8b1d3'
down_revision: Union[str, None] = 'b3e9c1d4a7f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'calendar_feeds',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('token', sa.String(length=64), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name='calendar_feeds_user_id_fkey'),
        sa.PrimaryKeyConstraint('id', name='calendar_feeds_pkey'),
        sa.UniqueConstraint('token', name='calendar_feeds_token_key'),
    )
    op.create_index('ix_calendar_feeds_user_id', 'calendar_feeds', ['user_id'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_calendar_feeds_user_id', table_name='calendar_feeds')
    op.drop_table('calendar_feeds')
