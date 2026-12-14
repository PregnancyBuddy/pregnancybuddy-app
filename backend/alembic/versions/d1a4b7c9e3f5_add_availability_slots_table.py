"""Add availability_slots table (free time slots of a helper)

Team decision 14/12 (proposal of Hassan): help requests become appointments. A helper
(buddy or midwife) publishes free time slots; a pregnant woman books one of them.
Deleted together with the helper's profile (ON DELETE CASCADE).

Written by hand with named constraints.

Revision ID: d1a4b7c9e3f5
Revises: c9f3a1d5e7b2
Create Date: 2026-12-14 15:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd1a4b7c9e3f5'
down_revision: Union[str, None] = 'c9f3a1d5e7b2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'availability_slots',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('helper_id', sa.Uuid(), nullable=False),
        sa.Column('starts_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('ends_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.CheckConstraint('ends_at > starts_at', name='ck_availability_slots_period'),
        sa.ForeignKeyConstraint(
            ['helper_id'], ['buddy_profiles.id'], name='availability_slots_helper_id_fkey', ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id', name='availability_slots_pkey'),
        sa.UniqueConstraint('helper_id', 'starts_at', name='uq_availability_slots_helper_start'),
        sa.UniqueConstraint('id', 'helper_id', name='uq_availability_slots_id_helper'),
    )
    op.create_index('ix_availability_slots_helper_id', 'availability_slots', ['helper_id'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_availability_slots_helper_id', table_name='availability_slots')
    op.drop_table('availability_slots')
