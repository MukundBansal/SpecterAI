import enum
import json
import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    TypeDecorator,
)
from sqlalchemy.orm import relationship

from app.core.config import settings
from app.core.database import Base


# ---------- Cross-DB type helpers ----------

def gen_uuid():
    return str(uuid.uuid4())


class JSONType(TypeDecorator):
    """A JSON type that works on both PostgreSQL (JSONB) and SQLite (TEXT)."""
    impl = Text
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            return json.dumps(value)
        return value

    def process_result_value(self, value, dialect):
        if value is not None:
            return json.loads(value)
        return value


# Use native JSONB on Postgres, fallback JSONType on SQLite
if not settings.is_sqlite:
    try:
        from sqlalchemy.dialects.postgresql import JSONB
        _JSON = JSONB
    except ImportError:
        _JSON = JSONType
else:
    _JSON = JSONType


# ---------- Enums ----------

class ProjectType(str, enum.Enum):
    private = "private"
    knowledge_base = "knowledge_base"
    shared = "shared"


class PlaybookScope(str, enum.Enum):
    private = "private"
    shared = "shared"
    global_ = "global"


class Verdict(str, enum.Enum):
    needs_review = "needs_review"
    not_acceptable = "not_acceptable"
    acceptable = "acceptable"


class ColumnType(str, enum.Enum):
    free_response = "free_response"
    date = "date"
    classification = "classification"
    verbatim = "verbatim"


class WorkflowStepType(str, enum.Enum):
    file_upload = "file_upload"
    selection = "selection"
    condition = "condition"
    prompt = "prompt"
    response = "response"


class MessageRole(str, enum.Enum):
    user = "user"
    assistant = "assistant"
    system = "system"


# ---------- Core / auth ----------

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=gen_uuid)
    workspace_id = Column(String, ForeignKey("workspaces.id"), nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    name = Column(String, nullable=False)
    role = Column(String, default="member")  # owner / admin / member
    created_at = Column(DateTime, default=datetime.utcnow)

    workspace = relationship("Workspace", back_populates="users")


class Workspace(Base):
    __tablename__ = "workspaces"

    id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    users = relationship("User", back_populates="workspace")
    projects = relationship("Project", back_populates="workspace")


# ---------- Vault ----------

class Project(Base):
    __tablename__ = "projects"

    id = Column(String, primary_key=True, default=gen_uuid)
    workspace_id = Column(String, ForeignKey("workspaces.id"), nullable=False)
    name = Column(String, nullable=False)
    type = Column(Enum(ProjectType), nullable=False, default=ProjectType.private)
    file_count = Column(Integer, default=0)
    storage_size_bytes = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    workspace = relationship("Workspace", back_populates="projects")
    documents = relationship("Document", back_populates="project")


class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=gen_uuid)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    filename = Column(String, nullable=False)
    storage_path = Column(String, nullable=False)
    extracted_text = Column(Text)
    doc_type_tag = Column(String)  # auto-detected on ingestion, e.g. "License Agreement"
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="documents")
    versions = relationship("DocumentVersion", back_populates="document")


class DocumentVersion(Base):
    __tablename__ = "document_versions"

    id = Column(String, primary_key=True, default=gen_uuid)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False)
    content = Column(Text, nullable=False)
    produced_by = Column(String)  # e.g. "ai_edit", "manual_edit", message id
    created_at = Column(DateTime, default=datetime.utcnow)

    document = relationship("Document", back_populates="versions")


# ---------- Contract Intelligence ----------

class Playbook(Base):
    __tablename__ = "playbooks"

    id = Column(String, primary_key=True, default=gen_uuid)
    workspace_id = Column(String, ForeignKey("workspaces.id"), nullable=False)
    owner_id = Column(String, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    scope = Column(Enum(PlaybookScope), default=PlaybookScope.private)
    created_at = Column(DateTime, default=datetime.utcnow)

    rules = relationship("PlaybookRule", back_populates="playbook")


class PlaybookRule(Base):
    __tablename__ = "playbook_rules"

    id = Column(String, primary_key=True, default=gen_uuid)
    playbook_id = Column(String, ForeignKey("playbooks.id"), nullable=False)
    rule_text = Column(Text, nullable=False)
    verdict_logic_prompt = Column(Text, nullable=False)
    order_index = Column(Integer, default=0)

    playbook = relationship("Playbook", back_populates="rules")


class PlaybookRun(Base):
    __tablename__ = "playbook_runs"

    id = Column(String, primary_key=True, default=gen_uuid)
    playbook_id = Column(String, ForeignKey("playbooks.id"), nullable=False)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False)
    results = Column(_JSON)  # [{rule_id, verdict, explanation}, ...]
    created_at = Column(DateTime, default=datetime.utcnow)


