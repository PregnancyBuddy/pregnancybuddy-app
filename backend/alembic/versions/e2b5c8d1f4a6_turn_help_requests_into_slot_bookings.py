"""Turn help requests into bookings of a time slot

Team decision 14/12: a pregnant woman books one free slot of a chosen helper.
- new column slot_id (NOT NULL) and buddy_id becomes NOT NULL;
- composite FK (slot_id, buddy_id) -> availability_slots (id, helper_id): the slot must
  belong to the chosen helper; a booked slot cannot be deleted (RESTRICT);
- columns date and time are dropped (they are in the slot now);
- statuses: requested, accepted, declined, done, cancelled ('open' becomes 'requested');
- partial unique index: one slot has at most one 'requested' or 'accepted' request;
- notifications: new kind 'booking_request' (the helper is told about a new booking).

IMPORTANT: help_requests only holds test data (no endpoint used it yet), so this migration
DELETES all existing rows before adding the NOT NULL columns. The downgrade does the same.

Written by hand with named constraints.

Revision ID: e2b5c8d1f4a6
Revises: d1a4b7c9e3f5
Create Date: 2026-12-14 15:05:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e2b5c8d1f4a6'
down_revision: Union[str, None] = 'd1a4b7c9e3f5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Copied from app/models.py on purpose: a migration must keep working even if the model changes later.
OLD_STATUSES = ("open", "accepted", "done", "cancelled")
NEW_STATUSES = ("requested", "accepted", "declined", "done", "cancelled")
ACTIVE_STATUSES = ("requested", "accepted")
OLD_NOTIFICATION_KINDS = ("task_reminder",)
NEW_NOTIFICATION_KINDS = ("task_reminder", "booking_request")


def _in_list(column, values):
    """SQL check: column IN ('a', 'b')."""
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


def upgrade() -> None:
    # Only test data: delete it, so the new NOT NULL columns can be added.
    op.execute("DELETE FROM help_requests")

    # 1. The booked slot, and the helper is now always known.
    op.add_column('help_requests', sa.Column('slot_id', sa.Uuid(), nullable=False))
    op.alter_column('help_requests', 'buddy_id', existing_type=sa.Uuid(), nullable=False)
    op.create_foreign_key(
        'fk_help_requests_slot_helper',
        'help_requests', 'availability_slots',
        ['slot_id', 'buddy_id'], ['id', 'helper_id'],
        ondelete='RESTRICT',
    )

    # 2. Date and time are in the slot now.
    op.drop_column('help_requests', 'date')
    op.drop_column('help_requests', 'time')

    # 3. New statuses ('open' -> 'requested'; no rows left, but kept for clarity).
    op.drop_constraint('ck_help_requests_status', 'help_requests', type_='check')
    op.execute("UPDATE help_requests SET status = 'requested' WHERE status = 'open'")
    op.create_check_constraint('ck_help_requests_status', 'help_requests', _in_list('status', NEW_STATUSES))
    op.alter_column(
        'help_requests', 'status', existing_type=sa.String(length=20), server_default='requested'
    )

    # 4. A slot is never booked twice at the same time.
    op.create_index(
        'uq_help_requests_active_slot', 'help_requests', ['slot_id'],
        unique=True, postgresql_where=sa.text(_in_list('status', ACTIVE_STATUSES)),
    )

    # 5. Notifications: the helper gets a notification when a slot is booked.
    op.drop_constraint('ck_notifications_kind', 'notifications', type_='check')
    op.create_check_constraint('ck_notifications_kind', 'notifications', _in_list('kind', NEW_NOTIFICATION_KINDS))


def downgrade() -> None:
    # Bookings cannot be turned back into the old form: delete them (test data only).
    op.execute("DELETE FROM help_requests")
    op.execute("DELETE FROM notifications WHERE kind = 'booking_request'")

    op.drop_constraint('ck_notifications_kind', 'notifications', type_='check')
    op.create_check_constraint('ck_notifications_kind', 'notifications', _in_list('kind', OLD_NOTIFICATION_KINDS))

    op.drop_index('uq_help_requests_active_slot', table_name='help_requests')

    op.alter_column('help_requests', 'status', existing_type=sa.String(length=20), server_default='open')
    op.drop_constraint('ck_help_requests_status', 'help_requests', type_='check')
    op.create_check_constraint('ck_help_requests_status', 'help_requests', _in_list('status', OLD_STATUSES))

    op.add_column('help_requests', sa.Column('date', sa.Date(), nullable=False))
    op.add_column('help_requests', sa.Column('time', sa.Time(), nullable=True))

    op.drop_constraint('fk_help_requests_slot_helper', 'help_requests', type_='foreignkey')
    op.alter_column('help_requests', 'buddy_id', existing_type=sa.Uuid(), nullable=True)
    op.drop_column('help_requests', 'slot_id')
