"""
Unit and API integration tests for SpecterAI's Review Tables feature
(app.routers.review_tables: table CRUD, columns management, AI cell extraction,
idempotent population, workspace isolation, and usage tracking).
"""
import unittest
from datetime import datetime, timedelta
from typing import Optional
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.auth import get_current_user
from app.core.database import get_db
from app.main import app
from app.models.models import (
    DOCUMENTS,
    PROJECTS,
    REVIEW_TABLE_CELLS,
    REVIEW_TABLE_COLUMNS,
    REVIEW_TABLES,
    USAGE_EVENTS,
)
from app.services import llm_service


def _matches(doc: dict, query: dict) -> bool:
    for key, expected in query.items():
        actual = doc.get(key)
        if isinstance(expected, dict) and "$in" in expected:
            if actual not in expected["$in"]:
                return False
        elif actual != expected:
            return False
    return True


class _MockCursor:
    """Minimal Mongo cursor double supporting sort() and list iteration."""

    def __init__(self, docs: list[dict]):
        self._docs = list(docs)

    def sort(self, field: str, direction: int = 1) -> "_MockCursor":
        self._docs.sort(key=lambda d: d.get(field), reverse=(direction == -1))
        return self

    def __iter__(self):
        return iter(self._docs)


class _MockCollection:
    """Minimal in-memory Mongo collection double for review table tests."""

    def __init__(self, docs: Optional[list[dict]] = None):
        self.docs = list(docs) if docs else []

    def find_one(self, query: dict):
        for doc in self.docs:
            if _matches(doc, query):
                return doc
        return None

    def find(self, query: Optional[dict] = None, projection: Optional[dict] = None) -> _MockCursor:
        query = query or {}
        matched = [doc for doc in self.docs if _matches(doc, query)]
        if projection:
            include_keys = {k for k, v in projection.items() if v}
            matched = [
                {k: v for k, v in doc.items() if k in include_keys or k == "_id"}
                for doc in matched
            ]
        return _MockCursor(matched)

    def insert_one(self, doc: dict):
        self.docs.append(doc)

    def delete_one(self, query: dict):
        for idx, doc in enumerate(self.docs):
            if _matches(doc, query):
                self.docs.pop(idx)
                return

    def delete_many(self, query: dict):
        self.docs = [doc for doc in self.docs if not _matches(doc, query)]


class _MockDB:
    def __init__(self, collections: Optional[dict[str, list[dict]]] = None):
        collections = collections or {}
        self._collections: dict[str, _MockCollection] = {
            name: _MockCollection(docs) for name, docs in collections.items()
        }

    def __getitem__(self, name: str) -> _MockCollection:
        if name not in self._collections:
            self._collections[name] = _MockCollection()
        return self._collections[name]


