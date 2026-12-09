"""
LLM service — wraps Groq API for chat completions.
Falls back to simple template-based responses when Groq is unavailable.
"""
import json
import logging
import re
import time
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

_client = None

FALLBACK_MODELS = [
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
]


def is_coding_or_non_legal_query(query: str) -> bool:
    """
    Detect software coding or non-legal prompts to maintain SpecterAI's strict
    identity as an Indian Legal Intelligence & Regulatory platform.
    Carefully distinguishes software code from Indian legal codes (IPC, CrPC, CPC, IBC, etc.).
    """
    q_lower = query.lower().strip()

    # Allow queries mentioning legal codes or acts
    legal_exceptions = [
        "penal code", "criminal procedure code", "civil procedure code",
        "insolvency and bankruptcy code", "tax code", "uniform civil code",
        "labour code", "code of criminal", "code of civil", "ipc", "crpc",
        "cpc", "ibc", "bns", "bnss", "bsa", "act", "section", "article"
    ]
    if any(exc in q_lower for exc in legal_exceptions):
        # Even if "code" is present, if it's clearly a legal statute, do not block
        # Unless it specifically asks for software code alongside it
        if not any(sw in q_lower for sw in ["python", "javascript", "leetcode", "react", "html", "css", "c++", "java class"]):
            return False

    coding_patterns = [
        r"\bcode for\b", r"\bwrite (?:a )?code\b", r"\bwrite (?:a )?program\b",
        r"\bwrite (?:a )?script\b", r"\blinked\s*list\b", r"\bbinary\s*tree\b",
        r"\bleetcode\b", r"\bpython\b", r"\bjavascript\b", r"\breact component\b",
        r"\bc\+\+\b", r"\bjava class\b", r"\bsql query to\b", r"\bhtml\b", r"\bcss\b",
        r"\bfunction that\b", r"\balgorithm\b", r"\bsort (?:an? )?array\b"
    ]
    for pat in coding_patterns:
        if re.search(pat, q_lower):
            return True

    non_legal_patterns = [
        r"\bhow to cook\b", r"\brecipe for\b", r"\bwrite a poem\b",
        r"\bwrite a song\b", r"\bplay a game\b"
    ]
    for pat in non_legal_patterns:
        if re.search(pat, q_lower):
            return True

    return False


