"""Add help_request_stats table (anonymous monthly counts of help requests)

Task 15, Hassan's retention plan: before old help_requests are deleted (GDPR storage
limitation), app/privacy.py adds them to these anonymous counts, so reports stay possible.
Only month, region (2 digits), help type, status and a count: no personal data and no
foreign keys. Rows are never deleted.

Written by hand with named constraints.

Revision ID: b5e8f2c9d4a1
Revises: a4d7e1b8c3f6
Create Date: 2026-12-17 11:50:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b5e8f2c9d4a1'
down_revision: Union[str, None] = 'a4d7e1b8c3f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'help_request_stats',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('month', sa.Date(), nullable=False),
        sa.Column('region', sa.String(length=2), nullable=False),
        sa.Column('help_type', sa.String(length=20), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('count', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.CheckConstraint("region ~ '^[0-9]{2}$'", name='ck_help_request_stats_region'),
        sa.CheckConstraint(
            "help_type IN ('groceries', 'accompaniment', 'household', 'medical_visit')",
            name='ck_help_request_stats_help_type',
        ),
        sa.CheckConstraint(
            "status IN ('requested', 'accepted', 'declined', 'done', 'cancelled')",
            name='ck_help_request_stats_status',
        ),
        sa.CheckConstraint('count >= 0', name='ck_help_request_stats_count'),
        sa.PrimaryKeyConstraint('id', name='help_request_stats_pkey'),
        sa.UniqueConstraint('month', 'region', 'help_type', 'status', name='uq_help_request_stats_group'),
    )


def downgrade() -> None:
    op.drop_table('help_request_stats')
