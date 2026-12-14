"""Add helper types: buddy (practical help) and midwife (medical help)

Team decision 14/12: buddy_profiles holds two kinds of helpers.
- buddy   = mantelzorger: only practical help, always belongs to a vzw, free;
- midwife = vroedvrouw: only medical help (home visit), with a vzw or independent.

Changes:
1. new column buddy_profiles.helper_type ('buddy' | 'midwife'); existing rows become 'buddy';
2. buddy_profiles.organisation_id may be empty, but only for a midwife;
3. new help type 'medical_visit' in buddy_profiles.help_types and help_requests.type;
   a buddy never has 'medical_visit', a midwife only has 'medical_visit'.

Written by hand with named constraints (autogenerate does not write check constraints).

Revision ID: e5b9d3f7a2c4
Revises: d4f8a2c6e9b1
Create Date: 2026-12-14 11:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e5b9d3f7a2c4'
down_revision: Union[str, None] = 'd4f8a2c6e9b1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Copied from app/models.py on purpose: a migration must keep working even if the model changes later.
HELPER_TYPES = ("buddy", "midwife")
PRACTICAL_HELP_TYPES = ("groceries", "accompaniment", "household")
MEDICAL_HELP_TYPES = ("medical_visit",)
OLD_HELP_TYPES = PRACTICAL_HELP_TYPES
NEW_HELP_TYPES = PRACTICAL_HELP_TYPES + MEDICAL_HELP_TYPES


def _in_list(column, values):
    """SQL check: column IN ('a', 'b')."""
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


def _sql_array(values):
    """SQL text array: ARRAY['a', 'b']::varchar[]."""
    return "ARRAY[" + ", ".join(repr(v) for v in values) + "]::varchar[]"


def upgrade() -> None:
    # 1. helper_type: the server_default fills the existing rows with 'buddy',
    #    then we remove it again (the app always sends a value, see the model default).
    op.add_column(
        'buddy_profiles',
        sa.Column('helper_type', sa.String(length=20), server_default='buddy', nullable=False),
    )
    op.alter_column('buddy_profiles', 'helper_type', server_default=None)
    op.create_check_constraint(
        'ck_buddy_profiles_helper_type', 'buddy_profiles', _in_list('helper_type', HELPER_TYPES)
    )

    # 2. organisation_id may be empty, but only for a midwife (independent midwife).
    op.alter_column('buddy_profiles', 'organisation_id', existing_type=sa.Uuid(), nullable=True)
    op.create_check_constraint(
        'ck_buddy_profiles_organisation',
        'buddy_profiles',
        "helper_type = 'midwife' OR organisation_id IS NOT NULL",
    )

    # 3. add 'medical_visit' to the allowed help types (drop + create the checks again).
    op.drop_constraint('ck_buddy_profiles_help_types', 'buddy_profiles', type_='check')
    op.create_check_constraint(
        'ck_buddy_profiles_help_types', 'buddy_profiles', f"help_types <@ {_sql_array(NEW_HELP_TYPES)}"
    )
    op.drop_constraint('ck_help_requests_type', 'help_requests', type_='check')
    op.create_check_constraint('ck_help_requests_type', 'help_requests', _in_list('type', NEW_HELP_TYPES))

    # A buddy only gives practical help, a midwife only medical help.
    op.create_check_constraint(
        'ck_buddy_profiles_helper_help_types',
        'buddy_profiles',
        f"(helper_type = 'buddy' AND help_types <@ {_sql_array(PRACTICAL_HELP_TYPES)})"
        f" OR (helper_type = 'midwife' AND help_types <@ {_sql_array(MEDICAL_HELP_TYPES)})",
    )


def downgrade() -> None:
    # Note: this fails if there are midwives or 'medical_visit' requests in the database
    # (the old rules do not allow them). Delete those rows first.
    op.drop_constraint('ck_buddy_profiles_helper_help_types', 'buddy_profiles', type_='check')

    op.drop_constraint('ck_help_requests_type', 'help_requests', type_='check')
    op.create_check_constraint('ck_help_requests_type', 'help_requests', _in_list('type', OLD_HELP_TYPES))
    op.drop_constraint('ck_buddy_profiles_help_types', 'buddy_profiles', type_='check')
    op.create_check_constraint(
        'ck_buddy_profiles_help_types', 'buddy_profiles', f"help_types <@ {_sql_array(OLD_HELP_TYPES)}"
    )

    op.drop_constraint('ck_buddy_profiles_organisation', 'buddy_profiles', type_='check')
    op.alter_column('buddy_profiles', 'organisation_id', existing_type=sa.Uuid(), nullable=False)

    op.drop_constraint('ck_buddy_profiles_helper_type', 'buddy_profiles', type_='check')
    op.drop_column('buddy_profiles', 'helper_type')
