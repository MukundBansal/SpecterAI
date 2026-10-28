"""
LLM service — wraps Groq API for chat completions.
Falls back to simple template-based responses when Groq is unavailable.
"""
import json
import logging
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

_client = None


def _get_client():
    global _client
    if _client is None:
        if not settings.has_groq:
            return None
        from groq import Groq
        _client = Groq(api_key=settings.groq_api_key)
    return _client


def chat_completion(
    messages: list[dict],
    model: Optional[str] = None,
    temperature: float = 0.3,
    max_tokens: int = 4096,
) -> str:
    """Send a chat completion request to Groq and return the assistant's text."""
    client = _get_client()
    if client is None:
        # Fallback: extract the last user message and return a mock response
        last_user = ""
        for msg in reversed(messages):
            if msg.get("role") == "user":
                last_user = msg.get("content", "")
                break
        return (
            f"[SpecterAI Mock Response — Groq API key not configured]\n\n"
            f"Your query was received. To get real AI-powered responses, "
            f"set GROQ_API_KEY in your .env file.\n\n"
            f"Query preview: {last_user[:200]}..."
        )

    resp = client.chat.completions.create(
        model=model or settings.groq_model,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    return resp.choices[0].message.content


def classify_document_type(text: str) -> str:
    """Classify the type of a legal document from its extracted text."""
    client = _get_client()
    if client is None:
        # Simple heuristic classification
        lower = text.lower()
        if any(w in lower for w in ["agreement", "contract", "party", "parties"]):
            return "Contracts"
        elif any(w in lower for w in ["employment", "employee", "salary", "hire"]):
            return "Employment"
        elif any(w in lower for w in ["financial", "revenue", "balance sheet", "profit"]):
            return "Financial Statement"
        elif any(w in lower for w in ["compliance", "regulation", "statutory"]):
            return "Compliance"
        elif any(w in lower for w in ["litigation", "plaintiff", "defendant", "court"]):
            return "Litigation"
        elif any(w in lower for w in ["patent", "trademark", "copyright", "intellectual"]):
            return "IP"
        elif any(w in lower for w in ["tax", "gst", "income tax", "deduction"]):
            return "Tax"
        return "Other"

    snippet = text[:3000]
    prompt = (
        "You are a legal document classifier. Based on the following document text, "
        "classify it into one of these categories: "
        "Financial Statement, Corporate Governance, Employment, Contracts, Regulatory, "
        "Litigation, IP, Tax, Compliance, Other. "
        "Respond with ONLY the category name, nothing else.\n\n"
        f"Document text:\n{snippet}"
    )
    result = chat_completion(
        messages=[{"role": "user", "content": prompt}],
        temperature=0.1,
        max_tokens=50,
    )
    return result.strip()


def answer_legal_query(
    query: str,
    context_chunks: list[str],
    chat_history: Optional[list[dict]] = None,
) -> dict:
    """
    RAG-powered legal Q&A. Takes the user query, relevant context chunks
    from the vector store, and optional chat history. Returns the answer
    with cited sources.
    """
    context_text = "\n\n---\n\n".join(
        [f"[Source {i+1}]: {chunk}" for i, chunk in enumerate(context_chunks)]
    )

    system_prompt = (
        "You are SpecterAI, an AI-powered legal intelligence and document analysis assistant "
        "specializing in contract analysis, due diligence, and Indian regulatory frameworks. "
        "You provide accurate, well-cited legal answers based directly on the provided context.\n\n"
        "Guidelines:\n"
        "1. When the context contains uploaded documents, agreements, or contracts, extract specific details "
        "(such as parties, representatives, designations, clauses, dates, obligations, terms) directly from the text.\n"
        "2. When answering, cite your sources using [Source N] notation.\n"
        "3. If the user asks about an agreement or document and the information is present in the context, "
        "answer factually, clearly, and directly.\n"
        "4. If statutory corpus context is provided, integrate applicable Indian legal provisions.\n"
        "5. Never fabricate terms, signatories, or statutory citations."
    )

    messages = [{"role": "system", "content": system_prompt}]

    if chat_history:
        messages.extend(chat_history[-10:])  # keep last 10 messages for context

    user_content = f"Context from knowledge base:\n{context_text}\n\nUser question: {query}"
    messages.append({"role": "user", "content": user_content})

    answer = chat_completion(messages=messages, temperature=0.3)

    return {
        "answer": answer,
        "sources_used": len(context_chunks),
    }


def run_playbook_rule(document_text: str, rule_text: str, verdict_logic: str) -> dict:
    """
    Evaluate a single playbook rule against a document.
    Returns verdict and explanation.
    """
    snippet = document_text[:4000]
    prompt = (
        f"You are reviewing a legal document against the following rule:\n\n"
        f"RULE: {rule_text}\n\n"
        f"VERDICT LOGIC: {verdict_logic}\n\n"
        f"DOCUMENT TEXT:\n{snippet}\n\n"
        f"Evaluate the document against this rule. Respond in JSON format:\n"
        f'{{"verdict": "acceptable|needs_review|not_acceptable", "explanation": "..."}}'
    )
    result = chat_completion(
        messages=[{"role": "user", "content": prompt}],
        temperature=0.1,
        max_tokens=500,
    )
    try:
        # Try to parse JSON from the response
        # Handle cases where the model wraps in markdown code blocks
        cleaned = result.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[1].rsplit("```", 1)[0].strip()
        return json.loads(cleaned)
    except (json.JSONDecodeError, IndexError):
        return {"verdict": "needs_review", "explanation": result}


def extract_cell_value(document_text: str, extraction_query: str) -> str:
    """Extract a specific value from a document based on the extraction query."""
    snippet = document_text[:4000]
    prompt = (
        f"Extract the following information from the document:\n\n"
        f"QUERY: {extraction_query}\n\n"
        f"DOCUMENT TEXT:\n{snippet}\n\n"
        f"Respond with ONLY the extracted value. If not found, respond with 'N/A'."
    )
    result = chat_completion(
        messages=[{"role": "user", "content": prompt}],
        temperature=0.1,
        max_tokens=200,
    )
    return result.strip()
