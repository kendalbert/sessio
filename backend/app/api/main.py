
from fastapi import APIRouter

from app.api.routes import (
    avatars,
    badges,
    bodyparts,
    coins,
    feedback,
    items,
    login,
    private,
    users,
    utils,
)
from app.core.config import settings

api_router = APIRouter()

# Existing routes
api_router.include_router(login.router)
api_router.include_router(users.router)
api_router.include_router(utils.router)
api_router.include_router(items.router)

# Sessio routes
api_router.include_router(feedback.router)
api_router.include_router(bodyparts.router)
api_router.include_router(coins.router)
api_router.include_router(badges.router)
api_router.include_router(avatars.router)

if settings.FASTAPI_ENV == "development":
    api_router.include_router(private.router)
