
from fastapi import APIRouter, HTTPException
from sqlmodel import select

from app.api.deps import SessionDep
from app.models import BodyPart

router = APIRouter(prefix="/bodyparts", tags=["bodyparts"])


@router.get("/", response_model=list[BodyPart])
def read_bodyparts(
    session: SessionDep,
) -> list[BodyPart]:

    statement = select(BodyPart)

    return list(session.exec(statement).all())


@router.get("/{disability_id}", response_model=BodyPart)
def read_bodypart(
    disability_id: int,
    session: SessionDep,
) -> BodyPart:

    bodypart = session.get(BodyPart, disability_id)

    if bodypart is None:
        raise HTTPException(
            status_code=404,
            detail="Body part not found",
        )

    return bodypart
