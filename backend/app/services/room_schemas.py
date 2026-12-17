import uuid
from datetime import datetime
from typing import Literal

from pydantic import Field
from sqlmodel import SQLModel

from app.models import Environment


class RoomSettings(SQLModel):
    session_duration_min: int = Field(default=3, ge=1, le=30)
    environment_ids: list[int] = Field(default_factory=list, max_length=100)
    posture: str | None = Field(default=None, max_length=30)
    intensity: str | None = Field(default=None, max_length=30)
    goal: str | None = Field(default=None, max_length=30)


class RoomSettingsUpdate(SQLModel):
    session_duration_min: int | None = Field(default=None, ge=1, le=30)
    environment_ids: list[int] | None = Field(default=None, max_length=100)
    posture: str | None = Field(default=None, max_length=30)
    intensity: str | None = Field(default=None, max_length=30)
    goal: str | None = Field(default=None, max_length=30)


class RoomJoin(SQLModel):
    code: str = Field(pattern=r"^[0-9]{4}$")


class ParticipantPublic(SQLModel):
    user_id: uuid.UUID
    full_name: str | None
    avatar_id: uuid.UUID


class RoomPublic(SQLModel):
    id: uuid.UUID
    code: str
    host_user_id: uuid.UUID
    session_duration_min: int
    participant_count: int
    participants: list[ParticipantPublic]
    environment_ids: list[int]
    status: Literal["waiting", "running", "ready_to_finish"]
    movement_ids: list[uuid.UUID]
    current_movement_id: uuid.UUID | None
    current_movement_index: int | None
    started_at: datetime | None
    current_movement_ends_at: datetime | None
    remaining_seconds: int
    step_seconds: int = 30  # legacy fallback; use the per-movement durations below
    movement_durations_seconds: list[int]
    current_movement_duration_seconds: int | None
    planned_duration_seconds: int
    posture: str | None
    intensity: str | None
    goal: str | None


class EnvironmentsPublic(SQLModel):
    available: list[Environment]
    selected_ids: list[int]


class RoomSummary(SQLModel):
    room_id: uuid.UUID
    completed_movements: int
    skipped_movements: int
    duration_seconds: int
    points_earned: int
    action_points: int
    activity_seconds: int
    group_seconds: int
    base_points: int
    group_bonus: int
