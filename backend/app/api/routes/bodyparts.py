from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, StrictInt
from sqlmodel import col, select

from app.api.deps import CurrentUser, SessionDep
from app.models import BodyPart, UserDisability
from app.services.statistics_service import lock_user

router = APIRouter(prefix="/bodyparts", tags=["bodyparts"])


class DisabilitySelection(BaseModel):
    model_config = ConfigDict(extra="forbid")
    disability_ids: list[StrictInt] = Field(max_length=101)


@router.get("/", response_model=list[BodyPart])
def read_bodyparts(session: SessionDep) -> list[BodyPart]:
    return list(
        session.exec(select(BodyPart).order_by(col(BodyPart.disability_id))).all()
    )


@router.get("/me", response_model=DisabilitySelection)
def read_my_disabilities(
    session: SessionDep, current_user: CurrentUser, response: Response
) -> DisabilitySelection:
    response.headers["Cache-Control"] = "no-store"
    ids = session.exec(
        select(UserDisability.disability_id).where(
            UserDisability.user_id == current_user.id
        )
    ).all()
    return DisabilitySelection(disability_ids=sorted(ids))


@router.put("/me", response_model=DisabilitySelection)
def update_my_disabilities(
    session: SessionDep,
    current_user: CurrentUser,
    body: DisabilitySelection,
    response: Response,
) -> DisabilitySelection:
    """Replace only the authenticated user's voluntary movement restrictions."""
    response.headers["Cache-Control"] = "no-store"
    user_id = current_user.id
    if lock_user(session, user_id) is None:
        raise HTTPException(404, "User not found")
    requested = set(body.disability_ids)
    # IDs 0–100 are reserved for restrictions, not room equipment.
    for disability_id in requested:
        if (
            not 0 <= disability_id <= 100
            or session.get(BodyPart, disability_id) is None
        ):
            raise HTTPException(422, "Invalid disability selection")
    existing = session.exec(
        select(UserDisability).where(UserDisability.user_id == user_id)
    ).all()
    previous = {row.disability_id for row in existing}
    for row in existing:
        if row.disability_id not in requested:
            session.delete(row)
    for disability_id in requested - previous:
        session.add(UserDisability(user_id=user_id, disability_id=disability_id))
    session.commit()
    return DisabilitySelection(disability_ids=sorted(requested))


@router.get("/{disability_id}", response_model=BodyPart)
def read_bodypart(disability_id: int, session: SessionDep) -> BodyPart:
    bodypart = session.get(BodyPart, disability_id)
    if bodypart is None:
        raise HTTPException(status_code=404, detail="Body part not found")
    return bodypart
