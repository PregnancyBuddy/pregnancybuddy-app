"""Allow one reminder per task per day (daily reminders)

Decided 14/12: a task that is not done gets a reminder every day during the last
7 days before its deadline. So the unique rule becomes (task, kind, day)
instead of (task, kind).

Written by hand with named constraints.

Revision ID: c9f3a1d5e7b2
Revises: b8e2f4a6c1d7
Create Date: 2026-12-14 14:15:00

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'c9f3a1d5e7b2'
down_revision: Union[str, None] = 'b8e2f4a6c1d7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_constraint('uq_notifications_user_task_kind', 'notifications', type_='unique')
    op.create_unique_constraint(
        'uq_notifications_user_task_kind_send_on', 'notifications', ['user_task_id', 'kind', 'send_on']
    )


def downgrade() -> None:
    # Note: fails if a task already has more than one reminder; delete those rows first.
    op.drop_constraint('uq_notifications_user_task_kind_send_on', 'notifications', type_='unique')
    op.create_unique_constraint('uq_notifications_user_task_kind', 'notifications', ['user_task_id', 'kind'])
