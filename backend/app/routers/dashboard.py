"""
Dashboard router — analytics and usage statistics for Command Center.
MongoDB-backed (replaces SQLAlchemy).
"""
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, Query
from pymongo.database import Database

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import (
    DOCUMENTS, PROJECTS, USAGE_EVENTS,
    new_usage_event, to_schema,
)
from app.schemas.schemas import DashboardStats, UsageEventCreate, UsageEventOut

router = APIRouter()


@router.get("/stats", response_model=DashboardStats)
def get_stats(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Get dashboard statistics for the user's workspace."""
    ws_id = current_user["workspace_id"]

    project_ids = [
        p["_id"] for p in db[PROJECTS].find({"workspace_id": ws_id}, {"_id": 1})
    ]
    total_documents = db[DOCUMENTS].count_documents({"project_id": {"$in": project_ids}}) if project_ids else 0

    total_queries = db[USAGE_EVENTS].count_documents({
        "workspace_id": ws_id,
        "event_type": "query_run",
    })

    total_workflow_runs = db[USAGE_EVENTS].count_documents({
        "workspace_id": ws_id,
        "event_type": "workflow_run",
    })

    total_playbook_runs = db[USAGE_EVENTS].count_documents({
        "workspace_id": ws_id,
        "event_type": "playbook_run",
    })

    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    active_users = len(
        db[USAGE_EVENTS].distinct("user_id", {
            "workspace_id": ws_id,
            "created_at": {"$gte": thirty_days_ago},
        })
    )

    recent_events = list(
        db[USAGE_EVENTS]
        .find({"workspace_id": ws_id})
        .sort("created_at", -1)
        .limit(20)
    )

    return DashboardStats(
        total_documents=total_documents,
        total_queries=total_queries,
        total_workflow_runs=total_workflow_runs,
        total_playbook_runs=total_playbook_runs,
        active_users=active_users,
        recent_events=[UsageEventOut(**to_schema(e)) for e in recent_events],
    )


@router.get("/events", response_model=list[UsageEventOut])
def list_events(
    event_type: str = Query(None),
    limit: int = Query(50, le=200),
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List usage events for the workspace."""
    query_filter: dict = {"workspace_id": current_user["workspace_id"]}
    if event_type:
        query_filter["event_type"] = event_type

    events = list(
        db[USAGE_EVENTS]
        .find(query_filter)
        .sort("created_at", -1)
        .limit(limit)
    )
    return [UsageEventOut(**to_schema(e)) for e in events]


@router.post("/events", response_model=UsageEventOut, status_code=201)
def log_event(
    body: UsageEventCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Manually log a usage event."""
    event = new_usage_event(
        workspace_id=current_user["workspace_id"],
        user_id=current_user["id"],
        event_type=body.event_type,
        related_entity_type=body.related_entity_type,
        related_entity_id=body.related_entity_id,
    )
    db[USAGE_EVENTS].insert_one(event)
    return UsageEventOut(**to_schema(event))
