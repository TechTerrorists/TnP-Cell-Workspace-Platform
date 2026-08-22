from fastapi import APIRouter
from sqlalchemy import text

from app.core.config import get_settings
from app.core.db import service_connection

router = APIRouter(tags=["health"])

_SCHEMA_VERSION_SQL = text("select schema_version from public.institution_settings limit 1")


@router.get("/health")
async def health() -> dict:
    settings = get_settings()
    body: dict = {
        "status": "ok",
        "default_season": settings.default_season,
        "schema_version": None,
    }
    try:
        async with service_connection() as conn:
            row = (await conn.execute(_SCHEMA_VERSION_SQL)).scalar_one_or_none()
            body["schema_version"] = row
    except Exception:
        body["status"] = "degraded"
    return body
