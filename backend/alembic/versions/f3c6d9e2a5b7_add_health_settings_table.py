"""Add health_settings table (optional basic health settings, encrypted)

Team decision 7/12: a user may fill in basic settings (allergies, conditions such as
diabetes, a note) for professionals. Optional, one row per user, deleted with the user.
The three text columns are encrypted by the app (EncryptedText in app/encryption.py),
so they are plain Text columns here.

Written by hand with named constraints.

Revision ID: f3c6d9e2a5b7
Revises: e2b5c8d1f4a6
Create Date: 2026-12-17 09:50:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f3c6d9e2a5b7'
down_revision: Union[str, None] = 'e2b5c8d1f4a6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'health_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('allergies', sa.Text(), nullable=True),
        sa.Column('conditions', sa.Text(), nullable=True),
        sa.Column('note', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name='health_settings_user_id_fkey', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name='health_settings_pkey'),
        sa.UniqueConstraint('user_id', name='health_settings_user_id_key'),
    )


def downgrade() -> None:
    op.drop_table('health_settings')
