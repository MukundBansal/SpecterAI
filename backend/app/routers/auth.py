"""
Auth router — register, login, get_me.
MongoDB-backed (replaces SQLAlchemy).
"""
from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from app.core.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.core.database import get_db
from app.models.models import USERS, WORKSPACES, new_user, new_workspace, to_schema
from app.schemas.schemas import TokenResponse, UserLogin, UserOut, UserRegister

router = APIRouter()


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(body: UserRegister, db: Database = Depends(get_db)):
    """Register a new user and workspace."""
    existing = db[USERS].find_one({"email": body.email})
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    # Create workspace
    ws = new_workspace(body.workspace_name)
    db[WORKSPACES].insert_one(ws)

    # Create user
    user_doc = new_user(
        email=body.email,
        name=body.name,
        hashed_password=hash_password(body.password),
        workspace_id=ws["_id"],
        role="owner",
    )
    db[USERS].insert_one(user_doc)

    user = to_schema(user_doc)
    token = create_access_token({"sub": user["id"]})
    return TokenResponse(
        access_token=token,
        user=UserOut(**user),
    )


@router.post("/login", response_model=TokenResponse)
def login(body: UserLogin, db: Database = Depends(get_db)):
    """Login and return a JWT token."""
    user_doc = db[USERS].find_one({"email": body.email})
    if not user_doc or not verify_password(body.password, user_doc["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    user = to_schema(user_doc)
    token = create_access_token({"sub": user["id"]})
    return TokenResponse(
        access_token=token,
        user=UserOut(**user),
    )


@router.get("/me", response_model=UserOut)
def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user profile."""
    return UserOut(**current_user)
