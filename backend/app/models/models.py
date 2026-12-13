"""
MongoDB document helpers — replaces SQLAlchemy ORM models.
Keeps enums and collection-name constants; provides plain-dict constructors.
"""
import uuid
from datetime import datetime
from enum import Enum
from typing import Optional


def gen_uuid() -> str:
    return str(uuid.uuid4())


# ---------- Enums ----------

class ProjectType(str, Enum):
    private = "private"
    shared = "shared"


class PlaybookScope(str, Enum):
    private = "private"
    workspace = "workspace"


class MessageRole(str, Enum):
    user = "user"
    assistant = "assistant"


class WorkflowStepType(str, Enum):
    selection = "selection"
    prompt = "prompt"
    response = "response"


class WorkflowRunStatus(str, Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    failed = "failed"


# ---------- Collection name constants ----------

USERS = "users"
WORKSPACES = "workspaces"
PROJECTS = "projects"
DOCUMENTS = "documents"
KNOWLEDGE_SOURCES = "knowledge_sources"
CHAT_THREADS = "chat_threads"
CHAT_MESSAGES = "chat_messages"
PLAYBOOKS = "playbooks"
PLAYBOOK_RULES = "playbook_rules"
PLAYBOOK_RUNS = "playbook_runs"
REVIEW_TABLES = "review_tables"
REVIEW_TABLE_COLUMNS = "review_table_columns"
REVIEW_TABLE_CELLS = "review_table_cells"
WORKFLOWS = "workflows"
WORKFLOW_STEPS = "workflow_steps"
WORKFLOW_RUNS = "workflow_runs"
USAGE_EVENTS = "usage_events"
INDIAN_LAW_CORPUS = "indian_law_corpus"
CONTACT_MESSAGES = "contact_messages"


# ---------- Document constructors ----------

def new_workspace(name: str) -> dict:
    return {
        "_id": gen_uuid(),
        "name": name,
        "created_at": datetime.utcnow(),
    }


def new_user(
    email: str,
    name: str,
    hashed_password: str,
    workspace_id: str,
    role: str = "owner",
    auth_provider: str = "password",
    firebase_uid: Optional[str] = None,
) -> dict:
    doc = {
        "_id": gen_uuid(),
        "email": email,
        "name": name,
        "hashed_password": hashed_password,
        "workspace_id": workspace_id,
        "role": role,
        "auth_provider": auth_provider,
        "created_at": datetime.utcnow(),
    }
    if firebase_uid:
        doc["firebase_uid"] = firebase_uid
    return doc


def new_project(workspace_id: str, name: str, type: str = "private") -> dict:
    return {
        "_id": gen_uuid(),
        "workspace_id": workspace_id,
        "name": name,
        "type": type,
        "file_count": 0,
        "storage_size_bytes": 0,
        "created_at": datetime.utcnow(),
    }


def new_document(project_id: str, filename: str, storage_path: str,
                 extracted_text: str = "", doc_type_tag: str = None) -> dict:
    return {
        "_id": gen_uuid(),
        "project_id": project_id,
        "filename": filename,
        "storage_path": storage_path,
        "extracted_text": extracted_text,
        "doc_type_tag": doc_type_tag,
        "uploaded_at": datetime.utcnow(),
    }


def new_knowledge_source(title: str, jurisdiction: str, source_text: str,
                         qdrant_point_id: str = None) -> dict:
    return {
        "_id": gen_uuid(),
        "title": title,
        "jurisdiction": jurisdiction,
        "source_text": source_text,
        "qdrant_point_id": qdrant_point_id,
        "created_at": datetime.utcnow(),
    }


def new_chat_thread(user_id: str, title: str = None, module: str = "assistant") -> dict:
    return {
        "_id": gen_uuid(),
        "user_id": user_id,
        "title": title,
        "module": module,
        "created_at": datetime.utcnow(),
    }


def new_chat_message(thread_id: str, role: str, content: str,
                     cited_sources=None, step_log=None,
                     output_format: str = "text", pdf_title: str = None,
                     language: str = "en") -> dict:
    return {
        "_id": gen_uuid(),
        "thread_id": thread_id,
        "role": role,
        "content": content,
        "cited_sources": cited_sources,
        "step_log": step_log,
        "output_format": output_format,
        "pdf_title": pdf_title,
        "language": language,
        "created_at": datetime.utcnow(),
    }


def new_playbook(workspace_id: str, owner_id: str, name: str, scope: str = "private") -> dict:
    return {
        "_id": gen_uuid(),
        "workspace_id": workspace_id,
        "owner_id": owner_id,
        "name": name,
        "scope": scope,
        "created_at": datetime.utcnow(),
    }


def new_playbook_rule(playbook_id: str, rule_text: str,
                      verdict_logic_prompt: str, order_index: int = 0) -> dict:
    return {
        "_id": gen_uuid(),
        "playbook_id": playbook_id,
        "rule_text": rule_text,
        "verdict_logic_prompt": verdict_logic_prompt,
        "order_index": order_index,
        "created_at": datetime.utcnow(),
    }


def new_playbook_run(playbook_id: str, document_id: str, results: list) -> dict:
    return {
        "_id": gen_uuid(),
        "playbook_id": playbook_id,
        "document_id": document_id,
        "results": results,
        "created_at": datetime.utcnow(),
    }


def new_review_table(name: str, project_id: str) -> dict:
    return {
        "_id": gen_uuid(),
        "name": name,
        "project_id": project_id,
        "created_at": datetime.utcnow(),
    }


def new_review_table_column(table_id: str, type: str, header: str,
                            extraction_query: str, order_index: int = 0) -> dict:
    return {
        "_id": gen_uuid(),
        "table_id": table_id,
        "type": type,
        "header": header,
        "extraction_query": extraction_query,
        "order_index": order_index,
        "created_at": datetime.utcnow(),
    }


def new_review_table_cell(table_id: str, document_id: str,
                          column_id: str, value: str = None) -> dict:
    return {
        "_id": gen_uuid(),
        "table_id": table_id,
        "document_id": document_id,
        "column_id": column_id,
        "value": value,
        "verified": False,
        "created_at": datetime.utcnow(),
    }


def new_workflow(name: str, owner_id: str, category: str = None,
                 description: str = None) -> dict:
    return {
        "_id": gen_uuid(),
        "name": name,
        "owner_id": owner_id,
        "category": category,
        "description": description,
        "created_at": datetime.utcnow(),
    }


def new_workflow_step(workflow_id: str, type: str, order_index: int = 0,
                      config: dict = None, collects_label: str = None,
                      parent_step_id: str = None) -> dict:
    return {
        "_id": gen_uuid(),
        "workflow_id": workflow_id,
        "type": type,
        "order_index": order_index,
        "config": config or {},
        "collects_label": collects_label,
        "parent_step_id": parent_step_id,
        "created_at": datetime.utcnow(),
    }


def new_workflow_run(workflow_id: str, user_id: str, current_step_id: str = None,
                     status: str = "pending", collected_values: dict = None) -> dict:
    return {
        "_id": gen_uuid(),
        "workflow_id": workflow_id,
        "user_id": user_id,
        "current_step_id": current_step_id,
        "status": status,
        "collected_values": collected_values or {},
        "created_at": datetime.utcnow(),
    }


def new_usage_event(workspace_id: str, user_id: str, event_type: str,
                    related_entity_type: str = None, related_entity_id: str = None) -> dict:
    return {
        "_id": gen_uuid(),
        "workspace_id": workspace_id,
        "user_id": user_id,
        "event_type": event_type,
        "related_entity_type": related_entity_type,
        "related_entity_id": related_entity_id,
        "created_at": datetime.utcnow(),
    }


def new_contact_message(
    full_name: str,
    email: str,
    message: str,
    company: Optional[str] = None,
    user_id: Optional[str] = None,
    notified_email: Optional[str] = "mukundbansal029@gmail.com",
) -> dict:
    return {
        "_id": gen_uuid(),
        "full_name": full_name,
        "company": company or "",
        "email": email,
        "message": message,
        "user_id": user_id,
        "notified_email": notified_email,
        "created_at": datetime.utcnow(),
    }


# ---------- Helper: normalize Mongo doc to schema-compatible dict ----------

def to_schema(doc: dict) -> dict:
    """Rename '_id' -> 'id' for Pydantic schema compatibility."""
    if doc is None:
        return None
    d = dict(doc)
    if "_id" in d:
        d["id"] = d.pop("_id")
    return d
