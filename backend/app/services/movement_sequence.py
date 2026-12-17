"""Pure sequence construction, independently testable without a database."""

import random
import uuid
from collections.abc import Sequence
from typing import Protocol, TypeVar


class TimedMovement(Protocol):
    @property
    def id(self) -> uuid.UUID: ...

    @property
    def duration_seconds(self) -> int: ...


T = TypeVar("T", bound=TimedMovement)


def build_sequence[T: TimedMovement](
    movements: Sequence[T],
    budget: int,
    rng: random.Random | None = None,
) -> list[T]:
    """Maximize covered seconds without exceeding budget; prefer least-used IDs,
    avoid adjacent repeats whenever feasible, randomize ties. No unsafe fallback.
    """
    rng = rng or random.Random()
    pool = [m for m in movements if 15 <= m.duration_seconds <= 120]
    if not pool or budget <= 0:
        return []
    durations = {m.duration_seconds for m in pool}
    reachable = [False] * (budget + 1)
    reachable[0] = True
    for n in range(1, budget + 1):
        reachable[n] = any(d <= n and reachable[n - d] for d in durations)
    remaining = max(n for n, ok in enumerate(reachable) if ok)
    counts = dict.fromkeys((m.id for m in pool), 0)
    result: list[T] = []
    while remaining:
        feasible = [
            m
            for m in pool
            if m.duration_seconds <= remaining
            and reachable[remaining - m.duration_seconds]
        ]
        nonrepeat = [m for m in feasible if not result or m.id != result[-1].id]
        if nonrepeat:
            feasible = nonrepeat
        min_count = min(counts[m.id] for m in feasible)
        selected = rng.choice([m for m in feasible if counts[m.id] == min_count])
        result.append(selected)
        counts[selected.id] += 1
        remaining -= selected.duration_seconds
    return result
