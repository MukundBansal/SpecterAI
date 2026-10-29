"""
Vault router — projects and document management with file upload.
MongoDB-backed (replaces SQLAlchemy).
"""
import os
import uuid
import logging
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from pymongo.database import Database

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import (
    DOCUMENTS, PROJECTS,
    new_document, new_project, to_schema,
)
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
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all projects in the user's workspace."""
    docs = list(db[PROJECTS].find(
        {"workspace_id": current_user["workspace_id"]}
    ).sort("created_at", -1))
    return [ProjectOut(**to_schema(p)) for p in docs]


@router.get("/all-documents")
def get_all_documents(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all documents across all projects in the workspace."""
    project_ids = [
        p["_id"] for p in db[PROJECTS].find(
            {"workspace_id": current_user["workspace_id"]}, {"_id": 1}
        )
    ]
    results = []
    for doc in db[DOCUMENTS].find({"project_id": {"$in": project_ids}}).sort("uploaded_at", -1):
        proj = db[PROJECTS].find_one({"_id": doc["project_id"]})
        results.append({
            "id": doc["_id"],
            "filename": doc["filename"],
            "project_id": doc["project_id"],
            "project_name": proj["name"] if proj else "",
            "doc_type_tag": doc.get("doc_type_tag"),
            "uploaded_at": doc["uploaded_at"].isoformat() if doc.get("uploaded_at") else None,
        })
    return results


@router.post("/projects", response_model=ProjectOut, status_code=201)
def create_project(
    body: ProjectCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Create a new project in the user's workspace."""
    proj = new_project(
        workspace_id=current_user["workspace_id"],
        name=body.name,
        type=body.type,
    )
    db[PROJECTS].insert_one(proj)
    return ProjectOut(**to_schema(proj))


@router.get("/projects/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Get a specific project."""
    proj = db[PROJECTS].find_one({
        "_id": project_id,
        "workspace_id": current_user["workspace_id"],
    })
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectOut(**to_schema(proj))


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Delete a project and all its documents."""
    proj = db[PROJECTS].find_one({
        "_id": project_id,
        "workspace_id": current_user["workspace_id"],
    })
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    db[DOCUMENTS].delete_many({"project_id": project_id})
    db[PROJECTS].delete_one({"_id": project_id})


@router.get("/projects/{project_id}/documents", response_model=list[DocumentOut])
def list_documents(
    project_id: str,
    search: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all documents in a project."""
    proj = db[PROJECTS].find_one({
        "_id": project_id,
        "workspace_id": current_user["workspace_id"],
    })
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    query_filter: dict = {"project_id": project_id}
    if search:
        import re
        query_filter["filename"] = {"$regex": re.escape(search), "$options": "i"}

    docs = list(db[DOCUMENTS].find(query_filter).sort("uploaded_at", -1))
    return [DocumentOut(**to_schema(d)) for d in docs]


@router.post(
    "/projects/{project_id}/documents",
    response_model=DocumentUploadResponse,
    status_code=201,
)
async def upload_document(
    project_id: str,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Upload a document — extract text, auto-tag, embed in vector store."""
    proj = db[PROJECTS].find_one({
        "_id": project_id,
        "workspace_id": current_user["workspace_id"],
    })
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    file_bytes = await file.read()
    file_size = len(file_bytes)

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    file_id = str(uuid.uuid4())
    ext = os.path.splitext(file.filename)[1] if file.filename else ""
    storage_path = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
    with open(storage_path, "wb") as f:
        f.write(file_bytes)

    extracted_text = ""
    try:
        extracted_text = parser_service.extract_text(file.filename or "unknown", file_bytes)
    except Exception as e:
        logger.error(f"Text extraction failed for {file.filename}: {e}")

    doc_type_tag = None
    if extracted_text:
        try:
            doc_type_tag = llm_service.classify_document_type(extracted_text)
        except Exception as e:
            logger.error(f"Document classification failed: {e}")

    doc = new_document(
        project_id=project_id,
        filename=file.filename or "unknown",
        storage_path=storage_path,
        extracted_text=extracted_text,
        doc_type_tag=doc_type_tag,
    )
    db[DOCUMENTS].insert_one(doc)

    # Update project stats
    db[PROJECTS].update_one(
        {"_id": project_id},
        {"$inc": {"file_count": 1, "storage_size_bytes": file_size}},
    )

    if extracted_text:
        try:
            point_id = vector_service.upsert_document(
                text=extracted_text[:2000],
                metadata={
                    "document_id": doc["_id"],
                    "project_id": project_id,
                    "filename": doc["filename"],
                    "doc_type_tag": doc_type_tag or "",
                },
                collection_name=f"vault_{current_user['workspace_id']}",
            )
            logger.info(f"Embedded document {doc['_id']} as point {point_id}")
        except Exception as e:
            logger.error(f"Vector embedding failed for {doc['_id']}: {e}")

    doc_out = to_schema(doc)
    return DocumentUploadResponse(
        document=DocumentOut(**doc_out),
        doc_type_tag=doc_type_tag,
    )


@router.get("/documents/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Get a specific document."""
    doc = db[DOCUMENTS].find_one({"_id": document_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    proj = db[PROJECTS].find_one({
        "_id": doc["project_id"],
        "workspace_id": current_user["workspace_id"],
    })
    if not proj:
        raise HTTPException(status_code=404, detail="Document not found")
    return DocumentOut(**to_schema(doc))


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Delete a document."""
    doc = db[DOCUMENTS].find_one({"_id": document_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    proj = db[PROJECTS].find_one({
        "_id": doc["project_id"],
        "workspace_id": current_user["workspace_id"],
    })
    if not proj:
        raise HTTPException(status_code=404, detail="Document not found")

    db[PROJECTS].update_one(
        {"_id": doc["project_id"]},
        {"$inc": {"file_count": -1}},
    )

    try:
        vector_service.delete_point(
            document_id,
            collection_name=f"vault_{current_user['workspace_id']}",
        )
    except Exception:
        pass

    if os.path.exists(doc.get("storage_path", "")):
        os.remove(doc["storage_path"])

    db[DOCUMENTS].delete_one({"_id": document_id})
