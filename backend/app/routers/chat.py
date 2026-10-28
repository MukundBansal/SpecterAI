"""
Chat router — threads and messages with LLM-powered responses.
"""
import logging
import re

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import ChatMessage, ChatThread, Document, KnowledgeSource, Project, User, UsageEvent
from app.schemas.schemas import (
    ChatMessageCreate,
    ChatMessageOut,
    ChatThreadCreate,
    ChatThreadDetail,
    ChatThreadOut,
)
from app.services import corpus_service, llm_service, vector_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/threads", response_model=list[ChatThreadOut])
def list_threads(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all chat threads for the current user."""
    threads = (
        db.query(ChatThread)
        .filter(ChatThread.user_id == current_user.id)
        .order_by(ChatThread.created_at.desc())
        .all()
    )
    return [ChatThreadOut.model_validate(t) for t in threads]


@router.post("/threads", response_model=ChatThreadOut, status_code=201)
def create_thread(
    body: ChatThreadCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new chat thread."""
    thread = ChatThread(
        user_id=current_user.id,
        title=body.title,
        module=body.module,
    )
    db.add(thread)
    db.commit()
    db.refresh(thread)
    return ChatThreadOut.model_validate(thread)


@router.get("/threads/{thread_id}", response_model=ChatThreadDetail)
def get_thread(
    thread_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a chat thread with all its messages."""
    thread = db.query(ChatThread).filter(
        ChatThread.id == thread_id,
        ChatThread.user_id == current_user.id,
    ).first()
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")

    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.thread_id == thread_id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )

    return ChatThreadDetail(
        thread=ChatThreadOut.model_validate(thread),
        messages=[ChatMessageOut.model_validate(m) for m in messages],
    )


@router.delete("/threads/{thread_id}", status_code=204)
def delete_thread(
    thread_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a chat thread and all its messages."""
    thread = db.query(ChatThread).filter(
        ChatThread.id == thread_id,
        ChatThread.user_id == current_user.id,
    ).first()
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")

    db.query(ChatMessage).filter(ChatMessage.thread_id == thread_id).delete()
    db.delete(thread)
    db.commit()


@router.post("/threads/{thread_id}/messages", response_model=ChatMessageOut)
def send_message(
    thread_id: str,
    body: ChatMessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Send a user message and get an AI response. Uses RAG when knowledge
    sources are available.
    """
    # Verify thread
    thread = db.query(ChatThread).filter(
        ChatThread.id == thread_id,
        ChatThread.user_id == current_user.id,
    ).first()
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")

    # Save user message immediately so it is permanently recorded even if generation is stopped
    user_msg = ChatMessage(
        thread_id=thread_id,
        role="user",
        content=body.content,
    )
    db.add(user_msg)
    if not thread.title:
        thread.title = body.content[:80]
    db.commit()
    db.refresh(user_msg)

    # Get chat history for context
    history = (
        db.query(ChatMessage)
        .filter(ChatMessage.thread_id == thread_id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )
    chat_history = [
        {"role": msg.role.value if hasattr(msg.role, 'value') else msg.role, "content": msg.content}
        for msg in history
    ]

    # Extract clean query and linked vault scope
    raw_query = body.content
    clean_query = raw_query
    vault_scope = getattr(body, "vault_scope_name", None)
    vault_project_id = getattr(body, "vault_project_id", None)

    # If vault_scope not set explicitly, check for [Scope / Matter: ...] tag
    if raw_query.startswith("[Scope / Matter:"):
        match = re.match(r"^\[Scope / Matter:\s*([^\]]+)\]\s*\n\n([\s\S]*)$", raw_query)
        if match:
            if not vault_scope:
                vault_scope = match.group(1).strip()
            clean_query = match.group(2).strip()

    # Multi-turn memory: If no scope specified in this message, check if thread previously had a scope
    if not vault_scope:
        for msg in reversed(history):
            content_str = msg.content if hasattr(msg, "content") else ""
            m_scope = re.search(r"\[Scope / Matter:\s*([^\]]+)\]", content_str)
            if m_scope:
                vault_scope = m_scope.group(1).strip()
                break

    context_chunks = []
    cited_sources = []
    vault_docs_found = 0

    # -----------------------------------------------------------------
    # RAG Stage 1: Search Vault Documents (Virtual Data Room)
    # -----------------------------------------------------------------
    target_documents = []  # List of tuples: (project_name, Document)

    # 1a. Explicit project ID match
    if vault_project_id:
        p = db.query(Project).filter(
            Project.id == vault_project_id,
            Project.workspace_id == current_user.workspace_id,
        ).first()
        if p:
            docs = db.query(Document).filter(Document.project_id == p.id).all()
            target_documents.extend([(p.name, d) for d in docs])

    # 1b. Match by scope name (project name or document filename)
    if not target_documents and vault_scope:
        p = db.query(Project).filter(
            Project.workspace_id == current_user.workspace_id,
            Project.name.ilike(vault_scope),
        ).first()
        if p:
            docs = db.query(Document).filter(Document.project_id == p.id).all()
            target_documents.extend([(p.name, d) for d in docs])
        else:
            # Check partial project name match
            all_projs = db.query(Project).filter(
                Project.workspace_id == current_user.workspace_id
            ).all()
            for cand in all_projs:
                if cand.name.lower() in vault_scope.lower() or vault_scope.lower() in cand.name.lower():
                    docs = db.query(Document).filter(Document.project_id == cand.id).all()
                    target_documents.extend([(cand.name, d) for d in docs])
                    break

        # Check if vault_scope matches document filename directly
        if not target_documents:
            all_user_docs = (
                db.query(Document, Project)
                .join(Project, Document.project_id == Project.id)
                .filter(Project.workspace_id == current_user.workspace_id)
                .all()
            )
            for d, pr in all_user_docs:
                if vault_scope.lower() in d.filename.lower() or d.filename.lower() in vault_scope.lower():
                    target_documents.append((pr.name, d))

    # 1c. If no specific scope, check if user's question refers to contracts/agreements or mentions uploaded docs
    if not target_documents:
        lower_q = clean_query.lower()
        doc_signals = [
            "agreement", "contract", "party a", "party b", "nda", "clause",
            "signatory", "signatories", "parties", "director", "governing law",
            "effective date", "termination", "confidential information",
            "document", "doc", "vdr", "vault", "uploaded", "file", "trek", "pass"
        ]
        all_user_docs = (
            db.query(Document, Project)
            .join(Project, Document.project_id == Project.id)
            .filter(Project.workspace_id == current_user.workspace_id)
            .all()
        )
        has_signal = any(sig in lower_q for sig in doc_signals)
        q_tokens = [w.lower() for w in re.findall(r"[a-zA-Z0-9]+", lower_q) if len(w) > 2]
        for d, pr in all_user_docs:
            d_text = (d.extracted_text or "").lower()
            fname = d.filename.lower()
            matches = sum(1 for tok in q_tokens if tok in fname or tok in d_text)
            if has_signal or matches >= 2 or any(tok in fname for tok in q_tokens):
                target_documents.append((pr.name, d))

    # Deduplicate documents
    seen_doc_ids = set()
    unique_target_documents = []
    for pr_name, doc in target_documents:
        if doc.id not in seen_doc_ids:
            seen_doc_ids.add(doc.id)
            unique_target_documents.append((pr_name, doc))

    # Process and build context chunks from matched Vault documents
    for proj_name, doc in unique_target_documents:
        doc_text = (doc.extracted_text or "").strip()
        if not doc_text:
            continue

        vault_docs_found += 1
        # If doc is moderately sized (<= 30,000 chars / ~6,000 tokens), pass full document for complete accuracy
        if len(doc_text) <= 30000:
            context_chunks.append(f"[Vault Document: {doc.filename} (Scope / Project: {proj_name})]\n{doc_text}")
            cited_sources.append({
                "source_id": f"vault:{doc.id}",
                "title": f"{doc.filename} ({proj_name})",
                "score": 0.99,
            })
        else:
            # For massive documents, include header (parties/relevance), matched clauses, and execution/signatures
            header = doc_text[:4000]
            context_chunks.append(f"[Vault Document: {doc.filename} (Scope: {proj_name}) — Part 1: Parties & Recitals]\n{header}")

            paragraphs = [p.strip() for p in re.split(r"\n\s*\n|\n(?=[0-9]+\.)", doc_text) if len(p.strip()) > 30]
            q_tokens = [w.lower() for w in re.findall(r"\w+", clean_query) if len(w) > 2]
            scored = []
            for p in paragraphs:
                p_lower = p.lower()
                score = sum(1 for tok in q_tokens if tok in p_lower)
                if score > 0:
                    scored.append((score, p))
            scored.sort(key=lambda x: x[0], reverse=True)
            for _, p_snippet in scored[:4]:
                context_chunks.append(f"[Vault Document: {doc.filename} (Scope: {proj_name}) — Relevant Clause]\n{p_snippet}")

            tail = doc_text[-3000:]
            context_chunks.append(f"[Vault Document: {doc.filename} (Scope: {proj_name}) — Signatures & Execution]\n{tail}")
            cited_sources.append({
                "source_id": f"vault:{doc.id}",
                "title": f"{doc.filename} ({proj_name})",
                "score": 0.97,
            })

    # -----------------------------------------------------------------
    # RAG Stage 2: Indian Law Statutory & Precedent Corpus (FTS5)
    # -----------------------------------------------------------------
    # Only query statutory corpus if:
    # 1. No Vault documents are loaded (statutory Q&A mode), OR
    # 2. Vault documents are loaded AND user query explicitly asks about law/acts/sections/enforceability
    should_search_corpus = True
    if vault_docs_found > 0:
        statute_signals = [
            "section", "act", "law", "statute", "legal", "rbi", "ipc", "crpc",
            "cpc", "constitution", "court", "compliance", "penalty", "enforceable",
            "validity", "precedent", "case law", "stamp duty", "registration"
        ]
        if not any(sig in clean_query.lower() for sig in statute_signals):
            should_search_corpus = False

    if should_search_corpus:
        corpus_limit = 2 if context_chunks else 4
        try:
            corpus_hits = corpus_service.search_corpus(db=db, query=clean_query, limit=corpus_limit)
            for hit in corpus_hits:
                context_chunks.append(hit["snippet"])
                cited_sources.append({
                    "source_id": f"corpus:{hit['id']}",
                    "title": f"{hit['category']} — Indian Law Corpus",
                    "score": hit["score"],
                })
        except Exception as e:
            logger.warning(f"Indian law corpus search failed: {e}")

    # -----------------------------------------------------------------
    # RAG Stage 3: Qdrant Vector Search & KnowledgeSources fallback
    # -----------------------------------------------------------------
    if not context_chunks:
        try:
            search_results = vector_service.search_similar(
                query=clean_query,
                top_k=3,
            )
            for hit in search_results:
                payload = hit.get("payload", {})
                source_id = payload.get("source_id", "")
                source = db.query(KnowledgeSource).filter(KnowledgeSource.id == source_id).first()
                if source:
                    context_chunks.append(source.source_text[:500])
                    cited_sources.append({
                        "source_id": source_id,
                        "title": source.title,
                        "score": hit.get("score", 0),
                    })
        except Exception as e:
            logger.warning(f"RAG search failed (continuing without context): {e}")

    # Step log
    step_log = [
        {"done": True, "text": "Received user query"},
    ]
    if vault_docs_found > 0:
        step_log.append({"done": True, "text": f"Loaded {vault_docs_found} document(s) from linked Vault scope: {vault_scope or 'VDR'}"})
    step_log.append({"done": True, "text": f"Grounded context across {len(context_chunks)} source chunk(s)"})
    step_log.append({"done": True, "text": "Generating legal response with LLM"})

    try:
        result = llm_service.answer_legal_query(
            query=clean_query,
            context_chunks=context_chunks,
            chat_history=chat_history,
        )
        ai_content = result["answer"]
        step_log.append({"done": True, "text": "Response generated"})
    except Exception as e:
        logger.error(f"LLM call failed: {e}")
        err_str = str(e).lower()
        if "429" in err_str or "rate_limit" in err_str or "otpm" in err_str:
            ai_content = (
                "⚠️ **Rate Limit Reached (Groq Free Tier)**\n\n"
                "The Groq API free tier has an Output Token Per Minute (OTPM) limit of 1,000 tokens. "
                "Because recent answers were comprehensive, the per-minute quota was temporarily reached.\n\n"
                "**What to do:** Please wait approximately 15–20 seconds and ask again."
            )
        else:
            ai_content = (
                "I apologize, but I'm currently unable to process your request. "
                "Please try again in a moment."
            )
        step_log.append({"done": False, "text": f"LLM error: {str(e)}"})

    # Save assistant message
    ai_msg = ChatMessage(
        thread_id=thread_id,
        role="assistant",
        content=ai_content,
        cited_sources=cited_sources if cited_sources else None,
        step_log=step_log,
    )
    db.add(ai_msg)

    # Auto-title the thread from the first message
    if not thread.title:
        thread.title = body.content[:80]

    # Log usage event
    event = UsageEvent(
        workspace_id=current_user.workspace_id,
        user_id=current_user.id,
        event_type="query_run",
        related_entity_type="chat_thread",
        related_entity_id=thread_id,
    )
    db.add(event)

    db.commit()
    db.refresh(ai_msg)

    return ChatMessageOut.model_validate(ai_msg)
