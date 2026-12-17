"""Provisional server-side game rules, independent of HTTP and storage."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Score:
    base_points: int
    group_bonus: int

    @property
    def total(self) -> int:
        return self.base_points + self.group_bonus


def calculate_score(activity_seconds: int, group_seconds: int) -> Score:
    if not 0 <= group_seconds <= activity_seconds:
        raise ValueError("Invalid participation duration")
    # 1 PA per 15 completed seconds; +1 PA per 30 completed group seconds.
    # A group movement counts only when at least two members are present at its end.
    return Score(activity_seconds // 15, group_seconds // 30)
