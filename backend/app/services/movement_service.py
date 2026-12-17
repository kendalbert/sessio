"""Filter compatible movements and build a varied, time-budgeted sequence."""

import uuid

from fastapi import HTTPException
from sqlmodel import Session, col, select

from app.core.config import settings
from app.models import Environment, Movement, MovementEnvironment, UserDisability


def validate_environments(session: Session, ids: list[int]) -> set[int]:
    result = set(ids)
    for environment_id in result:
        if environment_id <= 100 or session.get(Environment, environment_id) is None:
            raise HTTPException(422, "Invalid room environment")
    return result


def compatible_movements(
    session: Session,
    members: set[uuid.UUID],
    environment_ids: set[int],
    posture: str | None = None,
    intensity: str | None = None,
    goal: str | None = None,
) -> list[Movement]:
    restrictions = set(
        session.exec(
            select(UserDisability.disability_id).where(
                col(UserDisability.user_id).in_(members)
            )
        ).all()
    )
    tags: dict[uuid.UUID, set[int]] = {}
    for link in session.exec(select(MovementEnvironment)).all():
        tags.setdefault(link.movement_id, set()).add(link.environment_id)
    result = []
    for movement in session.exec(select(Movement).order_by(col(Movement.id))).all():
        if not movement.is_validated and settings.FASTAPI_ENV != "development":
            continue
        if not 15 <= movement.duration_seconds <= 120:
            continue
        if any(
            value is not None and getattr(movement, key) != value
            for key, value in (
                ("posture", posture),
                ("intensity", intensity),
                ("goal", goal),
            )
        ):
            continue
        movement_tags = tags.get(movement.id, set())
        if movement_tags & restrictions:
            continue
        if {tag for tag in movement_tags if tag > 100} <= environment_ids:
            result.append(movement)
    return result
