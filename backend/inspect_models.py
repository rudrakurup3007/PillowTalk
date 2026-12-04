"""Run from backend/:  python inspect_models.py
Prints every model's type, classes, feature list and metadata keys. Paste the output to Claude."""
import json
from pathlib import Path

import joblib

from config import get_settings

d = get_settings().model_path
print("MODEL_DIR:", d)
for f in sorted(d.iterdir()):
    print(" -", f.name)
for f in sorted(d.glob("*.joblib")):
    print("\n=====", f.name)
    try:
        p = joblib.load(f)
        est = p.steps[-1][1] if hasattr(p, "steps") else p
        print("final estimator:", type(est).__name__, "| classes:", list(getattr(est, "classes_", [])) or "-")
        feats = list(getattr(p, "feature_names_in_", []))
        print("n features:", len(feats)); print("features:", feats)
    except Exception as e:
        print("LOAD ERROR:", repr(e))
for m in sorted(d.glob("*.json")):
    print("\n=====", m.name)
    data = json.loads(m.read_text(encoding="utf-8"))
    print("keys:", list(data)[:30])
    print(json.dumps(data, indent=1)[:1500])
