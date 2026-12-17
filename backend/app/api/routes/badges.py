
from fastapi import APIRouter
from sqlmodel import select

from app.api.deps import CurrentUser, SessionDep
from app.models import Badge, UnlockedBadge

router = APIRouter(prefix="/badges", tags=["badges"])


@router.get("", response_model=list[Badge])
def read_badges(
    session: SessionDep,
) -> list[Badge]:
    """
    Retrieve all available badges.
    """

    statement = select(Badge)

    return list(session.exec(statement).all())


@router.get("/me", response_model=list[Badge])
def read_my_badges(
    session: SessionDep,
    current_user: CurrentUser,
) -> list[Badge]:
    """
    Retrieve badges unlocked by the current user.
    """

    statement = (
        select(Badge)
        .join(UnlockedBadge)
        .where(UnlockedBadge.user_id == current_user.id)
    )

    return list(session.exec(statement).all())
