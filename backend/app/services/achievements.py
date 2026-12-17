"""Stable badge IDs and server-only unlock rules."""

import uuid

from sqlmodel import Session

from app.models import Badge, Statistics, UnlockedBadge
from app.services.statistics_service import user_streaks


def earned_badges(stats: Statistics, best_streak: int) -> set[uuid.UUID]:
    rules = {
        2100: stats.active_breaks_count >= 1,
        2101: stats.completed_exercises_count >= 10,
        2102: stats.created_rooms_count >= 5,
        2103: stats.group_breaks_count >= 3,
        2104: best_streak >= 3,
    }
    return {uuid.UUID(int=key) for key, earned in rules.items() if earned}


def unlock_achievements(session: Session, stats: Statistics) -> list[uuid.UUID]:
    # Caller holds the user's row lock and owns the transaction.
    session.flush()
    _, best = user_streaks(session, stats.user_id)
    unlocked = []
    for badge_id in sorted(earned_badges(stats, best)):
        if (
            session.get(Badge, badge_id) is not None
            and session.get(UnlockedBadge, (stats.user_id, badge_id)) is None
        ):
            session.add(UnlockedBadge(user_id=stats.user_id, badge_id=badge_id))
            unlocked.append(badge_id)
    return unlocked
