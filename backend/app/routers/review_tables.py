"""
Review Tables router — create, manage, and auto-populate review tables.
MongoDB-backed (replaces SQLAlchemy).
"""
import logging

from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import (
    DOCUMENTS, PROJECTS, REVIEW_TABLE_CELLS, REVIEW_TABLE_COLUMNS, REVIEW_TABLES, USAGE_EVENTS,
    new_review_table, new_review_table_cell, new_review_table_column, new_usage_event, to_schema,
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
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all review tables accessible to the user."""
    project_ids = [
        p["_id"] for p in db[PROJECTS].find(
            {"workspace_id": current_user["workspace_id"]}, {"_id": 1}
        )
    ]
    tables = list(
        db[REVIEW_TABLES]
        .find({"project_id": {"$in": project_ids}})
        .sort("created_at", -1)
    )
    return [ReviewTableOut(**to_schema(t)) for t in tables]


@router.post("/", response_model=ReviewTableOut, status_code=201)
def create_table(
    body: ReviewTableCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Create a new review table."""
    project = db[PROJECTS].find_one({
        "_id": body.project_id,
        "workspace_id": current_user["workspace_id"],
    })
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    table = new_review_table(name=body.name, project_id=body.project_id)
    db[REVIEW_TABLES].insert_one(table)
    return ReviewTableOut(**to_schema(table))


@router.get("/{table_id}", response_model=ReviewTableDetail)
def get_table(
    table_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Get a review table with columns and cells."""
    table = db[REVIEW_TABLES].find_one({"_id": table_id})
    if not table:
        raise HTTPException(status_code=404, detail="Review table not found")

    project = db[PROJECTS].find_one({
        "_id": table["project_id"],
        "workspace_id": current_user["workspace_id"],
    })
    if not project:
        raise HTTPException(status_code=404, detail="Review table not found")

    columns = list(
        db[REVIEW_TABLE_COLUMNS]
        .find({"table_id": table_id})
        .sort("order_index", 1)
    )
    cells = list(db[REVIEW_TABLE_CELLS].find({"table_id": table_id}))

    return ReviewTableDetail(
        table=ReviewTableOut(**to_schema(table)),
        columns=[ReviewTableColumnOut(**to_schema(c)) for c in columns],
        cells=[ReviewTableCellOut(**to_schema(c)) for c in cells],
    )


@router.delete("/{table_id}", status_code=204)
def delete_table(
    table_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Delete a review table."""
    table = db[REVIEW_TABLES].find_one({"_id": table_id})
    if not table:
        raise HTTPException(status_code=404, detail="Review table not found")

    db[REVIEW_TABLE_CELLS].delete_many({"table_id": table_id})
    db[REVIEW_TABLE_COLUMNS].delete_many({"table_id": table_id})
    db[REVIEW_TABLES].delete_one({"_id": table_id})


@router.post("/{table_id}/columns", response_model=ReviewTableColumnOut, status_code=201)
def add_column(
    table_id: str,
    body: ReviewTableColumnCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Add a column to a review table."""
    table = db[REVIEW_TABLES].find_one({"_id": table_id})
    if not table:
        raise HTTPException(status_code=404, detail="Review table not found")

    column = new_review_table_column(
        table_id=table_id,
        type=body.type,
        header=body.header,
        extraction_query=body.extraction_query,
        order_index=body.order_index,
    )
    db[REVIEW_TABLE_COLUMNS].insert_one(column)
    return ReviewTableColumnOut(**to_schema(column))


@router.post("/{table_id}/populate", response_model=ReviewTableDetail)
def populate_table(
    table_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Auto-populate a review table by extracting values from all documents."""
    table = db[REVIEW_TABLES].find_one({"_id": table_id})
    if not table:
        raise HTTPException(status_code=404, detail="Review table not found")

    project = db[PROJECTS].find_one({
        "_id": table["project_id"],
        "workspace_id": current_user["workspace_id"],
    })
    if not project:
        raise HTTPException(status_code=404, detail="Review table not found")

    columns = list(
        db[REVIEW_TABLE_COLUMNS]
        .find({"table_id": table_id})
        .sort("order_index", 1)
    )
    if not columns:
        raise HTTPException(status_code=400, detail="Table has no columns")

    documents = list(db[DOCUMENTS].find({"project_id": table["project_id"]}))
    if not documents:
        raise HTTPException(status_code=400, detail="Project has no documents")

    for doc in documents:
        if not doc.get("extracted_text"):
            continue
        for col in columns:
            existing = db[REVIEW_TABLE_CELLS].find_one({
                "table_id": table_id,
                "document_id": doc["_id"],
                "column_id": col["_id"],
            })
            if existing:
                continue

            try:
                value = llm_service.extract_cell_value(
                    document_text=doc["extracted_text"],
                    extraction_query=col["extraction_query"],
                )
            except Exception as e:
                logger.error(f"Cell extraction failed: {e}")
                value = "Extraction failed"

            cell = new_review_table_cell(
                table_id=table_id,
                document_id=doc["_id"],
                column_id=col["_id"],
                value=value,
            )
            db[REVIEW_TABLE_CELLS].insert_one(cell)

    event = new_usage_event(
        workspace_id=current_user["workspace_id"],
        user_id=current_user["id"],
        event_type="document_processed",
        related_entity_type="review_table",
        related_entity_id=table_id,
    )
    db[USAGE_EVENTS].insert_one(event)

    all_cells = list(db[REVIEW_TABLE_CELLS].find({"table_id": table_id}))

    return ReviewTableDetail(
        table=ReviewTableOut(**to_schema(table)),
        columns=[ReviewTableColumnOut(**to_schema(c)) for c in columns],
        cells=[ReviewTableCellOut(**to_schema(c)) for c in all_cells],
    )
