"""
Chat router — threads and messages with LLM-powered responses.
"""
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import ChatMessage, ChatThread, KnowledgeSource, User, UsageEvent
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

    # RAG: 1) Search Indian Law corpus (FTS5) — primary knowledge source (47,789 records)
    context_chunks = []
    cited_sources = []
    try:
        corpus_hits = corpus_service.search_corpus(db=db, query=body.content, limit=4)
        for hit in corpus_hits:
            context_chunks.append(hit["snippet"])
            cited_sources.append({
                "source_id": f"corpus:{hit['id']}",
                "title": f"{hit['category']} — Indian Law Corpus",
                "score": hit["score"],
            })
    except Exception as e:
        logger.warning(f"Indian law corpus search failed: {e}")

    # RAG: 2) Qdrant vector search (when configured)
    if not context_chunks:
        try:
            search_results = vector_service.search_similar(
                query=body.content,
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

    # RAG: 3) Manual keyword search on user-uploaded KnowledgeSources
    if not context_chunks:
        query_words = [w.lower() for w in body.content.split() if len(w) > 2]
        sources = db.query(KnowledgeSource).all()
        for s in sources:
            text_lower = (s.title + " " + (s.source_text or "")).lower()
            if any(w in text_lower for w in query_words):
                context_chunks.append((s.source_text or "")[:500])
                cited_sources.append({
                    "source_id": s.id,
                    "title": s.title,
                    "score": 0.85,
                })
                if len(context_chunks) >= 3:
                    break

    # Generate AI response
    step_log = [
        {"done": True, "text": "Received user query"},
        {"done": True, "text": f"Searched knowledge base ({len(context_chunks)} sources found)"},
        {"done": True, "text": "Generating response with LLM"},
    ]

    try:
        result = llm_service.answer_legal_query(
            query=body.content,
            context_chunks=context_chunks,
            chat_history=chat_history,
        )
        ai_content = result["answer"]
        step_log.append({"done": True, "text": "Response generated"})
    except Exception as e:
        logger.error(f"LLM call failed: {e}")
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
