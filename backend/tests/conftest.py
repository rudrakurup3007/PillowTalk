import random

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool


class FakeML:
    versions = {"quality": "fake", "score": "fake", "risk": "fake"}
    fail = False

    def predict(self, values):
        from errors import ApiError
        if self.fail:
            raise ApiError(503, "model_unavailable", "Prediction is unavailable right now. Nothing was saved.")
        return {"score": 78, "classifier_category": "Good", "risk_model": "Low", "risk_ui": "Low Risk",
                "imputed": ["Last_Caffeine_Time_sin"], "model_inputs": {"score": {"Age": values["Age"]}},
                "versions": self.versions}


@pytest.fixture(autouse=True)
def fixed_random():
    """Other tests fix the random source so scores/warnings are stable."""
    from ml import mappings
    mappings.set_rng(random.Random(0))


@pytest.fixture()
def ml():
    return FakeML()


@pytest.fixture()
def client(ml):
    import database
    from database import Base
    import models.tables  # noqa: F401
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    database.set_engine(engine)
    from main import create_app
    app = create_app()
    app.state.ml_service = ml
    return TestClient(app)


PROFILE = {"name": "Maya Lin", "Age": 29, "Gender": "Female", "Occupation": "Working Professional",
           "heightCm": 166, "weightKg": 59}
NIGHT = {"date": "2026-12-03", "bedtime": "23:15", "wakeUpTime": "07:00", "latencyCategory": "15to30",
         "awakeningsCategory": "1to2", "dailyScreenCategory": "4to6", "bedScreenCategory": "15to30",
         "caffeineCategory": "one", "exerciseCategory": "30to60", "stressLevel": 3, "alcoholConsumption": "Never",
         "napCategory": "none", "noiseCategory": "very_quiet", "temperatureCategory": "comfortable",
         "wearableDataIncluded": False}


def make_user(client, **over):
    r = client.post("/api/profile", json={**PROFILE, **over})
    assert r.status_code == 201
    return {"Authorization": f"Bearer {r.json()['token']}"}
