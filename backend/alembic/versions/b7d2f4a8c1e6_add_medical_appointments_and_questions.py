"""Add medical_appointments and appointment_questions (screens V23 and V06)

- medical_appointments: the woman's own appointments (midwife, ultrasound, blood test...).
  Not the appointments with a buddy: those are help_requests.
- appointment_questions: questions she wants to ask at her next appointment.
Both belong to a pregnancy and are deleted together with it. Free text (title, location,
question) is encrypted by the app (EncryptedText), so it is plain Text here.

Written by hand with named constraints.

Revision ID: b7d2f4a8c1e6
Revises: a1c5e9b3d7f2
Create Date: 2026-12-28 16:40:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b7d2f4a8c1e6'
down_revision: Union[str, None] = 'a1c5e9b3d7f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'medical_appointments',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('pregnancy_id', sa.Uuid(), nullable=False),
        sa.Column('kind', sa.String(length=20), nullable=False),
        sa.Column('starts_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('title', sa.Text(), nullable=True),
        sa.Column('location', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.CheckConstraint(
            "kind IN ('midwife', 'gynaecologist', 'ultrasound', 'blood_test', 'other')",
            name='ck_medical_appointments_kind',
        ),
        sa.ForeignKeyConstraint(
            ['pregnancy_id'], ['pregnancies.id'], name='medical_appointments_pregnancy_id_fkey', ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id', name='medical_appointments_pkey'),
    )
    op.create_index('ix_medical_appointments_pregnancy_id', 'medical_appointments', ['pregnancy_id'])
    op.create_table(
        'appointment_questions',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('pregnancy_id', sa.Uuid(), nullable=False),
        sa.Column('text', sa.Text(), nullable=False),
        sa.Column('asked', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(
            ['pregnancy_id'], ['pregnancies.id'], name='appointment_questions_pregnancy_id_fkey', ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id', name='appointment_questions_pkey'),
    )
    op.create_index('ix_appointment_questions_pregnancy_id', 'appointment_questions', ['pregnancy_id'])


def downgrade() -> None:
    op.drop_index('ix_appointment_questions_pregnancy_id', table_name='appointment_questions')
    op.drop_table('appointment_questions')
    op.drop_index('ix_medical_appointments_pregnancy_id', table_name='medical_appointments')
    op.drop_table('medical_appointments')
