"""Add buddy tables: organisations, buddy_profiles, help_requests

Buddies from a non-profit (vzw) are the main goal of the app (team decision 7/12).
Decided 14/12: help types are a fixed list, the region is a Belgian postal code.

Written by hand (same result as --autogenerate, but with named constraints
and the check constraints, which autogenerate does not write).

Revision ID: d4f8a2c6e9b1
Revises: c7a2e5f8b1d3
Create Date: 2026-12-14 10:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'd4f8a2c6e9b1'
down_revision: Union[str, None] = 'c7a2e5f8b1d3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Same lists as HELP_TYPES and HELP_REQUEST_STATUSES in app/models.py.
# Copied on purpose: a migration must keep working even if the model changes later.
HELP_TYPES = ("groceries", "accompaniment", "household")
STATUSES = ("open", "accepted", "done", "cancelled")


def _in_list(column, values):
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


def upgrade() -> None:
    op.create_table(
        'organisations',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('contact_email', sa.String(length=255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id', name='organisations_pkey'),
        sa.UniqueConstraint('name', name='organisations_name_key'),
    )

    op.create_table(
        'buddy_profiles',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('organisation_id', sa.Uuid(), nullable=False),
        sa.Column('recognized', sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column('recognized_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('postal_code', sa.String(length=4), nullable=False),
        sa.Column('help_types', postgresql.ARRAY(sa.String(length=20)), nullable=False),
        sa.CheckConstraint(
            "help_types <@ ARRAY[" + ", ".join(repr(t) for t in HELP_TYPES) + "]::varchar[]",
            name='ck_buddy_profiles_help_types',
        ),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name='buddy_profiles_user_id_fkey'),
        sa.ForeignKeyConstraint(['organisation_id'], ['organisations.id'], name='buddy_profiles_organisation_id_fkey'),
        sa.PrimaryKeyConstraint('id', name='buddy_profiles_pkey'),
        sa.UniqueConstraint('user_id', name='buddy_profiles_user_id_key'),
    )
    op.create_index('ix_buddy_profiles_postal_code', 'buddy_profiles', ['postal_code'], unique=False)

    op.create_table(
        'help_requests',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('pregnant_user_id', sa.Uuid(), nullable=False),
        sa.Column('buddy_id', sa.Uuid(), nullable=True),
        sa.Column('type', sa.String(length=20), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('date', sa.Date(), nullable=False),
        sa.Column('time', sa.Time(), nullable=True),
        sa.Column('postal_code', sa.String(length=4), nullable=False),
        sa.Column('status', sa.String(length=20), server_default='open', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('accepted_at', sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(_in_list('type', HELP_TYPES), name='ck_help_requests_type'),
        sa.CheckConstraint(_in_list('status', STATUSES), name='ck_help_requests_status'),
        sa.ForeignKeyConstraint(['pregnant_user_id'], ['users.id'], name='help_requests_pregnant_user_id_fkey'),
        sa.ForeignKeyConstraint(['buddy_id'], ['buddy_profiles.id'], name='help_requests_buddy_id_fkey'),
        sa.PrimaryKeyConstraint('id', name='help_requests_pkey'),
    )
    op.create_index('ix_help_requests_pregnant_user_id', 'help_requests', ['pregnant_user_id'], unique=False)
    op.create_index('ix_help_requests_postal_code', 'help_requests', ['postal_code'], unique=False)
    op.create_index('ix_help_requests_status', 'help_requests', ['status'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_help_requests_status', table_name='help_requests')
    op.drop_index('ix_help_requests_postal_code', table_name='help_requests')
    op.drop_index('ix_help_requests_pregnant_user_id', table_name='help_requests')
    op.drop_table('help_requests')
    op.drop_index('ix_buddy_profiles_postal_code', table_name='buddy_profiles')
    op.drop_table('buddy_profiles')
    op.drop_table('organisations')
