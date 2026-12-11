"""
Chat router — threads and messages with LLM-powered responses.
MongoDB-backed (replaces SQLAlchemy).
"""
import logging
import re

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pymongo.database import Database

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import (
    CHAT_MESSAGES, CHAT_THREADS, DOCUMENTS, KNOWLEDGE_SOURCES,
    PROJECTS, USAGE_EVENTS,
    new_chat_message, new_chat_thread, new_usage_event, to_schema,
)
from app.schemas.schemas import (
    ChatMessageCreate,
    ChatMessageOut,
    ChatThreadCreate,
    ChatThreadDetail,
    ChatThreadOut,
    PdfExportRequest,
)
from app.services import corpus_service, llm_service, pdf_service, vector_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/threads", response_model=list[ChatThreadOut])
def list_threads(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all chat threads for the current user."""
    threads = list(
        db[CHAT_THREADS].find({"user_id": current_user["id"]}).sort("created_at", -1)
    )
    return [ChatThreadOut(**to_schema(t)) for t in threads]


@router.post("/threads", response_model=ChatThreadOut, status_code=201)
def create_thread(
    body: ChatThreadCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Create a new chat thread."""
    thread = new_chat_thread(
        user_id=current_user["id"],
        title=body.title,
        module=body.module,
    )
    db[CHAT_THREADS].insert_one(thread)
    return ChatThreadOut(**to_schema(thread))


@router.get("/threads/{thread_id}", response_model=ChatThreadDetail)
def get_thread(
    thread_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Get a chat thread with all its messages."""
    thread = db[CHAT_THREADS].find_one({
        "_id": thread_id,
        "user_id": current_user["id"],
    })
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")

    messages = list(
        db[CHAT_MESSAGES].find({"thread_id": thread_id}).sort("created_at", 1)
    )

    return ChatThreadDetail(
        thread=ChatThreadOut(**to_schema(thread)),
        messages=[ChatMessageOut(**to_schema(m)) for m in messages],
    )


@router.delete("/threads/{thread_id}", status_code=204)
def delete_thread(
    thread_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Delete a chat thread and all its messages."""
    thread = db[CHAT_THREADS].find_one({
        "_id": thread_id,
        "user_id": current_user["id"],
    })
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")

    db[CHAT_MESSAGES].delete_many({"thread_id": thread_id})
    db[CHAT_THREADS].delete_one({"_id": thread_id})


@router.post("/threads/{thread_id}/messages", response_model=ChatMessageOut)
def send_message(
    thread_id: str,
    body: ChatMessageCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """
    Send a user message and get an AI response. Uses RAG when knowledge
    sources are available.
    """
    # Verify thread
    thread = db[CHAT_THREADS].find_one({
        "_id": thread_id,
        "user_id": current_user["id"],
    })
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")

    # Save user message immediately
    user_msg = new_chat_message(
        thread_id=thread_id,
        role="user",
        content=body.content,
    )
    db[CHAT_MESSAGES].insert_one(user_msg)

    # Auto-title the thread if not titled yet
    if not thread.get("title"):
        db[CHAT_THREADS].update_one(
            {"_id": thread_id},
            {"$set": {"title": body.content[:80]}},
        )
        thread["title"] = body.content[:80]

    # Get chat history for context
    history = list(
        db[CHAT_MESSAGES].find({"thread_id": thread_id}).sort("created_at", 1)
    )
    chat_history = [
        {"role": msg["role"], "content": msg["content"]}
        for msg in history
    ]

    # Extract clean query and linked vault scope
    raw_query = body.content
    clean_query = raw_query
    vault_scope = getattr(body, "vault_scope_name", None)
    vault_project_id = getattr(body, "vault_project_id", None)

    if raw_query.startswith("[Scope / Matter:"):
        match = re.match(r"^\[Scope / Matter:\s*([^\]]+)\]\s*\n\n([\s\S]*)$", raw_query)
        if match:
            if not vault_scope:
                vault_scope = match.group(1).strip()
            clean_query = match.group(2).strip()

    # Multi-turn memory: check thread history for previously set scope
    if not vault_scope:
        for msg in reversed(history):
            m_scope = re.search(r"\[Scope / Matter:\s*([^\]]+)\]", msg.get("content", ""))
            if m_scope:
                vault_scope = m_scope.group(1).strip()
                break

    context_chunks = []
    cited_sources = []
    vault_docs_found = 0

    # ----------------------------------------------------------------
    # RAG Stage 1: Search Vault Documents (Virtual Data Room)
    # ----------------------------------------------------------------
    target_documents = []  # List of tuples: (project_name, doc_dict)

    ws_id = current_user["workspace_id"]

    # 1a. Explicit project ID match
    if vault_project_id:
        p = db[PROJECTS].find_one({"_id": vault_project_id, "workspace_id": ws_id})
        if p:
            docs = list(db[DOCUMENTS].find({"project_id": p["_id"]}))
            target_documents.extend([(p["name"], d) for d in docs])

    # 1b. Match by scope name (project name or document filename)
    if not target_documents and vault_scope:
        p = db[PROJECTS].find_one({
            "workspace_id": ws_id,
            "name": {"$regex": f"^{re.escape(vault_scope)}$", "$options": "i"},
        })
        if p:
            docs = list(db[DOCUMENTS].find({"project_id": p["_id"]}))
            target_documents.extend([(p["name"], d) for d in docs])
        else:
            all_projs = list(db[PROJECTS].find({"workspace_id": ws_id}))
            for cand in all_projs:
                if cand["name"].lower() in vault_scope.lower() or vault_scope.lower() in cand["name"].lower():
                    docs = list(db[DOCUMENTS].find({"project_id": cand["_id"]}))
                    target_documents.extend([(cand["name"], d) for d in docs])
                    break

        if not target_documents:
            all_user_docs = list(db[DOCUMENTS].find({
                "project_id": {"$in": [
                    p["_id"] for p in db[PROJECTS].find({"workspace_id": ws_id}, {"_id": 1})
                ]}
            }))
            for d in all_user_docs:
                pr = db[PROJECTS].find_one({"_id": d["project_id"]})
                if vault_scope.lower() in d["filename"].lower() or d["filename"].lower() in vault_scope.lower():
                    target_documents.append((pr["name"] if pr else "", d))

    # 1c. Signal-based fallback — check if query refers to contracts/agreements
    if not target_documents:
        lower_q = clean_query.lower()
        doc_signals = [
            "agreement", "contract", "party a", "party b", "nda", "clause",
            "signatory", "signatories", "parties", "director", "governing law",
            "effective date", "termination", "confidential information",
            "document", "doc", "vdr", "vault", "uploaded", "file",
        ]
        proj_ids = [p["_id"] for p in db[PROJECTS].find({"workspace_id": ws_id}, {"_id": 1})]
        all_user_docs = list(db[DOCUMENTS].find({"project_id": {"$in": proj_ids}}))
        has_signal = any(sig in lower_q for sig in doc_signals)
        q_tokens = [w.lower() for w in re.findall(r"[a-zA-Z0-9]+", lower_q) if len(w) > 2]
        for d in all_user_docs:
            pr = db[PROJECTS].find_one({"_id": d["project_id"]})
            d_text = (d.get("extracted_text") or "").lower()
            fname = d["filename"].lower()
            matches = sum(1 for tok in q_tokens if tok in fname or tok in d_text)
            if has_signal or matches >= 2 or any(tok in fname for tok in q_tokens):
                target_documents.append((pr["name"] if pr else "", d))

    # Deduplicate
    seen_doc_ids = set()
    unique_target_documents = []
    for pr_name, doc in target_documents:
        if doc["_id"] not in seen_doc_ids:
            seen_doc_ids.add(doc["_id"])
            unique_target_documents.append((pr_name, doc))

    for proj_name, doc in unique_target_documents:
        doc_text = (doc.get("extracted_text") or "").strip()
        if not doc_text:
            continue

        vault_docs_found += 1
        if len(doc_text) <= 30000:
            context_chunks.append(f"[Vault Document: {doc['filename']} (Scope / Project: {proj_name})]\n{doc_text}")
            cited_sources.append({
                "source_id": f"vault:{doc['_id']}",
                "title": f"{doc['filename']} ({proj_name})",
                "score": 0.99,
            })
        else:
            header = doc_text[:4000]
            context_chunks.append(f"[Vault Document: {doc['filename']} (Scope: {proj_name}) — Part 1: Parties & Recitals]\n{header}")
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
                context_chunks.append(f"[Vault Document: {doc['filename']} (Scope: {proj_name}) — Relevant Clause]\n{p_snippet}")
            tail = doc_text[-3000:]
            context_chunks.append(f"[Vault Document: {doc['filename']} (Scope: {proj_name}) — Signatures & Execution]\n{tail}")
            cited_sources.append({
                "source_id": f"vault:{doc['_id']}",
                "title": f"{doc['filename']} ({proj_name})",
                "score": 0.97,
            })

    # ----------------------------------------------------------------
    # RAG Stage 2: Indian Law Statutory & Precedent Corpus
    # ----------------------------------------------------------------
    is_off_topic = llm_service.is_coding_or_non_legal_query(clean_query)
    should_search_corpus = not is_off_topic
    if should_search_corpus and vault_docs_found > 0:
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

    # ----------------------------------------------------------------
    # RAG Stage 3: Qdrant Vector Search & KnowledgeSources fallback
    # ----------------------------------------------------------------
    if not context_chunks and not is_off_topic:
        try:
            search_results = vector_service.search_similar(query=clean_query, top_k=3)
            for hit in search_results:
                payload = hit.get("payload", {})
                source_id = payload.get("source_id", "")
                source = db[KNOWLEDGE_SOURCES].find_one({"_id": source_id})
                if source:
                    context_chunks.append(source["source_text"][:500])
                    cited_sources.append({
                        "source_id": source_id,
                        "title": source["title"],
                        "score": hit.get("score", 0),
                    })
        except Exception as e:
            logger.warning(f"RAG search failed (continuing without context): {e}")

    step_log = [{"done": True, "text": "Received user query"}]
    if vault_docs_found > 0:
        step_log.append({"done": True, "text": f"Loaded {vault_docs_found} document(s) from linked Vault scope: {vault_scope or 'VDR'}"})
    step_log.append({"done": True, "text": f"Grounded context across {len(context_chunks)} source chunk(s)"})
    step_log.append({"done": True, "text": "Generating legal response with LLM"})

    req_lang = "hi" if getattr(body, "language", "en") == "hi" else "en"
    explicit_pdf = getattr(body, "output_format", "text") == "pdf"
    natural_pdf = bool(
        re.search(
            r"\b(?:in|as|generate|provide|export|download|give|prepare|draft)\b.*\bpdf\b|पीडीएफ",
            clean_query,
            re.IGNORECASE,
        )
    )
    req_format = "pdf" if (explicit_pdf or natural_pdf) else "text"

    try:
        result = llm_service.answer_legal_query(
            query=clean_query,
            context_chunks=context_chunks,
            chat_history=chat_history,
            language=req_lang,
            output_format=req_format,
        )
        ai_content = result["answer"]
        if result.get("sources_used", 0) == 0 and is_off_topic:
            cited_sources = []
        step_log.append({"done": True, "text": "Response generated"})
        if req_format == "pdf":
            step_log.append({"done": True, "text": "Formatted legal document for PDF download"})
    except Exception as e:
        logger.error(f"LLM call failed: {e}")
        err_str = str(e).lower()
        if "429" in err_str or "rate_limit" in err_str or "otpm" in err_str:
            ai_content = (
                "⚠️ **दर सीमा समाप्त (Groq Free Tier)**\n\n"
                "Groq API फ्री टियर की प्रति मिनट टोकन सीमा अस्थायी रूप से पूरी हो गई है।\n\n"
                "**क्या करें:** कृपया लगभग 15–20 सेकंड प्रतीक्षा करें और पुनः पूछें।"
                if req_lang == "hi"
                else "⚠️ **Rate Limit Reached (Groq Free Tier)**\n\n"
                "The Groq API free tier has an Output Token Per Minute (OTPM) limit of 1,000 tokens. "
                "Because recent answers were comprehensive, the per-minute quota was temporarily reached.\n\n"
                "**What to do:** Please wait approximately 15–20 seconds and ask again."
            )
        else:
            ai_content = (
                "क्षमा करें, मैं अभी आपका अनुरोध संसाधित करने में असमर्थ हूँ। कृपया कुछ क्षण बाद पुनः प्रयास करें।"
                if req_lang == "hi"
                else "I apologize, but I'm currently unable to process your request. "
                "Please try again in a moment."
            )
        step_log.append({"done": False, "text": f"LLM error: {str(e)}"})

    # Save assistant message
    pdf_title = (
        pdf_service.infer_document_title(ai_content, fallback=clean_query[:80])
        if req_format == "pdf"
        else None
    )
    ai_msg = new_chat_message(
        thread_id=thread_id,
        role="assistant",
        content=ai_content,
        cited_sources=cited_sources if cited_sources else None,
        step_log=step_log,
        output_format=req_format,
        pdf_title=pdf_title,
        language=req_lang,
    )
    db[CHAT_MESSAGES].insert_one(ai_msg)

    # Log usage event
    event = new_usage_event(
        workspace_id=current_user["workspace_id"],
        user_id=current_user["id"],
        event_type="query_run",
        related_entity_type="chat_thread",
        related_entity_id=thread_id,
    )
    db[USAGE_EVENTS].insert_one(event)

    return ChatMessageOut(**to_schema(ai_msg))


@router.post("/transcribe")
async def transcribe_speech(
    file: UploadFile = File(...),
    language: str = Form("en"),
    current_user: dict = Depends(get_current_user),
):
    """Transcribe uploaded audio into text (English or Hindi) using Groq Whisper."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio recording")
    try:
        text = llm_service.transcribe_audio(
            audio_bytes=audio_bytes,
            filename=file.filename or "recording.webm",
            content_type=file.content_type or "audio/webm",
            language=language,
        )
        return {"text": text}
    except Exception as e:
        logger.error(f"Audio transcription failed: {e}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")


@router.get("/messages/{message_id}/pdf")
def download_message_pdf(
    message_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Render and download any assistant message as a formatted legal PDF."""
    msg = db[CHAT_MESSAGES].find_one({"_id": message_id})
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")

    thread = db[CHAT_THREADS].find_one({
        "_id": msg["thread_id"],
        "user_id": current_user["id"],
    })
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")

    try:
        pdf_bytes, filename = pdf_service.render_legal_pdf(
            content=msg.get("content", ""),
            title=msg.get("pdf_title") or thread.get("title"),
            language=msg.get("language") or "en",
            generated_at=msg.get("created_at"),
        )
    except Exception as e:
        logger.error(f"PDF rendering failed for message {message_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/export-pdf")
def export_custom_pdf(
    body: PdfExportRequest,
    current_user: dict = Depends(get_current_user),
):
    """Render arbitrary legal text into a downloadable PDF document."""
    if not body.content or not body.content.strip():
        raise HTTPException(status_code=400, detail="Document content is empty")
    try:
        pdf_bytes, filename = pdf_service.render_legal_pdf(
            content=body.content,
            title=body.title,
            language=body.language or "en",
        )
    except Exception as e:
        logger.error(f"Custom PDF export failed: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
