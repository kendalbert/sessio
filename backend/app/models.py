import uuid
from datetime import UTC, datetime
from typing import Any

from pydantic import EmailStr
from sqlalchemy import JSON, DateTime, Index, event, insert, select, text, update
from sqlalchemy.exc import IntegrityError
from sqlmodel import Field, Relationship, SQLModel, col

DEFAULT_AVATAR_ID = uuid.UUID(int=0)


def get_datetime_utc() -> datetime:
    return datetime.now(UTC)


# ----- SCHEMAS -----


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on update, all are optional
class UserUpdate(SQLModel):
    email: EmailStr | None = Field(default=None, max_length=255)
    is_active: bool | None = None
    is_superuser: bool | None = None
    full_name: str | None = Field(default=None, max_length=255)
    password: str | None = Field(default=None, min_length=8, max_length=128)


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = Field(default=None, max_length=255)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID
    created_at: datetime | None = None


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


# Shared properties
class ItemBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Properties to receive on item creation
class ItemCreate(ItemBase):
    pass


# Properties to receive on item update
class ItemUpdate(SQLModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Properties to return via API, id is always required
class ItemPublic(ItemBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    created_at: datetime | None = None


class ItemsPublic(SQLModel):
    data: list[ItemPublic]
    count: int


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


# ----- TABLES -----


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str = Field(max_length=200)
    current_avatar_id: uuid.UUID = Field(
        default=DEFAULT_AVATAR_ID, foreign_key="avatars.id"
    )
    action_points: int = Field(default=0)
    created_at: datetime | None = Field(default_factory=get_datetime_utc)

    current_avatar: Avatar = Relationship(back_populates="current_users")
    statistics: Statistics = Relationship(back_populates="user", cascade_delete=True)
    hosted_rooms: list[Room] = Relationship(
        back_populates="host_user", cascade_delete=True
    )
    room_participations: list[RoomParticipant] = Relationship(
        back_populates="user", cascade_delete=True
    )
    disabilities: list[UserDisability] = Relationship(
        back_populates="user", cascade_delete=True
    )
    unlocked_badges: list[UnlockedBadge] = Relationship(
        back_populates="user", cascade_delete=True
    )
    unlocked_avatars: list[UnlockedAvatar] = Relationship(
        back_populates="user", cascade_delete=True
    )

    # temporary
    items: list[Item] = Relationship(back_populates="owner", cascade_delete=True)


# Database model, database table inferred from class name
class Item(ItemBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime | None = Field(default_factory=get_datetime_utc)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User | None = Relationship(back_populates="items")


# Database model for bodyparts
class BodyPart(SQLModel, table=True):
    __tablename__ = "bodyparts"

    disability_id: int = Field(
        foreign_key="environments.id", primary_key=True, ondelete="CASCADE"
    )
    name: str = Field(max_length=30)
    description: str | None = Field(default=None, max_length=200)

    disability: Environment = Relationship(back_populates="disability_bodypart")


# Database model for environments
class Environment(SQLModel, table=True):
    __tablename__ = "environments"

    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(max_length=30)
    description: str | None = Field(default=None, max_length=200)

    user_disabilities: list[UserDisability] = Relationship(
        back_populates="disability", cascade_delete=True
    )
    movement_environments: list[MovementEnvironment] = Relationship(
        back_populates="environment", cascade_delete=True
    )

    disability_bodypart: BodyPart | None = Relationship(back_populates="disability")


# Database model for movements
class Movement(SQLModel, table=True):
    __tablename__ = "movements"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    animation: dict[str, Any] = Field(default_factory=dict, sa_type=JSON)
    name: str = Field(max_length=30)
    description: str | None = Field(default=None, max_length=200)

    duration_seconds: int = Field(default=30, ge=15, le=120)
    posture: str | None = Field(default=None, max_length=30)
    intensity: str | None = Field(default=None, max_length=30)
    goal: str | None = Field(default=None, max_length=30)
    is_validated: bool = Field(default=False)

    environments: list[MovementEnvironment] = Relationship(
        back_populates="movement", cascade_delete=True
    )


# Database model for feedback
class Feedback(SQLModel, table=True):
    __tablename__ = "feedback"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str = Field(max_length=30)
    description: str | None = Field(default=None, max_length=200)


# Database model for badges
class Badge(SQLModel, table=True):
    __tablename__ = "badges"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str = Field(max_length=30)
    description: str | None = Field(default=None, max_length=200)
    image_url: str = Field(max_length=2048)

    unlocked_badges: list[UnlockedBadge] = Relationship(
        back_populates="badge", cascade_delete=True
    )


# Database model for avatars
class Avatar(SQLModel, table=True):
    __tablename__ = "avatars"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str = Field(max_length=30)
    description: str | None = Field(default=None, max_length=30)
    price: int = Field(default=0)
    texture_url: str = Field(max_length=2048)

    unlocked_avatars: list[UnlockedAvatar] = Relationship(
        back_populates="avatar", cascade_delete=True
    )
    current_users: list[User] = Relationship(back_populates="current_avatar")


# Database model for rooms
class Room(SQLModel, table=True):
    __tablename__ = "room"
    __table_args__ = (
        Index(
            "uq_room_open_code", "code", unique=True, postgresql_where=text("is_open")
        ),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    host_user_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    created_at: datetime | None = Field(default_factory=get_datetime_utc)
    session_duration_min: int = Field(default=0)
    participant_count: int = Field(default=0)
    code: str = Field(default="0000", max_length=4)
    is_open: bool = Field(default=True)
    closed_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))

    host_user: User | None = Relationship(back_populates="hosted_rooms")
    participants: list[RoomParticipant] = Relationship(
        back_populates="room", cascade_delete=True
    )


# Counter for rooms
class _Counter(SQLModel, table=True):
    __tablename__ = "_counters"

    name: str = Field(primary_key=True)
    value: int = Field(default=0)


def _get_rooms_counter(connection: Any) -> int:
    query = (
        select(col(_Counter.value))
        .where(col(_Counter.name) == "rooms")
        .with_for_update()
    )
    value = connection.execute(query).scalar_one_or_none()
    if value is not None:
        return int(value)

    try:
        with connection.begin_nested():
            connection.execute(insert(_Counter).values(name="rooms", value=0))
    except IntegrityError:
        pass

    return int(connection.execute(query).scalar_one())


class RoomCodeExhausted(Exception):
    pass


@event.listens_for(Room, "before_insert")
def _auto_code(_mapper: Any, connection: Any, target: Room) -> None:
    # The counter row serializes all allocations, even across DB sessions.
    value = _get_rooms_counter(connection)
    used = set(
        connection.execute(
            select(col(Room.code)).where(col(Room.is_open).is_(True))
        ).scalars()
    )
    for offset in range(1, 10001):
        candidate = (value + offset) % 10000
        code = f"{candidate:04d}"
        if code not in used:
            connection.execute(
                update(_Counter)
                .where(col(_Counter.name) == "rooms")
                .values(value=candidate)
            )
            target.code = code
            return
    raise RoomCodeExhausted("All room codes are in use")


# Association table between rooms and users
class RoomParticipant(SQLModel, table=True):
    __tablename__ = "room_participants"

    room_id: uuid.UUID = Field(
        foreign_key="room.id", primary_key=True, ondelete="CASCADE"
    )
    user_id: uuid.UUID = Field(
        foreign_key="user.id", primary_key=True, ondelete="CASCADE"
    )
    joined_at: datetime | None = Field(default_factory=get_datetime_utc)
    left_at: datetime | None = Field(default=None)

    room: Room | None = Relationship(back_populates="participants")
    user: User | None = Relationship(back_populates="room_participations")


# Database model for user statistics
class Statistics(SQLModel, table=True):
    __tablename__ = "statistics"

    user_id: uuid.UUID = Field(
        foreign_key="user.id", primary_key=True, ondelete="CASCADE"
    )
    active_breaks_count: int = Field(default=0)
    completed_exercises_count: int = Field(default=0)
    average_usage_min: int = Field(default=0)
    created_rooms_count: int = Field(default=0)
    average_break_duration_min: int = Field(default=0)
    physical_activity_hours: int = Field(default=0)
    total_activity_seconds: int = Field(default=0)
    total_break_seconds: int = Field(default=0)
    total_usage_seconds: int = Field(default=0)
    usage_sessions_count: int = Field(default=0)
    group_breaks_count: int = Field(default=0)

    user: User | None = Relationship(back_populates="statistics")


class ActiveBreakHistory(SQLModel, table=True):
    __tablename__ = "active_break_history"

    user_id: uuid.UUID = Field(
        foreign_key="user.id", primary_key=True, ondelete="CASCADE"
    )
    # Historical ID, intentionally not a FK: deleting a host must not erase
    # the other participants' personal results.
    room_id: uuid.UUID = Field(primary_key=True)
    started_at: datetime = Field(sa_type=DateTime(timezone=True))
    completed_at: datetime = Field(sa_type=DateTime(timezone=True))
    duration_seconds: int
    activity_seconds: int
    completed_movements: int
    skipped_movements: int
    group_seconds: int
    points_earned: int
    group_bonus: int


class UsageSession(SQLModel, table=True):
    __tablename__ = "usage_sessions"

    user_id: uuid.UUID = Field(
        foreign_key="user.id", primary_key=True, ondelete="CASCADE"
    )
    session_id: uuid.UUID = Field(primary_key=True)
    duration_seconds: int = Field(default=0)


# ----- ASSOCIATIONS TABLES -----


# Association table between movements and environments
class MovementEnvironment(SQLModel, table=True):
    __tablename__ = "movement_environments"

    movement_id: uuid.UUID = Field(
        foreign_key="movements.id", primary_key=True, ondelete="CASCADE"
    )
    environment_id: int = Field(
        foreign_key="environments.id", primary_key=True, ondelete="CASCADE"
    )

    movement: Movement = Relationship(back_populates="environments")
    environment: Environment = Relationship(back_populates="movement_environments")


# Association table between users and badges
class UnlockedBadge(SQLModel, table=True):
    __tablename__ = "unlocked_badges"

    user_id: uuid.UUID = Field(
        foreign_key="user.id", primary_key=True, ondelete="CASCADE"
    )
    badge_id: uuid.UUID = Field(
        foreign_key="badges.id", primary_key=True, ondelete="CASCADE"
    )

    user: User | None = Relationship(back_populates="unlocked_badges")
    badge: Badge | None = Relationship(back_populates="unlocked_badges")


# Association table between users and avatars
class UnlockedAvatar(SQLModel, table=True):
    __tablename__ = "unlocked_avatars"

    user_id: uuid.UUID = Field(
        foreign_key="user.id", primary_key=True, ondelete="CASCADE"
    )
    avatar_id: uuid.UUID = Field(
        foreign_key="avatars.id", primary_key=True, ondelete="CASCADE"
    )

    user: User | None = Relationship(back_populates="unlocked_avatars")
    avatar: Avatar | None = Relationship(back_populates="unlocked_avatars")


# Association table between users and disabilities (environments)
class UserDisability(SQLModel, table=True):
    __tablename__ = "user_disabilities"

    user_id: uuid.UUID = Field(
        foreign_key="user.id", primary_key=True, ondelete="CASCADE"
    )
    disability_id: int = Field(
        foreign_key="environments.id", primary_key=True, ondelete="CASCADE"
    )

    user: User | None = Relationship(back_populates="disabilities")
    disability: Environment | None = Relationship(back_populates="user_disabilities")
