"""
Pydantic request/response schemas for all modules.
"""
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, EmailStr, Field


# ---------- Auth ----------

class UserRegister(BaseModel):
    email: str
    password: str
    name: str
    workspace_name: str = "My Workspace"


class UserLogin(BaseModel):
    email: str
    password: str


class FirebaseAuthRequest(BaseModel):
    id_token: str
    workspace_name: str = "My Workspace"


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: str
    workspace_id: str

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None


# ---------- Workspace ----------

class WorkspaceOut(BaseModel):
    id: str
    name: str
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Vault / Projects ----------

class ProjectCreate(BaseModel):
    name: str
    type: str = "private"


class ProjectOut(BaseModel):
    id: str
    workspace_id: str
    name: str
    type: str
    file_count: int
    storage_size_bytes: int
    created_at: datetime

    class Config:
        from_attributes = True


class DocumentOut(BaseModel):
    id: str
    project_id: str
    filename: str
    storage_path: str
    extracted_text: Optional[str] = None
    doc_type_tag: Optional[str] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True


class DocumentUploadResponse(BaseModel):
    document: DocumentOut
    doc_type_tag: Optional[str] = None


# ---------- Knowledge ----------

class KnowledgeSourceCreate(BaseModel):
    title: str
    jurisdiction: str = "India"
    source_text: str


class KnowledgeSourceOut(BaseModel):
    id: str
    title: str
    jurisdiction: str
    source_text: str
    qdrant_point_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class KnowledgeQueryRequest(BaseModel):
    query: str
    top_k: int = 5


class KnowledgeQueryResult(BaseModel):
    source_id: str
    title: str
    jurisdiction: str
    snippet: str
    score: float


class KnowledgeQueryResponse(BaseModel):
    query: str
    results: list[KnowledgeQueryResult]


# ---------- Chat / Assistant ----------

class ChatThreadCreate(BaseModel):
    title: Optional[str] = None
    module: str = "assistant"


class ChatThreadOut(BaseModel):
    id: str
    user_id: str
    title: Optional[str] = None
    module: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ChatMessageCreate(BaseModel):
    content: str
    vault_project_id: Optional[str] = None
    vault_scope_name: Optional[str] = None
    language: Optional[str] = "en"
    output_format: Optional[str] = "text"


class ChatMessageOut(BaseModel):
    id: str
    thread_id: str
    role: str
    content: str
    cited_sources: Optional[Any] = None
    step_log: Optional[Any] = None
    output_format: Optional[str] = None
    pdf_title: Optional[str] = None
    language: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class PdfExportRequest(BaseModel):
    title: Optional[str] = None
    content: str
    language: Optional[str] = "en"


class ChatThreadDetail(BaseModel):
    thread: ChatThreadOut
    messages: list[ChatMessageOut]


# ---------- Workflows ----------

class WorkflowCreate(BaseModel):
    name: str
    category: Optional[str] = None
    description: Optional[str] = None
    focus_options: Optional[list[str]] = None
    prompt_template: Optional[str] = None
    step_labels: Optional[list[str]] = None


class WorkflowOut(BaseModel):
    id: str
    name: str
    category: Optional[str] = None
    description: Optional[str] = None
    owner_id: str
    created_at: datetime
    step_labels: Optional[list[str]] = None
    focus_options: Optional[list[str]] = None

    class Config:
        from_attributes = True


class WorkflowStepCreate(BaseModel):
    type: str
    order_index: int = 0
    config: Optional[dict] = None
    collects_label: Optional[str] = None
    parent_step_id: Optional[str] = None


class WorkflowStepOut(BaseModel):
    id: str
    workflow_id: str
    type: str
    order_index: int
    config: Optional[Any] = None
    collects_label: Optional[str] = None
    parent_step_id: Optional[str] = None

    class Config:
        from_attributes = True


class WorkflowDetail(BaseModel):
    workflow: WorkflowOut
    steps: list[WorkflowStepOut]


class WorkflowRunCreate(BaseModel):
    workflow_id: str
    inputs: Optional[dict[str, Any]] = None


class WorkflowRunOut(BaseModel):
    id: str
    workflow_id: str
    user_id: str
    current_step_id: Optional[str] = None
    collected_values: Optional[Any] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Playbooks (Contract Intelligence) ----------

class PlaybookCreate(BaseModel):
    name: str
    scope: str = "private"


class PlaybookOut(BaseModel):
    id: str
    workspace_id: str
    owner_id: str
    name: str
    scope: str
    created_at: datetime

    class Config:
        from_attributes = True


class PlaybookRuleCreate(BaseModel):
    rule_text: str
    verdict_logic_prompt: str
    order_index: int = 0


class PlaybookRuleOut(BaseModel):
    id: str
    playbook_id: str
    rule_text: str
    verdict_logic_prompt: str
    order_index: int

    class Config:
        from_attributes = True


class PlaybookDetail(BaseModel):
    playbook: PlaybookOut
    rules: list[PlaybookRuleOut]


class PlaybookRunRequest(BaseModel):
    playbook_id: str
    document_id: str


class PlaybookRunResult(BaseModel):
    rule_id: str
    verdict: str
    explanation: str


class PlaybookRunOut(BaseModel):
    id: str
    playbook_id: str
    document_id: str
    results: Optional[list[PlaybookRunResult]] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Review Tables ----------

class ReviewTableCreate(BaseModel):
    name: str
    project_id: str


class ReviewTableOut(BaseModel):
    id: str
    name: str
    project_id: str
    created_at: datetime

    class Config:
        from_attributes = True


class ReviewTableColumnCreate(BaseModel):
    type: str
    header: str
    extraction_query: str
    order_index: int = 0


class ReviewTableColumnOut(BaseModel):
    id: str
    table_id: str
    type: str
    header: str
    extraction_query: str
    order_index: int

    class Config:
        from_attributes = True


class ReviewTableCellOut(BaseModel):
    id: str
    table_id: str
    document_id: str
    column_id: str
    value: Optional[str] = None
    verified: bool

    class Config:
        from_attributes = True


class ReviewTableDetail(BaseModel):
    table: ReviewTableOut
    columns: list[ReviewTableColumnOut]
    cells: list[ReviewTableCellOut]


# ---------- Dashboard / Analytics ----------

class UsageEventCreate(BaseModel):
    event_type: str
    related_entity_type: Optional[str] = None
    related_entity_id: Optional[str] = None


class UsageEventOut(BaseModel):
    id: str
    workspace_id: str
    user_id: str
    event_type: str
    related_entity_type: Optional[str] = None
    related_entity_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class DashboardStats(BaseModel):
    total_documents: int
    total_queries: int
    total_workflow_runs: int
    total_playbook_runs: int
    active_users: int
    recent_events: list[UsageEventOut]


# ---------- Settings ----------

class SettingsUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    default_model: Optional[str] = None
    auto_save: Optional[bool] = None
    show_citations: Optional[bool] = None


class SettingsOut(BaseModel):
    user: UserOut
    workspace: WorkspaceOut


# ---------- Contact ----------

class ContactMessageCreate(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=120)
    company: Optional[str] = Field(default="", max_length=120)
    email: EmailStr
    message: str = Field(..., min_length=1, max_length=5000)


class ContactMessageOut(BaseModel):
    id: str
    full_name: str
    company: Optional[str] = ""
    email: str
    message: str
    user_id: Optional[str] = None
    notified_email: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Rebuild forward refs
TokenResponse.model_rebuild()
