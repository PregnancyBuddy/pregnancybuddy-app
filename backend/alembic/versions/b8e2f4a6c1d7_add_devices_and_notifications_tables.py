"""Add devices and notifications tables (reminders, task 5)

- devices: the Expo push token of a user's phone (POST /devices), deleted with the user.
- notifications: one planned reminder per task (send_on, sent_at); the push text is generic,
  so no health information is stored here. Deleted with the user or the task.

Written by hand (same result as --autogenerate, but with named constraints and the checks).

Revision ID: b8e2f4a6c1d7
Revises: a7d3e9f1c5b8
Create Date: 2026-12-14 14:05:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b8e2f4a6c1d7'
down_revision: Union[str, None] = 'a7d3e9f1c5b8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Copied from app/models.py on purpose: a migration must keep working even if the model changes later.
DEVICE_PLATFORMS = ("ios", "android")
NOTIFICATION_KINDS = ("task_reminder",)


def _in_list(column, values):
    """SQL check: column IN ('a', 'b')."""
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


def upgrade() -> None:
    op.create_table(
        'devices',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('push_token', sa.String(length=255), nullable=False),
        sa.Column('platform', sa.String(length=10), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('last_seen_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.CheckConstraint(_in_list('platform', DEVICE_PLATFORMS), name='ck_devices_platform'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name='devices_user_id_fkey', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name='devices_pkey'),
        sa.UniqueConstraint('push_token', name='devices_push_token_key'),
    )
    op.create_index('ix_devices_user_id', 'devices', ['user_id'], unique=False)

    op.create_table(
        'notifications',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('user_task_id', sa.Uuid(), nullable=True),
        sa.Column('kind', sa.String(length=30), nullable=False),
        sa.Column('send_on', sa.Date(), nullable=False),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.CheckConstraint(_in_list('kind', NOTIFICATION_KINDS), name='ck_notifications_kind'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name='notifications_user_id_fkey', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(
            ['user_task_id'], ['user_tasks.id'], name='notifications_user_task_id_fkey', ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id', name='notifications_pkey'),
        sa.UniqueConstraint('user_task_id', 'kind', name='uq_notifications_user_task_kind'),
    )
    op.create_index('ix_notifications_user_id', 'notifications', ['user_id'], unique=False)
    op.create_index('ix_notifications_send_on', 'notifications', ['send_on'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_notifications_send_on', table_name='notifications')
    op.drop_index('ix_notifications_user_id', table_name='notifications')
    op.drop_table('notifications')
    op.drop_index('ix_devices_user_id', table_name='devices')
    op.drop_table('devices')
