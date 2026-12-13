# SpecterAI — Indian Legal Intelligence Platform

[![Live App](https://img.shields.io/badge/Live%20App-specter--ai.vercel.app-3c2a1e?style=for-the-badge)](https://specter--ai.vercel.app)
[![Backend API](https://img.shields.io/badge/API-specterai--api.onrender.com-1f6feb?style=for-the-badge)](https://specterai-api.onrender.com/health)
[![PPT Presentation](https://img.shields.io/badge/PPT-Presentation%20(.pdf)-d24726?style=for-the-badge&logo=adobeacrobatreader&logoColor=white)](https://github.com/MukundBansal/SpecterAI/blob/main/SpecterAi_PPT.pdf)
[![Project Report](https://img.shields.io/badge/Report-Project%20Report%20(.pdf)-2b579a?style=for-the-badge&logo=adobeacrobatreader&logoColor=white)](https://github.com/MukundBansal/SpecterAI/blob/main/SpecterAi_Report.pdf)
[![CI](https://github.com/MukundBansal/SpecterAI/actions/workflows/ci.yml/badge.svg)](https://github.com/MukundBansal/SpecterAI/actions/workflows/ci.yml)

**SpecterAI** is an AI-powered legal intelligence and compliance workspace tailored for Indian startups, MSMEs, and legal counsel — combining RAG-grounded Indian statutory research, contract playbook audits, matter vaults, compliance tracking, bilingual (English + Hindi) dictation, and formatted legal PDF generation.

**Live Website:** [https://specter--ai.vercel.app](https://specter--ai.vercel.app)  
**API Health Check:** [https://specterai-api.onrender.com/health](https://specterai-api.onrender.com/health)

---

## Project PPT & Report (For Review / Evaluation)

| Document | File | Quick Access |
|---|---|---|
| **Project Presentation (PPT)** | `SpecterAi_PPT.pdf` | [View PDF on GitHub](https://github.com/MukundBansal/SpecterAI/blob/main/SpecterAi_PPT.pdf) · [Direct Download](https://github.com/MukundBansal/SpecterAI/raw/main/SpecterAi_PPT.pdf) |
| **Project Report (PDF)** | `SpecterAi_Report.pdf` | [View PDF on GitHub](https://github.com/MukundBansal/SpecterAI/blob/main/SpecterAi_Report.pdf) · [Direct Download](https://github.com/MukundBansal/SpecterAI/raw/main/SpecterAi_Report.pdf) |

---

## Key Features

- **Legal AI Assistant (`Assistant`)**: Grounded Q&A over Indian statutes and Vault documents with legacy-to-new code mapping (`IPC ↔ BNS`, `CrPC ↔ BNSS`, `IEA ↔ BSA`), strict legal-only guardrails, bilingual English & Hindi (Devanagari) output, fast speech-to-text dictation (`Groq Whisper`), and one-click legal PDF downloads.
- **Knowledge Base (`LightwellCaseOrbit`)**: Searchable Indian Law Statutory & Precedent Corpus paired with an interactive 3D orbital source viewer displaying workspace legal files and topic-matched editorial artwork.
- **Matter Vaults & Contract Playbooks (`Vaults`)**: Project-scoped document upload/extraction, rule-based contract risk playbooks (`acceptable`, `needs_review`, `not_acceptable`), and structured extraction review tables.
- **Command Center (`Dashboard`)**: Real-time matter pipeline topology (`InkOrbitFeatures`), synced workspace stack telemetry (`Vault`, `MongoDB`, `Groq AI`, `Firebase`), and interactive 7-day activity graphs.
- **Workflows & Compliance Calendar**: Multi-step automated legal workflow runner and a tear-off desk calendar for GST, ROC, and DPDPA statutory deadlines.
- **Interactive Global Contact (`Contact`)**: Interactive 3D wireframe globe built with `d3` and `topojson-client`.

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, Firebase Auth (Google Sign-In & Email/Password)
- **Backend:** FastAPI, Python 3.12, PyMongo (MongoDB Atlas / local MongoDB), Qdrant (optional vector search), `fpdf2` + bundled `Kohinoor.ttc` Unicode PDF generation
- **AI & Speech:** Groq Chat Completions + Groq `whisper-large-v3-turbo` transcription
- **Deployment:** Vercel (Frontend) & Render Blueprint (`render.yaml`, Backend)

---

## Local Setup

### 1. Prerequisites
- Python 3.12+
- Node.js 20+
- MongoDB (local Docker container or MongoDB Atlas connection URI)
- Optional: Qdrant (`docker compose up -d qdrant`) for vector similarity search

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env          # Configure MONGODB_URL, GROQ_API_KEY, JWT_SECRET, FIREBASE_PROJECT_ID

# Optional: seed Indian legal corpus & sample workspace sources
PYTHONPATH=. python scripts/seed_mongodb_corpus.py

uvicorn app.main:app --reload --port 8000
```

Verify health at `http://localhost:8000/health`.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env          # Configure VITE_API_URL and VITE_FIREBASE_* keys
npm run dev
```

Frontend runs at `http://localhost:5173`.

---

## Running Tests & Verification

**Backend unit & API integration tests (16 tests):**
```bash
PYTHONPATH=backend backend/venv/bin/python -m unittest discover -s backend/tests -v
```
Covers:
- `backend/tests/test_pdf_export.py` — Unicode English/Hindi PDF rendering, Helvetica fallback safety, title/filename sanitization, auth & ownership enforcement on `/api/chat/export-pdf` and `/api/chat/messages/{id}/pdf`
- `backend/tests/test_legal_llm_guardrails.py` — Legal-only query guardrails, Indian legal "code" disambiguation, response sanitization, bilingual RAG + PDF drafting modes, Groq rate-limit failover, and playbook rule JSON parsing

**Frontend typecheck & production build:**
```bash
frontend/node_modules/.bin/tsc -p frontend/tsconfig.json --noEmit
npm --prefix frontend run build
```

---

## Repository Structure

```text
├── .github/workflows/ci.yml        # Automated backend tests + frontend TypeScript/Vite CI
├── SpecterAi_PPT.pdf               # Project Presentation (PPT PDF)
├── SpecterAi_Report.pdf            # Full Project Report (PDF)
├── backend/
│   ├── app/
│   │   ├── assets/fonts/      # Bundled Kohinoor.ttc for English + Hindi PDF export
│   │   ├── core/              # Config, MongoDB connection, JWT & Firebase auth
│   │   ├── models/            # MongoDB collection helpers & schemas
│   │   ├── routers/           # Auth, Vault, Knowledge, Chat, Workflows, Contracts, Dashboard
│   │   └── services/          # LLM/Whisper service, RAG corpus search, PDF rendering
│   ├── scripts/               # Corpus seeding scripts
│   └── tests/                 # Unit & API integration test suites
├── frontend/
│   └── src/
│       ├── api/               # Typed API client
│       ├── components/ui/     # shadcn UI components (InkOrbitFeatures, LightwellCaseOrbit, Globe, Calendar)
│       ├── hooks/             # Speech-to-text & client utilities
│       ├── i18n/              # English & Hindi translations
│       ├── lib/               # Firebase client & resilient client-side PDF fallback
│       └── pages/             # Route views (Assistant, Knowledge, Vault, Dashboard, Workflows, Calendar, Contact)
└── render.yaml                # Render web service Blueprint configuration
```
