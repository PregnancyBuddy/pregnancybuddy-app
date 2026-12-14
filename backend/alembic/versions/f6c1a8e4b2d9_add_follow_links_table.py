"""Add follow_links table (secret link for family and friends)

Family and friends follow the pregnancy with a secret link, without an account.
The pregnant woman chooses per link what they see (timeline and/or planning).
Deleted together with the pregnancy (ON DELETE CASCADE).

Written by hand (same result as --autogenerate, but with named constraints).

Revision ID: f6c1a8e4b2d9
Revises: e5b9d3f7a2c4
Create Date: 2026-12-14 11:45:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f6c1a8e4b2d9'
down_revision: Union[str, None] = 'e5b9d3f7a2c4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'follow_links',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('pregnancy_id', sa.Uuid(), nullable=False),
        sa.Column('token', sa.String(length=64), nullable=False),
        sa.Column('name', sa.String(length=50), nullable=False),
        sa.Column('show_timeline', sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column('show_planning', sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ['pregnancy_id'], ['pregnancies.id'],
            name='follow_links_pregnancy_id_fkey', ondelete='CASCADE',
        ),
        sa.PrimaryKeyConstraint('id', name='follow_links_pkey'),
        sa.UniqueConstraint('token', name='follow_links_token_key'),
    )
    op.create_index('ix_follow_links_pregnancy_id', 'follow_links', ['pregnancy_id'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_follow_links_pregnancy_id', table_name='follow_links')
    op.drop_table('follow_links')
