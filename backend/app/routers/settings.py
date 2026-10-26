"""
Settings router — user profile and workspace settings.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.auth import get_current_user, hash_password
from app.core.database import get_db
from app.models.models import User, Workspace
from app.schemas.schemas import SettingsOut, SettingsUpdate, UserOut, WorkspaceOut

router = APIRouter()


@router.get("/", response_model=SettingsOut)
def get_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get the current user's settings including workspace info."""
    workspace = db.query(Workspace).filter(Workspace.id == current_user.workspace_id).first()
    return SettingsOut(
        user=UserOut.model_validate(current_user),
        workspace=WorkspaceOut.model_validate(workspace),
    )


@router.patch("/profile", response_model=UserOut)
def update_profile(
    body: SettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update user profile fields."""
    if body.name is not None:
        current_user.name = body.name
    if body.email is not None:
        # Check if email already taken
        existing = db.query(User).filter(
            User.email == body.email,
            User.id != current_user.id,
        ).first()
        if existing:
            raise HTTPException(status_code=409, detail="Email already in use")
        current_user.email = body.email

    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.patch("/workspace", response_model=WorkspaceOut)
def update_workspace(
    name: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update workspace name. Only workspace owners can do this."""
    if current_user.role != "owner":
        raise HTTPException(status_code=403, detail="Only workspace owners can update workspace settings")

    workspace = db.query(Workspace).filter(Workspace.id == current_user.workspace_id).first()
    workspace.name = name
    db.commit()
    db.refresh(workspace)
    return WorkspaceOut.model_validate(workspace)
