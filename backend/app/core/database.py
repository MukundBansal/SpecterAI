"""
MongoDB database connection.
Replaces SQLAlchemy/SQLite with PyMongo.
"""
from typing import Optional

from pymongo import MongoClient
from pymongo.database import Database

from app.core.config import settings

_client: Optional[MongoClient] = None


def get_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(settings.mongodb_url)
    return _client


def get_db() -> Database:
    """FastAPI dependency — returns the PyMongo Database object."""
    return get_client()[settings.mongodb_db]
