from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import get_settings
from app.core.db import dispose_engines, init_engines
from app.core.exceptions import register_exception_handlers
from app.routers import auth, health


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    init_engines()
    yield
    await dispose_engines()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        lifespan=lifespan,
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
    )
    register_exception_handlers(app)
    app.include_router(auth.router, prefix=settings.api_v1_prefix)
    app.include_router(health.router, prefix=settings.api_v1_prefix)
    return app


app = create_app()
