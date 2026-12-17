import uuid

from fastapi import APIRouter

from app.api.deps import CurrentUser, SessionDep
from app.models import Movement
from app.services import room_service
from app.services.room_schemas import (
    EnvironmentsPublic,
    RoomJoin,
    RoomPublic,
    RoomSettings,
    RoomSettingsUpdate,
    RoomSummary,
)

router = APIRouter(prefix="/rooms", tags=["rooms"])


@router.post("/create", response_model=RoomPublic, status_code=201)
def create_room(
    session: SessionDep, current_user: CurrentUser, body: RoomSettings
) -> RoomPublic:
    return room_service.create_room(session, current_user, body)


@router.post("/join", response_model=RoomPublic)
def join_room(
    session: SessionDep, current_user: CurrentUser, body: RoomJoin
) -> RoomPublic:
    return room_service.join_room(session, current_user, body)


@router.get("/me", response_model=RoomPublic)
def read_my_room(session: SessionDep, current_user: CurrentUser) -> RoomPublic:
    return room_service.read_my_room(session, current_user)


@router.patch("/me/settings", response_model=RoomPublic)
def update_room_settings(
    session: SessionDep, current_user: CurrentUser, body: RoomSettingsUpdate
) -> RoomPublic:
    return room_service.update_room_settings(session, current_user, body)


@router.get("/me/environments/", response_model=EnvironmentsPublic)
def read_room_environments(
    session: SessionDep, current_user: CurrentUser
) -> EnvironmentsPublic:
    return room_service.read_room_environments(session, current_user)


@router.get("/me/movements/", response_model=list[Movement])
def read_room_movements(
    session: SessionDep, current_user: CurrentUser
) -> list[Movement]:
    return room_service.read_room_movements(session, current_user)


@router.get("/me/movements/{movement_id}/", response_model=Movement)
def read_room_movement(
    movement_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> Movement:
    return room_service.read_room_movement(movement_id, session, current_user)


@router.post("/me/start", response_model=RoomPublic)
def start_room(session: SessionDep, current_user: CurrentUser) -> RoomPublic:
    return room_service.start_room(session, current_user)


@router.post("/me/skip", response_model=RoomPublic)
def skip_movement(session: SessionDep, current_user: CurrentUser) -> RoomPublic:
    return room_service.skip_movement(session, current_user)


@router.post("/me/finish", response_model=RoomSummary)
def finish_room(session: SessionDep, current_user: CurrentUser) -> RoomSummary:
    return room_service.finish_room(session, current_user)


@router.get("/summary", response_model=RoomSummary)
def read_room_summary(
    session: SessionDep, current_user: CurrentUser, room_id: uuid.UUID | None = None
) -> RoomSummary:
    return room_service.read_room_summary(session, current_user, room_id)


@router.post("/me/leave", status_code=204)
def leave_room(session: SessionDep, current_user: CurrentUser) -> None:
    room_service.leave_room(session, current_user)


@router.delete("/{room_id}/", status_code=204)
def delete_room(
    room_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> None:
    room_service.delete_room(room_id, session, current_user)
