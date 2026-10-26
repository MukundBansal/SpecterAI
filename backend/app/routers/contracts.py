"""
Contract Intelligence router — playbooks, rules, and playbook runs.
"""
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import (
    Document,
    Playbook,
    PlaybookRule,
    PlaybookRun,
    Project,
    User,
    UsageEvent,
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
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all playbooks in the user's workspace."""
    playbooks = (
        db.query(Playbook)
        .filter(Playbook.workspace_id == current_user.workspace_id)
        .order_by(Playbook.created_at.desc())
        .all()
    )
    return [PlaybookOut.model_validate(p) for p in playbooks]


@router.post("/playbooks", response_model=PlaybookOut, status_code=201)
def create_playbook(
    body: PlaybookCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new playbook."""
    playbook = Playbook(
        workspace_id=current_user.workspace_id,
        owner_id=current_user.id,
        name=body.name,
        scope=body.scope,
    )
    db.add(playbook)
    db.commit()
    db.refresh(playbook)
    return PlaybookOut.model_validate(playbook)


@router.get("/playbooks/{playbook_id}", response_model=PlaybookDetail)
def get_playbook(
    playbook_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a playbook with all its rules."""
    playbook = db.query(Playbook).filter(
        Playbook.id == playbook_id,
        Playbook.workspace_id == current_user.workspace_id,
    ).first()
    if not playbook:
        raise HTTPException(status_code=404, detail="Playbook not found")

    rules = (
        db.query(PlaybookRule)
        .filter(PlaybookRule.playbook_id == playbook_id)
        .order_by(PlaybookRule.order_index.asc())
        .all()
    )

    return PlaybookDetail(
        playbook=PlaybookOut.model_validate(playbook),
        rules=[PlaybookRuleOut.model_validate(r) for r in rules],
    )


@router.delete("/playbooks/{playbook_id}", status_code=204)
def delete_playbook(
    playbook_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a playbook and its rules."""
    playbook = db.query(Playbook).filter(
        Playbook.id == playbook_id,
        Playbook.workspace_id == current_user.workspace_id,
    ).first()
    if not playbook:
        raise HTTPException(status_code=404, detail="Playbook not found")

    db.query(PlaybookRule).filter(PlaybookRule.playbook_id == playbook_id).delete()
    db.delete(playbook)
    db.commit()


@router.post(
    "/playbooks/{playbook_id}/rules",
    response_model=PlaybookRuleOut,
    status_code=201,
)
def add_rule(
    playbook_id: str,
    body: PlaybookRuleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a rule to a playbook."""
    playbook = db.query(Playbook).filter(
        Playbook.id == playbook_id,
        Playbook.workspace_id == current_user.workspace_id,
    ).first()
    if not playbook:
        raise HTTPException(status_code=404, detail="Playbook not found")

    rule = PlaybookRule(
        playbook_id=playbook_id,
        rule_text=body.rule_text,
        verdict_logic_prompt=body.verdict_logic_prompt,
        order_index=body.order_index,
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return PlaybookRuleOut.model_validate(rule)


@router.delete("/playbooks/{playbook_id}/rules/{rule_id}", status_code=204)
def delete_rule(
    playbook_id: str,
    rule_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a playbook rule."""
    rule = db.query(PlaybookRule).filter(
        PlaybookRule.id == rule_id,
        PlaybookRule.playbook_id == playbook_id,
    ).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    db.delete(rule)
    db.commit()


@router.post("/run", response_model=PlaybookRunOut)
def run_playbook(
    body: PlaybookRunRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Execute a playbook against a document. Evaluates each rule using the LLM
    and stores results.
    """
    # Get playbook and rules
    playbook = db.query(Playbook).filter(
        Playbook.id == body.playbook_id,
        Playbook.workspace_id == current_user.workspace_id,
    ).first()
    if not playbook:
        raise HTTPException(status_code=404, detail="Playbook not found")

    rules = (
        db.query(PlaybookRule)
        .filter(PlaybookRule.playbook_id == body.playbook_id)
        .order_by(PlaybookRule.order_index.asc())
        .all()
    )
    if not rules:
        raise HTTPException(status_code=400, detail="Playbook has no rules")

    # Get document
    document = db.query(Document).filter(Document.id == body.document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    if not document.extracted_text:
        raise HTTPException(status_code=400, detail="Document has no extracted text")

    # Run each rule
    results = []
    for rule in rules:
        try:
            evaluation = llm_service.run_playbook_rule(
                document_text=document.extracted_text,
                rule_text=rule.rule_text,
                verdict_logic=rule.verdict_logic_prompt,
            )
            results.append({
                "rule_id": rule.id,
                "verdict": evaluation.get("verdict", "needs_review"),
                "explanation": evaluation.get("explanation", ""),
            })
        except Exception as e:
            logger.error(f"Rule evaluation failed for rule {rule.id}: {e}")
            results.append({
                "rule_id": rule.id,
                "verdict": "needs_review",
                "explanation": f"Evaluation failed: {str(e)}",
            })

    # Save playbook run
    run = PlaybookRun(
        playbook_id=body.playbook_id,
        document_id=body.document_id,
        results=results,
    )
    db.add(run)

    # Log usage event
    event = UsageEvent(
        workspace_id=current_user.workspace_id,
        user_id=current_user.id,
        event_type="playbook_run",
        related_entity_type="playbook",
        related_entity_id=body.playbook_id,
    )
    db.add(event)

    db.commit()
    db.refresh(run)

    return PlaybookRunOut(
        id=run.id,
        playbook_id=run.playbook_id,
        document_id=run.document_id,
        results=[PlaybookRunResult(**r) for r in results],
        created_at=run.created_at,
    )


@router.get("/runs", response_model=list[PlaybookRunOut])
def list_runs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all playbook runs in the workspace."""
    # Get all playbook IDs in workspace
    playbook_ids = [
        p.id for p in
        db.query(Playbook.id)
        .filter(Playbook.workspace_id == current_user.workspace_id)
        .all()
    ]
    runs = (
        db.query(PlaybookRun)
        .filter(PlaybookRun.playbook_id.in_(playbook_ids))
        .order_by(PlaybookRun.created_at.desc())
        .all()
    )
    return [PlaybookRunOut.model_validate(r) for r in runs]
