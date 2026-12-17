
from fastapi import APIRouter
from sqlmodel import SQLModel

from app.api.deps import CurrentUser

router = APIRouter(prefix="/coins", tags=["coins"])


class CoinsPublic(SQLModel):
    action_points: int


@router.get("/", response_model=CoinsPublic)
def read_coins(
    current_user: CurrentUser,
) -> CoinsPublic:

    return CoinsPublic(
        action_points=current_user.action_points,
    )
