from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.db import dispose_engines, init_engines
from app.core.exceptions import register_exception_handlers
from app.routers import applications, auth, drives, health, institution, me, policies, recruiter, setup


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
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_origin],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )
    register_exception_handlers(app)
    app.include_router(health.router, prefix=settings.api_v1_prefix)
    app.include_router(setup.router, prefix=settings.api_v1_prefix)
    app.include_router(auth.router, prefix=settings.api_v1_prefix)
    app.include_router(institution.router, prefix=settings.api_v1_prefix)
    app.include_router(drives.router, prefix=settings.api_v1_prefix)
    app.include_router(policies.router, prefix=settings.api_v1_prefix)
    app.include_router(applications.router, prefix=settings.api_v1_prefix)
    app.include_router(me.router, prefix=settings.api_v1_prefix)
    app.include_router(recruiter.router, prefix=settings.api_v1_prefix)
    return app


app = create_app()
