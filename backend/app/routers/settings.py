"""
Settings router — user profile and workspace settings.
MongoDB-backed (replaces SQLAlchemy).
"""
from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from app.core.auth import get_current_user, hash_password
from app.core.database import get_db
from app.models.models import USERS, WORKSPACES, to_schema
from app.schemas.schemas import SettingsOut, SettingsUpdate, UserOut, WorkspaceOut

router = APIRouter()


@router.get("/", response_model=SettingsOut)
def get_settings(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Get the current user's settings including workspace info."""
    workspace = db[WORKSPACES].find_one({"_id": current_user["workspace_id"]})
    return SettingsOut(
        user=UserOut(**current_user),
        workspace=WorkspaceOut(**to_schema(workspace)),
    )


@router.patch("/profile", response_model=UserOut)
def update_profile(
    body: SettingsUpdate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Update user profile fields."""
    updates = {}
    if body.name is not None:
        updates["name"] = body.name
    if body.email is not None:
        existing = db[USERS].find_one({
            "email": body.email,
            "_id": {"$ne": current_user["id"]},
        })
        if existing:
            raise HTTPException(status_code=409, detail="Email already in use")
        updates["email"] = body.email

    if updates:
        db[USERS].update_one({"_id": current_user["id"]}, {"$set": updates})

    updated = db[USERS].find_one({"_id": current_user["id"]})
    return UserOut(**to_schema(updated))


@router.patch("/workspace", response_model=WorkspaceOut)
def update_workspace(
    name: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Update workspace name. Only workspace owners can do this."""
    if current_user.get("role") != "owner":
        raise HTTPException(status_code=403, detail="Only workspace owners can update workspace settings")

    db[WORKSPACES].update_one(
        {"_id": current_user["workspace_id"]},
        {"$set": {"name": name}},
    )
    workspace = db[WORKSPACES].find_one({"_id": current_user["workspace_id"]})
    return WorkspaceOut(**to_schema(workspace))
