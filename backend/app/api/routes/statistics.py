import uuid

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from app.api.deps import CurrentUser, SessionDep
from app.services.statistics_service import (
    StatisticsPublic,
    get_stats,
    lock_user,
    public_statistics,
    report_usage,
)

router = APIRouter(prefix="/statistics", tags=["statistics"])


class StatisticsUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    usage_session_id: uuid.UUID
    usage_seconds: int = Field(ge=0, le=86400)


@router.get("/me", response_model=StatisticsPublic)
def read_my_statistics(
    session: SessionDep, current_user: CurrentUser
) -> StatisticsPublic:
    return public_statistics(session, get_stats(session, current_user.id))


@router.patch("/me", response_model=StatisticsPublic)
def update_my_statistics(
    session: SessionDep, current_user: CurrentUser, body: StatisticsUpdate
) -> StatisticsPublic:
    if lock_user(session, current_user.id) is None:
        raise HTTPException(404, "User not found")
    stats = get_stats(session, current_user.id)
    session.add(stats)
    report_usage(session, stats, body.usage_session_id, body.usage_seconds)
    session.commit()
    return public_statistics(session, stats)
