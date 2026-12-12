"""
Unit and API integration tests for SpecterAI's Contract Intelligence Playbooks feature
(app.routers.contracts: playbooks CRUD, rules management, playbook execution, and run history).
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
    PLAYBOOKS,
    PLAYBOOK_RULES,
    PLAYBOOK_RUNS,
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
    """Minimal in-memory Mongo collection double for contracts router tests."""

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


class TestContractPlaybooks(unittest.TestCase):
    def setUp(self):
        app.dependency_overrides.clear()
        self.client = TestClient(app, raise_server_exceptions=False)
        self.user = {"id": "user-1", "workspace_id": "ws-1", "email": "advocate@specterai.in"}

    def tearDown(self):
        app.dependency_overrides.clear()

    def test_1_create_and_list_playbooks_scoped_to_workspace(self):
        """Playbook creation persists workspace ownership; listing excludes foreign workspaces."""
        t0 = datetime(2026, 12, 10)
        mock_db = _MockDB({
            PLAYBOOKS: [
                {
                    "_id": "pb-old",
                    "workspace_id": "ws-1",
                    "owner_id": "user-1",
                    "name": "Legacy SaaS MSA",
                    "scope": "private",
                    "created_at": t0,
                },
                {
                    "_id": "pb-foreign",
                    "workspace_id": "ws-other",
                    "owner_id": "user-2",
                    "name": "Competitor Playbook",
                    "scope": "workspace",
                    "created_at": t0 + timedelta(days=5),
                },
            ]
        })
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

        create_res = self.client.post(
            "/api/contracts/playbooks",
            json={"name": "Indian NDA Standard", "scope": "workspace"},
        )
        self.assertEqual(create_res.status_code, 201)
        created = create_res.json()
        self.assertEqual(created["name"], "Indian NDA Standard")
        self.assertEqual(created["workspace_id"], "ws-1")
        self.assertEqual(created["owner_id"], "user-1")
        self.assertEqual(created["scope"], "workspace")

        list_res = self.client.get("/api/contracts/playbooks")
        self.assertEqual(list_res.status_code, 200)
        names = [p["name"] for p in list_res.json()]
        self.assertEqual(names, ["Indian NDA Standard", "Legacy SaaS MSA"])

    def test_2_get_playbook_detail_sorts_rules_and_enforces_workspace_isolation(self):
        """GET /playbooks/{id} orders rules by order_index and 404s foreign playbooks."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PLAYBOOKS: [
                {
                    "_id": "pb-1",
                    "workspace_id": "ws-1",
                    "owner_id": "user-1",
                    "name": "Vendor DPA Review",
                    "scope": "private",
                    "created_at": now,
                },
                {
                    "_id": "pb-other",
                    "workspace_id": "ws-2",
                    "owner_id": "user-9",
                    "name": "Other Workspace Playbook",
                    "scope": "private",
                    "created_at": now,
                },
            ],
            PLAYBOOK_RULES: [
                {
                    "_id": "rule-2",
                    "playbook_id": "pb-1",
                    "rule_text": "Governing Law must be India",
                    "verdict_logic_prompt": "Acceptable if governed by laws of India",
                    "order_index": 2,
                },
                {
                    "_id": "rule-1",
                    "playbook_id": "pb-1",
                    "rule_text": "DPDP Act 2023 breach notice within 72h",
                    "verdict_logic_prompt": "Acceptable if <= 72 hours",
                    "order_index": 1,
                },
            ],
        })
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

        res = self.client.get("/api/contracts/playbooks/pb-1")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["playbook"]["id"], "pb-1")
        self.assertEqual([r["id"] for r in body["rules"]], ["rule-1", "rule-2"])

        foreign = self.client.get("/api/contracts/playbooks/pb-other")
        self.assertEqual(foreign.status_code, 404)

    def test_3_add_and_delete_playbook_rules(self):
        """Rules can be added/deleted on owned playbooks and return 404 on missing targets."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PLAYBOOKS: [
                {
                    "_id": "pb-1",
                    "workspace_id": "ws-1",
                    "owner_id": "user-1",
                    "name": "Employment Agreement",
                    "scope": "private",
                    "created_at": now,
                }
            ]
        })
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

        add_res = self.client.post(
            "/api/contracts/playbooks/pb-1/rules",
            json={
                "rule_text": "Section 27 non-compete check",
                "verdict_logic_prompt": "Unacceptable if post-termination restraint exists",
                "order_index": 0,
            },
        )
        self.assertEqual(add_res.status_code, 201)
        rule_id = add_res.json()["id"]
        self.assertEqual(len(mock_db[PLAYBOOK_RULES].docs), 1)

        missing_pb_res = self.client.post(
            "/api/contracts/playbooks/pb-missing/rules",
            json={"rule_text": "X", "verdict_logic_prompt": "Y", "order_index": 0},
        )
        self.assertEqual(missing_pb_res.status_code, 404)

        del_res = self.client.delete(f"/api/contracts/playbooks/pb-1/rules/{rule_id}")
        self.assertEqual(del_res.status_code, 204)
        self.assertEqual(len(mock_db[PLAYBOOK_RULES].docs), 0)

        missing_rule_res = self.client.delete(f"/api/contracts/playbooks/pb-1/rules/{rule_id}")
        self.assertEqual(missing_rule_res.status_code, 404)

    def test_4_delete_playbook_cascades_rules_and_blocks_foreign_workspace(self):
        """Deleting a playbook removes its rules while leaving other playbooks intact."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PLAYBOOKS: [
                {
                    "_id": "pb-del",
                    "workspace_id": "ws-1",
                    "owner_id": "user-1",
                    "name": "To Delete",
                    "scope": "private",
                    "created_at": now,
                },
                {
                    "_id": "pb-foreign",
                    "workspace_id": "ws-2",
                    "owner_id": "user-2",
                    "name": "Foreign",
                    "scope": "private",
                    "created_at": now,
                },
            ],
            PLAYBOOK_RULES: [
                {"_id": "r-1", "playbook_id": "pb-del", "rule_text": "A", "verdict_logic_prompt": "B", "order_index": 0},
                {"_id": "r-2", "playbook_id": "pb-foreign", "rule_text": "C", "verdict_logic_prompt": "D", "order_index": 0},
            ],
        })
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

        foreign_del = self.client.delete("/api/contracts/playbooks/pb-foreign")
        self.assertEqual(foreign_del.status_code, 404)
        self.assertEqual(len(mock_db[PLAYBOOKS].docs), 2)

        ok_del = self.client.delete("/api/contracts/playbooks/pb-del")
        self.assertEqual(ok_del.status_code, 204)
        self.assertEqual([p["_id"] for p in mock_db[PLAYBOOKS].docs], ["pb-foreign"])
        self.assertEqual([r["_id"] for r in mock_db[PLAYBOOK_RULES].docs], ["r-2"])

    def test_5_run_playbook_evaluates_rules_persists_run_and_logs_usage_event(self):
        """POST /api/contracts/run evaluates ordered rules, persists run, and logs usage."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PLAYBOOKS: [
                {
                    "_id": "pb-1",
                    "workspace_id": "ws-1",
                    "owner_id": "user-1",
                    "name": "SaaS Indemnity Check",
                    "scope": "workspace",
                    "created_at": now,
                }
            ],
            PLAYBOOK_RULES: [
                {
                    "_id": "r-2",
                    "playbook_id": "pb-1",
                    "rule_text": "Arbitration seat in Bengaluru",
                    "verdict_logic_prompt": "Acceptable if seat is India",
                    "order_index": 2,
                },
                {
                    "_id": "r-1",
                    "playbook_id": "pb-1",
                    "rule_text": "Liability cap <= 12 months fees",
                    "verdict_logic_prompt": "Acceptable if capped",
                    "order_index": 1,
                },
            ],
            DOCUMENTS: [
                {
                    "_id": "doc-1",
                    "project_id": "proj-1",
                    "filename": "msa.pdf",
                    "extracted_text": "Liability capped at 12 months fees. Seat of arbitration: Bengaluru.",
                }
            ],
        })
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

        seen_rules = []

        def _fake_eval(document_text: str, rule_text: str, verdict_logic: str):
            seen_rules.append(rule_text)
            return {"verdict": "acceptable", "explanation": f"Matched: {rule_text}"}

        with patch.object(llm_service, "run_playbook_rule", side_effect=_fake_eval):
            res = self.client.post(
                "/api/contracts/run",
                json={"playbook_id": "pb-1", "document_id": "doc-1"},
            )

        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["playbook_id"], "pb-1")
        self.assertEqual(data["document_id"], "doc-1")
        self.assertEqual(
            seen_rules,
            ["Liability cap <= 12 months fees", "Arbitration seat in Bengaluru"],
        )
        self.assertEqual([r["rule_id"] for r in data["results"]], ["r-1", "r-2"])
        self.assertTrue(all(r["verdict"] == "acceptable" for r in data["results"]))

        self.assertEqual(len(mock_db[PLAYBOOK_RUNS].docs), 1)
        self.assertEqual(len(mock_db[USAGE_EVENTS].docs), 1)
        self.assertEqual(mock_db[USAGE_EVENTS].docs[0]["event_type"], "playbook_run")
        self.assertEqual(mock_db[USAGE_EVENTS].docs[0]["related_entity_id"], "pb-1")

    def test_6_run_playbook_rejects_invalid_playbook_rules_or_document_state(self):
        """Playbook execution validates playbook existence, non-empty rules, and document text."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PLAYBOOKS: [
                {
                    "_id": "pb-empty",
                    "workspace_id": "ws-1",
                    "owner_id": "user-1",
                    "name": "Empty Playbook",
                    "scope": "private",
                    "created_at": now,
                },
                {
                    "_id": "pb-ready",
                    "workspace_id": "ws-1",
                    "owner_id": "user-1",
                    "name": "Ready Playbook",
                    "scope": "private",
                    "created_at": now,
                },
            ],
            PLAYBOOK_RULES: [
                {
                    "_id": "r-1",
                    "playbook_id": "pb-ready",
                    "rule_text": "Stamp duty clause",
                    "verdict_logic_prompt": "Check stamp duty",
                    "order_index": 0,
                }
            ],
            DOCUMENTS: [
                {
                    "_id": "doc-blank",
                    "project_id": "proj-1",
                    "filename": "scan.pdf",
                    "extracted_text": "",
                }
            ],
        })
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

        missing_pb = self.client.post(
            "/api/contracts/run",
            json={"playbook_id": "pb-unknown", "document_id": "doc-blank"},
        )
        self.assertEqual(missing_pb.status_code, 404)

        no_rules = self.client.post(
            "/api/contracts/run",
            json={"playbook_id": "pb-empty", "document_id": "doc-blank"},
        )
        self.assertEqual(no_rules.status_code, 400)
        self.assertIn("no rules", no_rules.json()["detail"].lower())

        missing_doc = self.client.post(
            "/api/contracts/run",
            json={"playbook_id": "pb-ready", "document_id": "doc-missing"},
        )
        self.assertEqual(missing_doc.status_code, 404)

        blank_doc = self.client.post(
            "/api/contracts/run",
            json={"playbook_id": "pb-ready", "document_id": "doc-blank"},
        )
        self.assertEqual(blank_doc.status_code, 400)
        self.assertIn("no extracted text", blank_doc.json()["detail"].lower())

    def test_7_run_playbook_recovers_gracefully_when_rule_evaluation_raises(self):
        """An LLM exception on one rule records needs_review without aborting remaining rules."""
        now = datetime(2026, 12, 12)
        mock_db = _MockDB({
            PLAYBOOKS: [
                {
                    "_id": "pb-1",
                    "workspace_id": "ws-1",
                    "owner_id": "user-1",
                    "name": "Resilient Review",
                    "scope": "private",
                    "created_at": now,
                }
            ],
            PLAYBOOK_RULES: [
                {
                    "_id": "r-1",
                    "playbook_id": "pb-1",
                    "rule_text": "Term and renewal",
                    "verdict_logic_prompt": "Acceptable if auto-renewal has 30d notice",
                    "order_index": 0,
                },
                {
                    "_id": "r-2",
                    "playbook_id": "pb-1",
                    "rule_text": "Indemnity carve-out",
                    "verdict_logic_prompt": "Check third-party IP indemnity",
                    "order_index": 1,
                },
            ],
            DOCUMENTS: [
                {
                    "_id": "doc-1",
                    "project_id": "proj-1",
                    "filename": "contract.txt",
                    "extracted_text": "Auto-renews annually unless terminated with 30 days notice.",
                }
            ],
        })
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

        def _flaky_eval(document_text: str, rule_text: str, verdict_logic: str):
            if "Indemnity" in rule_text:
                raise RuntimeError("Groq timeout")
            return {"verdict": "acceptable", "explanation": "30-day notice present."}

        with patch.object(llm_service, "run_playbook_rule", side_effect=_flaky_eval):
            res = self.client.post(
                "/api/contracts/run",
                json={"playbook_id": "pb-1", "document_id": "doc-1"},
            )

        self.assertEqual(res.status_code, 200)
        results = res.json()["results"]
        self.assertEqual(len(results), 2)
        self.assertEqual(results[0], {
            "rule_id": "r-1",
            "verdict": "acceptable",
            "explanation": "30-day notice present.",
        })
        self.assertEqual(results[1]["rule_id"], "r-2")
        self.assertEqual(results[1]["verdict"], "needs_review")
        self.assertIn("Evaluation failed: Groq timeout", results[1]["explanation"])

    def test_8_list_runs_returns_only_workspace_playbook_runs_newest_first(self):
        """GET /api/contracts/runs filters runs to user's workspace playbooks sorted newest-first."""
        t0 = datetime(2026, 12, 10)
        mock_db = _MockDB({
            PLAYBOOKS: [
                {"_id": "pb-ws1", "workspace_id": "ws-1", "owner_id": "user-1", "name": "WS1", "scope": "private", "created_at": t0},
                {"_id": "pb-ws2", "workspace_id": "ws-2", "owner_id": "user-2", "name": "WS2", "scope": "private", "created_at": t0},
            ],
            PLAYBOOK_RUNS: [
                {"_id": "run-old", "playbook_id": "pb-ws1", "document_id": "doc-1", "results": [], "created_at": t0},
                {"_id": "run-foreign", "playbook_id": "pb-ws2", "document_id": "doc-2", "results": [], "created_at": t0 + timedelta(hours=3)},
                {"_id": "run-new", "playbook_id": "pb-ws1", "document_id": "doc-3", "results": [], "created_at": t0 + timedelta(hours=2)},
            ],
        })
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

        res = self.client.get("/api/contracts/runs")
        self.assertEqual(res.status_code, 200)
        self.assertEqual([r["id"] for r in res.json()], ["run-new", "run-old"])


if __name__ == "__main__":
    unittest.main()
