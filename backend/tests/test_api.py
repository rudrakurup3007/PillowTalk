"""Integration tests: profile, sessions, isolation, 503 rollback. Use SQLite + fake models.
Still run the same checklist against real MySQL before sign-off (stage 9)."""
from tests.conftest import NIGHT, make_user


def test_profile_and_401(client):
    assert client.get("/api/profile").status_code == 401
    h = make_user(client)
    r = client.get("/api/profile", headers=h)
    assert r.status_code == 200 and r.json()["BMI"] == 21.4 and r.json()["User_ID"]
    assert client.put("/api/profile", headers=h, json={"name": "M", "Age": 30, "Occupation": "Student"}).json()["BMI"] is None


def test_submit_and_duplicate(client):
    h = make_user(client)
    r = client.post("/api/sleep-sessions", headers=h, json=NIGHT)
    assert r.status_code == 201
    s = r.json()["session"]
    assert s["Total_Sleep_Duration_Min"] == 433 and s["Sleep_Quality_Category"] == "Good"
    assert s["Sleep_Health_Risk_Category"] == "Low Risk" and s["estimatesUsed"] is True
    # Working Professional + stress 3 are randomised (alcohol 'Never' is not) -> one warning each, drawn values named
    w = s["warnings"]
    assert any(x.startswith("Occupation 'Working Professional' was randomly mapped") for x in w)
    assert any(x.startswith("Stress '3' was randomly mapped") for x in w)
    assert not any(x.startswith("Alcohol") for x in w)
    assert client.post("/api/sleep-sessions", headers=h, json=NIGHT).status_code == 409


def test_validation_envelope(client):
    h = make_user(client)
    r = client.post("/api/sleep-sessions", headers=h, json={**NIGHT, "bedtime": "23:00", "wakeUpTime": "23:30"})
    assert r.status_code == 422 and "wakeUpTime" in r.json()["error"]["fields"]
    assert client.post("/api/sleep-sessions", headers=h, json={**NIGHT, "stressLevel": 9}).status_code == 422
    assert client.get("/api/nope").json()["error"]["code"] == "not_found"


def test_model_failure_saves_nothing(client, ml):
    h = make_user(client)
    ml.fail = True
    assert client.post("/api/sleep-sessions", headers=h, json=NIGHT).status_code == 503
    ml.fail = False
    assert client.get("/api/history", headers=h).json() == {"records": [], "total": 0}


def test_isolation_and_delete(client):
    a, b = make_user(client), make_user(client, name="Bo")
    sid = client.post("/api/sleep-sessions", headers=a, json=NIGHT).json()["session"]["id"]
    assert client.get(f"/api/history/{sid}", headers=b).status_code == 404
    assert client.get(f"/api/predictions/{sid}", headers=b).status_code == 404
    assert client.get("/api/history", headers=b).json()["records"] == []
    assert client.delete("/api/history", headers=b).json() == {"deleted": 0}
    assert client.delete("/api/history", headers=a).json() == {"deleted": 1}
    assert client.get("/api/history?days=3&date=2026-12-03", headers=a).status_code == 422
