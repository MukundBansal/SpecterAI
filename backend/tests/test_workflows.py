"""
Unit and API integration tests for SpecterAI's dynamic Workflows feature
(templates endpoint, custom workflow creation, Vault document grounding,
braces-safe prompt formatting, and run deletion).
"""
import unittest
from typing import Optional
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.auth import get_current_user
from app.core.database import get_db
from app.main import app
from app.models.models import (
    DOCUMENTS,
    PROJECTS,
    WORKFLOW_RUNS,
    WORKFLOW_STEPS,
    WORKFLOWS,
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
    def __init__(self, docs: list[dict]):
        self._docs = list(docs)

    def sort(self, field: str, direction: int = 1) -> "_MockCursor":
        self._docs.sort(key=lambda d: d.get(field), reverse=(direction == -1))
        return self

    def __iter__(self):
        return iter(self._docs)


class _MockCollection:
    def __init__(self, docs: Optional[list[dict]] = None):
        self.docs = list(docs) if docs else []

    def find_one(self, query: dict):
        for doc in self.docs:
            if _matches(doc, query):
                return doc
        return None

    def find(self, query: Optional[dict] = None) -> _MockCursor:
        query = query or {}
        return _MockCursor([doc for doc in self.docs if _matches(doc, query)])

    def insert_one(self, doc: dict):
        self.docs.append(doc)

    def update_one(self, query: dict, update: dict):
        doc = self.find_one(query)
        if not doc:
            return
        for key, val in (update.get("$set") or {}).items():
            doc[key] = val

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


class TestWorkflows(unittest.TestCase):
    def setUp(self):
        app.dependency_overrides.clear()
        self.client = TestClient(app, raise_server_exceptions=False)
        self.user = {"id": "user-1", "workspace_id": "ws-1", "email": "counsel@specterai.in"}

    def tearDown(self):
        app.dependency_overrides.clear()

    def _override_deps(self, mock_db: _MockDB):
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_db] = lambda: mock_db

    def test_1_templates_endpoint_returns_metadata_and_model(self):
        mock_db = _MockDB()
        self._override_deps(mock_db)

        res = self.client.get("/api/workflows/templates")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("active_model", data)
        self.assertEqual(len(data["templates"]), 6)
        first = data["templates"][0]
        self.assertIn("name", first)
        self.assertIn("step_labels", first)
        self.assertIn("focus_options", first)
        self.assertIn("sample_context", first)

    def test_2_create_custom_workflow_persists_custom_steps(self):
        mock_db = _MockDB()
        self._override_deps(mock_db)

        create_res = self.client.post(
            "/api/workflows/",
            json={
                "name": "SaaS MSA Audit",
                "category": "contracts",
                "description": "Audit SaaS vendor MSAs for DPDP Act compliance.",
                "focus_options": ["DPDP Act 2023", "SLA & Uptime Credits"],
                "prompt_template": "Evaluate SaaS agreement for {focus}:\n{matter_input}",
            },
        )
        self.assertEqual(create_res.status_code, 201)
        created = create_res.json()
        self.assertEqual(created["name"], "SaaS MSA Audit")
        self.assertEqual(created["focus_options"], ["DPDP Act 2023", "SLA & Uptime Credits"])
        self.assertEqual(len(created["step_labels"]), 3)

        detail_res = self.client.get(f"/api/workflows/{created['id']}")
        self.assertEqual(detail_res.status_code, 200)
        steps = detail_res.json()["steps"]
        prompt_step = next(s for s in steps if s["type"] == "prompt")
        self.assertIn("Evaluate SaaS agreement", prompt_step["config"]["prompt_template"])
        self.assertNotIn("Alpha Tech Services", prompt_step["config"]["default_context"])

    def test_3_run_workflow_with_vault_document_and_braces_safe(self):
        mock_db = _MockDB({
            PROJECTS: [
                {"_id": "proj-1", "workspace_id": "ws-1", "name": "Acme Deal"},
                {"_id": "proj-other", "workspace_id": "ws-2", "name": "Other Org"},
            ],
            DOCUMENTS: [
                {
                    "_id": "doc-1",
                    "project_id": "proj-1",
                    "filename": "Vendor_MSA.pdf",
                    "extracted_text": "Clause 4 {Liability}: Cap shall be 12 months fees.",
                },
                {
                    "_id": "doc-foreign",
                    "project_id": "proj-other",
                    "filename": "Secret.pdf",
                    "extracted_text": "Confidential",
                },
            ],
        })
        self._override_deps(mock_db)

        wf_res = self.client.post(
            "/api/workflows/",
            json={
                "name": "Custom Vendor Check",
                "category": "contracts",
                "focus_options": ["Liability Cap"],
            },
        )
        wf_id = wf_res.json()["id"]

        # Cross-workspace document must return 404
        bad_run = self.client.post(
            "/api/workflows/runs",
            json={
                "workflow_id": wf_id,
                "inputs": {"focus": "Liability Cap", "document_id": "doc-foreign"},
            },
        )
        self.assertEqual(bad_run.status_code, 404)

        captured_prompts = []

        def fake_chat(messages, **_kwargs):
            captured_prompts.append(messages[1]["content"])
            return "VERDICT: Balanced 12-month liability cap."

        with patch.object(llm_service, "chat_completion", side_effect=fake_chat):
            run_res = self.client.post(
                "/api/workflows/runs",
                json={
                    "workflow_id": wf_id,
                    "inputs": {
                        "focus": "Liability Cap",
                        "document_id": "doc-1",
                        "matter_input": "Check {Clause 4} carefully.",
                    },
                },
            )

        self.assertEqual(run_res.status_code, 201)
        run_data = run_res.json()
        self.assertEqual(run_data["status"], "completed")
        self.assertEqual(run_data["collected_values"]["document_name"], "Vendor_MSA.pdf")
        self.assertEqual(run_data["collected_values"]["final_output"], "VERDICT: Balanced 12-month liability cap.")
        self.assertTrue(captured_prompts)
        self.assertIn("Vendor_MSA.pdf", captured_prompts[0])
        self.assertIn("Cap shall be 12 months fees.", captured_prompts[0])
        self.assertIn("Check {Clause 4} carefully.", captured_prompts[0])

    def test_4_delete_workflow_run_enforces_ownership(self):
        mock_db = _MockDB({
            WORKFLOWS: [{"_id": "wf-1", "owner_id": "user-1", "name": "Test"}],
            WORKFLOW_STEPS: [],
            WORKFLOW_RUNS: [
                {"_id": "run-own", "workflow_id": "wf-1", "user_id": "user-1", "status": "completed"},
                {"_id": "run-other", "workflow_id": "wf-1", "user_id": "user-2", "status": "completed"},
            ],
        })
        self._override_deps(mock_db)

        bad_del = self.client.delete("/api/workflows/runs/run-other")
        self.assertEqual(bad_del.status_code, 404)

        ok_del = self.client.delete("/api/workflows/runs/run-own")
        self.assertEqual(ok_del.status_code, 204)
        self.assertIsNone(mock_db[WORKFLOW_RUNS].find_one({"_id": "run-own"}))


if __name__ == "__main__":
    unittest.main()
