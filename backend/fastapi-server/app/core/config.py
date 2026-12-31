"""
Application Settings module for NETRA FastAPI backend.
Uses pydantic-settings to load and validate configuration from environment variables and .env file.
"""

from functools import lru_cache
from pathlib import Path
from typing import List, Optional, Union
import json

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Base directory for the FastAPI server project
BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # ---------------------------------------------------------
    # Application Info & Environment
    # ---------------------------------------------------------
    APP_NAME: str = Field(default="NETRA API", description="Application name")
    APP_VERSION: str = Field(default="1.0.0", description="Application version")
    APP_ENV: str = Field(default="development", description="Environment: development, testing, production")
    DEBUG: bool = Field(default=False, description="Enable debug mode")
    PORT: int = Field(default=8000, description="FastAPI server port")
    HOST: str = Field(default="0.0.0.0", description="FastAPI server host")

    # ---------------------------------------------------------
    # Security, Keys & Steganography
    # ---------------------------------------------------------
    SECRET_KEY: str = Field(
        default="netra-secret-key-change-in-production-random-bytes-32",
        description="JWT and general secret key",
    )
    NETRA_STEG_SECRET: str = Field(default="", description="Secret key for forensic steganography")
    NETRA_DOCUMENT_KEY: str = Field(default="", description="AES-256 key for secure document encryption")

    # ---------------------------------------------------------
    # CORS & External Service URLs
    # ---------------------------------------------------------
    FRONTEND_URL: str = Field(default="http://localhost:5173", description="Frontend application URL")
    NODE_API_URL: str = Field(default="http://localhost:5001", description="Node backend URL")
    ALLOWED_ORIGINS: Union[List[str], str] = Field(
        default=["http://localhost:5173", "http://localhost:3000"],
        description="Allowed CORS origins list or comma-separated string",
    )

    # ---------------------------------------------------------
    # Database Settings (MySQL / Aiven MySQL)
    # ---------------------------------------------------------
    DB_HOST: str = Field(default="localhost", description="Database host")
    DB_PORT: int = Field(default=3306, description="Database port")
    DB_USER: str = Field(default="root", description="Database user")
    DB_PASSWORD: str = Field(default="", description="Database password")
    DB_NAME: str = Field(default="netra_db", description="Database name")
    DB_SSL: bool = Field(default=False, description="Whether SSL is required for DB")
    DB_SSL_CA: str = Field(default="./certs/ca.pem", description="Path to SSL CA certificate")

    # ---------------------------------------------------------
    # Redis & Caching
    # ---------------------------------------------------------
    REDIS_REST_URL: str = Field(default="redis://localhost:6379", description="Redis connection URL")
    REDIS_URL: Optional[str] = Field(default=None, description="Alternative Redis URL")

    # ---------------------------------------------------------
    # Third-Party Integrations (reCAPTCHA, Mailjet)
    # ---------------------------------------------------------
    RECAPTCHA_SECRET_KEY: str = Field(default="", description="Google reCAPTCHA secret key")
    MAILJET_API_KEY: str = Field(default="", description="Mailjet API key for email OTP")
    MAILJET_API_SECRET: str = Field(default="", description="Mailjet API secret for email OTP")

    # ---------------------------------------------------------
    # Rate Limiting
    # ---------------------------------------------------------
    RATE_LIMIT_ENABLED: bool = Field(default=True, description="Enable rate limiting middleware")
    RATE_LIMIT_DEFAULT_REQUESTS: int = Field(default=60, description="Max allowed requests per window")
    RATE_LIMIT_DEFAULT_WINDOW: int = Field(default=60, description="Rate limit window size in seconds")
    RATE_LIMIT_STORAGE: str = Field(default="memory", description="Rate limiter storage ('memory' or 'redis')")

    # ---------------------------------------------------------
    # Logging
    # ---------------------------------------------------------
    LOG_LEVEL: str = Field(default="INFO", description="Log level (DEBUG, INFO, WARNING, ERROR, CRITICAL)")
    LOG_FORMAT: str = Field(default="text", description="Log format ('text' or 'json')")

    @field_validator("DEBUG", mode="before")
    @classmethod
    def parse_debug_flag(cls, v: Union[bool, str, int, None]) -> bool:
        if isinstance(v, bool):
            return v
        if isinstance(v, (int, float)):
            return bool(v)
        if isinstance(v, str):
            v_lower = v.strip().lower()
            if v_lower in ("true", "1", "yes", "y", "debug", "on", "t"):
                return True
            if v_lower in ("false", "0", "no", "n", "release", "off", "f", "prod", "production"):
                return False
        return False

    @field_validator("ALLOWED_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            v = v.strip()
            if v.startswith("[") and v.endswith("]"):
                try:
                    return json.loads(v)
                except Exception:
                    pass
            return [i.strip() for i in v.split(",") if i.strip()]
        if isinstance(v, list):
            return v
        return ["http://localhost:5173"]

    @property
    def redis_connection_url(self) -> str:
        """Returns the active Redis URL, falling back gracefully."""
        return self.REDIS_URL or self.REDIS_REST_URL or "redis://localhost:6379"

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.lower() in ("production", "prod")

    @property
    def is_development(self) -> bool:
        return self.APP_ENV.lower() in ("development", "dev", "local")

    @property
    def is_testing(self) -> bool:
        return self.APP_ENV.lower() in ("testing", "test")


@lru_cache()
def get_settings() -> Settings:
    """Returns a cached singleton instance of Settings."""
    return Settings()


# Default settings instance for direct import
settings: Settings = get_settings()