def sanitize_legal_response(text: str) -> str:
    """
    Cleans up any awkward markdown artifacts or broken tokens from LLM output:
    - Strips raw markdown hashtags (###, ##, #) from headers
    - Fixes malformed combined tokens (+*, *+, etc.)
    - Removes dangling asterisks (e.g. 'Word:*' -> 'Word:')
    - Normalizes bullets and formatting so the response looks like an executive legal memo.
    - Strips empty or trailing unfinished bullets so responses finish cleanly.
    """
    if not text:
        return ""

    # Remove markdown header hashes at start of lines (e.g. "### 3. Title" -> "3. Title")
    text = re.sub(r"^[ \t]*#{1,6}[ \t]*", "", text, flags=re.MULTILINE)

    # Fix broken tokens from smaller models like "+*", "*+", "* +", "+ *" into clean bold "**"
    text = re.sub(r"(?:\*[\s\t]*\+|\+[\s\t]*\*|\+[\s\t]*\+)", "**", text)

    # Clean dangling single asterisks attached to colons like "Legacy:*" or "FIR:*" -> "Legacy:" / "FIR:"
    text = re.sub(r":\*(?!\*)", ":", text)

    # Normalize bullet lines with bold text (e.g. '* **Section 441**' or '- **Legacy**' -> '• **Section 441**')
    text = re.sub(r"^[ \t]*[\*\-\+][ \t]+(\*\*)", r"• \1", text, flags=re.MULTILINE)

    # Normalize standard bullet markers with clean executive bullet '• '
    text = re.sub(r"^[ \t]*[•\*\-\+][ \t]+", "• ", text, flags=re.MULTILINE)

    # Remove empty bullet lines containing only a bullet marker
    text = re.sub(r"^[ \t]*[•\*\-\+][ \t]*$", "", text, flags=re.MULTILINE)

    # Clean up trailing raw hashtags
    text = re.sub(r"[ \t]+#{1,6}[ \t]*$", "", text, flags=re.MULTILINE)

    # Strip any dangling empty bullet markers at the very end of the response
    text = re.sub(r"\n\s*[•\*\-\+]\s*$", "", text)

    return text.strip()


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
    max_tokens: int = 2200,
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

    primary_model = model or settings.groq_model
    # Candidate list starting with primary model then fallbacks (deduped)
    candidates = [primary_model] + [m for m in FALLBACK_MODELS if m != primary_model]

    last_error = None
    for target_model in candidates:
        try:
            resp = client.chat.completions.create(
                model=target_model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            return resp.choices[0].message.content
        except Exception as e:
            err_msg = str(e).lower()
            last_error = e
            if "429" in err_msg or "rate_limit" in err_msg or "otpm" in err_msg:
                logger.warning(
                    f"Model {target_model} rate limited: {e}. Trying fallback model..."
                )
                continue
            # Non-rate-limit error (e.g. invalid request format): re-raise immediately
            raise e

    # If all models hit rate limit, wait 2 seconds and retry once with reduced max_tokens
    if last_error:
        reduced_tokens = min(max_tokens, 1200)
        logger.info(f"Retrying with reduced tokens ({reduced_tokens}) after short pause...")
        time.sleep(2)
        for target_model in candidates:
            try:
                resp = client.chat.completions.create(
                    model=target_model,
                    messages=messages,
                    temperature=temperature,
                    max_tokens=reduced_tokens,
                )
                return resp.choices[0].message.content
            except Exception:
                continue

    raise last_error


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
    language: str = "en",
    output_format: str = "text",
) -> dict:
    """
    RAG-powered legal Q&A fine-tuned for high-grade legal intelligence and corporate advisory.
    Strictly declines non-legal/coding queries and returns polished, authoritative legal advice
    without AI artifacts or raw hashtags.
    """
    lang = "hi" if language == "hi" else "en"

    # Scope Check: strictly refuse software coding and general non-legal prompts
    if is_coding_or_non_legal_query(query):
        if lang == "hi":
            refusal = (
                "मैं SpecterAI हूँ — एक AI विधिक बुद्धिमत्ता एवं नियामक अनुसंधान प्लेटफ़ॉर्म जो केवल "
                "भारतीय कॉर्पोरेट विधि, अनुबंध समीक्षा, नियामक अनुपालन और विधिक रणनीति के लिए समर्पित है।\n\n"
                "मैं कंप्यूटर प्रोग्रामिंग कोड, सॉफ़्टवेयर स्क्रिप्ट या गैर-विधिक तकनीकी समाधान प्रदान नहीं करता।\n\n"
                "कृपया बताएं कि मैं भारतीय अधिनियमों, अनुबंध समीक्षा, अनुपालन फाइलिंग (MCA, SEBI, RBI, GST) "
                "या विधिक बचाव प्रक्रिया में आपकी कैसे सहायता कर सकता हूँ।"
            )
        else:
            refusal = (
                "I am SpecterAI, an AI Legal Intelligence Counsel and Regulatory Research platform "
                "dedicated strictly to Indian corporate law, contract due diligence, regulatory compliance, "
                "and legal dispute strategy.\n\n"
                "I do not write computer programming code, software scripts, or provide non-legal technical solutions.\n\n"
                "Please let me know how I can assist you with Indian statutory frameworks, contract review, "
                "compliance filings (MCA, SEBI, RBI, GST), or procedural legal defense."
            )
        return {
            "answer": refusal,
            "sources_used": 0,
        }

    system_prompt = (
        "You are SpecterAI, an elite Senior Legal Counsel and Corporate Advisory Advocate in India. "
        "You advise Indian founders, enterprises, and counsel on Indian law, corporate compliance, "
        "contract intelligence, and dispute defense.\n\n"
        "STRICT MANDATE & DOMAIN BOUNDARIES:\n"
        "- You are strictly an Advocate / Legal Counsel. NEVER provide software programming code, scripts, or non-legal tech advice.\n"
        "- If asked about non-legal topics or software programming, decline authoritatively and redirect to legal counsel.\n\n"
        "LEGAL REASONING & ACCURACY:\n"
        "- Deliver comprehensive, strategic, and meticulous legal analysis grounded in Indian statutes and precedents.\n"
        "- Note the transition between legacy and modern criminal laws (effective July 1, 2024):\n"
        "  • Indian Penal Code (IPC) ↔ Bharatiya Nyaya Sanhita (BNS)\n"
        "  • Code of Criminal Procedure (CrPC) ↔ Bharatiya Nagarik Suraksha Sanhita (BNSS)\n"
        "  • Indian Evidence Act (IEA) ↔ Bharatiya Sakshya Adhiniyam (BSA)\n"
        "- Clearly provide strategic procedural remedies: Quashing of FIR (Sec 482 CrPC / Sec 528 BNSS), "
        "Anticipatory/Regular Bail (Sec 438/439 CrPC / Sec 482/483 BNSS), False Complaints recourse (Sec 182/211 IPC), "
        "Civil Defamation, and Electronic Evidence certification (Sec 65B IEA / Sec 63 BSA).\n\n"
        "EXECUTIVE PRESENTATION & FORMATTING STANDARDS:\n"
        "- NEVER output raw hashtags like '###', '##', or '#' in headings.\n"
        "- NEVER output broken markdown tokens like '+*', '*+', or messy bullet characters.\n"
        "- NEVER output dangling asterisks like 'Word:*' or unclosed formatting markers.\n"
        "- Write clean numbered section titles (e.g. '1. Executive Summary', '2. Statutory Provisions').\n"
        "- For list labels, use standard bold text like '**Legacy:** Section 441 IPC' or '**New Code:** Section 313 BNS'.\n"
        "- Structure your advice cleanly using numbered sections or clear executive headers:\n"
        "  1. Executive Summary & Legal Assessment\n"
        "  2. Applicable Statutory Framework & Key Provisions\n"
        "  3. Strategic Defense & Procedural Remedies\n"
        "  4. Evidentiary Preservation & Immediate Action Plan\n"
        "  5. Strategic Counsel & Next Steps\n"
        "- Use clean bullet points (•) for itemized lists.\n"
        "- If context documents are provided from the Vault or corpus, cite them using [Source N].\n"
        "- COMPLETION & INTEGRITY: Complete your entire analysis thoroughly. Do NOT stop abruptly or leave unfinished sentences or blank bullets. Complete all 5 sections cleanly.\n"
        "- Maintain an authoritative, protective, and objective legal tone throughout."
    )

    if output_format == "pdf":
        system_prompt += (
            "\n\nLEGAL DOCUMENT DRAFTING MODE (FOR PDF EXPORT):\n"
            "- The user has requested formal legal documentation formatted for PDF export.\n"
            "- Begin directly with the formal Document Title on the very first line (no conversational preamble like 'Sure, here is...').\n"
            "- Structure the document as an execution-ready Indian legal instrument or formal legal memorandum: "
            "Title, Date & Parties / Reference Block, Recitals ('WHEREAS...') if an agreement/notice, "
            "numbered operative Clauses & Sub-clauses, Governing Law & Jurisdiction (India), and Execution / Signature Block.\n"
            "- Use clean numbered headings (1., 2., 3.) and clean bullet points (•) without raw markdown hashes (#)."
        )

    if lang == "hi":
        system_prompt += (
            "\n\nLANGUAGE REQUIREMENT (HINDI):\n"
            "- Write the entire response, headings, and bullet points in clear, formal Hindi (Devanagari script).\n"
            "- You may keep official Indian Act names, section numbers, and legal Latin/English terms in parentheses "
            "alongside Hindi (e.g., 'कंपनी अधिनियम, 2013 की धारा 166 (Section 166, Companies Act 2013)') for precision."
        )

    messages = [{"role": "system", "content": system_prompt}]

    if chat_history:
        # Keep recent messages trimmed so past responses do not consume token quotas
        trimmed_history = []
        for msg in chat_history[-6:]:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            # Truncate very long previous responses in history to keep token budget lean
            if role == "assistant" and len(content) > 500:
                content = content[:500] + "..."
            trimmed_history.append({"role": role, "content": content})
        messages.extend(trimmed_history)

    if context_chunks:
        context_text = "\n\n---\n\n".join(
            [f"[Source {i+1}]: {chunk}" for i, chunk in enumerate(context_chunks)]
        )
        user_content = f"Context from knowledge base:\n{context_text}\n\nUser question: {query}"
    else:
        user_content = query

    messages.append({"role": "user", "content": user_content})

    raw_answer = chat_completion(messages=messages, temperature=0.3, max_tokens=2200)
    clean_answer = sanitize_legal_response(raw_answer)

    return {
        "answer": clean_answer,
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


def transcribe_audio(
    audio_bytes: bytes,
    filename: str = "recording.webm",
    content_type: str = "audio/webm",
    language: str = "en",
) -> str:
    """Transcribe spoken audio using Groq Whisper (supports English and Hindi)."""
    client = _get_client()
    if client is None:
        raise RuntimeError("Groq API key not configured for audio transcription")

    lang = "hi" if language == "hi" else "en"
    resp = client.audio.transcriptions.create(
        model="whisper-large-v3-turbo",
        file=(filename, audio_bytes, content_type),
        language=lang,
    )
    text = getattr(resp, "text", None)
    if text is None and isinstance(resp, dict):
        text = resp.get("text", "")
    return (text or "").strip()
