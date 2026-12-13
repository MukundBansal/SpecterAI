"""
Unit and integration tests for /api/contact MongoDB persistence endpoints.
"""
import unittest
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.core.auth import create_access_token, get_current_user
from app.core.database import get_db
from app.main import app
from app.models.models import CONTACT_MESSAGES
from app.services import email_service


class _MockCursor:
    def __init__(self, docs: list[dict]):
        self._docs = list(docs)

    def sort(self, field: str, direction: int):
        self._docs.sort(key=lambda d: d.get(field), reverse=(direction < 0))
        return self

    def limit(self, n: int):
        self._docs = self._docs[:n]
        return self

    def __iter__(self):
        return iter(self._docs)


class _MockCollection:
    def __init__(self):
        self.docs: list[dict] = []

    def insert_one(self, doc: dict):
        self.docs.append(doc)

    def find(self):
        return _MockCursor(self.docs)


class _MockDB:
    def __init__(self):
        self.collections = {CONTACT_MESSAGES: _MockCollection()}

    def __getitem__(self, name: str):
        return self.collections.setdefault(name, _MockCollection())


class TestContactRouter(unittest.TestCase):
    def setUp(self):
        app.dependency_overrides.clear()
        self.mock_db = _MockDB()
        app.dependency_overrides[get_db] = lambda: self.mock_db
        self.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides.clear()

    def test_submit_anonymous_contact_saves_to_db(self):
        with patch.object(email_service, "send_contact_notification", return_value=True) as mock_send:
            res = self.client.post(
                "/api/contact/",
                json={
                    "full_name": "Aarav Sharma",
                    "company": "FinEdge Legal",
                    "email": "aarav@finedge.in",
                    "message": "Need help reviewing DPDPA compliance clauses.",
                },
            )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertEqual(data["full_name"], "Aarav Sharma")
        self.assertEqual(data["company"], "FinEdge Legal")
        self.assertEqual(data["email"], "aarav@finedge.in")
        self.assertEqual(data["notified_email"], "mukundbansal029@gmail.com")
        self.assertIsNone(data["user_id"])
        self.assertEqual(len(self.mock_db[CONTACT_MESSAGES].docs), 1)
        mock_send.assert_called_once()

    def test_send_contact_notification_smtp_delivery(self):
        mock_smtp = MagicMock()
        mock_server = mock_smtp.return_value.__enter__.return_value
        with (
            patch.object(email_service.settings, "resend_api_key", ""),
            patch.object(email_service.settings, "smtp_user", "sender@gmail.com"),
            patch.object(email_service.settings, "smtp_password", "app-pass"),
            patch.object(email_service.settings, "contact_notify_email", "mukundbansal029@gmail.com"),
            patch("smtplib.SMTP", mock_smtp),
        ):
            sent = email_service.send_contact_notification(
                full_name="Aarav Sharma",
                email="aarav@finedge.in",
                company="FinEdge",
                message="Need DPDPA review",
                contact_id="msg-1",
            )
        self.assertTrue(sent)
        mock_server.starttls.assert_called_once()
        mock_server.login.assert_called_once_with("sender@gmail.com", "app-pass")
        mock_server.send_message.assert_called_once()
        sent_msg = mock_server.send_message.call_args[0][0]
        self.assertEqual(sent_msg["To"], "mukundbansal029@gmail.com")
        self.assertEqual(sent_msg["Reply-To"], "aarav@finedge.in")

    def test_submit_authenticated_contact_attaches_user_id(self):
        token = create_access_token({"sub": "user-42"})
        res = self.client.post(
            "/api/contact/",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "full_name": "Mukund Bansal",
                "company": "",
                "email": "mukund@specterai.co",
                "message": "Enterprise onboarding question.",
            },
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json()["user_id"], "user-42")

    def test_submit_rejects_blank_message_or_invalid_email(self):
        bad_email = self.client.post(
            "/api/contact/",
            json={"full_name": "Test", "email": "not-an-email", "message": "Hi"},
        )
        self.assertEqual(bad_email.status_code, 422)

        blank_msg = self.client.post(
            "/api/contact/",
            json={"full_name": "   ", "email": "valid@example.com", "message": "Hi"},
        )
        self.assertEqual(blank_msg.status_code, 400)

    def test_list_contact_messages_requires_auth_and_returns_saved(self):
        unauth = self.client.get("/api/contact/")
        self.assertEqual(unauth.status_code, 401)

        self.client.post(
            "/api/contact/",
            json={
                "full_name": "Priya Nair",
                "company": "LexCorp",
                "email": "priya@lexcorp.in",
                "message": "Demo request for our legal team.",
            },
        )
        app.dependency_overrides[get_current_user] = lambda: {"id": "admin-1"}
        auth_res = self.client.get("/api/contact/")
        self.assertEqual(auth_res.status_code, 200)
        items = auth_res.json()
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["email"], "priya@lexcorp.in")


if __name__ == "__main__":
    unittest.main()
