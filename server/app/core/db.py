import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncConnection,
    AsyncEngine,
    create_async_engine,
)

from app.core.config import get_settings

_engines: dict[str, AsyncEngine] = {}


def init_engines() -> None:
    settings = get_settings()
    # Supabase session pooler caps clients per user (15 on free tier) and
    # every --reload leaks old sessions until they expire, so keep these
    # small: queued checkouts beat hard EMAXCONNSESSION rejections.
    _engines["user"] = create_async_engine(
        settings.database_url_user_pool,
        pool_pre_ping=True,
        pool_size=2,
        max_overflow=2,
        pool_recycle=300,
    )
    _engines["service"] = create_async_engine(
        settings.database_url_service_pool,
        pool_pre_ping=True,
        pool_size=1,
        max_overflow=2,
        pool_recycle=300,
    )


async def dispose_engines() -> None:
    for engine in _engines.values():
        await engine.dispose()
    _engines.clear()


def user_engine() -> AsyncEngine:
    return _engines["user"]


def service_engine() -> AsyncEngine:
    return _engines["service"]


@asynccontextmanager
async def user_connection(user_id: UUID) -> AsyncIterator[AsyncConnection]:
    """Yields a connection where every statement runs as `authenticated`
    with this user's claims — RLS is enforced for the whole transaction."""
    claims = json.dumps({"sub": str(user_id), "role": "authenticated"})
    async with user_engine().connect() as conn:
        async with conn.begin():
            await conn.execute(
                text("select set_config('role', 'authenticated', true)")
            )
            await conn.execute(
                text("select set_config('request.jwt.claims', :claims, true)"),
                {"claims": claims},
            )
            yield conn


@asynccontextmanager
async def service_connection() -> AsyncIterator[AsyncConnection]:
    async with service_engine().connect() as conn:
        yield conn


@asynccontextmanager
async def service_transaction() -> AsyncIterator[AsyncConnection]:
    async with service_engine().connect() as conn:
        async with conn.begin():
            yield conn
