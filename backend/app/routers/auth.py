"""
Auth router — register, login, get_me.
MongoDB-backed (replaces SQLAlchemy).
"""
from fastapi import APIRouter, Depends, HTTPException
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from pymongo.database import Database

from app.core.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.core.config import settings
from app.core.database import get_db
from app.models.models import USERS, WORKSPACES, new_user, new_workspace, to_schema
from app.schemas.schemas import (
    FirebaseAuthRequest,
    TokenResponse,
    UserLogin,
    UserOut,
    UserRegister,
)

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
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user_doc.get("hashed_password"):
        raise HTTPException(
            status_code=401,
            detail="This account uses Google Sign-In. Please continue with Google.",
        )
    if not verify_password(body.password, user_doc["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    user = to_schema(user_doc)
    token = create_access_token({"sub": user["id"]})
    return TokenResponse(
        access_token=token,
        user=UserOut(**user),
    )


@router.post("/firebase", response_model=TokenResponse)
def firebase_auth(body: FirebaseAuthRequest, db: Database = Depends(get_db)):
    """Verify a Firebase ID token (Google Sign-In) and issue a SpecterAI JWT."""
    if not settings.has_firebase:
        raise HTTPException(
            status_code=503,
            detail="Firebase authentication is not configured on the server (set FIREBASE_PROJECT_ID)",
        )

    try:
        claims = google_id_token.verify_firebase_token(
            body.id_token,
            google_requests.Request(),
            audience=settings.firebase_project_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=f"Invalid Firebase token: {exc}")

    uid = claims.get("user_id") or claims.get("sub")
    email = claims.get("email")
    if not uid or not email:
        raise HTTPException(
            status_code=400,
            detail="Firebase token is missing required user email or uid",
        )
    if not claims.get("email_verified", False):
        raise HTTPException(
            status_code=403,
            detail="Email address must be verified before signing in",
        )

    name = claims.get("name") or email.split("@")[0]

    user_doc = db[USERS].find_one({"firebase_uid": uid})
    if not user_doc:
        user_doc = db[USERS].find_one({"email": email})
        if user_doc:
            db[USERS].update_one(
                {"_id": user_doc["_id"]},
                {"$set": {"firebase_uid": uid}},
            )
            user_doc["firebase_uid"] = uid

    if not user_doc:
        ws = new_workspace(body.workspace_name or "My Workspace")
        db[WORKSPACES].insert_one(ws)
        user_doc = new_user(
            email=email,
            name=name,
            hashed_password="",
            workspace_id=ws["_id"],
            role="owner",
            auth_provider="firebase",
            firebase_uid=uid,
        )
        db[USERS].insert_one(user_doc)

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
