"""
SpecterAI backend — FastAPI application entry point.
MongoDB-backed (replaces SQLAlchemy/SQLite).
"""
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import (
    auth,
    chat,
    contact,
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

cors_origins = [
    origin.strip().rstrip("/")
    for origin in settings.cors_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=r"^https://(?:specter--ai(?:-[a-z0-9-]+)*|specterai(?:-[a-z0-9-]+)*)\.vercel\.app$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


@app.on_event("startup")
def startup():
    """Connect to MongoDB, create indexes, and log config on startup."""
    from app.core.database import get_db
    from app.models.models import (
        INDIAN_LAW_CORPUS, USERS, KNOWLEDGE_SOURCES,
        CHAT_THREADS, PROJECTS, WORKFLOWS, WORKFLOW_RUNS,
    )

    logger.info(f"Environment: {settings.env}")
    logger.info(f"MongoDB: {settings.mongodb_url} / db={settings.mongodb_db}")
    logger.info(f"Qdrant: {'configured' if settings.has_qdrant else 'not configured (vector features disabled)'}")
    logger.info(f"Groq LLM: {'configured' if settings.has_groq else 'not configured (mock responses enabled)'}")
    logger.info(f"Firebase Auth: {'configured' if settings.has_firebase else 'not configured'}")

    db = get_db()

    # Core indexes
    db[USERS].create_index("email", unique=True)

    # Text index for Indian Law corpus (FTS replacement)
    try:
        db[INDIAN_LAW_CORPUS].create_index(
            [("prompt", "text"), ("response", "text"), ("category", "text")],
            name="indian_law_text_idx",
            background=True,
        )
    except Exception:
        pass  # Index may already exist

    # Supporting indexes for performance
    db[PROJECTS].create_index("workspace_id")
    db[CHAT_THREADS].create_index("user_id")
    db[WORKFLOWS].create_index("owner_id")
    db[WORKFLOW_RUNS].create_index("user_id")

    logger.info("MongoDB indexes verified/created")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "env": settings.env,
        "database": "mongodb",
        "qdrant": settings.has_qdrant,
        "llm": settings.has_groq,
        "firebase": settings.has_firebase,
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
app.include_router(contact.router, prefix="/api/contact", tags=["contact"])
