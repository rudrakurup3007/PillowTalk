import hashlib
from fastapi import Depends, Header, Request
from sqlalchemy import select
from sqlalchemy.orm import Session
from database import get_db
from errors import ApiError
from models.tables import User


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def current_user(authorization: str | None = Header(default=None), db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise ApiError(401, "unauthorized", "Missing or invalid token.")
    token = authorization[7:].strip()
    user = db.scalar(select(User).where(User.token_hash == hash_token(token))) if token else None
    if user is None:
        raise ApiError(401, "unauthorized", "Missing or invalid token.")
    return user


def get_ml(request: Request):
    ml = getattr(request.app.state, "ml_service", None)
    if ml is None:
        raise ApiError(503, "model_unavailable", "Models are not loaded.")
    return ml
