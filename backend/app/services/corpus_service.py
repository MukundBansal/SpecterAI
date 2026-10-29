"""
Corpus service — full-text search over the Indian Law dataset using MongoDB text index.
Replaces SQLite FTS5 with MongoDB $text search.
"""
import logging
import re
from typing import Any, Dict, List, Optional
from pymongo.database import Database

from app.models.models import INDIAN_LAW_CORPUS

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
    db: Database,
    query: str,
    limit: int = 4,
    category: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """
    Search the Indian Law corpus using MongoDB text index.

    1) Attempt full-text $text search.
    2) If no results, fall back to a regex keyword OR search.
    Returns structured list of hits with id, category, prompt, response, snippet.
    """
    tokens = sanitize_tokens(query)
    if not tokens:
        return []

    sig_tokens = [t for t in tokens if t.lower() not in STOPWORDS]
    if not sig_tokens:
        sig_tokens = tokens

    results = []

    # Strategy 1: MongoDB $text search (requires text index on prompt+response+category)
    text_query = " ".join(sig_tokens[:8])
    try:
        mongo_filter: dict = {"$text": {"$search": text_query}}
        if category:
            mongo_filter["category"] = category

        cursor = (
            db[INDIAN_LAW_CORPUS]
            .find(
                mongo_filter,
                {"score": {"$meta": "textScore"}},
            )
            .sort([("score", {"$meta": "textScore"})])
            .limit(limit)
        )

        for row in cursor:
            results.append({
                "id": row["_id"],
                "category": row.get("category") or "General Indian Law",
                "prompt": row.get("prompt") or "",
                "response": row.get("response") or "",
                "snippet": f"Q: {(row.get('prompt') or '')[:200]}\nA: {(row.get('response') or '')[:600]}",
                "score": 0.95,
            })
    except Exception as e:
        logger.debug(f"Corpus $text search failed or index missing: {e}")

    if results:
        return results

    # Strategy 2: Regex OR fallback across prompt+response
    try:
        or_patterns = [{"$or": [
            {"prompt": {"$regex": t, "$options": "i"}},
            {"response": {"$regex": t, "$options": "i"}},
        ]} for t in sig_tokens[:6]]

        mongo_filter = {"$or": or_patterns} if or_patterns else {}
        if category:
            mongo_filter = {"$and": [{"category": category}, mongo_filter]}

        cursor = db[INDIAN_LAW_CORPUS].find(mongo_filter).limit(limit)
        for row in cursor:
            results.append({
                "id": row["_id"],
                "category": row.get("category") or "General Indian Law",
                "prompt": row.get("prompt") or "",
                "response": row.get("response") or "",
                "snippet": f"Q: {(row.get('prompt') or '')[:200]}\nA: {(row.get('response') or '')[:600]}",
                "score": 0.88,
            })
    except Exception as e:
        logger.warning(f"Corpus regex search failed: {e}")

    return results


def get_corpus_stats(db: Database) -> Dict[str, Any]:
    """Return summary statistics about the Indian law corpus."""
    try:
        total = db[INDIAN_LAW_CORPUS].count_documents({})
        categories_raw = list(db[INDIAN_LAW_CORPUS].aggregate([
            {"$group": {"_id": "$category", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 15},
        ]))
        categories = [{"name": row["_id"] or "General", "count": row["count"]} for row in categories_raw]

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
