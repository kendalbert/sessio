"""Exercise the private restriction API against the migrated test database."""

import uuid
from datetime import timedelta

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.core.config import settings
from app.core.db import engine
from app.core.security import create_access_token
from app.models import BodyPart, Environment, Movement, MovementEnvironment
from app.services.movement_service import compatible_movements
from tests.utils.user import create_random_user


def test_disabilities_are_private_and_used_for_group_filtering(
    client: TestClient, db: Session
) -> None:
    first = create_random_user(db)
    second = create_random_user(db)
    first_id, second_id = first.id, second.id
    first_headers = {
        "Authorization": f"Bearer {create_access_token(first_id, timedelta(hours=1))}"
    }
    second_headers = {
        "Authorization": f"Bearer {create_access_token(second_id, timedelta(hours=1))}"
    }
    url = f"{settings.API_V1_STR}/bodyparts/me"
    goal = uuid.uuid4().hex[:20]
    with Session(engine) as session:
        used = set(session.exec(select(Environment.id)).all())
        restriction_id = next(i for i in range(100, -1, -1) if i not in used)
        session.add(Environment(id=restriction_id, name="Test restriction"))
        session.commit()
        session.add(BodyPart(disability_id=restriction_id, name="Test zone"))
        blocked = Movement(name="Test restricted", goal=goal, is_validated=True)
        safe = Movement(name="Test unrestricted", goal=goal, is_validated=True)
        session.add(blocked)
        session.add(safe)
        session.commit()
        blocked_id, safe_id = blocked.id, safe.id
        session.add(
            MovementEnvironment(movement_id=blocked_id, environment_id=restriction_id)
        )
        session.commit()
    try:
        assert client.get(url).status_code == 401
        assert client.put(url, json={"disability_ids": []}).status_code == 401
        assert client.get(url, headers=first_headers).json() == {"disability_ids": []}
        body = {"disability_ids": [restriction_id, restriction_id]}
        for _ in range(2):
            response = client.put(url, headers=first_headers, json=body)
            assert response.status_code == 200, response.text
            assert response.json() == {"disability_ids": [restriction_id]}
            assert response.headers["cache-control"] == "no-store"
        assert client.get(url, headers=first_headers).json() == {
            "disability_ids": [restriction_id]
        }
        assert client.get(url, headers=second_headers).json() == {"disability_ids": []}
        assert (
            client.put(
                url, headers=first_headers, json={"disability_ids": [101]}
            ).status_code
            == 422
        )
        assert (
            client.put(
                url,
                headers=first_headers,
                json={"disability_ids": [], "user_id": str(second_id)},
            ).status_code
            == 422
        )
        assert client.get(url, headers=first_headers).json() == {
            "disability_ids": [restriction_id]
        }
        with Session(engine) as session:
            assert {
                m.id
                for m in compatible_movements(session, {second_id}, set(), goal=goal)
            } == {blocked_id, safe_id}
            assert {
                m.id
                for m in compatible_movements(
                    session, {first_id, second_id}, set(), goal=goal
                )
            } == {safe_id}
        response = client.put(url, headers=first_headers, json={"disability_ids": []})
        assert response.status_code == 200
        assert client.get(url, headers=first_headers).json() == {"disability_ids": []}
        with Session(engine) as session:
            assert {
                m.id
                for m in compatible_movements(
                    session, {first_id, second_id}, set(), goal=goal
                )
            } == {blocked_id, safe_id}
    finally:
        with Session(engine) as session:
            for movement_id in (blocked_id, safe_id):
                movement = session.get(Movement, movement_id)
                if movement is not None:
                    session.delete(movement)
            session.commit()
            part = session.get(BodyPart, restriction_id)
            if part is not None:
                session.delete(part)
            session.commit()
            environment = session.get(Environment, restriction_id)
            if environment is not None:
                session.delete(environment)
            session.commit()
