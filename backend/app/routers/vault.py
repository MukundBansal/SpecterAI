"""
Vault router — projects and document management with file upload.
"""
import os
import uuid
import logging
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import Document, Project, User
from app.schemas.schemas import (
    DocumentOut,
    DocumentUploadResponse,
    ProjectCreate,
    ProjectOut,
)
from app.services import llm_service, parser_service, vector_service

logger = logging.getLogger(__name__)
router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads")


@router.get("/projects", response_model=list[ProjectOut])
def list_projects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all projects in the user's workspace."""
    projects = (
        db.query(Project)
        .filter(Project.workspace_id == current_user.workspace_id)
        .order_by(Project.created_at.desc())
        .all()
    )
    return [ProjectOut.model_validate(p) for p in projects]


@router.get("/all-documents")
def get_all_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all documents across all projects in the workspace."""
    results = (
        db.query(Document, Project)
        .join(Project, Document.project_id == Project.id)
        .filter(Project.workspace_id == current_user.workspace_id)
        .order_by(Document.uploaded_at.desc())
        .all()
    )
    return [
        {
            "id": doc.id,
            "filename": doc.filename,
            "project_id": doc.project_id,
            "project_name": proj.name,
            "doc_type_tag": doc.doc_type_tag,
            "uploaded_at": doc.uploaded_at.isoformat() if doc.uploaded_at else None,
        }
        for doc, proj in results
    ]


@router.post("/projects", response_model=ProjectOut, status_code=201)
def create_project(
    body: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new project in the user's workspace."""
    project = Project(
        workspace_id=current_user.workspace_id,
        name=body.name,
        type=body.type,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return ProjectOut.model_validate(project)


@router.get("/projects/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a specific project."""
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.workspace_id == current_user.workspace_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectOut.model_validate(project)


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a project and all its documents."""
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.workspace_id == current_user.workspace_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    # Delete all documents in the project
    db.query(Document).filter(Document.project_id == project_id).delete()
    db.delete(project)
    db.commit()


@router.get("/projects/{project_id}/documents", response_model=list[DocumentOut])
def list_documents(
    project_id: str,
    search: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all documents in a project."""
    # Verify project belongs to user's workspace
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.workspace_id == current_user.workspace_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    query = db.query(Document).filter(Document.project_id == project_id)
    if search:
        query = query.filter(Document.filename.ilike(f"%{search}%"))
    docs = query.order_by(Document.uploaded_at.desc()).all()
    return [DocumentOut.model_validate(d) for d in docs]


@router.post(
    "/projects/{project_id}/documents",
    response_model=DocumentUploadResponse,
    status_code=201,
)
async def upload_document(
    project_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload a document — extract text, auto-tag, embed in vector store."""
    # Verify project
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.workspace_id == current_user.workspace_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Read file contents
    file_bytes = await file.read()
    file_size = len(file_bytes)

    # Save file to disk
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    file_id = str(uuid.uuid4())
    ext = os.path.splitext(file.filename)[1] if file.filename else ""
    storage_path = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
    with open(storage_path, "wb") as f:
        f.write(file_bytes)

    # Extract text
    extracted_text = ""
    try:
        extracted_text = parser_service.extract_text(file.filename or "unknown", file_bytes)
    except Exception as e:
        logger.error(f"Text extraction failed for {file.filename}: {e}")

    # Auto-classify document type
    doc_type_tag = None
    if extracted_text:
        try:
            doc_type_tag = llm_service.classify_document_type(extracted_text)
        except Exception as e:
            logger.error(f"Document classification failed: {e}")

    # Create DB record
    doc = Document(
        project_id=project_id,
        filename=file.filename or "unknown",
        storage_path=storage_path,
        extracted_text=extracted_text,
        doc_type_tag=doc_type_tag,
    )
    db.add(doc)

    # Update project stats
    project.file_count = (project.file_count or 0) + 1
    project.storage_size_bytes = (project.storage_size_bytes or 0) + file_size

    db.commit()
    db.refresh(doc)

    # Embed in vector store (async-safe, fire and forget on error)
    if extracted_text:
        try:
            point_id = vector_service.upsert_document(
                text=extracted_text[:2000],  # embed first 2000 chars
                metadata={
                    "document_id": doc.id,
                    "project_id": project_id,
                    "filename": doc.filename,
                    "doc_type_tag": doc_type_tag or "",
                },
                collection_name=f"vault_{current_user.workspace_id}",
            )
            logger.info(f"Embedded document {doc.id} as point {point_id}")
        except Exception as e:
            logger.error(f"Vector embedding failed for {doc.id}: {e}")

    return DocumentUploadResponse(
        document=DocumentOut.model_validate(doc),
        doc_type_tag=doc_type_tag,
    )


@router.get("/documents/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a specific document."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    # Verify workspace access through project
    project = db.query(Project).filter(
        Project.id == doc.project_id,
        Project.workspace_id == current_user.workspace_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Document not found")
    return DocumentOut.model_validate(doc)


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a document."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    project = db.query(Project).filter(
        Project.id == doc.project_id,
        Project.workspace_id == current_user.workspace_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Document not found")

    project.file_count = max((project.file_count or 0) - 1, 0)

    # Try to remove from vector store
    try:
        vector_service.delete_point(
            document_id,
            collection_name=f"vault_{current_user.workspace_id}",
        )
    except Exception:
        pass

    # Remove file from disk
    if os.path.exists(doc.storage_path):
        os.remove(doc.storage_path)

    db.delete(doc)
    db.commit()
