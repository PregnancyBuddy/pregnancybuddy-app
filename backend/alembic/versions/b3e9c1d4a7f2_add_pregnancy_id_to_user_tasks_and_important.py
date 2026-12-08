"""Add pregnancy_id to user_tasks and important to task_rules

- user_tasks.pregnancy_id: every task belongs to one pregnancy (a next pregnancy gets new tasks).
  ON DELETE CASCADE: deleting a pregnancy (privacy, after 12 months) deletes its tasks.
- task_rules.important: important tasks are still created when their weeks have already passed.

Written by hand (same result as --autogenerate, but with named constraints).

Revision ID: b3e9c1d4a7f2
Revises: 69904a1b6142
Create Date: 2026-12-08 10:10:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b3e9c1d4a7f2'
down_revision: Union[str, None] = '69904a1b6142'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # server_default false: existing task rules become "not important".
    op.add_column(
        'task_rules',
        sa.Column('important', sa.Boolean(), server_default=sa.false(), nullable=False),
    )
    # NOT NULL is safe: user_tasks is still empty (no endpoint creates tasks yet).
    op.add_column('user_tasks', sa.Column('pregnancy_id', sa.Uuid(), nullable=False))
    op.create_index('ix_user_tasks_pregnancy_id', 'user_tasks', ['pregnancy_id'], unique=False)
    op.create_foreign_key(
        'user_tasks_pregnancy_id_fkey', 'user_tasks', 'pregnancies',
        ['pregnancy_id'], ['id'], ondelete='CASCADE',
    )


def downgrade() -> None:
    op.drop_constraint('user_tasks_pregnancy_id_fkey', 'user_tasks', type_='foreignkey')
    op.drop_index('ix_user_tasks_pregnancy_id', table_name='user_tasks')
    op.drop_column('user_tasks', 'pregnancy_id')
    op.drop_column('task_rules', 'important')
