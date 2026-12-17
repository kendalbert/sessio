"""Exact counters, historical results and replay-safe usage reports."""

import uuid
from datetime import UTC, datetime

from sqlmodel import Session, SQLModel, col, select

from app.models import ActiveBreakHistory, Statistics, UsageSession, User
from app.services.statistics_math import streaks


class StatisticsPublic(SQLModel):
    user_id: uuid.UUID
    active_breaks_count: int
    completed_exercises_count: int
    average_usage_min: float
    created_rooms_count: int
    average_break_duration_min: float
    physical_activity_hours: float
    total_activity_seconds: int
    total_break_seconds: int
    total_usage_seconds: int
    usage_sessions_count: int
    group_breaks_count: int
    current_streak: int
    best_streak: int


def lock_user(session: Session, user_id: uuid.UUID) -> User | None:
    return session.exec(
        select(User)
        .where(User.id == user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).one_or_none()


def get_stats(session: Session, user_id: uuid.UUID) -> Statistics:
    stats = session.get(Statistics, user_id)
    return stats if stats is not None else Statistics(user_id=user_id)


def user_streaks(
    session: Session, user_id: uuid.UUID, now: datetime | None = None
) -> tuple[int, int]:
    rows = session.exec(
        select(ActiveBreakHistory.completed_at).where(
            ActiveBreakHistory.user_id == user_id,
            col(ActiveBreakHistory.completed_movements) > 0,
        )
    ).all()
    days = {
        value.astimezone(UTC).date() if value.tzinfo else value.date() for value in rows
    }
    return streaks(days, (now or datetime.now(UTC)).date())


def public_statistics(session: Session, stats: Statistics) -> StatisticsPublic:
    current, best = user_streaks(session, stats.user_id)
    return StatisticsPublic(
        user_id=stats.user_id,
        active_breaks_count=stats.active_breaks_count,
        completed_exercises_count=stats.completed_exercises_count,
        created_rooms_count=stats.created_rooms_count,
        average_usage_min=stats.total_usage_seconds
        / max(1, stats.usage_sessions_count)
        / 60,
        average_break_duration_min=stats.total_break_seconds
        / max(1, stats.active_breaks_count)
        / 60,
        physical_activity_hours=stats.total_activity_seconds / 3600,
        total_activity_seconds=stats.total_activity_seconds,
        total_break_seconds=stats.total_break_seconds,
        total_usage_seconds=stats.total_usage_seconds,
        usage_sessions_count=stats.usage_sessions_count,
        group_breaks_count=stats.group_breaks_count,
        current_streak=current,
        best_streak=best,
    )


def record_break(stats: Statistics, history: ActiveBreakHistory) -> None:
    if not history.completed_movements:
        return
    stats.active_breaks_count += 1
    stats.completed_exercises_count += history.completed_movements
    stats.total_break_seconds += history.duration_seconds
    stats.total_activity_seconds += history.activity_seconds
    stats.group_breaks_count += int(history.group_seconds > 0)
    # Keep deprecated integer columns coherent for legacy DB consumers only.
    stats.average_break_duration_min = round(
        stats.total_break_seconds / stats.active_breaks_count / 60
    )
    stats.physical_activity_hours = stats.total_activity_seconds // 3600


def report_usage(
    session: Session, stats: Statistics, session_id: uuid.UUID, seconds: int
) -> None:
    existing = session.get(UsageSession, (stats.user_id, session_id))
    if existing is None:
        if seconds == 0:
            return
        existing = UsageSession(
            user_id=stats.user_id, session_id=session_id, duration_seconds=seconds
        )
        stats.usage_sessions_count += 1
        stats.total_usage_seconds += seconds
    elif seconds > existing.duration_seconds:
        stats.total_usage_seconds += seconds - existing.duration_seconds
        existing.duration_seconds = seconds
    session.add(existing)
    stats.average_usage_min = round(
        stats.total_usage_seconds / max(1, stats.usage_sessions_count) / 60
    )
