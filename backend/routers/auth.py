from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import get_db
from errors import ApiError
from models.tables import User
from routers.deps import current_user
from schemas.auth import LoginRequest, SignUpRequest
from services.auth_service import hash_password, issue_bearer_token, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _compute_bmi(height_cm: float | None, weight_kg: float | None) -> float | None:
    if height_cm and weight_kg and height_cm > 0:
        height_m = height_cm / 100.0
        return round(weight_kg / (height_m * height_m), 1)
    return None


def _profile_payload(user: User) -> dict:
    return {
        "User_ID": str(user.user_id),
        "username": user.username,
        "name": user.name,
        "Age": user.age,
        "Gender": user.gender,
        "Occupation": user.occupation,
        "heightCm": float(user.height_cm) if user.height_cm is not None else None,
        "weightKg": float(user.weight_kg) if user.weight_kg is not None else None,
        "BMI": float(user.bmi) if user.bmi is not None else None,
    }


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(payload: SignUpRequest, db: Session = Depends(get_db)) -> dict:
    normalized_username = payload.username.strip().lower()
    existing = db.scalar(select(User).where(User.username == normalized_username))
    if existing:
        raise ApiError(
            409,
            "username_taken",
            "That username is already registered.",
            fields={"username": "Please choose a different username."},
        )

    raw_token, token_hash = issue_bearer_token()
    user = User(
        username=normalized_username,
        password_hash=hash_password(payload.password),
        token_hash=token_hash,
        name=payload.name.strip(),
        age=payload.Age,
        gender=payload.Gender,
        occupation=payload.Occupation,
        height_cm=payload.heightCm,
        weight_kg=payload.weightKg,
        bmi=_compute_bmi(payload.heightCm, payload.weightKg),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return {"token": raw_token, "profile": _profile_payload(user)}


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> dict:
    normalized_username = payload.username.strip().lower()
    user = db.scalar(select(User).where(User.username == normalized_username))
    if not user or not verify_password(payload.password, user.password_hash):
        raise ApiError(401, "invalid_credentials", "Invalid username or password.")

    raw_token, token_hash = issue_bearer_token()
    user.token_hash = token_hash
    db.commit()
    db.refresh(user)

    return {"token": raw_token, "profile": _profile_payload(user)}


@router.post("/logout")
def logout(user: User = Depends(current_user), db: Session = Depends(get_db)) -> dict:
    user.token_hash = None
    db.commit()
    return {"loggedOut": True}