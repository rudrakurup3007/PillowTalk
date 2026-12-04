"""Run from backend/ (venv active):  python check_setup.py
Checks .env, the database URL, the connection, the four tables, the models, and a sample prediction.
Passwords are never printed. Paste the whole output to Claude if anything shows [FAIL]."""
import sys, traceback
from pathlib import Path

ok = True
def line(tag, msg):
    global ok
    if tag == "FAIL": ok = False
    print(f"[{tag}] {msg}")

env = Path(".env")
line("OK" if env.exists() else "FAIL", ".env found in backend/" if env.exists() else ".env NOT found in backend/ (is it named .env.txt?)")

try:
    from config import get_settings
    cfg = get_settings()
except Exception as e:
    line("FAIL", f"config could not load: {e!r}"); sys.exit(1)

# --- database URL ---
try:
    from sqlalchemy.engine import make_url
    u = make_url(cfg.database_url)
    line("OK", f"URL parsed -> user={u.username!r} host={u.host!r} port={u.port} database={u.database!r}")
    if not u.host or u.host.startswith("@") or "<" in cfg.database_url or "@" in (u.host or ""):
        line("FAIL", "host looks wrong: your password probably contains '@' or the <password> placeholder is still there. URL-encode it (@ -> %40).")
    if u.database != "pillowtalk":
        line("WARN" if False else "OK", f"database name is {u.database!r}")
except Exception as e:
    line("FAIL", f"DATABASE_URL is not a valid URL: {e!r}")

# --- connection + tables ---
try:
    from database import get_engine
    from sqlalchemy import inspect, text
    eng = get_engine()
    with eng.connect() as c:
        line("OK", f"connected, current database = {c.execute(text('SELECT DATABASE()')).scalar()!r}")
    tables = set(inspect(eng).get_table_names())
    need = {"users", "sleep_sessions", "sleep_predictions", "recommendations"}
    missing = need - tables
    line("OK" if not missing else "FAIL", "all 4 tables exist" if not missing else f"missing tables {sorted(missing)} -> run sql/schema.sql with pillowtalk as the default schema")
except Exception as e:
    line("FAIL", f"database: {str(e).splitlines()[0][:300]}")

# --- models ---
try:
    from ml.model_loader import load_models
    from services.ml_service import MlService
    models = load_models(cfg.model_path, {"quality": cfg.quality_model_file, "score": cfg.score_model_file, "risk": cfg.risk_model_file})
    for r, m in models.items():
        line("OK", f"model {r}: {m.path.name} ({len(m.features)} features)")
    ml = MlService(models)
    sample = {"Age": 29, "Gender": "Female", "Occupation": "Office or administrative", "BMI": 21.4,
              "Bedtime": "23:15", "Sleep_Onset_Time": "23:37", "Wake_Up_Time": "07:00",
              "Total_Sleep_Duration_Min": 433, "Time_In_Bed_Min": 465, "Sleep_Onset_Latency_Min": 22,
              "Wake_After_Sleep_Onset_Min": 10, "Sleep_Efficiency_Percent": 93, "Sleep_Cycle_Count": 5,
              "Awakenings_Count": 1, "Daily_Screen_Time_Hours": 5, "Screen_Time_Before_Bed_Min": 22,
              "Caffeine_Intake_Mg": 95, "Exercise_Duration_Min": 45, "Stress_Level": 5,
              "Alcohol_Consumption": "No alcohol", "Nap_Duration_Min": 0,
              "Sleep_Environment_Noise_dB": 30, "Sleep_Environment_Temperature_C": 19}
    out = ml.predict(sample)
    line("OK", f"sample prediction: score={out['score']} classifier={out['classifier_category']} risk={out['risk_model']}")
    imputed = out["imputed"]
    line("OK", f"{len(imputed)} features were left missing (imputed by the pipeline): {imputed}")
    expected_missing = ("Last_Caffeine_Time", "REM", "Deep", "Light", "Heart", "HRV", "Respiratory", "Oxygen", "Skin")
    odd = [f for f in imputed if not any(k in f for k in expected_missing)]
    if odd:
        line("FAIL", f"these features are unexpectedly missing - the feature NAMES probably differ from what the backend sends: {odd}")
        for r, m in models.items():
            print(f"    {r} features: {m.features}")
except Exception as e:
    line("FAIL", f"models: {e!r}")
    traceback.print_exc(limit=3)

print("\nALL GOOD" if ok else "\nFix the [FAIL] lines above, then run this again.")
