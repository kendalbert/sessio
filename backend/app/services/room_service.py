"""Room lifecycle and transactions. All runtime mutations share one lock."""

import logging
import uuid
from datetime import UTC, datetime, timedelta
from math import ceil

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, col, select

from app.api.runtime_notifications import lock as notification_lock
from app.api.runtime_notifications import notifications, notify
from app.core.db import engine
from app.models import (
    ActiveBreakHistory,
    Environment,
    Movement,
    Room,
    RoomCodeExhausted,
    RoomParticipant,
    User,
)
from app.services.achievements import unlock_achievements
from app.services.movement_sequence import build_sequence
from app.services.movement_service import compatible_movements, validate_environments
from app.services.room_schemas import (
    EnvironmentsPublic,
    ParticipantPublic,
    RoomJoin,
    RoomPublic,
    RoomSettings,
    RoomSettingsUpdate,
    RoomSummary,
)
from app.services.room_state import (
    LiveRoom,
    MemberProgress,
    live_rooms,
    memberships,
    room_lock,
)
from app.services.scoring_service import calculate_score
from app.services.statistics_service import get_stats, lock_user, record_break

logger = logging.getLogger(__name__)
WAITING_TTL = timedelta(minutes=30)


def now_utc() -> datetime:
    return datetime.now(UTC)


def _get_room(session: Session, user_id: uuid.UUID) -> tuple[Room, LiveRoom]:
    room_id = memberships.get(user_id)
    if room_id is None or room_id not in live_rooms:
        raise HTTPException(404, "No active room")
    room = session.get(Room, room_id)
    if room is None or not room.is_open:
        _forget(room_id, live_rooms[room_id])
        raise HTTPException(404, "Room not found")
    return room, live_rooms[room_id]


def _require_host(room: Room, user_id: uuid.UUID) -> None:
    if room.host_user_id != user_id:
        raise HTTPException(403, "Only the host can perform this action")


def _require_waiting(live: LiveRoom) -> None:
    if live.started_at is not None:
        raise HTTPException(409, "Room already started")


def _compatible(session: Session, live: LiveRoom) -> list[Movement]:
    return compatible_movements(
        session,
        live.members,
        live.environment_ids,
        live.posture,
        live.intensity,
        live.goal,
    )


def _public(session: Session, room: Room, live: LiveRoom) -> RoomPublic:
    now = now_utc()
    live.advance(now)
    running = live.started_at is not None and not live.finished
    deadline = (
        live.step_started_at + timedelta(seconds=live.durations[live.index])
        if running and live.step_started_at is not None
        else None
    )
    remaining = (
        room.session_duration_min * 60
        if live.started_at is None
        else (
            max(0, ceil((deadline - now).total_seconds()))
            + sum(live.durations[live.index + 1 :])
            if deadline is not None
            else 0
        )
    )
    participants = [
        ParticipantPublic(
            user_id=user.id, full_name=user.full_name, avatar_id=user.current_avatar_id
        )
        for user in session.exec(
            select(User).where(col(User.id).in_(live.members))
        ).all()
    ]
    return RoomPublic(
        id=room.id,
        code=room.code,
        host_user_id=room.host_user_id,
        session_duration_min=room.session_duration_min,
        participant_count=len(live.members),
        participants=participants,
        environment_ids=sorted(live.environment_ids),
        status="waiting"
        if live.started_at is None
        else "running"
        if running
        else "ready_to_finish",
        movement_ids=live.movement_ids.copy(),
        current_movement_id=live.movement_ids[live.index] if running else None,
        current_movement_index=live.index if running else None,
        started_at=live.started_at,
        current_movement_ends_at=deadline,
        remaining_seconds=remaining,
        movement_durations_seconds=live.durations.copy(),
        current_movement_duration_seconds=live.durations[live.index]
        if running
        else None,
        planned_duration_seconds=sum(live.durations)
        if live.started_at is not None
        else room.session_duration_min * 60,
        posture=live.posture,
        intensity=live.intensity,
        goal=live.goal,
    )


def _close(session: Session, room: Room, live: LiveRoom, now: datetime) -> None:
    for member in live.members:
        participant = session.get(RoomParticipant, (room.id, member))
        if participant is not None:
            participant.left_at = now
            session.add(participant)
    room.participant_count = 0
    room.is_open = False
    room.closed_at = now
    session.add(room)


def _forget(room_id: uuid.UUID, live: LiveRoom) -> None:
    for member in live.members:
        if memberships.get(member) == room_id:
            memberships.pop(member, None)
    live_rooms.pop(room_id, None)


