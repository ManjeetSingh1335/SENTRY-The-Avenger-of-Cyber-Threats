from fastapi import APIRouter

from app.api.routes import audit, auth, core_resources, datasets, defenses, health

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(datasets.router)
api_router.include_router(defenses.router)
api_router.include_router(audit.router)
api_router.include_router(core_resources.router)
