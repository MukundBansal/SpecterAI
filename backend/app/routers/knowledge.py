"""
Knowledge router — manage knowledge sources and perform RAG queries.
"""
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import KnowledgeSource, User
from app.schemas.schemas import (
    KnowledgeQueryRequest,
    KnowledgeQueryResponse,
    KnowledgeQueryResult,
    KnowledgeSourceCreate,
    KnowledgeSourceOut,
)
from app.services import corpus_service, llm_service, vector_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/corpus/stats")
def get_corpus_statistics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get metadata and statistics about the integrated Indian Law corpus."""
    return corpus_service.get_corpus_stats(db)


@router.get("/sources", response_model=list[KnowledgeSourceOut])
def list_sources(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all knowledge sources."""
    sources = db.query(KnowledgeSource).order_by(KnowledgeSource.created_at.desc()).all()
    return [KnowledgeSourceOut.model_validate(s) for s in sources]


@router.post("/sources", response_model=KnowledgeSourceOut, status_code=201)
def create_source(
    body: KnowledgeSourceCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a new knowledge source and embed it in the vector store."""
    source = KnowledgeSource(
        title=body.title,
        jurisdiction=body.jurisdiction,
        source_text=body.source_text,
    )
    db.add(source)
    db.flush()

    # Embed in Qdrant
    try:
        point_id = vector_service.upsert_document(
            text=body.source_text[:2000],
            metadata={
                "source_id": source.id,
                "title": body.title,
                "jurisdiction": body.jurisdiction,
            },
        )
        source.qdrant_point_id = point_id
    except Exception as e:
        logger.error(f"Failed to embed knowledge source: {e}")

    db.commit()
    db.refresh(source)
    return KnowledgeSourceOut.model_validate(source)


@router.get("/sources/{source_id}", response_model=KnowledgeSourceOut)
def get_source(
    source_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a specific knowledge source."""
    source = db.query(KnowledgeSource).filter(KnowledgeSource.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Knowledge source not found")
    return KnowledgeSourceOut.model_validate(source)


@router.delete("/sources/{source_id}", status_code=204)
def delete_source(
    source_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a knowledge source."""
    source = db.query(KnowledgeSource).filter(KnowledgeSource.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Knowledge source not found")

    if source.qdrant_point_id:
        try:
            vector_service.delete_point(source.qdrant_point_id)
        except Exception:
            pass

    db.delete(source)
    db.commit()


@router.post("/query", response_model=KnowledgeQueryResponse)
def query_knowledge(
    body: KnowledgeQueryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    RAG query — search Indian Law corpus (FTS5) + vector store, retrieve
    relevant chunks, then answer using the LLM with cited sources.
    """
    results = []
    context_chunks = []

    # 1) Search Indian Law FTS corpus (primary — 47,789 Q&A & case pairs)
    try:
        corpus_hits = corpus_service.search_corpus(db=db, query=body.query, limit=body.top_k)
        for hit in corpus_hits:
            context_chunks.append(hit["snippet"])
            results.append(
                KnowledgeQueryResult(
                    source_id=f"corpus:{hit['id']}",
                    title=f"{hit['category']} — Indian Law Corpus",
                    jurisdiction="India",
                    snippet=hit["snippet"],
                    score=hit["score"],
                )
            )
    except Exception as e:
        logger.error(f"Indian law corpus search failed: {e}")

    # 2) Qdrant vector search (when configured)
    if not results:
        try:
            search_results = vector_service.search_similar(
                query=body.query,
                top_k=body.top_k,
            )
            for hit in search_results:
                payload = hit.get("payload", {})
                source_id = payload.get("source_id", "")

                source = db.query(KnowledgeSource).filter(KnowledgeSource.id == source_id).first()
                snippet = source.source_text[:500] if source else payload.get("title", "")

                context_chunks.append(snippet)
                results.append(
                    KnowledgeQueryResult(
                        source_id=source_id,
                        title=payload.get("title", "Unknown"),
                        jurisdiction=payload.get("jurisdiction", "India"),
                        snippet=snippet,
                        score=hit.get("score", 0.0),
                    )
                )
        except Exception as e:
            logger.error(f"Vector search failed: {e}")

    # 3) Keyword search on user-uploaded KnowledgeSources
    if not results:
        query_words = [w.lower() for w in body.query.split() if len(w) > 2]
        sources = db.query(KnowledgeSource).all()
        scored_sources = []
        for s in sources:
            text_lower = (s.title + " " + (s.source_text or "")).lower()
            matches = sum(1 for w in query_words if w in text_lower)
            if matches > 0 or not query_words:
                score = round(min(0.5 + (matches / max(len(query_words), 1)) * 0.45, 0.98), 2)
                scored_sources.append((s, score))
        scored_sources.sort(key=lambda x: x[1], reverse=True)
        for s, score in scored_sources[: body.top_k]:
            results.append(
                KnowledgeQueryResult(
                    source_id=s.id,
                    title=s.title,
                    jurisdiction=s.jurisdiction,
                    snippet=(s.source_text or "")[:500],
                    score=score,
                )
            )

    return KnowledgeQueryResponse(
        query=body.query,
        results=results,
    )
