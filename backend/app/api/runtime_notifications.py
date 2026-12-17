import uuid
from datetime import UTC, datetime
from threading import RLock

from sqlmodel import SQLModel


class NotificationPublic(SQLModel):
    id: uuid.UUID
    title: str
    message: str
    created_at: datetime
    is_read: bool = False


lock = RLock()
notifications: dict[uuid.UUID, list[NotificationPublic]] = {}


def notify(user_id: uuid.UUID, title: str, message: str) -> None:
    with lock:
        entries = notifications.setdefault(user_id, [])
        entries.append(
            NotificationPublic(
                id=uuid.uuid4(),
                title=title,
                message=message,
                created_at=datetime.now(UTC),
            )
        )
        del entries[:-100]
