"""
Review Tables router — create, manage, and auto-populate review tables.
"""
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import (
    Document,
    Project,
    ReviewTable,
    ReviewTableCell,
    ReviewTableColumn,
    User,
    UsageEvent,
)
from app.schemas.schemas import (
    ReviewTableCellOut,
    ReviewTableColumnCreate,
    ReviewTableColumnOut,
    ReviewTableCreate,
    ReviewTableDetail,
    ReviewTableOut,
)
from app.services import llm_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/", response_model=list[ReviewTableOut])
def list_tables(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all review tables accessible to the user."""
    # Get projects in workspace
    project_ids = [
        p.id for p in
        db.query(Project.id)
        .filter(Project.workspace_id == current_user.workspace_id)
        .all()
    ]
    tables = (
        db.query(ReviewTable)
        .filter(ReviewTable.project_id.in_(project_ids))
        .order_by(ReviewTable.created_at.desc())
        .all()
    )
    return [ReviewTableOut.model_validate(t) for t in tables]


@router.post("/", response_model=ReviewTableOut, status_code=201)
def create_table(
    body: ReviewTableCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new review table."""
    # Verify project access
    project = db.query(Project).filter(
        Project.id == body.project_id,
        Project.workspace_id == current_user.workspace_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    table = ReviewTable(
        name=body.name,
        project_id=body.project_id,
    )
    db.add(table)
    db.commit()
    db.refresh(table)
    return ReviewTableOut.model_validate(table)


@router.get("/{table_id}", response_model=ReviewTableDetail)
def get_table(
    table_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a review table with columns and cells."""
    table = db.query(ReviewTable).filter(ReviewTable.id == table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Review table not found")

    # Verify access
    project = db.query(Project).filter(
        Project.id == table.project_id,
        Project.workspace_id == current_user.workspace_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Review table not found")

    columns = (
        db.query(ReviewTableColumn)
        .filter(ReviewTableColumn.table_id == table_id)
        .order_by(ReviewTableColumn.order_index.asc())
        .all()
    )

    cells = (
        db.query(ReviewTableCell)
        .filter(ReviewTableCell.table_id == table_id)
        .all()
    )

    return ReviewTableDetail(
        table=ReviewTableOut.model_validate(table),
        columns=[ReviewTableColumnOut.model_validate(c) for c in columns],
        cells=[ReviewTableCellOut.model_validate(c) for c in cells],
    )


@router.delete("/{table_id}", status_code=204)
def delete_table(
    table_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a review table."""
    table = db.query(ReviewTable).filter(ReviewTable.id == table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Review table not found")

    db.query(ReviewTableCell).filter(ReviewTableCell.table_id == table_id).delete()
    db.query(ReviewTableColumn).filter(ReviewTableColumn.table_id == table_id).delete()
    db.delete(table)
    db.commit()


@router.post("/{table_id}/columns", response_model=ReviewTableColumnOut, status_code=201)
def add_column(
    table_id: str,
    body: ReviewTableColumnCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a column to a review table."""
    table = db.query(ReviewTable).filter(ReviewTable.id == table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Review table not found")

    column = ReviewTableColumn(
        table_id=table_id,
        type=body.type,
        header=body.header,
        extraction_query=body.extraction_query,
        order_index=body.order_index,
    )
    db.add(column)
    db.commit()
    db.refresh(column)
    return ReviewTableColumnOut.model_validate(column)


@router.post("/{table_id}/populate", response_model=ReviewTableDetail)
def populate_table(
    table_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Auto-populate a review table by extracting values from all documents
    in the project using the LLM.
    """
    table = db.query(ReviewTable).filter(ReviewTable.id == table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Review table not found")

    # Verify access
    project = db.query(Project).filter(
        Project.id == table.project_id,
        Project.workspace_id == current_user.workspace_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Review table not found")

    # Get columns and documents
    columns = (
        db.query(ReviewTableColumn)
        .filter(ReviewTableColumn.table_id == table_id)
        .order_by(ReviewTableColumn.order_index.asc())
        .all()
    )
    if not columns:
        raise HTTPException(status_code=400, detail="Table has no columns")

    documents = (
        db.query(Document)
        .filter(Document.project_id == table.project_id)
        .all()
    )
    if not documents:
        raise HTTPException(status_code=400, detail="Project has no documents")

    # Extract values for each document × column combination
    new_cells = []
    for doc in documents:
        if not doc.extracted_text:
            continue
        for col in columns:
            # Check if cell already exists
            existing = db.query(ReviewTableCell).filter(
                ReviewTableCell.table_id == table_id,
                ReviewTableCell.document_id == doc.id,
                ReviewTableCell.column_id == col.id,
            ).first()
            if existing:
                continue

            try:
                value = llm_service.extract_cell_value(
                    document_text=doc.extracted_text,
                    extraction_query=col.extraction_query,
                )
            except Exception as e:
                logger.error(f"Cell extraction failed: {e}")
                value = "Extraction failed"

            cell = ReviewTableCell(
                table_id=table_id,
                document_id=doc.id,
                column_id=col.id,
                value=value,
            )
            db.add(cell)
            new_cells.append(cell)

    # Log usage event
    event = UsageEvent(
        workspace_id=current_user.workspace_id,
        user_id=current_user.id,
        event_type="document_processed",
        related_entity_type="review_table",
        related_entity_id=table_id,
    )
    db.add(event)

    db.commit()

    # Return updated table
    all_cells = (
        db.query(ReviewTableCell)
        .filter(ReviewTableCell.table_id == table_id)
        .all()
    )

    return ReviewTableDetail(
        table=ReviewTableOut.model_validate(table),
        columns=[ReviewTableColumnOut.model_validate(c) for c in columns],
        cells=[ReviewTableCellOut.model_validate(c) for c in all_cells],
    )
