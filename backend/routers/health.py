from fastapi import APIRouter, Request
from database import database_ok

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health(request: Request):
    db = database_ok()
    models = getattr(request.app.state, "ml_service", None) is not None
    return {"status": "ok" if db and models else "degraded", "database": db, "modelsLoaded": models}
