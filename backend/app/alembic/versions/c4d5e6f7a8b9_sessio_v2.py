"""Sessio V2: room codes, movement metadata, accurate statistics and history."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "c4d5e6f7a8b9"
down_revision = "b2c4e6f8a0d1"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("room", sa.Column("is_open", sa.Boolean(), server_default=sa.true(), nullable=False))
    op.add_column("room", sa.Column("closed_at", sa.DateTime(timezone=True), nullable=True))
    # V1 live state was RAM-only and cannot be recovered during migration.
    op.execute("UPDATE room SET is_open=false, closed_at=now(), participant_count=0")
    op.execute("UPDATE room_participants SET left_at=now() WHERE left_at IS NULL")
    op.create_index("uq_room_open_code", "room", ["code"], unique=True, postgresql_where=sa.text("is_open"))
    op.add_column("movements", sa.Column("duration_seconds", sa.Integer(), server_default="30", nullable=False))
    for name in ("posture", "intensity", "goal"):
        op.add_column("movements", sa.Column(name, sa.String(30), nullable=True))
    op.add_column("movements", sa.Column("is_validated", sa.Boolean(), server_default=sa.false(), nullable=False))
    for name in ("total_activity_seconds", "total_break_seconds", "total_usage_seconds", "usage_sessions_count", "group_breaks_count"):
        op.add_column("statistics", sa.Column(name, sa.Integer(), server_default="0", nullable=False))
    # V1 stored rounded values; historical precision and usage sample counts are unknown.
    op.execute("""UPDATE statistics SET
      total_activity_seconds=GREATEST(physical_activity_hours,0)*3600,
      total_break_seconds=GREATEST(active_breaks_count,0)*GREATEST(average_break_duration_min,0)*60,
      total_usage_seconds=GREATEST(average_usage_min,0)*60,
      usage_sessions_count=CASE WHEN average_usage_min>0 THEN 1 ELSE 0 END""")
    op.create_table("active_break_history",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("user.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("room_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=False),
        *[sa.Column(name, sa.Integer(), nullable=False) for name in ("duration_seconds", "activity_seconds", "completed_movements", "skipped_movements", "group_seconds", "points_earned", "group_bonus")])
    op.create_table("usage_sessions",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("user.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("duration_seconds", sa.Integer(), nullable=False))
    badge_table = sa.table("badges", sa.column("id", postgresql.UUID(as_uuid=True)), sa.column("name", sa.String), sa.column("description", sa.String), sa.column("image_url", sa.String))
    import uuid
    from urllib.parse import quote
    rows = [
        (2100, "Première pause", "Terminer au moins un mouvement dans une première pause."),
        (2101, "En mouvement", "Terminer 10 mouvements."),
        (2102, "Organisateur", "Créer 5 salles."),
        (2103, "Esprit collectif", "Participer à 3 pauses avec au moins un mouvement collectif."),
        (2104, "Régularité", "Participer à une pause 3 jours UTC consécutifs."),
    ]
    for number, name, description in rows:
        svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#234e70"/><path d="M32 10l6 15 16 1-12 11 4 16-14-9-14 9 4-16-12-11 16-1z" fill="#f2d078"/></svg>'
        op.bulk_insert(badge_table, [{"id": uuid.UUID(int=number), "name": name, "description": description, "image_url": "data:image/svg+xml,"+quote(svg)}])


def downgrade():
    op.execute("DELETE FROM badges WHERE id IN (" + ",".join("'00000000-0000-0000-0000-%012x'" % n for n in range(2100,2105)) + ")")
    op.drop_table("usage_sessions")
    op.drop_table("active_break_history")
    for name in ("group_breaks_count", "usage_sessions_count", "total_usage_seconds", "total_break_seconds", "total_activity_seconds"):
        op.drop_column("statistics", name)
    for name in ("is_validated", "goal", "intensity", "posture", "duration_seconds"):
        op.drop_column("movements", name)
    op.drop_index("uq_room_open_code", table_name="room")
    op.drop_column("room", "closed_at")
    op.drop_column("room", "is_open")
