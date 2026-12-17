"""Initial schema

Revision ID: b2c4e6f8a0d1
Revises: fe56fa70289e
Create Date: 2026-12-16 16:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
import sqlmodel.sql.sqltypes
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = 'b2c4e6f8a0d1'
down_revision = "fe56fa70289e"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'avatars',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('name', sqlmodel.sql.sqltypes.AutoString(length=30), nullable=False),
        sa.Column('description', sqlmodel.sql.sqltypes.AutoString(length=30), nullable=True),
        sa.Column('price', sa.Integer(), nullable=False),
        sa.Column('texture_url', sqlmodel.sql.sqltypes.AutoString(length=2048), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'environments',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('name', sqlmodel.sql.sqltypes.AutoString(length=30), nullable=False),
        sa.Column('description', sqlmodel.sql.sqltypes.AutoString(length=200), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'movements',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('animation', sa.JSON(), nullable=False),
        sa.Column('name', sqlmodel.sql.sqltypes.AutoString(length=30), nullable=False),
        sa.Column('description', sqlmodel.sql.sqltypes.AutoString(length=200), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'feedback',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('name', sqlmodel.sql.sqltypes.AutoString(length=30), nullable=False),
        sa.Column('description', sqlmodel.sql.sqltypes.AutoString(length=200), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'badges',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('name', sqlmodel.sql.sqltypes.AutoString(length=30), nullable=False),
        sa.Column('description', sqlmodel.sql.sqltypes.AutoString(length=200), nullable=True),
        sa.Column('image_url', sqlmodel.sql.sqltypes.AutoString(length=2048), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    # Keep existing users and items. Refuse silent truncation of real data.
    op.execute("""DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM "user" WHERE length(full_name) > 30 OR length(hashed_password) > 200) THEN
        RAISE EXCEPTION 'Existing user names/password hashes exceed Sessio schema limits; review before migration';
      END IF;
    END $$""")
    op.execute("INSERT INTO avatars (id, name, description, price, texture_url) VALUES ('00000000-0000-0000-0000-000000000000', 'Default', 'Default avatar', 0, 'example.com/default.png')")
    op.add_column('user', sa.Column('current_avatar_id', postgresql.UUID(as_uuid=True), nullable=False, server_default=sa.text("'00000000-0000-0000-0000-000000000000'::uuid")))
    op.add_column('user', sa.Column('action_points', sa.Integer(), nullable=False, server_default=sa.text('0')))
    op.create_foreign_key('user_current_avatar_id_fkey', 'user', 'avatars', ['current_avatar_id'], ['id'])
    op.alter_column('user', 'current_avatar_id', server_default=None)
    op.alter_column('user', 'action_points', server_default=None)
    op.alter_column('user', 'full_name', type_=sa.String(30), existing_type=sa.String(255), existing_nullable=True)
    op.alter_column('user', 'hashed_password', type_=sa.String(200), existing_type=sa.String(), existing_nullable=False)
    op.create_table(
        'bodyparts',
        sa.Column('disability_id', sa.Integer(), nullable=False),
        sa.Column('name', sqlmodel.sql.sqltypes.AutoString(length=30), nullable=False),
        sa.Column('description', sqlmodel.sql.sqltypes.AutoString(length=200), nullable=True),
        sa.ForeignKeyConstraint(['disability_id'], ['environments.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('disability_id'),
    )
    op.create_table(
        'room',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('host_user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('session_duration_min', sa.Integer(), nullable=False),
        sa.Column('participant_count', sa.Integer(), nullable=False),
        sa.Column('code', sqlmodel.sql.sqltypes.AutoString(length=4), nullable=False),
        sa.ForeignKeyConstraint(['host_user_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        '_counters',
        sa.Column('name', sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column('value', sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint('name'),
    )
    op.execute("INSERT INTO _counters (name, value) VALUES ('rooms', 0)")
    op.create_table(
        'room_participants',
        sa.Column('room_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('joined_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('left_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['room_id'], ['room.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('room_id', 'user_id'),
    )
    op.create_table(
        'statistics',
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('active_breaks_count', sa.Integer(), nullable=False),
        sa.Column('completed_exercises_count', sa.Integer(), nullable=False),
        sa.Column('average_usage_min', sa.Integer(), nullable=False),
        sa.Column('created_rooms_count', sa.Integer(), nullable=False),
        sa.Column('average_break_duration_min', sa.Integer(), nullable=False),
        sa.Column('physical_activity_hours', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('user_id'),
    )
    op.create_table(
        'movement_environments',
        sa.Column('movement_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('environment_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['environment_id'], ['environments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['movement_id'], ['movements.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('movement_id', 'environment_id'),
    )
    op.create_table(
        'unlocked_badges',
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('badge_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.ForeignKeyConstraint(['badge_id'], ['badges.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('user_id', 'badge_id'),
    )
    op.create_table(
        'unlocked_avatars',
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('avatar_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.ForeignKeyConstraint(['avatar_id'], ['avatars.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('user_id', 'avatar_id'),
    )
    op.create_table(
        'user_disabilities',
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('disability_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['disability_id'], ['environments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('user_id', 'disability_id'),
    )


def downgrade():
    op.drop_table('_counters')
    op.drop_table('user_disabilities')
    op.drop_table('unlocked_avatars')
    op.drop_table('unlocked_badges')
    op.drop_table('movement_environments')
    op.drop_table('statistics')
    op.drop_table('room_participants')
    op.drop_table('room')
    op.drop_table('bodyparts')
    op.drop_constraint('user_current_avatar_id_fkey', 'user', type_='foreignkey')
    op.drop_column('user', 'current_avatar_id')
    op.drop_column('user', 'action_points')
    op.alter_column('user', 'full_name', type_=sa.String(255), existing_type=sa.String(30), existing_nullable=True)
    op.alter_column('user', 'hashed_password', type_=sa.String(), existing_type=sa.String(200), existing_nullable=False)
    op.drop_table('badges')
    op.drop_table('feedback')
    op.drop_table('movements')
    op.drop_table('environments')
    op.drop_table('avatars')
