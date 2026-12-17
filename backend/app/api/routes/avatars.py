
import uuid

from fastapi import APIRouter, HTTPException
from sqlmodel import SQLModel, col, select

from app.api.deps import CurrentUser, SessionDep
from app.models import (
    DEFAULT_AVATAR_ID,
    Avatar,
    UnlockedAvatar,
    User,
)

router = APIRouter(prefix="/avatars", tags=["avatars"])


class AvatarPurchasePublic(SQLModel):
    avatar: Avatar
    action_points: int


@router.get("", response_model=list[Avatar])
def read_avatars(
    session: SessionDep,
) -> list[Avatar]:
    """
    Retrieve all available avatars.
    """

    statement = select(Avatar)

    return list(session.exec(statement).all())


@router.get("/me", response_model=list[Avatar])
def read_my_avatars(
    session: SessionDep,
    current_user: CurrentUser,
) -> list[Avatar]:
    """
    Retrieve avatars owned by the current user.
    """

    unlocked_ids = select(UnlockedAvatar.avatar_id).where(
        UnlockedAvatar.user_id == current_user.id
    )

    statement = select(Avatar).where(
        col(Avatar.id).in_(unlocked_ids)
        | (Avatar.id == DEFAULT_AVATAR_ID)
        | (Avatar.id == current_user.current_avatar_id)
    )

    return list(session.exec(statement).all())


@router.post(
    "/{avatar_id}/purchase",
    response_model=AvatarPurchasePublic,
)
def purchase_avatar(
    avatar_id: uuid.UUID,
    session: SessionDep,
    current_user: CurrentUser,
) -> AvatarPurchasePublic:
    """
    Purchase an avatar using action points.
    """

    avatar = session.get(Avatar, avatar_id)

    if avatar is None:
        raise HTTPException(
            status_code=404,
            detail="Avatar not found",
        )

    # Lock the user during the transaction
    statement = (
        select(User)
        .where(User.id == current_user.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    user = session.exec(statement).one()

    # Check whether the avatar is already owned
    unlocked_avatar = session.get(
        UnlockedAvatar,
        (user.id, avatar_id),
    )

    if (
        unlocked_avatar is not None
        or avatar_id == DEFAULT_AVATAR_ID
        or avatar_id == user.current_avatar_id
    ):
        raise HTTPException(
            status_code=409,
            detail="Avatar already unlocked",
        )

    if avatar.price < 0:
        raise HTTPException(
            status_code=500,
            detail="Invalid avatar price",
        )

    # Check available action points
    if user.action_points < avatar.price:
        raise HTTPException(
            status_code=400,
            detail="Not enough action points",
        )

    # Deduct action points
    user.action_points -= avatar.price

    # Unlock the avatar
    unlocked_avatar = UnlockedAvatar(
        user_id=user.id,
        avatar_id=avatar.id,
    )

    session.add(user)
    session.add(unlocked_avatar)

    session.commit()

    session.refresh(user)
    session.refresh(avatar)

    return AvatarPurchasePublic(
        avatar=avatar,
        action_points=user.action_points,
    )
