"""Single-process room runtime; elapsed time is server-authoritative."""

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from threading import RLock


@dataclass
class MemberProgress:
    completed: int = 0
    skipped: int = 0
    activity_seconds: int = 0
    group_seconds: int = 0


@dataclass
class LiveRoom:
    environment_ids: set[int] = field(default_factory=set)
    posture: str | None = None
    intensity: str | None = None
    goal: str | None = None
    movement_ids: list[uuid.UUID] = field(default_factory=list)
    durations: list[int] = field(default_factory=list)
    members: set[uuid.UUID] = field(default_factory=set)
    progress: dict[uuid.UUID, MemberProgress] = field(default_factory=dict)
    started_at: datetime | None = None
    step_started_at: datetime | None = None
    index: int = 0

    def advance(self, now: datetime) -> None:
        """Record each naturally completed step exactly once."""
        while self.step_started_at is not None and self.index < len(self.durations):
            duration = self.durations[self.index]
            end = self.step_started_at + timedelta(seconds=duration)
            if now < end:
                break
            for member in self.members:
                progress = self.progress[member]
                progress.completed += 1
                progress.activity_seconds += duration
                if len(self.members) >= 2:
                    progress.group_seconds += duration
            self.index += 1
            self.step_started_at = end

    def skip(self, now: datetime) -> None:
        self.advance(now)
        if self.index >= len(self.durations):
            return
        for member in self.members:
            self.progress[member].skipped += 1
        self.index += 1
        self.step_started_at = now

    @property
    def finished(self) -> bool:
        return self.started_at is not None and self.index >= len(self.durations)


live_rooms: dict[uuid.UUID, LiveRoom] = {}
memberships: dict[uuid.UUID, uuid.UUID] = {}
room_lock = RLock()
