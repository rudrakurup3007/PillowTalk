"""Load the three models once at startup and verify feature lists against their metadata.
Models are identified by WHAT THEY ARE, not by filename:
  quality = classifier whose classes look like Poor/Fair/Good/Excellent
  risk    = classifier whose classes look like Low/Moderate/High
  score   = regressor whose filename mentions score/quality (other regressors, e.g. duration, are ignored)
Override any of them in .env with QUALITY_MODEL_FILE / SCORE_MODEL_FILE / RISK_MODEL_FILE.
Metadata: <name>_metadata.json next to the .joblib (feature list under one of FEATURE_KEYS)."""
import json
from dataclasses import dataclass, field
from pathlib import Path

import joblib

FEATURE_KEYS = ("feature_columns", "features", "feature_names", "input_features", "feature_order",
                "feature_names_in", "input_columns", "columns")
QUALITY_WORDS = ("excellent", "fair", "poor")
RISK_WORDS = ("high", "moderate")


class ModelLoadError(RuntimeError):
    pass


@dataclass
class LoadedModel:
    role: str
    path: Path
    pipeline: object
    features: list[str]
    version: str
    metadata: dict = field(default_factory=dict)


def _final_step(pipe):
    return pipe.steps[-1][1] if hasattr(pipe, "steps") else pipe


def _kind(pipe) -> tuple[str, list[str]]:
    """('classifier'|'regressor'|'other', lowercase class labels)"""
    est = _final_step(pipe)
    classes = getattr(est, "classes_", None)
    if classes is not None:
        return "classifier", [str(c).lower() for c in classes]
    if hasattr(est, "predict") and "Regressor" in type(est).__name__:
        return "regressor", []
    return "other", []


def _features_from_metadata(meta: dict):
    for k in FEATURE_KEYS:
        if isinstance(meta.get(k), list):
            return list(meta[k])
    return None


def _read_meta(path: Path) -> dict:
    p = path.with_name(path.stem + "_metadata.json")
    if not p.exists():
        alt = list(path.parent.glob(f"{path.stem}*metadata*.json"))
        p = alt[0] if alt else None
    return json.loads(p.read_text(encoding="utf-8")) if p else {}


def discover(directory: Path, overrides: dict[str, str] | None = None) -> dict[str, Path]:
    overrides = {k: v for k, v in (overrides or {}).items() if v}
    files = sorted(directory.glob("*.joblib"))
    if not files:
        raise ModelLoadError(f"No .joblib files in {directory}")
    found: dict[str, Path] = {}
    for role, name in overrides.items():
        p = directory / name
        if not p.exists():
            raise ModelLoadError(f"{role}: file '{name}' not found in {directory}. Files: {[f.name for f in files]}")
        found[role] = p
    regressors = []
    for f in files:
        if f in found.values():
            continue
        kind, classes = _kind(joblib.load(f))
        if kind == "classifier" and any(w in c for c in classes for w in QUALITY_WORDS) and "quality" not in found:
            found["quality"] = f
        elif kind == "classifier" and any(w in c for c in classes for w in RISK_WORDS) and "risk" not in found:
            found["risk"] = f
        elif kind == "regressor":
            regressors.append(f)
    if "score" not in found:
        pref = [f for f in regressors if "score" in f.name.lower()] or \
               [f for f in regressors if "quality" in f.name.lower()] or \
               [f for f in regressors if "duration" not in f.name.lower()]
        if len(pref) == 1:
            found["score"] = pref[0]
    missing = [r for r in ("quality", "score", "risk") if r not in found]
    if missing:
        raise ModelLoadError(
            f"Could not identify model(s) {missing}. .joblib files in {directory}: {[f.name for f in files]}. "
            f"Set QUALITY_MODEL_FILE / SCORE_MODEL_FILE / RISK_MODEL_FILE in .env to the exact filenames.")
    return found


def load_models(directory: Path, overrides: dict[str, str] | None = None) -> dict[str, LoadedModel]:
    if not directory.is_dir():
        raise ModelLoadError(f"Model directory not found: {directory}")
    import sklearn
    models = {}
    for role, path in discover(directory, overrides).items():
        pipe = joblib.load(path)
        meta = _read_meta(path)
        fitted = list(getattr(pipe, "feature_names_in_", []))
        declared = _features_from_metadata(meta)
        if declared is not None and fitted and declared != fitted:
            raise ModelLoadError(f"{path.name}: metadata feature list differs from the model's feature_names_in_")
        features = declared or fitted
        if not features:
            raise ModelLoadError(f"{path.name}: no feature list in metadata or model")
        models[role] = LoadedModel(role, path, pipe, features, f"{path.stem}@sklearn-{sklearn.__version__}", meta)
    return models