def _summary(history: ActiveBreakHistory, balance: int) -> RoomSummary:
    return RoomSummary(
        room_id=history.room_id,
        completed_movements=history.completed_movements,
        skipped_movements=history.skipped_movements,
        duration_seconds=history.duration_seconds,
        points_earned=history.points_earned,
        action_points=balance,
        activity_seconds=history.activity_seconds,
        group_seconds=history.group_seconds,
        base_points=history.points_earned - history.group_bonus,
        group_bonus=history.group_bonus,
    )


def _record_result(
    session: Session, room: Room, live: LiveRoom, user_id: uuid.UUID, end: datetime
) -> RoomSummary | None:
    if live.started_at is None:
        return None
    user = lock_user(session, user_id)
    if user is None:
        return None
    history = session.get(ActiveBreakHistory, (user_id, room.id))
    if history is not None:
        return _summary(history, user.action_points)
    progress = live.progress[user_id]
    score = calculate_score(progress.activity_seconds, progress.group_seconds)
    history = ActiveBreakHistory(
        user_id=user_id,
        room_id=room.id,
        started_at=live.started_at,
        completed_at=end,
        duration_seconds=max(0, int((end - live.started_at).total_seconds())),
        activity_seconds=progress.activity_seconds,
        completed_movements=progress.completed,
        skipped_movements=progress.skipped,
        group_seconds=progress.group_seconds,
        points_earned=score.total,
        group_bonus=score.group_bonus,
    )
    stats = get_stats(session, user_id)
    record_break(stats, history)
    user.action_points += score.total
    session.add(history)
    session.add(stats)
    session.add(user)
    unlock_achievements(session, stats)
    return _summary(history, user.action_points)


def _settle(
    session: Session,
    room: Room,
    live: LiveRoom,
    end: datetime,
    excluding: uuid.UUID | None = None,
) -> dict[uuid.UUID, RoomSummary]:
    results = {}
    for member in sorted(live.members):
        if member != excluding:
            result = _record_result(session, room, live, member, end)
            if result is not None:
                results[member] = result
    _close(session, room, live, end)
    return results


def _finish(
    session: Session, room: Room, live: LiveRoom, end: datetime
) -> dict[uuid.UUID, RoomSummary]:
    results = _settle(session, room, live, end)
    session.commit()
    _forget(room.id, live)
    for member in results:
        notify(member, "Active break", "Your active break has finished.")
    return results


def create_room(session: Session, current_user: User, body: RoomSettings) -> RoomPublic:
    with room_lock:
        user_id = current_user.id
        if user_id in memberships:
            raise HTTPException(409, "Leave your current room first")
        ids = validate_environments(session, body.environment_ids)
        if lock_user(session, user_id) is None:
            raise HTTPException(404, "User not found")
        room = Room(
            host_user_id=user_id,
            session_duration_min=body.session_duration_min,
            participant_count=1,
        )
        session.add(room)
        try:
            session.flush()
        except RoomCodeExhausted:
            session.rollback()
            raise HTTPException(503, "All room codes are in use")
        except IntegrityError:
            session.rollback()
            raise HTTPException(409, "Room allocation conflict; retry")
        session.add(RoomParticipant(room_id=room.id, user_id=user_id))
        stats = get_stats(session, user_id)
        stats.created_rooms_count += 1
        session.add(stats)
        unlock_achievements(session, stats)
        session.commit()
        live = LiveRoom(
            environment_ids=ids,
            members={user_id},
            posture=body.posture,
            intensity=body.intensity,
            goal=body.goal,
        )
        live_rooms[room.id] = live
        memberships[user_id] = room.id
        return _public(session, room, live)


def join_room(session: Session, current_user: User, body: RoomJoin) -> RoomPublic:
    with room_lock:
        user_id = current_user.id
        if user_id in memberships:
            existing_room, existing_live = _get_room(session, user_id)
            if existing_room.code == body.code:
                return _public(session, existing_room, existing_live)
            raise HTTPException(409, "Leave your current room first")
        if lock_user(session, user_id) is None:
            raise HTTPException(404, "User not found")
        room = session.exec(
            select(Room).where(Room.code == body.code, col(Room.is_open).is_(True))
        ).one_or_none()
        if room is None or room.id not in live_rooms:
            raise HTTPException(404, "Room code not found")
        live = live_rooms[room.id]
        _require_waiting(live)
        participant = session.get(RoomParticipant, (room.id, user_id))
        if participant is None:
            participant = RoomParticipant(room_id=room.id, user_id=user_id)
        else:
            participant.joined_at = now_utc()
            participant.left_at = None
        room.participant_count = len(live.members) + 1
        session.add(participant)
        session.add(room)
        session.commit()
        live.members.add(user_id)
        memberships[user_id] = room.id
        notify(room.host_user_id, "Room", "A participant joined your room.")
        return _public(session, room, live)


