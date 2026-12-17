"""Integration tests: real migrated PostgreSQL is required."""

import time
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app.core.config import settings
from app.core.db import engine
from app.core.security import create_access_token
from app.models import ActiveBreakHistory, Movement, Room, User
from app.services import room_service
from tests.utils.user import create_random_user

API = settings.API_V1_STR


def headers(user: User) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {create_access_token(user.id, timedelta(hours=1))}"
    }


def make_room(
    client: TestClient, user_headers: dict[str, str], goal: str
) -> dict[str, Any]:
    response = client.post(
        f"{API}/rooms/create",
        headers=user_headers,
        json={"session_duration_min": 1, "goal": goal},
    )
    assert response.status_code == 201, response.text
    return response.json()


def catalog(db: Session) -> str:
    goal = uuid.uuid4().hex[:20]
    db.add(
        Movement(
            name="Test movement", duration_seconds=30, goal=goal, is_validated=True
        )
    )
    db.commit()
    return goal


def test_auto_finish_individual_rewards_and_badges(
    client: TestClient, db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    host, guest = create_random_user(db), create_random_user(db)
    host_h, guest_h = headers(host), headers(guest)
    goal = catalog(db)
    clock = [datetime.now(UTC)]
    monkeypatch.setattr(room_service, "now_utc", lambda: clock[0])
    room = make_room(client, host_h, goal)
    assert (
        client.post(
            f"{API}/rooms/join", headers=guest_h, json={"code": room["code"]}
        ).status_code
        == 200
    )
    started = client.post(f"{API}/rooms/me/start", headers=host_h)
    assert started.status_code == 200, started.text
    assert started.json()["movement_durations_seconds"] == [30, 30]
    clock[0] += timedelta(seconds=30)
    assert client.post(f"{API}/rooms/me/leave", headers=guest_h).status_code == 204
    guest_summary = client.get(f"{API}/rooms/summary", headers=guest_h).json()
    assert guest_summary["activity_seconds"] == 30
    assert guest_summary["points_earned"] == 3
    clock[0] += timedelta(seconds=30)
    # The lifespan task must finalize without any /finish request.
    deadline = time.monotonic() + 5
    while time.monotonic() < deadline:
        response = client.get(f"{API}/rooms/summary", headers=host_h)
        if response.status_code == 200:
            break
        time.sleep(0.1)
    assert response.status_code == 200, response.text
    summary = response.json()
    assert summary["activity_seconds"] == 60
    assert summary["group_seconds"] == 30
    assert summary["points_earned"] == 5
    assert client.get(f"{API}/rooms/me", headers=host_h).status_code == 404
    assert (
        client.post(f"{API}/rooms/me/finish", headers=host_h).json()["points_earned"]
        == 5
    )
    stats = client.get(f"{API}/statistics/me", headers=host_h).json()
    assert stats["total_activity_seconds"] == 60
    assert stats["average_break_duration_min"] == 1
    assert stats["physical_activity_hours"] == pytest.approx(1 / 60)
    assert stats["group_breaks_count"] == 1
    assert client.get(f"{API}/coins/", headers=host_h).json()["action_points"] == 5
    badges = client.get(f"{API}/badges/me", headers=host_h).json()
    assert str(uuid.UUID(int=2100)) in {badge["id"] for badge in badges}
    with Session(engine) as session:
        record = session.get(ActiveBreakHistory, (host.id, uuid.UUID(room["id"])))
        assert record is not None and record.points_earned == 5
        saved_room = session.get(Room, uuid.UUID(room["id"]))
        assert saved_room is not None and not saved_room.is_open


def test_delete_account_removes_runtime_membership(
    client: TestClient, db: Session, superuser_token_headers: dict[str, str]
) -> None:
    host, guest, other = (create_random_user(db) for _ in range(3))
    host_h, guest_h, other_h = headers(host), headers(guest), headers(other)
    goal = catalog(db)
    room = make_room(client, host_h, goal)
    for auth in (guest_h, other_h):
        assert (
            client.post(
                f"{API}/rooms/join", headers=auth, json={"code": room["code"]}
            ).status_code
            == 200
        )
    assert client.delete(f"{API}/users/me", headers=guest_h).status_code == 200
    assert (
        client.get(f"{API}/rooms/me", headers=host_h).json()["participant_count"] == 2
    )
    assert (
        client.delete(
            f"{API}/users/{host.id}", headers=superuser_token_headers
        ).status_code
        == 200
    )
    assert client.get(f"{API}/rooms/me", headers=other_h).status_code == 404
    new_room = make_room(client, other_h, goal)
    assert new_room["id"] != room["id"]
    assert client.post(f"{API}/rooms/me/leave", headers=other_h).status_code == 204


def test_usage_reports_are_cumulative_and_replay_safe(
    client: TestClient, db: Session
) -> None:
    user_h = headers(create_random_user(db))
    session_id = str(uuid.uuid4())
    for seconds in (30, 30, 90, 60):
        response = client.patch(
            f"{API}/statistics/me",
            headers=user_h,
            json={"usage_session_id": session_id, "usage_seconds": seconds},
        )
        assert response.status_code == 200, response.text
    stats = response.json()
    assert stats["total_usage_seconds"] == 90
    assert stats["usage_sessions_count"] == 1
    assert stats["average_usage_min"] == 1.5
    response = client.patch(
        f"{API}/statistics/me",
        headers=user_h,
        json={"usage_session_id": str(uuid.uuid4()), "usage_seconds": 30},
    )
    assert response.json()["average_usage_min"] == 1
    assert (
        client.patch(
            f"{API}/statistics/me", headers=user_h, json={"active_breaks_count": 999}
        ).status_code
        == 422
    )


def test_database_rejects_duplicate_open_room_code(
    client: TestClient, db: Session
) -> None:
    first, second = create_random_user(db), create_random_user(db)
    goal = catalog(db)
    first_h, second_h = headers(first), headers(second)
    a, b = make_room(client, first_h, goal), make_room(client, second_h, goal)
    assert a["code"] != b["code"]
    with Session(engine) as session:
        room = session.get(Room, uuid.UUID(b["id"]))
        assert room is not None
        room.code = a["code"]
        session.add(room)
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()
    for auth in (first_h, second_h):
        assert client.post(f"{API}/rooms/me/leave", headers=auth).status_code == 204


def test_policies_available(client: TestClient) -> None:
    response = client.get(f"{API}/policies")
    assert response.status_code == 200
    assert "Sessio" in response.json()["terms"]
    assert "Sessio" in response.json()["privacy"]
