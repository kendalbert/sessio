import uuid
from datetime import date

from app.models import Statistics
from app.services.achievements import earned_badges
from app.services.statistics_math import streaks


def test_streak_and_badge_rules() -> None:
    days = {date(2026, 12, n) for n in (1, 2, 3, 15, 16, 17)}
    assert streaks(days, date(2026, 12, 17)) == (3, 3)
    assert streaks(days, date(2026, 12, 18)) == (3, 3)
    assert streaks(days, date(2026, 12, 19)) == (0, 3)
    stats = Statistics(
        user_id=uuid.uuid4(),
        active_breaks_count=3,
        completed_exercises_count=10,
        created_rooms_count=5,
        group_breaks_count=3,
    )
    assert earned_badges(stats, 3) == {uuid.UUID(int=n) for n in range(2100, 2105)}
    assert earned_badges(Statistics(user_id=uuid.uuid4()), 0) == set()
