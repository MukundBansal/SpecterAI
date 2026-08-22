# SpecterAI

AI-powered legal intelligence platform for Indian startups and MSMEs — RAG-based
compliance research and contract analysis grounded in Indian regulatory frameworks.

## Stack

- Frontend: React (Vite)
- Backend: FastAPI
- Database: PostgreSQL
- Vector store: Qdrant
- LLM: Groq

## Local setup

### 1. Infra (Postgres + Qdrant)

```bash
docker compose up -d
```

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env          # then fill in GROQ_API_KEY and JWT_SECRET
alembic revision --autogenerate -m "init schema"
alembic upgrade head
uvicorn app.main:app --reload
```

Backend runs at `http://localhost:8000`. Check `http://localhost:8000/health`.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Project structure

```
backend/
  app/
    core/       # config, db session
    models/     # SQLAlchemy models (full schema)
    routers/    # API routes, added module by module
    services/   # business logic (LLM calls, RAG, parsing)
  alembic/      # migrations

frontend/
  src/
    pages/      # one file per route
    components/ # shared UI (Sidebar, InputBar, etc.)
    api/        # backend client
```

## Build order

1. Project scaffold (this commit)
2. Vault — document storage, upload, auto-tagging
3. Knowledge — RAG over Indian statute corpus
4. Contract Intelligence — Playbooks + Review Tables
5. Agents — task chains built on Workflows block engine
6. Workflows — block-based execution engine
7. Shared Spaces
8. Command Center — analytics
9. Ecosystem — Drive import, Word/PDF export

No hardcoded or mocked AI responses at any stage — every feature is backed by
real LLM calls, real parsing, and real stored data.
