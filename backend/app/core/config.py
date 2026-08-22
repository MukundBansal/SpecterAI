from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Central app config. Everything pulled from environment variables (.env),
    nothing hardcoded. See .env.example for the full list of required keys.
    """

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Postgres
    database_url: str

    # Qdrant
    qdrant_url: str
    qdrant_collection_knowledge: str = "specterai_knowledge"

    # Groq
    groq_api_key: str
    groq_model: str = "llama-3.3-70b-versatile"

    # Auth
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 1440

    # App
    env: str = "development"
    cors_origins: str = "http://localhost:5173"


settings = Settings()
