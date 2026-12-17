import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import EmailStr
from sqlalchemy.exc import IntegrityError
from sqlmodel import Field, SQLModel, col, func, select

from app import crud
from app.api.deps import (
    CurrentUser,
    SessionDep,
    get_current_active_superuser,
)
from app.core.config import settings
from app.core.security import get_password_hash, verify_password
from app.models import (
    DEFAULT_AVATAR_ID,
    Avatar,
    Message,
    UnlockedAvatar,
    UpdatePassword,
    User,
    UserCreate,
    UserPublic,
    UserRegister,
    UsersPublic,
    UserUpdate,
    UserUpdateMe,
)
from app.services.room_service import delete_account
from app.utils import generate_new_account_email, send_email

router = APIRouter(prefix="/users", tags=["users"])


class SessioUserUpdateMe(UserUpdateMe):
    current_avatar_id: uuid.UUID | None = None


class SessioUserPublic(UserPublic):
    current_avatar_id: uuid.UUID
    action_points: int


class UserProfilePublic(SQLModel):
    id: uuid.UUID
    full_name: str | None
    current_avatar_id: uuid.UUID


class UpdateEmail(SQLModel):
    email: EmailStr = Field(max_length=255)


@router.get(
    "/",
    dependencies=[Depends(get_current_active_superuser)],
    response_model=UsersPublic,
)
def read_users(session: SessionDep, skip: int = 0, limit: int = 100) -> Any:
    """
    Retrieve users.
    """

    count_statement = select(func.count()).select_from(User)
    count = session.exec(count_statement).one()

    statement = (
        select(User).order_by(col(User.created_at).desc()).offset(skip).limit(limit)
    )
    users = session.exec(statement).all()

    users_public = [UserPublic.model_validate(user) for user in users]
    return UsersPublic(data=users_public, count=count)


@router.post(
    "/", dependencies=[Depends(get_current_active_superuser)], response_model=UserPublic
)
def create_user(*, session: SessionDep, user_in: UserCreate) -> Any:
    """
    Create new user.
    """
    user = crud.get_user_by_email(session=session, email=user_in.email)
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system.",
        )

    user = crud.create_user(session=session, user_create=user_in)
    if settings.emails_enabled and user_in.email:
        email_data = generate_new_account_email(
            email_to=user_in.email, username=user_in.email, password=user_in.password
        )
        send_email(
            email_to=user_in.email,
            subject=email_data.subject,
            html_content=email_data.html_content,
        )
    return user


@router.patch("/me", response_model=SessioUserPublic)
def update_user_me(
    *, session: SessionDep, user_in: SessioUserUpdateMe, current_user: CurrentUser
) -> Any:
    """Update own user, including an owned avatar."""
    user = session.exec(
        select(User)
        .where(User.id == current_user.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).one()
    user_data = user_in.model_dump(exclude_unset=True)
    if "email" in user_data:
        if user_in.email is None:
            raise HTTPException(422, "Email cannot be null")
        existing_user = crud.get_user_by_email(session=session, email=user_in.email)
        if existing_user and existing_user.id != user.id:
            raise HTTPException(409, "User with this email already exists")
    if "current_avatar_id" in user_data:
        avatar_id = user_in.current_avatar_id
        if avatar_id is None:
            raise HTTPException(422, "Avatar cannot be null")
        if session.get(Avatar, avatar_id) is None:
            raise HTTPException(404, "Avatar not found")
        if (
            avatar_id not in (DEFAULT_AVATAR_ID, user.current_avatar_id)
            and session.get(UnlockedAvatar, (user.id, avatar_id)) is None
        ):
            raise HTTPException(403, "Avatar not unlocked")
    user.sqlmodel_update(user_data)
    session.add(user)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(409, "Profile update conflicts with existing data")
    session.refresh(user)
    return user


@router.patch("/me/email", response_model=SessioUserPublic)
def update_email_me(
    *, session: SessionDep, current_user: CurrentUser, body: UpdateEmail
) -> Any:
    return update_user_me(
        session=session,
        current_user=current_user,
        user_in=SessioUserUpdateMe(email=body.email),
    )


@router.patch("/me/password", response_model=Message)
def update_password_me(
    *, session: SessionDep, body: UpdatePassword, current_user: CurrentUser
) -> Any:
    """
    Update own password.
    """
    verified, _ = verify_password(body.current_password, current_user.hashed_password)
    if not verified:
        raise HTTPException(status_code=400, detail="Incorrect password")
    if body.current_password == body.new_password:
        raise HTTPException(
            status_code=400, detail="New password cannot be the same as the current one"
        )
    hashed_password = get_password_hash(body.new_password)
    current_user.hashed_password = hashed_password
    session.add(current_user)
    session.commit()
    return Message(message="Password updated successfully")


@router.get("/me", response_model=SessioUserPublic)
def read_user_me(current_user: CurrentUser) -> Any:
    """
    Get current user.
    """
    return current_user


@router.delete("/me", response_model=Message)
def delete_user_me(session: SessionDep, current_user: CurrentUser) -> Any:
    """
    Delete own user.
    """
    if current_user.is_superuser:
        raise HTTPException(
            status_code=403, detail="Super users are not allowed to delete themselves"
        )
    delete_account(session, current_user.id)
    return Message(message="User deleted successfully")


@router.post("/signup", response_model=UserPublic)
def register_user(session: SessionDep, user_in: UserRegister) -> Any:
    """
    Create new user without the need to be logged in.
    """
    user = crud.get_user_by_email(session=session, email=user_in.email)
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system",
        )
    user_create = UserCreate.model_validate(user_in)
    user = crud.create_user(session=session, user_create=user_create)
    return user


@router.get("/{user_id}", response_model=UserPublic | UserProfilePublic)
def read_user_by_id(
    user_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> Any:
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(404, "User not found")
    if user.id == current_user.id or current_user.is_superuser:
        return UserPublic.model_validate(user)
    if not user.is_active:
        raise HTTPException(404, "User not found")
    return UserProfilePublic.model_validate(user)


@router.get("/{user_id}/avatar", response_model=Avatar)
def read_user_avatar(
    user_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> Avatar:
    user = session.get(User, user_id)
    if user is None or (not user.is_active and not current_user.is_superuser):
        raise HTTPException(404, "User not found")
    avatar = session.get(Avatar, user.current_avatar_id)
    if avatar is None:
        raise HTTPException(404, "Avatar not found")
    return avatar


@router.patch(
    "/{user_id}",
    dependencies=[Depends(get_current_active_superuser)],
    response_model=UserPublic,
)
def update_user(
    *,
    session: SessionDep,
    user_id: uuid.UUID,
    user_in: UserUpdate,
) -> Any:
    """
    Update a user.
    """

    db_user = session.get(User, user_id)
    if not db_user:
        raise HTTPException(
            status_code=404,
            detail="The user with this id does not exist in the system",
        )
    if user_in.email:
        existing_user = crud.get_user_by_email(session=session, email=user_in.email)
        if existing_user and existing_user.id != user_id:
            raise HTTPException(
                status_code=409, detail="User with this email already exists"
            )

    db_user = crud.update_user(session=session, db_user=db_user, user_in=user_in)
    return db_user


@router.delete("/{user_id}", dependencies=[Depends(get_current_active_superuser)])
def delete_user(
    session: SessionDep, current_user: CurrentUser, user_id: uuid.UUID
) -> Message:
    """
    Delete a user.
    """
    user = session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user == current_user:
        raise HTTPException(
            status_code=403, detail="Super users are not allowed to delete themselves"
        )
    delete_account(session, user_id)
    return Message(message="User deleted successfully")
