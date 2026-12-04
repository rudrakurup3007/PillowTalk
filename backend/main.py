from contextlib import asynccontextmanager
import json

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from errors import register_error_handlers
from ml import mappings
from ml.model_loader import load_models
from routers import auth, dashboard, health, history, profile, sessions
from services.ml_service import MlService


@asynccontextmanager
async def lifespan(app: FastAPI):
    cfg = get_settings()
    if cfg.occupation_groups_json:
        mappings.set_groups(json.loads(cfg.occupation_groups_json))
    # Startup fails loudly if a model cannot load or its feature list differs from metadata.
    if getattr(app.state, "ml_service", None) is None:
        app.state.ml_service = MlService(
            load_models(
                cfg.model_path,
                {
                    "quality": cfg.quality_model_file,
                    "score": cfg.score_model_file,
                    "risk": cfg.risk_model_file,
                },
            )
        )
    yield


def create_app() -> FastAPI:
    app = FastAPI(title="PillowTalk API", version="2.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_settings().origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    for r in (auth.router, dashboard.router, health.router, profile.router, sessions.router, history.router):
        app.include_router(r)
    return app


app = create_app()