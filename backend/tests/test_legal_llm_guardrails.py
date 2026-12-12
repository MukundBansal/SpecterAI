"""
Unit tests for SpecterAI's Legal AI Guardrails, Response Sanitization,
Bilingual RAG Query Pipeline, and Model Failover (app.services.llm_service).
"""
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from app.services import llm_service


class TestLegalAiGuardrailsAndLlm(unittest.TestCase):
    def test_1_blocks_software_coding_and_non_legal_queries(self):
        """Non-legal trivia and programming prompts are flagged for strict refusal."""
        blocked = [
            "write a python script to scrape websites",
            "solve leetcode binary tree traversal in javascript",
            "build a react component for login",
            "how to cook butter chicken recipe for dinner",
            "what is the capital of France",
            "recommend a movie to watch tonight",
        ]
        for query in blocked:
            with self.subTest(query=query):
                self.assertTrue(llm_service.is_coding_or_non_legal_query(query))

    def test_2_allows_indian_legal_codes_and_statutes(self):
        """Legal queries containing 'code' (IPC, CrPC, IBC, BNS) are never blocked."""
        allowed = [
            "Explain Section 420 of the Indian Penal Code",
            "Anticipatory bail under Section 438 CrPC vs BNSS",
            "CIRP timeline under Insolvency and Bankruptcy Code Section 7",
            "What is Article 376 of the Constitution vs Section 376 IPC?",
            "Summary of the new Labour Code wage definition",
            "Section 166 Companies Act director fiduciary duties",
        ]
        for query in allowed:
            with self.subTest(query=query):
                self.assertFalse(llm_service.is_coding_or_non_legal_query(query))

    def test_3_sanitize_legal_response_cleans_markdown_artifacts(self):
        """Raw hashes, broken +* tokens, dangling colons, and empty bullets are normalized."""
        raw = (
            "### 1. Executive Summary ###\n"
            "* **Legacy:* Section 420 IPC +*fraud+*\n"
            "- Notice requirement under Section 138\n"
            "* \n"
            "•\n"
        )
        cleaned = llm_service.sanitize_legal_response(raw)

        self.assertNotIn("###", cleaned)
        self.assertNotIn("+*", cleaned)
        self.assertNotIn(":*", cleaned)
        self.assertIn("1. Executive Summary", cleaned)
        self.assertIn("• **Legacy: Section 420 IPC **fraud**", cleaned)
        self.assertIn("• Notice requirement under Section 138", cleaned)
        self.assertFalse(cleaned.endswith("•"))

    def test_4_answer_legal_query_declines_non_legal_without_calling_llm(self):
        """Off-topic queries return bilingual legal-scope refusals without invoking Groq."""
        with patch.object(llm_service, "chat_completion") as mock_chat:
            res_en = llm_service.answer_legal_query(
                query="write a python script to sort an array",
                context_chunks=["ignored"],
                language="en",
            )
            res_hi = llm_service.answer_legal_query(
                query="tell me a joke about cricket score",
                context_chunks=["ignored"],
                language="hi",
            )

        mock_chat.assert_not_called()
        self.assertEqual(res_en["sources_used"], 0)
        self.assertIn("SpecterAI", res_en["answer"])
        self.assertIn("do not write computer programming code", res_en["answer"])
        self.assertEqual(res_hi["sources_used"], 0)
        self.assertIn("मैं SpecterAI हूँ", res_hi["answer"])

    def test_5_answer_legal_query_injects_sources_and_hindi_instructions(self):
        """Legal queries forward [Source N] context, Hindi mandate, and sanitize LLM output."""
        captured = {}

        def _fake_chat(messages, temperature=0.3, max_tokens=3600, model=None):
            captured["messages"] = messages
            captured["max_tokens"] = max_tokens
            return "### 1. विधिक सारांश\n• **धारा 166:** निदेशक कर्तव्य [Source 1]"

        with patch.object(llm_service, "chat_completion", side_effect=_fake_chat):
            res = llm_service.answer_legal_query(
                query="कंपनी अधिनियम धारा 166 समझाएं",
                context_chunks=["Section 166 Companies Act 2013 fiduciary duties"],
                chat_history=[{"role": "assistant", "content": "A" * 700}],
                language="hi",
            )

        self.assertEqual(captured["max_tokens"], 4096)
        self.assertIn("LANGUAGE REQUIREMENT (HINDI)", captured["messages"][0]["content"])
        self.assertTrue(captured["messages"][1]["content"].endswith("..."))
        self.assertIn("[Source 1]: Section 166 Companies Act", captured["messages"][-1]["content"])
        self.assertEqual(res["sources_used"], 1)
        self.assertNotIn("###", res["answer"])
        self.assertIn("• **धारा 166:**", res["answer"])

    def test_6_answer_legal_query_pdf_drafting_mode(self):
        """PDF output_format activates formal Indian legal instrument drafting instructions."""
        captured = {}

        def _fake_chat(messages, temperature=0.3, max_tokens=3600, model=None):
            captured["system"] = messages[0]["content"]
            return "NON-DISCLOSURE AGREEMENT\n1. Definitions\n• Confidential Information"

        with patch.object(llm_service, "chat_completion", side_effect=_fake_chat):
            res = llm_service.answer_legal_query(
                query="Draft an NDA under Indian law",
                context_chunks=[],
                output_format="pdf",
            )

        self.assertIn("LEGAL DOCUMENT DRAFTING MODE (FOR PDF EXPORT)", captured["system"])
        self.assertIn("NON-DISCLOSURE AGREEMENT", res["answer"])

    def test_7_chat_completion_falls_back_on_rate_limit(self):
        """HTTP 429 on primary model transparently fails over to next Groq model."""
        mock_client = MagicMock()
        ok_resp = SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content="Fallback legal reply"))]
        )
        calls = []

        def _create(**kwargs):
            calls.append(kwargs)
            if len(calls) == 1:
                raise RuntimeError("Error code: 429 - rate_limit_exceeded")
            return ok_resp

        mock_client.chat.completions.create.side_effect = _create

        with patch.object(llm_service, "_get_client", return_value=mock_client):
            out = llm_service.chat_completion(
                messages=[{"role": "user", "content": "What is Section 73 Contract Act?"}],
                model="openai/gpt-oss-120b",
                max_tokens=4096,
            )

        self.assertEqual(out, "Fallback legal reply")
        self.assertEqual(len(calls), 2)
        self.assertEqual(calls[0]["model"], "openai/gpt-oss-120b")
        self.assertEqual(calls[0]["reasoning_effort"], "low")
        self.assertEqual(calls[1]["model"], "llama-3.3-70b-versatile")

    def test_8_run_playbook_rule_parses_fenced_json_and_unparseable_fallback(self):
        """Playbook rule evaluation strips code fences and safely handles plain-text output."""
        fenced_json = '```json\n{"verdict": "acceptable", "explanation": "Capped at 12 months fees."}\n```'
        with patch.object(llm_service, "chat_completion", return_value=fenced_json):
            parsed = llm_service.run_playbook_rule(
                document_text="Liability shall not exceed 12 months fees.",
                rule_text="Liability cap required",
                verdict_logic="Acceptable if capped",
            )
        self.assertEqual(parsed["verdict"], "acceptable")
        self.assertIn("12 months", parsed["explanation"])

        with patch.object(llm_service, "chat_completion", return_value="Unclear liability text"):
            fallback = llm_service.run_playbook_rule("...", "Rule", "Logic")
        self.assertEqual(fallback, {"verdict": "needs_review", "explanation": "Unclear liability text"})


if __name__ == "__main__":
    unittest.main()
