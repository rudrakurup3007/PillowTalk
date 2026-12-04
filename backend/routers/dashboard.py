from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import get_db
from models.tables import SleepSession, User
from routers.deps import current_user
from services.serializers import profile_out, session_out

router = APIRouter(prefix="/api", tags=["dashboard"])


@router.get("/dashboard")
def get_dashboard(user: User = Depends(current_user), db: Session = Depends(get_db)) -> dict:
    total_sessions = db.scalar(
        select(func.count()).select_from(SleepSession).where(SleepSession.user_id == user.user_id)
    ) or 0

    recent_rows = db.scalars(
        select(SleepSession)
        .where(SleepSession.user_id == user.user_id)
        .order_by(SleepSession.session_date.desc(), SleepSession.session_id.desc())
        .limit(30)
    ).all()

    records = [session_out(row) for row in recent_rows]
    latest = records[0] if records else None

    return {
        "profile": profile_out(user),
        "latest": latest,
        "records": records,
        "totalSessions": total_sessions,
    }