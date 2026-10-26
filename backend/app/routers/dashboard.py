"""
Dashboard router — analytics and usage statistics for Command Center.
"""
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import (
    ChatThread,
    Document,
    PlaybookRun,
    Project,
    User,
    UsageEvent,
    WorkflowRun,
)
from app.schemas.schemas import DashboardStats, UsageEventCreate, UsageEventOut

router = APIRouter()


@router.get("/stats", response_model=DashboardStats)
def get_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get dashboard statistics for the user's workspace."""
    ws_id = current_user.workspace_id

    # Count documents
    project_ids = [
        p.id for p in
        db.query(Project.id).filter(Project.workspace_id == ws_id).all()
    ]
    total_documents = (
        db.query(func.count(Document.id))
        .filter(Document.project_id.in_(project_ids))
        .scalar()
    ) if project_ids else 0

    # Count queries (chat messages sent by users)
    total_queries = (
        db.query(func.count(UsageEvent.id))
        .filter(
            UsageEvent.workspace_id == ws_id,
            UsageEvent.event_type == "query_run",
        )
        .scalar()
    ) or 0

    # Count workflow runs
    total_workflow_runs = (
        db.query(func.count(UsageEvent.id))
        .filter(
            UsageEvent.workspace_id == ws_id,
            UsageEvent.event_type == "workflow_run",
        )
        .scalar()
    ) or 0

    # Count playbook runs
    total_playbook_runs = (
        db.query(func.count(UsageEvent.id))
        .filter(
            UsageEvent.workspace_id == ws_id,
            UsageEvent.event_type == "playbook_run",
        )
        .scalar()
    ) or 0

    # Active users (users who have events in the last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    active_users = (
        db.query(func.count(func.distinct(UsageEvent.user_id)))
        .filter(
            UsageEvent.workspace_id == ws_id,
            UsageEvent.created_at >= thirty_days_ago,
        )
        .scalar()
    ) or 0

    # Recent events
    recent_events = (
        db.query(UsageEvent)
        .filter(UsageEvent.workspace_id == ws_id)
        .order_by(UsageEvent.created_at.desc())
        .limit(20)
        .all()
    )

    return DashboardStats(
        total_documents=total_documents,
        total_queries=total_queries,
        total_workflow_runs=total_workflow_runs,
        total_playbook_runs=total_playbook_runs,
        active_users=active_users,
        recent_events=[UsageEventOut.model_validate(e) for e in recent_events],
    )


@router.get("/events", response_model=list[UsageEventOut])
def list_events(
    event_type: str = Query(None),
    limit: int = Query(50, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List usage events for the workspace."""
    query = (
        db.query(UsageEvent)
        .filter(UsageEvent.workspace_id == current_user.workspace_id)
    )
    if event_type:
        query = query.filter(UsageEvent.event_type == event_type)

    events = query.order_by(UsageEvent.created_at.desc()).limit(limit).all()
    return [UsageEventOut.model_validate(e) for e in events]


@router.post("/events", response_model=UsageEventOut, status_code=201)
def log_event(
    body: UsageEventCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Manually log a usage event."""
    event = UsageEvent(
        workspace_id=current_user.workspace_id,
        user_id=current_user.id,
        event_type=body.event_type,
        related_entity_type=body.related_entity_type,
        related_entity_id=body.related_entity_id,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return UsageEventOut.model_validate(event)
