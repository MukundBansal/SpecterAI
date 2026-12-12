"""
Unit and API integration tests for SpecterAI's Legal PDF Export feature
(pdf_service rendering + /api/chat/export-pdf + /api/chat/messages/{id}/pdf).
"""
import io
import logging
import re
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

logging.getLogger("fontTools").setLevel(logging.WARNING)
logging.getLogger("fpdf").setLevel(logging.WARNING)

from fastapi.testclient import TestClient
from pypdf import PdfReader

from app.core.auth import get_current_user
from app.core.database import get_db
from app.main import app
from app.models.models import CHAT_MESSAGES, CHAT_THREADS
from app.services import pdf_service


class _MockCollection:
    """Minimal in-memory Mongo collection double for route tests."""

    def __init__(self, docs: list[dict]):
        self._docs = docs

    def find_one(self, query: dict):
        for doc in self._docs:
            if all(doc.get(k) == v for k, v in query.items()):
                return doc
        return None


class _MockDB:
    def __init__(self, collections: dict[str, list[dict]]):
        self._collections = {
            name: _MockCollection(docs) for name, docs in collections.items()
        }

    def __getitem__(self, name: str) -> _MockCollection:
        return self._collections.get(name, _MockCollection([]))


class TestLegalPdfExport(unittest.TestCase):
    def setUp(self):
        app.dependency_overrides.clear()
        self.client = TestClient(app, raise_server_exceptions=False)

    def tearDown(self):
        app.dependency_overrides.clear()

    def test_1_render_english_legal_memo_produces_valid_readable_pdf(self):
        """English legal markdown renders as valid %PDF bytes with stripped syntax."""
        content = (
            "1. Executive Summary\n"
            "**Legacy:** Section 420 IPC ↔ `Section 318(4) BNS`\n"
            "• Preserves contractual indemnity clauses under Section 73.\n"
            "> Legal Advisory Notice\n"
        )
        pdf_bytes, filename = pdf_service.render_legal_pdf(
            content=content,
            title="Contract Breach Advisory",
            language="en",
            generated_at=datetime(2026, 12, 12, tzinfo=timezone.utc),
        )

        self.assertTrue(pdf_bytes.startswith(b"%PDF"))
        self.assertEqual(filename, "Contract_Breach_Advisory.pdf")

        reader = PdfReader(io.BytesIO(pdf_bytes))
        self.assertEqual(len(reader.pages), 1)
        extracted = reader.pages[0].extract_text()
        compact = re.sub(r"\s+", "", extracted)
        self.assertIn("ContractBreachAdvisory", compact)
        self.assertIn("ExecutiveSummary", compact)
        self.assertNotIn("**", extracted)

    def test_2_render_hindi_devanagari_unicode_pdf(self):
        """Hindi Devanagari statutes and Rupee currency render cleanly with Kohinoor font."""
        content = (
            "धारा 166 विश्लेषण\n"
            "• कंपनी अधिनियम, 2013 के अंतर्गत निदेशकों के वैधानिक कर्तव्य।\n"
            "• दंड राशि: ₹25,000 तक जुर्माना।\n"
        )
        pdf_bytes, filename = pdf_service.render_legal_pdf(
            content=content,
            title="कंपनी अधिनियम 2013",
            language="hi",
        )

        self.assertTrue(pdf_bytes.startswith(b"%PDF"))
        self.assertTrue(filename.endswith(".pdf"))
        reader = PdfReader(io.BytesIO(pdf_bytes))
        self.assertGreaterEqual(len(reader.pages), 1)

    def test_3_helvetica_fallback_transliterates_unicode_safely(self):
        """When no TTF/TTC font exists on host, Helvetica fallback never raises encoding errors."""
        with patch.object(pdf_service, "_FONT_CANDIDATES", ["/nonexistent/font.ttf"]):
            pdf_bytes, filename = pdf_service.render_legal_pdf(
                content="• Bullet with em-dash — rupee ₹500, arrow ↔, and section §138\nEmoji ⚖️",
                title="Fallback Safe Memo",
                language="en",
            )

        self.assertTrue(pdf_bytes.startswith(b"%PDF"))
        self.assertEqual(filename, "Fallback_Safe_Memo.pdf")
        reader = PdfReader(io.BytesIO(pdf_bytes))
        extracted = reader.pages[0].extract_text()
        self.assertIn("Rs.500", extracted)
        self.assertIn("Sec.138", extracted)
        self.assertIn("<->", extracted)

    def test_4_infer_document_title_and_sanitize_filename(self):
        """Title inference skips blank/short lines; filename stays safe ASCII <= 64 chars."""
        inferred = pdf_service.infer_document_title("\n---\n### **Non-Disclosure Agreement (India)**\nClause 1...")
        self.assertEqual(inferred, "Non-Disclosure Agreement (India)")

        fallback_title = pdf_service.infer_document_title("ok\n", fallback="Default Legal Memo")
        self.assertEqual(fallback_title, "Default Legal Memo")

        long_name = "A" * 100 + " — Clause/Review?"
        sanitized = pdf_service.sanitize_filename(long_name)
        self.assertTrue(sanitized.endswith(".pdf"))
        self.assertLessEqual(len(sanitized), 68)
        self.assertNotIn("/", sanitized)

    def test_5_export_pdf_endpoint_requires_authentication(self):
        """Unauthenticated requests to /api/chat/export-pdf are rejected with 401."""
        app.dependency_overrides[get_db] = lambda: _MockDB({})
        res = self.client.post(
            "/api/chat/export-pdf",
            json={"title": "NDA", "content": "Section 27 Contract Act", "language": "en"},
        )
        self.assertEqual(res.status_code, 401)

    def test_6_export_pdf_endpoint_rejects_empty_content(self):
        """Whitespace-only content returns HTTP 400 validation error."""
        app.dependency_overrides[get_current_user] = lambda: {"id": "user-1", "workspace_id": "ws-1"}
        app.dependency_overrides[get_db] = lambda: _MockDB({})

        res = self.client.post(
            "/api/chat/export-pdf",
            json={"title": "Empty", "content": "   \n  ", "language": "en"},
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("empty", res.json()["detail"].lower())

    def test_7_export_pdf_endpoint_returns_pdf_and_cors_expose_header(self):
        """Authenticated /api/chat/export-pdf returns attachment PDF + exposed Content-Disposition."""
        app.dependency_overrides[get_current_user] = lambda: {"id": "user-1", "workspace_id": "ws-1"}
        app.dependency_overrides[get_db] = lambda: _MockDB({})

        res = self.client.post(
            "/api/chat/export-pdf",
            headers={"Origin": "https://specter--ai.vercel.app"},
            json={
                "title": "Section 73 Contract Damages",
                "content": "1. Statutory Rule\n• Direct loss compensation under Indian Contract Act, 1872.",
                "language": "en",
            },
        )

        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get("content-type"), "application/pdf")
        self.assertEqual(
            res.headers.get("content-disposition"),
            'attachment; filename="Section_73_Contract_Damages.pdf"',
        )
        self.assertIn(
            "Content-Disposition",
            res.headers.get("access-control-expose-headers", ""),
        )
        self.assertTrue(res.content.startswith(b"%PDF"))
        reader = PdfReader(io.BytesIO(res.content))
        compact = re.sub(r"\s+", "", reader.pages[0].extract_text())
        self.assertIn("StatutoryRule", compact)

    def test_8_download_message_pdf_enforces_ownership_and_renders_saved_message(self):
        """GET /api/chat/messages/{id}/pdf downloads user's saved message PDF and 404s others."""
        mock_db = _MockDB({
            CHAT_THREADS: [
                {"_id": "thr-1", "user_id": "user-1", "title": "DPDP Compliance Check"},
                {"_id": "thr-other", "user_id": "user-2", "title": "Private Thread"},
            ],
            CHAT_MESSAGES: [
                {
                    "_id": "msg-owned",
                    "thread_id": "thr-1",
                    "content": "1. DPDP Act 2023\n• Data Fiduciary consent notice requirements.",
                    "language": "en",
                    "created_at": datetime(2026, 12, 12, tzinfo=timezone.utc),
                },
                {
                    "_id": "msg-foreign",
                    "thread_id": "thr-other",
                    "content": "Confidential other user memo",
                    "language": "en",
                },
            ],
        })
        app.dependency_overrides[get_current_user] = lambda: {"id": "user-1", "workspace_id": "ws-1"}
        app.dependency_overrides[get_db] = lambda: mock_db

        ok_res = self.client.get("/api/chat/messages/msg-owned/pdf")
        self.assertEqual(ok_res.status_code, 200)
        self.assertEqual(ok_res.headers.get("content-type"), "application/pdf")
        self.assertEqual(
            ok_res.headers.get("content-disposition"),
            'attachment; filename="DPDP_Compliance_Check.pdf"',
        )
        extracted = PdfReader(io.BytesIO(ok_res.content)).pages[0].extract_text()
        self.assertIn("DataFiduciary", re.sub(r"\s+", "", extracted))

        foreign_res = self.client.get("/api/chat/messages/msg-foreign/pdf")
        self.assertEqual(foreign_res.status_code, 404)

        missing_res = self.client.get("/api/chat/messages/does-not-exist/pdf")
        self.assertEqual(missing_res.status_code, 404)


if __name__ == "__main__":
    unittest.main()
