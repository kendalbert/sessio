import uuid

from fastapi import APIRouter, HTTPException
from sqlmodel import SQLModel

from app.api.deps import CurrentUser
from app.api.runtime_notifications import NotificationPublic, lock, notifications

router = APIRouter(prefix="/notifications", tags=["notifications"])


class NotificationUpdate(SQLModel):
    notification_id: uuid.UUID
    is_read: bool = True


@router.get("/", response_model=list[NotificationPublic])
def read_notifications(current_user: CurrentUser) -> list[NotificationPublic]:
    with lock:
        return [
            entry.model_copy()
            for entry in reversed(notifications.get(current_user.id, []))
        ]


@router.patch("/", response_model=NotificationPublic)
def update_notification(
    current_user: CurrentUser, body: NotificationUpdate
) -> NotificationPublic:
    with lock:
        for entry in notifications.get(current_user.id, []):
            if entry.id == body.notification_id:
                entry.is_read = body.is_read
                return entry.model_copy()
    raise HTTPException(404, "Notification not found")
