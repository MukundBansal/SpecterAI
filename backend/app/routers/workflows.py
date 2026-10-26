"""
Workflows router — manage workflows, steps, and runs.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import User, UsageEvent, Workflow, WorkflowRun, WorkflowStep
from app.schemas.schemas import (
    WorkflowCreate,
    WorkflowDetail,
    WorkflowOut,
    WorkflowRunCreate,
    WorkflowRunOut,
    WorkflowStepCreate,
    WorkflowStepOut,
)

router = APIRouter()


@router.get("/", response_model=list[WorkflowOut])
def list_workflows(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all workflows owned by the current user."""
    workflows = (
        db.query(Workflow)
        .filter(Workflow.owner_id == current_user.id)
        .order_by(Workflow.created_at.desc())
        .all()
    )
    return [WorkflowOut.model_validate(w) for w in workflows]


@router.post("/", response_model=WorkflowOut, status_code=201)
def create_workflow(
    body: WorkflowCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new workflow."""
    workflow = Workflow(
        name=body.name,
        category=body.category,
        description=body.description,
        owner_id=current_user.id,
    )
    db.add(workflow)
    db.commit()
    db.refresh(workflow)
    return WorkflowOut.model_validate(workflow)


@router.get("/{workflow_id}", response_model=WorkflowDetail)
def get_workflow(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a workflow with all its steps."""
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id,
        Workflow.owner_id == current_user.id,
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    steps = (
        db.query(WorkflowStep)
        .filter(WorkflowStep.workflow_id == workflow_id)
        .order_by(WorkflowStep.order_index.asc())
        .all()
    )

    return WorkflowDetail(
        workflow=WorkflowOut.model_validate(workflow),
        steps=[WorkflowStepOut.model_validate(s) for s in steps],
    )


@router.delete("/{workflow_id}", status_code=204)
def delete_workflow(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a workflow and its steps."""
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id,
        Workflow.owner_id == current_user.id,
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    db.query(WorkflowStep).filter(WorkflowStep.workflow_id == workflow_id).delete()
    db.delete(workflow)
    db.commit()


@router.post("/{workflow_id}/steps", response_model=WorkflowStepOut, status_code=201)
def add_step(
    workflow_id: str,
    body: WorkflowStepCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a step to a workflow."""
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id,
        Workflow.owner_id == current_user.id,
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    step = WorkflowStep(
        workflow_id=workflow_id,
        type=body.type,
        order_index=body.order_index,
        config=body.config,
        collects_label=body.collects_label,
        parent_step_id=body.parent_step_id,
    )
    db.add(step)
    db.commit()
    db.refresh(step)
    return WorkflowStepOut.model_validate(step)


@router.delete("/{workflow_id}/steps/{step_id}", status_code=204)
def delete_step(
    workflow_id: str,
    step_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a workflow step."""
    step = db.query(WorkflowStep).filter(
        WorkflowStep.id == step_id,
        WorkflowStep.workflow_id == workflow_id,
    ).first()
    if not step:
        raise HTTPException(status_code=404, detail="Step not found")
    db.delete(step)
    db.commit()


# ---------- Workflow Runs ----------

@router.post("/runs", response_model=WorkflowRunOut, status_code=201)
def start_run(
    body: WorkflowRunCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Start a new workflow run."""
    workflow = db.query(Workflow).filter(Workflow.id == body.workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    # Get first step
    first_step = (
        db.query(WorkflowStep)
        .filter(WorkflowStep.workflow_id == body.workflow_id)
        .order_by(WorkflowStep.order_index.asc())
        .first()
    )

    run = WorkflowRun(
        workflow_id=body.workflow_id,
        user_id=current_user.id,
        current_step_id=first_step.id if first_step else None,
        status="in_progress",
    )
    db.add(run)

    # Log usage event
    event = UsageEvent(
        workspace_id=current_user.workspace_id,
        user_id=current_user.id,
        event_type="workflow_run",
        related_entity_type="workflow",
        related_entity_id=body.workflow_id,
    )
    db.add(event)

    db.commit()
    db.refresh(run)
    return WorkflowRunOut.model_validate(run)


@router.get("/runs", response_model=list[WorkflowRunOut])
def list_runs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all workflow runs for the current user."""
    runs = (
        db.query(WorkflowRun)
        .filter(WorkflowRun.user_id == current_user.id)
        .order_by(WorkflowRun.created_at.desc())
        .all()
    )
    return [WorkflowRunOut.model_validate(r) for r in runs]


@router.get("/runs/{run_id}", response_model=WorkflowRunOut)
def get_run(
    run_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a specific workflow run."""
    run = db.query(WorkflowRun).filter(
        WorkflowRun.id == run_id,
        WorkflowRun.user_id == current_user.id,
    ).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return WorkflowRunOut.model_validate(run)
