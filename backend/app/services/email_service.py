"""
Email notification service for SpecterAI contact form submissions.
Supports Resend HTTP API or standard SMTP (e.g., Gmail App Password on smtp.gmail.com:587).
"""
import logging
import smtplib
from email.message import EmailMessage
from typing import Optional

import requests

from app.core.config import settings

logger = logging.getLogger(__name__)


def send_contact_notification(
    *,
    full_name: str,
    email: str,
    message: str,
    company: str = "",
    contact_id: Optional[str] = None,
) -> bool:
    """
    Send an email notification to `settings.contact_notify_email` (mukundbansal029@gmail.com)
    when a visitor submits the Contact form. Returns True if delivered, False if skipped/failed.
    """
    recipient = (settings.contact_notify_email or "mukundbansal029@gmail.com").strip()
    if not recipient:
        return False

    subject = f"[SpecterAI Contact] New message from {full_name}"
    body_text = (
        f"You received a new contact form submission on SpecterAI.\n\n"
        f"Name: {full_name}\n"
        f"Company / Firm: {company or 'N/A'}\n"
        f"Reply-To Email: {email}\n"
        f"Submission ID: {contact_id or 'N/A'}\n\n"
        f"Message:\n"
        f"{'-' * 40}\n"
        f"{message}\n"
        f"{'-' * 40}\n"
    )

    # Option 1: Resend HTTPS API (works reliably on cloud hosts where outbound SMTP may be restricted)
    if settings.resend_api_key:
        try:
            from_addr = settings.smtp_from_email or "SpecterAI Contact <onboarding@resend.dev>"
            resp = requests.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {settings.resend_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": from_addr,
                    "to": [recipient],
                    "reply_to": email,
                    "subject": subject,
                    "text": body_text,
                },
                timeout=10,
            )
            if 200 <= resp.status_code < 300:
                logger.info(f"Sent contact notification via Resend to {recipient}")
                return True
            logger.warning(f"Resend returned {resp.status_code}: {resp.text}")
        except Exception as e:
            logger.warning(f"Failed sending contact notification via Resend: {e}")

    # Option 2: Standard SMTP (Gmail App Password on smtp.gmail.com:587)
    if settings.smtp_user and settings.smtp_password:
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = settings.smtp_from_email or settings.smtp_user
            msg["To"] = recipient
            msg["Reply-To"] = email
            msg.set_content(body_text)

            host = settings.smtp_host or "smtp.gmail.com"
            port = int(settings.smtp_port or 587)
            if port == 465:
                with smtplib.SMTP_SSL(host, port, timeout=10) as server:
                    server.login(settings.smtp_user, settings.smtp_password)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(host, port, timeout=10) as server:
                    server.starttls()
                    server.login(settings.smtp_user, settings.smtp_password)
                    server.send_message(msg)
            logger.info(f"Sent contact notification via SMTP to {recipient}")
            return True
        except Exception as e:
            logger.warning(f"Failed sending contact notification via SMTP: {e}")
            return False

    logger.info(
        f"Contact message saved in MongoDB ({contact_id}); "
        f"set SMTP_USER/SMTP_PASSWORD (or RESEND_API_KEY) to email {recipient}."
    )
    return False
