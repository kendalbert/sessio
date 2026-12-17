import uuid
from datetime import UTC, datetime, timedelta

import pytest

from app.services.room_state import LiveRoom, MemberProgress
from app.services.scoring_service import calculate_score


def make_room(*durations: int) -> tuple[LiveRoom, uuid.UUID, uuid.UUID, datetime]:
    first, second = uuid.uuid4(), uuid.uuid4()
    start = datetime(2026, 12, 17, tzinfo=UTC)
    room = LiveRoom(
        durations=list(durations),
        members={first, second},
        progress={first: MemberProgress(), second: MemberProgress()},
        started_at=start,
        step_started_at=start,
    )
    return room, first, second, start


def test_variable_steps_and_individual_group_credit() -> None:
    room, first, second, start = make_room(30, 45, 15)
    room.advance(start + timedelta(seconds=30))
    assert room.progress[first].group_seconds == 30
    room.members.remove(second)
    room.advance(start + timedelta(seconds=90))
    assert room.finished
    assert room.progress[first].activity_seconds == 90
    assert room.progress[second].activity_seconds == 30
    assert room.progress[first].group_seconds == 30
    assert calculate_score(90, 30).total == 7
    assert calculate_score(30, 30).total == 3


def test_skip_is_not_rewarded_and_repeated_ticks_are_idempotent() -> None:
    room, first, _, start = make_room(30, 45, 15)
    room.skip(start + timedelta(seconds=10))
    room.advance(start + timedelta(seconds=70))
    room.advance(start + timedelta(seconds=70))
    assert room.finished
    assert room.progress[first].completed == 2
    assert room.progress[first].skipped == 1
    assert room.progress[first].activity_seconds == 60
    assert calculate_score(60, 60).total == 6


@pytest.mark.parametrize(
    ("activity", "group", "expected"),
    [(0, 0, 0), (180, 0, 12), (180, 180, 18), (60, 30, 5), (15, 15, 1)],
)
def test_score(activity: int, group: int, expected: int) -> None:
    assert calculate_score(activity, group).total == expected


def test_invalid_score() -> None:
    with pytest.raises(ValueError):
        calculate_score(15, 30)
