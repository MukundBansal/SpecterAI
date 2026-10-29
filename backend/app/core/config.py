import os
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Central app config. Everything pulled from environment variables (.env),
    nothing hardcoded. See .env.example for the full list of required keys.

    For quick local dev, only JWT_SECRET is required — SQLite and mock
    services will be used for the rest.
    """

    model_config = SettingsConfigDict(
        env_file=(os.path.join(os.path.dirname(__file__), "..", "..", ".env"), ".env"),
        extra="ignore",
    )

    # Postgres (falls back to SQLite for local dev)
    database_url: str = f"sqlite:///{os.path.join(os.path.dirname(__file__), '..', '..', 'specterai_dev.db')}"

    # Qdrant (optional — set to empty string to disable vector features)
    qdrant_url: str = ""
    qdrant_collection_knowledge: str = "specterai_knowledge"

    # Groq (optional — set to empty string to use a mock LLM)
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"

    # Auth
    jwt_secret: str = "specterai-dev-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 1440

    # App
    env: str = "development"
    cors_origins: str = "http://localhost:5173"

    @property
    def has_qdrant(self) -> bool:
        return bool(self.qdrant_url)

    @property
    def has_groq(self) -> bool:
        return bool(self.groq_api_key) and self.groq_api_key != "your_groq_api_key_here"

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")


settings = Settings()
