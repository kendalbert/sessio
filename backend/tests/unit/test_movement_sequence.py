import random
import uuid
from dataclasses import dataclass, field
from datetime import date

from app.services.movement_sequence import build_sequence
from app.services.statistics_math import streaks


@dataclass
class TimedMovement:
    duration_seconds: int
    id: uuid.UUID = field(default_factory=uuid.uuid4)


def test_sequence_variety_and_exact_budget() -> None:
    movements = [TimedMovement(n) for n in (15, 30, 45)]
    result = build_sequence(movements, 180, random.Random(42))
    assert sum(m.duration_seconds for m in result) == 180
    assert len({m.id for m in result}) == 3
    assert all(a.id != b.id for a, b in zip(result, result[1:], strict=False))


def test_sequence_uses_maximum_feasible_duration() -> None:
    movement = TimedMovement(45)
    assert build_sequence([movement], 30) == []
    result = build_sequence([movement], 120)
    assert sum(m.duration_seconds for m in result) == 90
    assert build_sequence([], 120) == []


def test_sequence_ignores_out_of_range_durations() -> None:
    movements = [TimedMovement(0), TimedMovement(150), TimedMovement(30)]
    assert [m.duration_seconds for m in build_sequence(movements, 60)] == [30, 30]


def test_streak_calendar_days() -> None:
    days = {date(2026, 12, n) for n in (1, 2, 3, 15, 16, 17)}
    assert streaks(days, date(2026, 12, 17)) == (3, 3)
    assert streaks(days, date(2026, 12, 18)) == (3, 3)
    assert streaks(days, date(2026, 12, 19)) == (0, 3)
    assert streaks(set(), date(2026, 12, 17)) == (0, 0)
