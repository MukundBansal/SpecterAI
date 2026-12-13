import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Central app config. Everything pulled from environment variables (.env).
    SQLite replaced by MongoDB. Qdrant and Groq remain optional.
    """

    model_config = SettingsConfigDict(
        env_file=(os.path.join(os.path.dirname(__file__), "..", "..", ".env"), ".env"),
        extra="ignore",
    )

    # MongoDB
    mongodb_url: str = "mongodb://localhost:27017"
    mongodb_db: str = "specterai"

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

    # Firebase (optional — set FIREBASE_PROJECT_ID to enable Google Sign-In verification)
    firebase_project_id: str = ""

    # Email notifications for Contact form (SMTP / Gmail App Password or Resend API)
    contact_notify_email: str = "mukundbansal029@gmail.com"
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    resend_api_key: str = ""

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
    def has_firebase(self) -> bool:
        return bool(self.firebase_project_id) and self.firebase_project_id != "your_firebase_project_id"


settings = Settings()
