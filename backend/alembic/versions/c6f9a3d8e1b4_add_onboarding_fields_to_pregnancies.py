"""Add onboarding fields to pregnancies (screen V01)

Task 18: the app asks 4 things at onboarding: first child, work situation, municipality
and (later) postal code. All columns are nullable, so existing pregnancies stay valid.
Whether she lives in Brussels is not stored (see app/regions.py).

Written by hand with named constraints.

Revision ID: c6f9a3d8e1b4
Revises: b5e8f2c9d4a1
Create Date: 2026-12-17 15:10:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c6f9a3d8e1b4'
down_revision: Union[str, None] = 'b5e8f2c9d4a1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('pregnancies', sa.Column('first_child', sa.Boolean(), nullable=True))
    op.add_column('pregnancies', sa.Column('work_situation', sa.String(length=20), nullable=True))
    op.add_column('pregnancies', sa.Column('municipality', sa.String(length=100), nullable=True))
    op.add_column('pregnancies', sa.Column('postal_code', sa.String(length=4), nullable=True))
    op.create_check_constraint(
        'ck_pregnancies_work_situation',
        'pregnancies',
        "work_situation IN ('employee', 'self_employed', 'student', 'job_seeker', 'other')",
    )
    op.create_check_constraint(
        'ck_pregnancies_postal_code',
        'pregnancies',
        "postal_code ~ '^[0-9]{4}$'",
    )


def downgrade() -> None:
    op.drop_constraint('ck_pregnancies_postal_code', 'pregnancies', type_='check')
    op.drop_constraint('ck_pregnancies_work_situation', 'pregnancies', type_='check')
    op.drop_column('pregnancies', 'postal_code')
    op.drop_column('pregnancies', 'municipality')
    op.drop_column('pregnancies', 'work_situation')
    op.drop_column('pregnancies', 'first_child')
