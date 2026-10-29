"""
Contract Intelligence router — playbooks, rules, and playbook runs.
MongoDB-backed (replaces SQLAlchemy).
"""
import logging

from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import (
    DOCUMENTS, PLAYBOOKS, PLAYBOOK_RULES, PLAYBOOK_RUNS, USAGE_EVENTS,
    new_playbook, new_playbook_rule, new_playbook_run, new_usage_event, to_schema,
)
from app.schemas.schemas import (
    PlaybookCreate,
    PlaybookDetail,
    PlaybookOut,
    PlaybookRuleCreate,
    PlaybookRuleOut,
    PlaybookRunOut,
    PlaybookRunRequest,
    PlaybookRunResult,
)
from app.services import llm_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/playbooks", response_model=list[PlaybookOut])
def list_playbooks(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all playbooks in the user's workspace."""
    playbooks = list(
        db[PLAYBOOKS]
        .find({"workspace_id": current_user["workspace_id"]})
        .sort("created_at", -1)
    )
    return [PlaybookOut(**to_schema(p)) for p in playbooks]


@router.post("/playbooks", response_model=PlaybookOut, status_code=201)
def create_playbook(
    body: PlaybookCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Create a new playbook."""
    pb = new_playbook(
        workspace_id=current_user["workspace_id"],
        owner_id=current_user["id"],
        name=body.name,
        scope=body.scope,
    )
    db[PLAYBOOKS].insert_one(pb)
    return PlaybookOut(**to_schema(pb))


@router.get("/playbooks/{playbook_id}", response_model=PlaybookDetail)
def get_playbook(
    playbook_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Get a playbook with all its rules."""
    pb = db[PLAYBOOKS].find_one({
        "_id": playbook_id,
        "workspace_id": current_user["workspace_id"],
    })
    if not pb:
        raise HTTPException(status_code=404, detail="Playbook not found")

    rules = list(
        db[PLAYBOOK_RULES]
        .find({"playbook_id": playbook_id})
        .sort("order_index", 1)
    )

    return PlaybookDetail(
        playbook=PlaybookOut(**to_schema(pb)),
        rules=[PlaybookRuleOut(**to_schema(r)) for r in rules],
    )


@router.delete("/playbooks/{playbook_id}", status_code=204)
def delete_playbook(
    playbook_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Delete a playbook and its rules."""
    pb = db[PLAYBOOKS].find_one({
        "_id": playbook_id,
        "workspace_id": current_user["workspace_id"],
    })
    if not pb:
        raise HTTPException(status_code=404, detail="Playbook not found")

    db[PLAYBOOK_RULES].delete_many({"playbook_id": playbook_id})
    db[PLAYBOOKS].delete_one({"_id": playbook_id})


@router.post("/playbooks/{playbook_id}/rules", response_model=PlaybookRuleOut, status_code=201)
def add_rule(
    playbook_id: str,
    body: PlaybookRuleCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Add a rule to a playbook."""
    pb = db[PLAYBOOKS].find_one({
        "_id": playbook_id,
        "workspace_id": current_user["workspace_id"],
    })
    if not pb:
        raise HTTPException(status_code=404, detail="Playbook not found")

    rule = new_playbook_rule(
        playbook_id=playbook_id,
        rule_text=body.rule_text,
        verdict_logic_prompt=body.verdict_logic_prompt,
        order_index=body.order_index,
    )
    db[PLAYBOOK_RULES].insert_one(rule)
    return PlaybookRuleOut(**to_schema(rule))


@router.delete("/playbooks/{playbook_id}/rules/{rule_id}", status_code=204)
def delete_rule(
    playbook_id: str,
    rule_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Delete a playbook rule."""
    rule = db[PLAYBOOK_RULES].find_one({
        "_id": rule_id,
        "playbook_id": playbook_id,
    })
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    db[PLAYBOOK_RULES].delete_one({"_id": rule_id})


@router.post("/run", response_model=PlaybookRunOut)
def run_playbook(
    body: PlaybookRunRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Execute a playbook against a document."""
    pb = db[PLAYBOOKS].find_one({
        "_id": body.playbook_id,
        "workspace_id": current_user["workspace_id"],
    })
    if not pb:
        raise HTTPException(status_code=404, detail="Playbook not found")

    rules = list(
        db[PLAYBOOK_RULES]
        .find({"playbook_id": body.playbook_id})
        .sort("order_index", 1)
    )
    if not rules:
        raise HTTPException(status_code=400, detail="Playbook has no rules")

    document = db[DOCUMENTS].find_one({"_id": body.document_id})
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    if not document.get("extracted_text"):
        raise HTTPException(status_code=400, detail="Document has no extracted text")

    results = []
    for rule in rules:
        try:
            evaluation = llm_service.run_playbook_rule(
                document_text=document["extracted_text"],
                rule_text=rule["rule_text"],
                verdict_logic=rule["verdict_logic_prompt"],
            )
            results.append({
                "rule_id": rule["_id"],
                "verdict": evaluation.get("verdict", "needs_review"),
                "explanation": evaluation.get("explanation", ""),
            })
        except Exception as e:
            logger.error(f"Rule evaluation failed for rule {rule['_id']}: {e}")
            results.append({
                "rule_id": rule["_id"],
                "verdict": "needs_review",
                "explanation": f"Evaluation failed: {str(e)}",
            })

    run = new_playbook_run(
        playbook_id=body.playbook_id,
        document_id=body.document_id,
        results=results,
    )
    db[PLAYBOOK_RUNS].insert_one(run)

    event = new_usage_event(
        workspace_id=current_user["workspace_id"],
        user_id=current_user["id"],
        event_type="playbook_run",
        related_entity_type="playbook",
        related_entity_id=body.playbook_id,
    )
    db[USAGE_EVENTS].insert_one(event)

    run_s = to_schema(run)
    return PlaybookRunOut(
        id=run_s["id"],
        playbook_id=run_s["playbook_id"],
        document_id=run_s["document_id"],
        results=[PlaybookRunResult(**r) for r in results],
        created_at=run_s["created_at"],
    )


@router.get("/runs", response_model=list[PlaybookRunOut])
def list_runs(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all playbook runs in the workspace."""
    playbook_ids = [
        p["_id"] for p in db[PLAYBOOKS].find(
            {"workspace_id": current_user["workspace_id"]}, {"_id": 1}
        )
    ]
    runs = list(
        db[PLAYBOOK_RUNS]
        .find({"playbook_id": {"$in": playbook_ids}})
        .sort("created_at", -1)
    )
    return [PlaybookRunOut(**to_schema(r)) for r in runs]
