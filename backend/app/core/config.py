"""
Application Configuration Module.

Loads and validates all backend environment variables via Pydantic v2 Settings,
including database URLs, Supabase JWT secrets, CORS origins, and email domain rules.
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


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

    # Supabase project URL and public anon key
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""

    # Supabase JWT secret used to verify HS256 access tokens
    SUPABASE_JWT_SECRET: str = "change-me-in-production"

    # Google Gemini API key for AI content moderation
    GEMINI_API_KEY: str = ""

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


# Cached singleton accessor for application settings
@lru_cache
def get_settings() -> Settings:
    return Settings()
