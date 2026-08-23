from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "PlacementOS API"
    api_v1_prefix: str = "/api/v1"

    supabase_url: str
    supabase_jwt_secret: str | None = None
    jwt_audience: str = "authenticated"
    jwt_leeway_seconds: int = 30

    database_url_user_pool: str
    database_url_service_pool: str

    frontend_origin: str = "http://localhost:3000"

    default_season: str | None = None

    @property
    def jwks_url(self) -> str:
        return f"{self.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"

    @property
    def jwt_issuer(self) -> str:
        return f"{self.supabase_url.rstrip('/')}/auth/v1"


@lru_cache
def get_settings() -> Settings:
    return Settings()