class ReviewTable(Base):
    __tablename__ = "review_tables"

    id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String, nullable=False)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    columns = relationship("ReviewTableColumn", back_populates="table")


class ReviewTableColumn(Base):
    __tablename__ = "review_table_columns"

    id = Column(String, primary_key=True, default=gen_uuid)
    table_id = Column(String, ForeignKey("review_tables.id"), nullable=False)
    type = Column(Enum(ColumnType), nullable=False)
    header = Column(String, nullable=False)
    extraction_query = Column(Text, nullable=False)
    order_index = Column(Integer, default=0)

    table = relationship("ReviewTable", back_populates="columns")


class ReviewTableCell(Base):
    __tablename__ = "review_table_cells"

    id = Column(String, primary_key=True, default=gen_uuid)
    table_id = Column(String, ForeignKey("review_tables.id"), nullable=False)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False)
    column_id = Column(String, ForeignKey("review_table_columns.id"), nullable=False)
    value = Column(Text)
    verified = Column(Boolean, default=False)


# ---------- Knowledge / RAG ----------

class KnowledgeSource(Base):
    __tablename__ = "knowledge_sources"

    id = Column(String, primary_key=True, default=gen_uuid)
    title = Column(String, nullable=False)  # e.g. "DPDPA 2023, Section 8"
    jurisdiction = Column(String, default="India")
    source_text = Column(Text, nullable=False)
    qdrant_point_id = Column(String)  # reference to embedding in Qdrant
    created_at = Column(DateTime, default=datetime.utcnow)


# ---------- Chat / Agents ----------

class ChatThread(Base):
    __tablename__ = "chat_threads"

    id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    title = Column(String)
    module = Column(String)  # "assistant" / "knowledge" / "contract_intelligence" / etc.
    created_at = Column(DateTime, default=datetime.utcnow)

    messages = relationship("ChatMessage", back_populates="thread")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(String, primary_key=True, default=gen_uuid)
    thread_id = Column(String, ForeignKey("chat_threads.id"), nullable=False)
    role = Column(Enum(MessageRole), nullable=False)
    content = Column(Text, nullable=False)
    cited_sources = Column(_JSON)  # list of citation refs
    step_log = Column(_JSON)  # live checklist steps, for the "Working..." UI
    created_at = Column(DateTime, default=datetime.utcnow)

    thread = relationship("ChatThread", back_populates="messages")


class Citation(Base):
    __tablename__ = "citations"

    id = Column(String, primary_key=True, default=gen_uuid)
    message_id = Column(String, ForeignKey("chat_messages.id"), nullable=False)
    source_type = Column(String)  # "document" | "knowledge_source"
    source_id = Column(String, nullable=False)
    supporting_text = Column(Text)


# ---------- Workflows ----------

class Workflow(Base):
    __tablename__ = "workflows"

    id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String, nullable=False)
    category = Column(String)
    description = Column(Text)
    owner_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    steps = relationship("WorkflowStep", back_populates="workflow")


class WorkflowStep(Base):
    __tablename__ = "workflow_steps"

    id = Column(String, primary_key=True, default=gen_uuid)
    workflow_id = Column(String, ForeignKey("workflows.id"), nullable=False)
    type = Column(Enum(WorkflowStepType), nullable=False)
    order_index = Column(Integer, default=0)
    config = Column(_JSON)  # step-specific config (prompt text, choices, condition logic, etc.)
    collects_label = Column(String)  # e.g. "Supply Agreement", "Representation"
    parent_step_id = Column(String, ForeignKey("workflow_steps.id"), nullable=True)

    workflow = relationship("Workflow", back_populates="steps")


class WorkflowRun(Base):
    __tablename__ = "workflow_runs"

    id = Column(String, primary_key=True, default=gen_uuid)
    workflow_id = Column(String, ForeignKey("workflows.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    current_step_id = Column(String, ForeignKey("workflow_steps.id"), nullable=True)
    collected_values = Column(_JSON, default=dict)
    status = Column(String, default="in_progress")  # in_progress / completed
    created_at = Column(DateTime, default=datetime.utcnow)


# ---------- Command Center ----------

class UsageEvent(Base):
    __tablename__ = "usage_events"

    id = Column(String, primary_key=True, default=gen_uuid)
    workspace_id = Column(String, ForeignKey("workspaces.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    event_type = Column(String, nullable=False)  # "document_processed" / "risk_flag_found" / "query_run" / etc.
    related_entity_type = Column(String)
    related_entity_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
