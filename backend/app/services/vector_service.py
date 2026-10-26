"""
Vector store service — manages Qdrant for RAG embeddings.
Falls back gracefully when Qdrant is not available.
"""
import logging
import uuid
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

_qdrant_client = None
_embedding_model = None
_qdrant_available = None

EMBEDDING_DIM = 384  # all-MiniLM-L6-v2 output dimension


def _get_qdrant():
    global _qdrant_client, _qdrant_available
    if _qdrant_available is False:
        return None
    if _qdrant_client is None:
        if not settings.has_qdrant:
            _qdrant_available = False
            logger.info("Qdrant URL not configured — vector features disabled")
            return None
        try:
            from qdrant_client import QdrantClient
            _qdrant_client = QdrantClient(url=settings.qdrant_url, timeout=5)
            # Quick connectivity check
            _qdrant_client.get_collections()
            _qdrant_available = True
        except Exception as e:
            logger.warning(f"Qdrant not available: {e}. Vector features disabled.")
            _qdrant_available = False
            _qdrant_client = None
            return None
    return _qdrant_client


def _get_embedder():
    global _embedding_model
    if _embedding_model is None:
        try:
            from sentence_transformers import SentenceTransformer
            _embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
        except Exception as e:
            logger.warning(f"sentence-transformers not available: {e}")
            return None
    return _embedding_model


def ensure_collection(collection_name: Optional[str] = None):
    """Create collection if it doesn't exist."""
    client = _get_qdrant()
    if client is None:
        return

    name = collection_name or settings.qdrant_collection_knowledge
    try:
        from qdrant_client.http.models import Distance, VectorParams
        collections = [c.name for c in client.get_collections().collections]
        if name not in collections:
            client.create_collection(
                collection_name=name,
                vectors_config=VectorParams(size=EMBEDDING_DIM, distance=Distance.COSINE),
            )
            logger.info(f"Created Qdrant collection: {name}")
    except Exception as e:
        logger.error(f"Failed to ensure collection '{name}': {e}")


def embed_text(text: str) -> list[float]:
    """Generate embedding vector for a text string."""
    model = _get_embedder()
    if model is None:
        return [0.0] * EMBEDDING_DIM
    return model.encode(text).tolist()


def upsert_document(
    text: str,
    metadata: dict,
    point_id: Optional[str] = None,
    collection_name: Optional[str] = None,
) -> str:
    """Embed text and upsert into Qdrant. Returns the point ID."""
    client = _get_qdrant()
    if client is None:
        logger.info("Qdrant unavailable — skipping vector upsert")
        return point_id or str(uuid.uuid4())

    name = collection_name or settings.qdrant_collection_knowledge
    ensure_collection(name)

    pid = point_id or str(uuid.uuid4())
    vector = embed_text(text)

    try:
        from qdrant_client.http.models import PointStruct
        client.upsert(
            collection_name=name,
            points=[
                PointStruct(
                    id=pid,
                    vector=vector,
                    payload=metadata,
                )
            ],
        )
    except Exception as e:
        logger.error(f"Failed to upsert point: {e}")

    return pid


def search_similar(
    query: str,
    top_k: int = 5,
    collection_name: Optional[str] = None,
) -> list[dict]:
    """Search for similar documents in Qdrant. Returns list of {id, score, payload}."""
    client = _get_qdrant()
    if client is None:
        return []

    name = collection_name or settings.qdrant_collection_knowledge
    ensure_collection(name)

    query_vector = embed_text(query)

    try:
        results = client.search(
            collection_name=name,
            query_vector=query_vector,
            limit=top_k,
        )
        return [
            {
                "id": str(hit.id),
                "score": hit.score,
                "payload": hit.payload,
            }
            for hit in results
        ]
    except Exception as e:
        logger.error(f"Vector search failed: {e}")
        return []


def delete_point(
    point_id: str,
    collection_name: Optional[str] = None,
):
    """Delete a point from the collection."""
    client = _get_qdrant()
    if client is None:
        return

    name = collection_name or settings.qdrant_collection_knowledge
    try:
        client.delete(
            collection_name=name,
            points_selector=[point_id],
        )
    except Exception as e:
        logger.error(f"Failed to delete point: {e}")