def read_my_room(session: Session, current_user: User) -> RoomPublic:
    with room_lock:
        room, live = _get_room(session, current_user.id)
        return _public(session, room, live)


def update_room_settings(
    session: Session, current_user: User, body: RoomSettingsUpdate
) -> RoomPublic:
    with room_lock:
        room, live = _get_room(session, current_user.id)
        _require_host(room, current_user.id)
        _require_waiting(live)
        ids = (
            live.environment_ids
            if body.environment_ids is None
            else validate_environments(session, body.environment_ids)
        )
        if body.session_duration_min is not None:
            room.session_duration_min = body.session_duration_min
        session.add(room)
        session.commit()
        live.environment_ids = ids
        for key in ("posture", "intensity", "goal"):
            if key in body.model_fields_set:
                setattr(live, key, getattr(body, key))
        return _public(session, room, live)


def read_room_environments(session: Session, current_user: User) -> EnvironmentsPublic:
    with room_lock:
        _, live = _get_room(session, current_user.id)
        available = list(
            session.exec(select(Environment).where(col(Environment.id) > 100)).all()
        )
        return EnvironmentsPublic(
            available=available, selected_ids=sorted(live.environment_ids)
        )


def _room_movements(session: Session, live: LiveRoom) -> list[Movement]:
    if live.started_at is None:
        return _compatible(session, live)
    by_id = {
        movement.id: movement
        for movement in session.exec(
            select(Movement).where(col(Movement.id).in_(live.movement_ids))
        ).all()
    }
    return [
        by_id[movement_id] for movement_id in live.movement_ids if movement_id in by_id
    ]


def read_room_movements(session: Session, current_user: User) -> list[Movement]:
    with room_lock:
        _, live = _get_room(session, current_user.id)
        return _room_movements(session, live)


def read_room_movement(
    movement_id: uuid.UUID, session: Session, current_user: User
) -> Movement:
    with room_lock:
        _, live = _get_room(session, current_user.id)
        for movement in _room_movements(session, live):
            if movement.id == movement_id:
                return movement
        raise HTTPException(404, "Movement not available for this room")


def start_room(session: Session, current_user: User) -> RoomPublic:
    with room_lock:
        room, live = _get_room(session, current_user.id)
        _require_host(room, current_user.id)
        _require_waiting(live)
        sequence = build_sequence(
            _compatible(session, live), room.session_duration_min * 60
        )
        if not sequence:
            raise HTTPException(
                409, "No compatible movements for the selected duration"
            )
        live.movement_ids = [movement.id for movement in sequence]
        live.durations = [movement.duration_seconds for movement in sequence]
        live.progress = {member: MemberProgress() for member in live.members}
        live.started_at = live.step_started_at = now_utc()
        for member in live.members:
            notify(member, "Active break", "Your active break has started.")
        return _public(session, room, live)


def skip_movement(session: Session, current_user: User) -> RoomPublic:
    with room_lock:
        room, live = _get_room(session, current_user.id)
        _require_host(room, current_user.id)
        if live.started_at is None:
            raise HTTPException(409, "Room not started")
        now = now_utc()
        live.advance(now)
        if live.finished:
            raise HTTPException(409, "Active break already finished")
        live.skip(now)
        return _public(session, room, live)


def read_room_summary(
    session: Session, current_user: User, room_id: uuid.UUID | None = None
) -> RoomSummary:
    statement = select(ActiveBreakHistory).where(
        ActiveBreakHistory.user_id == current_user.id
    )
    if room_id is not None:
        statement = statement.where(ActiveBreakHistory.room_id == room_id)
    history = session.exec(
        statement.order_by(
            col(ActiveBreakHistory.completed_at).desc(),
            col(ActiveBreakHistory.room_id).desc(),
        )
    ).first()
    if history is None:
        raise HTTPException(404, "No completed room summary")
    balance = session.exec(
        select(User.action_points).where(User.id == current_user.id)
    ).one_or_none()
    if balance is None:
        raise HTTPException(404, "User not found")
    return _summary(history, balance)


