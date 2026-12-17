from fastapi import APIRouter

from app.api.routes import (
    avatars,
    badges,
    bodyparts,
    coins,
    feedback,
    items,
    login,
    notifications,
    policies,
    private,
    rooms,
    statistics,
    users,
    utils,
)
from app.core.config import settings

api_router = APIRouter()
api_router.include_router(login.router)
api_router.include_router(users.router)
api_router.include_router(utils.router)
api_router.include_router(items.router)

api_router.include_router(feedback.router)
api_router.include_router(bodyparts.router)
api_router.include_router(coins.router)
api_router.include_router(badges.router)
api_router.include_router(avatars.router)
api_router.include_router(statistics.router)
api_router.include_router(rooms.router)
api_router.include_router(notifications.router)
api_router.include_router(policies.router)

if settings.FASTAPI_ENV == "development":
    api_router.include_router(private.router)
