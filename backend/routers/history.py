from datetime import date as Date, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import get_db
from errors import ApiError
from models.tables import SleepSession, User
from routers.deps import current_user
from services.serializers import prediction_out, profile_out, session_out

router = APIRouter(prefix="/api", tags=["history"])


def _own(db: Session, user: User, session_id: int) -> SleepSession:
    s = db.scalar(select(SleepSession).where(SleepSession.session_id == session_id,
                                             SleepSession.user_id == user.user_id))
    if s is None:  # also covers other users' sessions: never reveal they exist
        raise ApiError(404, "not_found", "Session not found.")
    return s


def _base(user: User):
    return select(SleepSession).where(SleepSession.user_id == user.user_id)\
        .order_by(SleepSession.session_date.desc(), SleepSession.session_id.desc())


@router.get("/dashboard")
def dashboard(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(_base(user).limit(30)).all()
    total = db.scalar(select(func.count()).select_from(SleepSession).where(SleepSession.user_id == user.user_id))
    return {"profile": profile_out(user), "latest": session_out(rows[0]) if rows else None,
            "records": [session_out(r) for r in rows], "totalSessions": total or 0}


@router.get("/history")
def history(days: Optional[int] = Query(default=None, ge=1, le=365),
            date: Optional[Date] = Query(default=None),
            user: User = Depends(current_user), db: Session = Depends(get_db)):
    if days is not None and date is not None:
        raise ApiError(422, "validation_error", "Use either days or date, not both.",
                       {"days": "Cannot be combined with date.", "date": "Cannot be combined with days."})
    q = _base(user)
    if days is not None:
        q = q.where(SleepSession.session_date >= Date.today() - timedelta(days=days - 1))
    if date is not None:
        q = q.where(SleepSession.session_date == date)
    rows = db.scalars(q).all()
    return {"records": [session_out(r) for r in rows], "total": len(rows)}


@router.get("/history/{session_id}")
def one_session(session_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return {"session": session_out(_own(db, user, session_id))}


@router.get("/predictions/{session_id}")
def one_prediction(session_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return prediction_out(_own(db, user, session_id))


@router.delete("/history")
def delete_history(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(SleepSession).where(SleepSession.user_id == user.user_id)).all()
    for r in rows:
        db.delete(r)  # ORM cascade removes prediction + recommendations
    db.commit()
    return {"deleted": len(rows)}
