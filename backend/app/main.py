from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.api.router import api_router
from app.api.routes.health import health_check
from app.core.config import settings
from app.core.dependencies import get_db
from app.schemas.common import HealthResponse

app = FastAPI(
    title=f"{settings.APP_NAME} – The Avenger of Cyber Threats",
    description=(
        "Adversarially robust, graph-enhanced AI intrusion detection "
        "and investigation research platform."
    ),
    version=settings.APP_VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get(
    "/health",
    response_model=HealthResponse,
    summary="Root health check",
    tags=["System"],
)
def root_health(db: Session = Depends(get_db)) -> HealthResponse:
    """Root health endpoint queried by frontend TopBar and Docker healthchecks."""
    return health_check(db)


app.include_router(api_router, prefix=settings.API_V1_PREFIX)