def finish_room(session: Session, current_user: User) -> RoomSummary:
    with room_lock:
        if current_user.id not in memberships:
            return read_room_summary(session, current_user)
        room, live = _get_room(session, current_user.id)
        _require_host(room, current_user.id)
        if live.started_at is None:
            raise HTTPException(409, "Room not started")
        live.advance(now_utc())
        if not live.finished:
            raise HTTPException(409, "Active break still in progress")
        results = _finish(session, room, live, live.step_started_at or now_utc())
        return results[current_user.id]


def leave_room(session: Session, current_user: User) -> None:
    with room_lock:
        user_id = current_user.id
        room, live = _get_room(session, user_id)
        now = now_utc()
        live.advance(now)
        if live.finished:
            _finish(session, room, live, live.step_started_at or now)
            return
        if room.host_user_id == user_id:
            _finish(session, room, live, now)
            for member in live.members - {user_id}:
                notify(member, "Room", "The host closed the room.")
            return
        _record_result(session, room, live, user_id, now)
        participant = session.get(RoomParticipant, (room.id, user_id))
        if participant is not None:
            participant.left_at = now
            session.add(participant)
        room.participant_count = len(live.members) - 1
        session.add(room)
        session.commit()
        live.members.remove(user_id)
        live.progress.pop(user_id, None)
        memberships.pop(user_id, None)


def delete_room(room_id: uuid.UUID, session: Session, current_user: User) -> None:
    with room_lock:
        room, live = _get_room(session, current_user.id)
        if room.id != room_id:
            raise HTTPException(404, "Room not found")
        _require_host(room, current_user.id)
        _require_waiting(live)
        _close(session, room, live, now_utc())
        session.commit()
        _forget(room.id, live)
        for member in live.members - {current_user.id}:
            notify(member, "Room", "The host closed the room.")


def delete_account(session: Session, user_id: uuid.UUID) -> None:
    """Both self/admin deletion use one transaction; mutate RAM only after commit."""
    with room_lock:
        user = lock_user(session, user_id)
        if user is None:
            raise HTTPException(404, "User not found")
        room_id = memberships.get(user_id)
        live = live_rooms.get(room_id) if room_id is not None else None
        room = session.get(Room, room_id) if room_id is not None else None
        host = room is not None and room.host_user_id == user_id
        if live is not None and room is not None:
            now = now_utc()
            live.advance(now)
            if host:
                _settle(
                    session,
                    room,
                    live,
                    (live.step_started_at or now) if live.finished else now,
                    excluding=user_id,
                )
            else:
                room.participant_count = len(live.members) - 1
                session.add(room)
        session.delete(user)
        session.commit()
        if live is not None and room_id is not None:
            if host or room is None:
                _forget(room_id, live)
                for member in live.members - {user_id}:
                    notify(
                        member,
                        "Room",
                        "The host account was deleted; the room is closed.",
                    )
            else:
                live.members.discard(user_id)
                live.progress.pop(user_id, None)
        memberships.pop(user_id, None)
        with notification_lock:
            notifications.pop(user_id, None)


def recover_after_restart() -> None:
    """V2 retains single-process RAM state. Close orphaned DB rows on restart."""
    with room_lock, Session(engine) as session:
        now = now_utc()
        for room in session.exec(select(Room).where(col(Room.is_open).is_(True))).all():
            for participant in session.exec(
                select(RoomParticipant).where(
                    RoomParticipant.room_id == room.id,
                    col(RoomParticipant.left_at).is_(None),
                )
            ).all():
                participant.left_at = now
                session.add(participant)
            room.is_open = False
            room.closed_at = now
            room.participant_count = 0
            session.add(room)
        session.commit()
        live_rooms.clear()
        memberships.clear()
        with notification_lock:
            notifications.clear()


def sweep_rooms() -> None:
    """Called by the lifespan task; errors on one room do not prevent others."""
    with room_lock:
        for room_id, live in list(live_rooms.items()):
            try:
                with Session(engine) as session:
                    room = session.get(Room, room_id)
                    if room is None or not room.is_open:
                        _forget(room_id, live)
                        continue
                    now = now_utc()
                    live.advance(now)
                    if live.finished:
                        _finish(session, room, live, live.step_started_at or now)
                    elif live.started_at is None and room.created_at is not None:
                        created = (
                            room.created_at
                            if room.created_at.tzinfo
                            else room.created_at.replace(tzinfo=UTC)
                        )
                        if now - created >= WAITING_TTL:
                            _close(session, room, live, now)
                            session.commit()
                            _forget(room_id, live)
                            for member in live.members:
                                notify(member, "Room", "The waiting room expired.")
            except Exception:
                logger.exception("Room sweep failed for %s; will retry", room_id)
