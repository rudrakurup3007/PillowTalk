from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models.tables import User
from schemas.api import ProfileIn
from services.serializers import profile_out
from services.sleep_service import bmi_of
from routers.deps import current_user

router = APIRouter(prefix="/api/profile", tags=["profile"])


def _apply(u: User, p: ProfileIn):
    u.name, u.age, u.gender, u.occupation = p.name, p.Age, p.Gender, p.Occupation
    u.height_cm, u.weight_kg = p.heightCm, p.weightKg
    u.bmi = bmi_of(p.heightCm, p.weightKg)


@router.get("")
def read_profile(user: User = Depends(current_user)):
    return profile_out(user)


@router.put("")
def replace_profile(body: ProfileIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    _apply(user, body)
    db.commit()
    db.refresh(user)
    return profile_out(user)