"""
Contact router — persist contact form inquiries in MongoDB and send email notifications.
"""
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from pymongo.database import Database

from app.core.auth import bearer_scheme, decode_token, get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.models.models import CONTACT_MESSAGES, new_contact_message, to_schema
from app.schemas.schemas import ContactMessageCreate, ContactMessageOut
from app.services import email_service

router = APIRouter()


@router.post("/", response_model=ContactMessageOut, status_code=201)
def submit_contact_message(
    body: ContactMessageCreate,
    background_tasks: BackgroundTasks,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Database = Depends(get_db),
):
    """Save a contact form inquiry to MongoDB and email the team notification address."""
    full_name = body.full_name.strip()
    message = body.message.strip()
    if not full_name or not message:
        raise HTTPException(status_code=400, detail="Full name and message are required")

    user_id: Optional[str] = None
    if credentials is not None:
        try:
            payload = decode_token(credentials.credentials)
            user_id = payload.get("sub")
        except HTTPException:
            user_id = None

    clean_company = (body.company or "").strip()
    clean_email = str(body.email).strip()

    doc = new_contact_message(
        full_name=full_name,
        company=clean_company,
        email=clean_email,
        message=message,
        user_id=user_id,
        notified_email=settings.contact_notify_email,
    )
    db[CONTACT_MESSAGES].insert_one(doc)

    background_tasks.add_task(
        email_service.send_contact_notification,
        full_name=full_name,
        email=clean_email,
        company=clean_company,
        message=message,
        contact_id=doc["_id"],
    )

    return ContactMessageOut(**to_schema(doc))


@router.get("/", response_model=list[ContactMessageOut])
def list_contact_messages(
    limit: int = 50,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List saved contact form submissions (newest first)."""
    safe_limit = max(1, min(limit, 100))
    docs = list(db[CONTACT_MESSAGES].find().sort("created_at", -1).limit(safe_limit))
    return [ContactMessageOut(**to_schema(d)) for d in docs]
