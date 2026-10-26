"""
SpecterAI backend — FastAPI application entry point.
"""
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import Base, engine
from app.models import models  # noqa: F401 — registers all models on Base.metadata
from app.routers import (
    auth,
    chat,
    contracts,
    dashboard,
    knowledge,
    review_tables,
    settings as settings_router,
    vault,
    workflows,
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s [%(name)s] %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="SpecterAI API",
    version="0.1.0",
    description="AI-powered legal intelligence platform for Indian startups and MSMEs",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    """Create tables and log config on startup."""
    logger.info(f"Environment: {settings.env}")
    logger.info(f"Database: {'SQLite' if settings.is_sqlite else 'PostgreSQL'}")
    logger.info(f"Qdrant: {'configured' if settings.has_qdrant else 'not configured (vector features disabled)'}")
    logger.info(f"Groq LLM: {'configured' if settings.has_groq else 'not configured (mock responses enabled)'}")

    # Auto-create tables (for development). In production, use Alembic migrations.
    if settings.env == "development":
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables created/verified")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "env": settings.env,
        "database": "sqlite" if settings.is_sqlite else "postgresql",
        "qdrant": settings.has_qdrant,
        "llm": settings.has_groq,
    }


# ---------- Register routers ----------

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(vault.router, prefix="/api/vault", tags=["vault"])
app.include_router(knowledge.router, prefix="/api/knowledge", tags=["knowledge"])
app.include_router(chat.router, prefix="/api/chat", tags=["chat"])
app.include_router(workflows.router, prefix="/api/workflows", tags=["workflows"])
app.include_router(contracts.router, prefix="/api/contracts", tags=["contracts"])
app.include_router(review_tables.router, prefix="/api/review-tables", tags=["review-tables"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(settings_router.router, prefix="/api/settings", tags=["settings"])