class TestReviewTables(unittest.TestCase):
    def setUp(self):
        app.dependency_overrides.clear()
        self.client = TestClient(app, raise_server_exceptions=False)
        self.user = {"id": "user-1", "workspace_id": "ws-1", "email": "counsel@specterai.in"}

    def tearDown(self):
        app.dependency_overrides.clear()

    def _override_deps(self, mock_db: _MockDB):
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

    def test_1_create_and_list_tables_scoped_to_workspace(self):
        """Table creation requires an owned project; listing filters by workspace newest-first."""
        t0 = datetime(2026, 12, 10)
        mock_db = _MockDB({
            PROJECTS: [
                {"_id": "proj-1", "workspace_id": "ws-1", "name": "Series A Diligence"},
                {"_id": "proj-other", "workspace_id": "ws-2", "name": "Foreign Project"},
            ],
            REVIEW_TABLES: [
                {
                    "_id": "rt-old",
                    "name": "Existing NDA Matrix",
                    "project_id": "proj-1",
                    "created_at": t0,
                },
                {
                    "_id": "rt-foreign",
                    "name": "Foreign Workspace Table",
                    "project_id": "proj-other",
                    "created_at": t0 + timedelta(days=5),
                },
            ],
        })
        self._override_deps(mock_db)

        bad_create = self.client.post(
            "/api/review-tables/",
            json={"name": "Unauthorized Table", "project_id": "proj-other"},
        )
        self.assertEqual(bad_create.status_code, 404)

        create_res = self.client.post(
            "/api/review-tables/",
            json={"name": "Vendor MSA Matrix", "project_id": "proj-1"},
        )
        self.assertEqual(create_res.status_code, 201)
        created = create_res.json()
        self.assertEqual(created["name"], "Vendor MSA Matrix")
        self.assertEqual(created["project_id"], "proj-1")

        list_res = self.client.get("/api/review-tables/")
        self.assertEqual(list_res.status_code, 200)
        names = [t["name"] for t in list_res.json()]
        self.assertEqual(names, ["Vendor MSA Matrix", "Existing NDA Matrix"])

    def test_2_get_table_detail_orders_columns_and_enforces_workspace_isolation(self):
        """GET /api/review-tables/{id} sorts columns by order_index and 404s foreign tables."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PROJECTS: [
                {"_id": "proj-1", "workspace_id": "ws-1"},
                {"_id": "proj-2", "workspace_id": "ws-2"},
            ],
            REVIEW_TABLES: [
                {"_id": "rt-1", "name": "Vendor Matrix", "project_id": "proj-1", "created_at": now},
                {"_id": "rt-foreign", "name": "Secret", "project_id": "proj-2", "created_at": now},
            ],
            REVIEW_TABLE_COLUMNS: [
                {
                    "_id": "col-2",
                    "table_id": "rt-1",
                    "type": "text",
                    "header": "Governing Law",
                    "extraction_query": "Extract governing law jurisdiction",
                    "order_index": 2,
                    "created_at": now,
                },
                {
                    "_id": "col-1",
                    "table_id": "rt-1",
                    "type": "text",
                    "header": "Liability Cap",
                    "extraction_query": "Extract aggregate liability cap",
                    "order_index": 1,
                    "created_at": now,
                },
            ],
            REVIEW_TABLE_CELLS: [
                {
                    "_id": "cell-1",
                    "table_id": "rt-1",
                    "document_id": "doc-1",
                    "column_id": "col-1",
                    "value": "12 months fees",
                    "verified": False,
                    "created_at": now,
                }
            ],
        })
        self._override_deps(mock_db)

        res = self.client.get("/api/review-tables/rt-1")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["table"]["id"], "rt-1")
        self.assertEqual([c["id"] for c in body["columns"]], ["col-1", "col-2"])
        self.assertEqual(len(body["cells"]), 1)
        self.assertEqual(body["cells"][0]["value"], "12 months fees")

        self.assertEqual(self.client.get("/api/review-tables/rt-foreign").status_code, 404)
        self.assertEqual(self.client.get("/api/review-tables/missing-id").status_code, 404)

    def test_3_add_column_to_table_and_404_on_missing_table(self):
        """Columns can be added to existing review tables; missing tables return 404."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            REVIEW_TABLES: [
                {"_id": "rt-1", "name": "Lease Audit", "project_id": "proj-1", "created_at": now},
            ],
        })
        self._override_deps(mock_db)

        res = self.client.post(
            "/api/review-tables/rt-1/columns",
            json={
                "type": "date",
                "header": "Lock-in Expiry",
                "extraction_query": "Extract lease lock-in expiry date",
                "order_index": 0,
            },
        )
        self.assertEqual(res.status_code, 201)
        col = res.json()
        self.assertEqual(col["table_id"], "rt-1")
        self.assertEqual(col["header"], "Lock-in Expiry")
        self.assertEqual(col["type"], "date")
        self.assertEqual(len(mock_db[REVIEW_TABLE_COLUMNS].docs), 1)

        missing = self.client.post(
            "/api/review-tables/rt-missing/columns",
            json={
                "type": "text",
                "header": "Party",
                "extraction_query": "Extract party names",
                "order_index": 0,
            },
        )
        self.assertEqual(missing.status_code, 404)

    def test_4_delete_table_cascades_columns_and_cells(self):
        """DELETE /api/review-tables/{id} removes the table, columns, and cells cleanly."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            REVIEW_TABLES: [
                {"_id": "rt-del", "name": "To Delete", "project_id": "proj-1", "created_at": now},
                {"_id": "rt-keep", "name": "To Keep", "project_id": "proj-1", "created_at": now},
            ],
            REVIEW_TABLE_COLUMNS: [
                {
                    "_id": "col-del",
                    "table_id": "rt-del",
                    "type": "text",
                    "header": "Notice Period",
                    "extraction_query": "Notice period",
                    "order_index": 0,
                    "created_at": now,
                },
                {
                    "_id": "col-keep",
                    "table_id": "rt-keep",
                    "type": "text",
                    "header": "Parties",
                    "extraction_query": "Parties",
                    "order_index": 0,
                    "created_at": now,
                },
            ],
            REVIEW_TABLE_CELLS: [
                {
                    "_id": "cell-del",
                    "table_id": "rt-del",
                    "document_id": "doc-1",
                    "column_id": "col-del",
                    "value": "30 days",
                    "verified": False,
                    "created_at": now,
                },
                {
                    "_id": "cell-keep",
                    "table_id": "rt-keep",
                    "document_id": "doc-1",
                    "column_id": "col-keep",
                    "value": "Acme & Beta",
                    "verified": True,
                    "created_at": now,
                },
            ],
        })
        self._override_deps(mock_db)

        res = self.client.delete("/api/review-tables/rt-del")
        self.assertEqual(res.status_code, 204)

        self.assertEqual([t["_id"] for t in mock_db[REVIEW_TABLES].docs], ["rt-keep"])
        self.assertEqual([c["_id"] for c in mock_db[REVIEW_TABLE_COLUMNS].docs], ["col-keep"])
        self.assertEqual([c["_id"] for c in mock_db[REVIEW_TABLE_CELLS].docs], ["cell-keep"])

        missing = self.client.delete("/api/review-tables/rt-del")
        self.assertEqual(missing.status_code, 404)

    def test_5_populate_table_extracts_cells_logs_usage_and_skips_existing_or_empty_docs(self):
        """Populate extracts missing cells, skips empty-text docs and existing cells, and logs usage."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PROJECTS: [{"_id": "proj-1", "workspace_id": "ws-1"}],
            REVIEW_TABLES: [
                {"_id": "rt-1", "name": "MSA Matrix", "project_id": "proj-1", "created_at": now},
            ],
            REVIEW_TABLE_COLUMNS: [
                {
                    "_id": "col-1",
                    "table_id": "rt-1",
                    "type": "text",
                    "header": "Jurisdiction",
                    "extraction_query": "Governing law jurisdiction",
                    "order_index": 0,
                    "created_at": now,
                },
                {
                    "_id": "col-2",
                    "table_id": "rt-1",
                    "type": "text",
                    "header": "Indemnity",
                    "extraction_query": "Indemnity cap",
                    "order_index": 1,
                    "created_at": now,
                },
            ],
            DOCUMENTS: [
                {
                    "_id": "doc-1",
                    "project_id": "proj-1",
                    "extracted_text": "Governed by laws of India. Indemnity capped at Rs. 50 Lakhs.",
                },
                {
                    "_id": "doc-empty",
                    "project_id": "proj-1",
                    "extracted_text": "",
                },
            ],
            REVIEW_TABLE_CELLS: [
                {
                    "_id": "cell-existing",
                    "table_id": "rt-1",
                    "document_id": "doc-1",
                    "column_id": "col-1",
                    "value": "India (pre-verified)",
                    "verified": True,
                    "created_at": now,
                }
            ],
        })
        self._override_deps(mock_db)

        with patch.object(
            llm_service, "extract_cell_value", return_value="Rs. 50 Lakhs"
        ) as mock_extract:
            res = self.client.post("/api/review-tables/rt-1/populate")

        self.assertEqual(res.status_code, 200)
        mock_extract.assert_called_once_with(
            document_text="Governed by laws of India. Indemnity capped at Rs. 50 Lakhs.",
            extraction_query="Indemnity cap",
        )

        body = res.json()
        values_by_col = {cell["column_id"]: cell["value"] for cell in body["cells"]}
        self.assertEqual(values_by_col, {
            "col-1": "India (pre-verified)",
            "col-2": "Rs. 50 Lakhs",
        })

        events = mock_db[USAGE_EVENTS].docs
        self.assertEqual(len(events), 1)
        self.assertEqual(events[0]["event_type"], "document_processed")
        self.assertEqual(events[0]["related_entity_type"], "review_table")
        self.assertEqual(events[0]["related_entity_id"], "rt-1")

    def test_6_populate_table_validates_table_workspace_columns_and_documents(self):
        """Populate rejects missing/foreign tables (404), no columns (400), and no docs (400)."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PROJECTS: [
                {"_id": "proj-1", "workspace_id": "ws-1"},
                {"_id": "proj-other", "workspace_id": "ws-2"},
            ],
            REVIEW_TABLES: [
                {"_id": "rt-foreign", "name": "Foreign", "project_id": "proj-other", "created_at": now},
                {"_id": "rt-no-cols", "name": "No Cols", "project_id": "proj-1", "created_at": now},
                {"_id": "rt-no-docs", "name": "No Docs", "project_id": "proj-1", "created_at": now},
            ],
            REVIEW_TABLE_COLUMNS: [
                {
                    "_id": "col-1",
                    "table_id": "rt-no-docs",
                    "type": "text",
                    "header": "Term",
                    "extraction_query": "Contract term",
                    "order_index": 0,
                    "created_at": now,
                }
            ],
        })
        self._override_deps(mock_db)

        self.assertEqual(self.client.post("/api/review-tables/rt-missing/populate").status_code, 404)
        self.assertEqual(self.client.post("/api/review-tables/rt-foreign/populate").status_code, 404)

        no_cols = self.client.post("/api/review-tables/rt-no-cols/populate")
        self.assertEqual(no_cols.status_code, 400)
        self.assertEqual(no_cols.json()["detail"], "Table has no columns")

        no_docs = self.client.post("/api/review-tables/rt-no-docs/populate")
        self.assertEqual(no_docs.status_code, 400)
        self.assertEqual(no_docs.json()["detail"], "Project has no documents")

    def test_7_populate_table_recovers_gracefully_when_llm_extraction_raises(self):
        """An LLM error on one cell records 'Extraction failed' without aborting other cells."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PROJECTS: [{"_id": "proj-1", "workspace_id": "ws-1"}],
            REVIEW_TABLES: [
                {"_id": "rt-1", "name": "Resilience Test", "project_id": "proj-1", "created_at": now},
            ],
            REVIEW_TABLE_COLUMNS: [
                {
                    "_id": "col-1",
                    "table_id": "rt-1",
                    "type": "text",
                    "header": "Clause A",
                    "extraction_query": "Extract Clause A",
                    "order_index": 0,
                    "created_at": now,
                },
                {
                    "_id": "col-2",
                    "table_id": "rt-1",
                    "type": "text",
                    "header": "Clause B",
                    "extraction_query": "Extract Clause B",
                    "order_index": 1,
                    "created_at": now,
                },
            ],
            DOCUMENTS: [
                {"_id": "doc-1", "project_id": "proj-1", "extracted_text": "Clause B: 60 days notice."},
            ],
        })
        self._override_deps(mock_db)

        with patch.object(
            llm_service,
            "extract_cell_value",
            side_effect=[RuntimeError("Groq 503"), "60 days notice"],
        ):
            res = self.client.post("/api/review-tables/rt-1/populate")

        self.assertEqual(res.status_code, 200)
        values_by_col = {cell["column_id"]: cell["value"] for cell in res.json()["cells"]}
        self.assertEqual(values_by_col, {
            "col-1": "Extraction failed",
            "col-2": "60 days notice",
        })
