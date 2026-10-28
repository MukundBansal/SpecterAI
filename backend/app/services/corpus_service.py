"""
Corpus service — fast, resilient full-text search (FTS5) over the
169Pi / Alpie Indian Law dataset (47,789 legal records).
"""
import logging
import re
from typing import Any, Dict, List, Optional
from sqlalchemy import text
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

STOPWORDS = {
    "what", "is", "are", "the", "of", "in", "and", "for", "to", "a", "an",
    "how", "can", "if", "does", "do", "under", "with", "on", "by", "or",
    "at", "from", "as", "about", "which", "who", "when", "where", "why",
    "explain", "tell", "me", "give", "provide", "please", "discuss"
}


def sanitize_tokens(query: str) -> List[str]:
    """Extract alphanumeric tokens from query string."""
    tokens = re.findall(r"[a-zA-Z0-9]+", query)
    return [t for t in tokens if len(t) > 1]


def search_corpus(
    db: Session,
    query: str,
    limit: int = 4,
    category: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """
    Search the Indian Law corpus using SQLite FTS5 with safe fallback.

    1) Clean query into safe tokens.
    2) First attempt: AND query across top significant tokens.
    3) Second attempt: OR query ranked by BM25 if AND yields no results.
    4) Returns structured list of hits with id, category, prompt, response, and snippet.
    """
    tokens = sanitize_tokens(query)
    if not tokens:
        return []

    # Significant tokens (excluding common conversational stopwords)
    sig_tokens = [t for t in tokens if t.lower() not in STOPWORDS]
    if not sig_tokens:
        sig_tokens = tokens

    results = []

    # Strategy 1: AND matching of significant tokens
    and_query = " ".join(f'"{t}"' for t in sig_tokens[:8])
    try:
        if category:
            stmt = text("""
                SELECT c.id, c.category, c.prompt, c.response
                FROM indian_law_fts f
                JOIN indian_law_corpus c ON c.id = f.rowid
                WHERE indian_law_fts MATCH :q AND c.category = :cat
                ORDER BY rank
                LIMIT :limit;
            """)
            raw = db.execute(stmt, {"q": and_query, "cat": category, "limit": limit}).fetchall()
        else:
            stmt = text("""
                SELECT c.id, c.category, c.prompt, c.response
                FROM indian_law_fts f
                JOIN indian_law_corpus c ON c.id = f.rowid
                WHERE indian_law_fts MATCH :q
                ORDER BY rank
                LIMIT :limit;
            """)
            raw = db.execute(stmt, {"q": and_query, "limit": limit}).fetchall()

        for row in raw:
            results.append({
                "id": row[0],
                "category": row[1] or "General Indian Law",
                "prompt": row[2] or "",
                "response": row[3] or "",
                "snippet": f"Q: {(row[2] or '')[:200]}\nA: {(row[3] or '')[:600]}",
                "score": 0.95,
            })
    except Exception as e:
        logger.debug(f"Corpus AND search failed or no match: {e}")

    if results:
        return results

    # Strategy 2: OR matching with BM25 ranking (fallback)
    or_query = " OR ".join(f'"{t}"' for t in sig_tokens[:10])
    try:
        if category:
            stmt = text("""
                SELECT c.id, c.category, c.prompt, c.response
                FROM indian_law_fts f
                JOIN indian_law_corpus c ON c.id = f.rowid
                WHERE indian_law_fts MATCH :q AND c.category = :cat
                ORDER BY rank
                LIMIT :limit;
            """)
            raw = db.execute(stmt, {"q": or_query, "cat": category, "limit": limit}).fetchall()
        else:
            stmt = text("""
                SELECT c.id, c.category, c.prompt, c.response
                FROM indian_law_fts f
                JOIN indian_law_corpus c ON c.id = f.rowid
                WHERE indian_law_fts MATCH :q
                ORDER BY rank
                LIMIT :limit;
            """)
            raw = db.execute(stmt, {"q": or_query, "limit": limit}).fetchall()

        for row in raw:
            results.append({
                "id": row[0],
                "category": row[1] or "General Indian Law",
                "prompt": row[2] or "",
                "response": row[3] or "",
                "snippet": f"Q: {(row[2] or '')[:200]}\nA: {(row[3] or '')[:600]}",
                "score": 0.88,
            })
    except Exception as e:
        logger.warning(f"Corpus OR search failed: {e}")

    return results


def get_corpus_stats(db: Session) -> Dict[str, Any]:
    """Return summary statistics about the Indian law corpus."""
    try:
        total = db.execute(text("SELECT COUNT(*) FROM indian_law_corpus;")).scalar() or 0
        categories_raw = db.execute(
            text("""
                SELECT category, COUNT(*) as cnt
                FROM indian_law_corpus
                GROUP BY category
                ORDER BY cnt DESC
                LIMIT 15;
            """)
        ).fetchall()
        categories = [{"name": row[0] or "General", "count": row[1]} for row in categories_raw]

        return {
            "total_records": total,
            "dataset_name": "Indian Law Q&A and Reasoning Corpus (169Pi / Alpie)",
            "source_url": "https://www.kaggle.com/datasets/alpie/indian-law",
            "license": "Apache 2.0",
            "categories": categories,
            "status": "ready" if total > 0 else "empty",
        }
    except Exception as e:
        logger.error(f"Failed to fetch corpus stats: {e}")
        return {
            "total_records": 0,
            "dataset_name": "Indian Law Corpus",
            "categories": [],
            "status": "error",
            "error": str(e),
        }
