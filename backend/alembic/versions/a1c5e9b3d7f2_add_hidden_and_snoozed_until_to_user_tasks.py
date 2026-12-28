"""Add hidden and snoozed_until to user_tasks (task buttons "not for me" and "later")

The app (task screens V04 and V05) lets the woman hide a task or postpone it a few days.
- hidden: "not for me"; existing tasks get false;
- snoozed_until: "later", the task comes back on this day; empty = not postponed.
"Other date" needs no column: the endpoint changes the existing deadline.

Written by hand.

Revision ID: a1c5e9b3d7f2
Revises: 2e0c12f27462
Create Date: 2026-12-28 16:30:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1c5e9b3d7f2'
down_revision: Union[str, None] = '2e0c12f27462'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('user_tasks', sa.Column('hidden', sa.Boolean(), server_default=sa.text('false'), nullable=False))
    op.add_column('user_tasks', sa.Column('snoozed_until', sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column('user_tasks', 'snoozed_until')
    op.drop_column('user_tasks', 'hidden')
