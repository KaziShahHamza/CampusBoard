"""
Application Configuration Module.

Loads and validates all backend environment variables via Pydantic v2 Settings,
including database URLs, Supabase JWT secrets, CORS origins, and email domain rules.
"""

from functools import lru_cache

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Default placeholder secret that must never be used in production
_INSECURE_DEFAULT_JWT_SECRET = "change-me-in-production"


# Typed application settings loaded from environment variables and .env file
class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # Current runtime environment name
    ENVIRONMENT: str = "development"

    # Async SQLAlchemy database connection URL
    DATABASE_URL: str = "sqlite+aiosqlite:///./campusboard_dev.db"

    # Supabase project URL, public anon key, and optional service role key (for seeding)
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""

    # Whether to auto-seed demo accounts and sample data on deploy
    SEED_DEMO_DATA: bool = False

    # Supabase JWT secret used to verify HS256 access tokens
    SUPABASE_JWT_SECRET: str = _INSECURE_DEFAULT_JWT_SECRET

    # Expected JWT audience claim issued by Supabase Auth
    SUPABASE_JWT_AUDIENCE: str = "authenticated"

    # Google Gemini API key and moderation tuning settings
    GEMINI_API_KEY: str = ""
    GEMINI_MODERATION_MODEL: str = "gemini-2.5-flash"
    GEMINI_TIMEOUT_SECONDS: float = 4.0

    # Comma-separated allowed CORS origins for FastAPI and Socket.IO
    CORS_ORIGINS: str = "http://localhost:3000"

    # Optional comma-separated allowed email domains (blank allows all domains)
    ALLOWED_EMAIL_DOMAINS: str = ""

    # API version prefix shared across all REST routers
    API_V1_PREFIX: str = "/api/v1"

    # Parse CORS_ORIGINS into a clean list of non-empty origin strings
    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    # Parse ALLOWED_EMAIL_DOMAINS into a normalized lowercase set
    @property
    def allowed_email_domains_set(self) -> set[str]:
        return {
            domain.strip().lower()
            for domain in self.ALLOWED_EMAIL_DOMAINS.split(",")
            if domain.strip()
        }

    # Enforce strict production JWT secret and disallow wildcard CORS origins
    @model_validator(mode="after")
    def validate_security_settings(self) -> "Settings":
        if "*" in self.cors_origins_list:
            raise ValueError("Wildcard '*' is not allowed in CORS_ORIGINS with credentials.")
        if self.ENVIRONMENT.lower() == "production" and (
            not self.SUPABASE_JWT_SECRET
            or self.SUPABASE_JWT_SECRET == _INSECURE_DEFAULT_JWT_SECRET
            or len(self.SUPABASE_JWT_SECRET) < 32
        ):
            raise ValueError(
                "SUPABASE_JWT_SECRET must be a strong secret (>=32 chars) in production."
            )
        return self


# Cached singleton accessor for application settings
@lru_cache
def get_settings() -> Settings:
    return Settings()
