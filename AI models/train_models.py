"""
train_models.py - Train, evaluate and save five ML models for AI Sleep Pattern Analysis.

Required CSVs beside this script:
 user_profile.csv, sleep_sessions.csv, sleep_stages.csv,
 physiological_data.csv, lifestyle_environment.csv, prediction_targets.csv

Install: pip install pandas numpy scikit-learn joblib
Run:     python train_models.py

Uses the existing Chronological_Split column. Outputs trained_models/*.joblib
and model_evaluation/evaluation_results.json + model_comparison.csv.
Synthetic targets are not clinical diagnoses.
"""
import json
import math
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier, GradientBoostingRegressor, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score, mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

BASE = Path(__file__).resolve().parent
MODEL_DIR = BASE / "trained_models"
REPORT_DIR = BASE / "model_evaluation"
MODEL_DIR.mkdir(exist_ok=True)
REPORT_DIR.mkdir(exist_ok=True)

FILES = {
    "profile": "user_profile.csv",
    "sessions": "sleep_sessions.csv",
    "stages": "sleep_stages.csv",
    "phys": "physiological_data.csv",
    "life": "lifestyle_environment.csv",
    "targets": "prediction_targets.csv",
}
EXCLUDE = {
    "Sleep_Session_ID", "User_ID", "Date",
    "Sleep_Quality_Score", "Sleep_Quality_Category",
    "Sleep_Irregularity_Score", "Sleep_Health_Risk_Category",
    "Night_Index", "Irregularity_Window_Nights", "Chronological_Split",
}
CLOCK_COLS = ["Bedtime", "Sleep_Onset_Time", "Wake_Up_Time", "Last_Caffeine_Time"]


def load_merge():
    tables = {}
    for name, filename in FILES.items():
        path = BASE / filename
        if not path.exists():
            raise FileNotFoundError(f"Missing {path}. Place all six CSVs beside this script.")
        tables[name] = pd.read_csv(path)

    for name in ["sessions", "stages", "phys", "life", "targets"]:
        frame = tables[name]
        if "Sleep_Session_ID" not in frame:
            raise ValueError(f"{FILES[name]} missing Sleep_Session_ID")
        if frame["Sleep_Session_ID"].duplicated().any():
            raise ValueError(f"Duplicate Sleep_Session_ID values in {FILES[name]}")

    data = tables["sessions"].merge(tables["profile"], on="User_ID", how="left", validate="many_to_one")
    for name in ["stages", "phys", "life", "targets"]:
        data = data.merge(
            tables[name], on=["Sleep_Session_ID", "User_ID", "Date"],
            how="left", validate="one_to_one", suffixes=("", f"_{name}")
        )
    if len(data) != len(tables["sessions"]):
        raise ValueError("Merged row count differs from Sleep_Sessions row count.")
    if data["Chronological_Split"].isna().any():
        raise ValueError("Missing Chronological_Split labels after merge.")
    return data


def make_features(data, target):
    split = data["Chronological_Split"].astype(str).str.lower()
    if not set(split.unique()).issubset({"train", "test"}):
        raise ValueError(f"Chronological_Split expected train/test; got {split.unique().tolist()}")
    if not (split == "train").any() or not (split == "test").any():
        raise ValueError("Both train and test partitions are required.")

    y = data[target]
    valid = y.notna()
    X = data.drop(columns=[c for c in EXCLUDE if c in data.columns]).copy()
    if target in X.columns:
        X = X.drop(columns=[target])

    # Represent clock times cyclically, so midnight is near 23:59 rather than far away.
    for col in CLOCK_COLS:
        if col in X.columns:
            clock = pd.to_datetime(X[col].astype(str), format="%H:%M", errors="coerce")
            minute = clock.dt.hour * 60 + clock.dt.minute
            angle = 2 * math.pi * minute / 1440
            X[f"{col}_sin"] = np.sin(angle)
            X[f"{col}_cos"] = np.cos(angle)
            X = X.drop(columns=[col])

    for col in X.select_dtypes(include=["object"]).columns:
        X[col] = X[col].replace({"": np.nan, "nan": np.nan, "None": np.nan})

    return X.loc[valid].reset_index(drop=True), y.loc[valid].reset_index(drop=True), split.loc[valid].reset_index(drop=True)


def build_pipeline(X_train, estimator, scale_numeric=False):
    numeric = X_train.select_dtypes(include=["number", "bool"]).columns.tolist()
    categorical = [c for c in X_train.columns if c not in numeric]

    numeric_steps = [("imputer", SimpleImputer(strategy="median"))]
    if scale_numeric:
        numeric_steps.append(("scaler", StandardScaler()))
    num_pipe = Pipeline(numeric_steps)
    cat_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore")),
    ])
    prep = ColumnTransformer([
        ("numeric", num_pipe, numeric),
        ("categorical", cat_pipe, categorical),
    ])
    return Pipeline([("preprocessor", prep), ("model", estimator)])


def evaluate_classifier(model, X_test, y_test, name):
    pred = model.predict(X_test)
    labels = sorted(pd.unique(pd.concat([y_test, pd.Series(pred)]).astype(str)))
    cm = confusion_matrix(y_test, pred, labels=labels)
    report = classification_report(y_test, pred, output_dict=True, zero_division=0)
    result = {
        "model": name, "task": "classification",
        "accuracy": float(accuracy_score(y_test, pred)),
        "macro_f1": float(f1_score(y_test, pred, average="macro", zero_division=0)),
        "weighted_f1": float(f1_score(y_test, pred, average="weighted", zero_division=0)),
        "labels": labels, "confusion_matrix": cm.tolist(),
        "classification_report": report,
    }
    print(f"\n== {name} ==")
    print(f"Accuracy: {result['accuracy']:.4f} | Macro F1: {result['macro_f1']:.4f} | Weighted F1: {result['weighted_f1']:.4f}")
    print(classification_report(y_test, pred, zero_division=0))
    print("Confusion matrix labels:", labels, "\n", cm)
    return result


def evaluate_regressor(model, X_test, y_test, name):
    pred = model.predict(X_test)
    result = {
        "model": name, "task": "regression",
        "mae": float(mean_absolute_error(y_test, pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_test, pred))),
        "r2": float(r2_score(y_test, pred)),
    }
    print(f"\n== {name} ==")
    print(f"MAE: {result['mae']:.4f} | RMSE: {result['rmse']:.4f} | R2: {result['r2']:.4f}")
    return result


def main():
    data = load_merge()
    print(f"Loaded {len(data)} sleep sessions. Split counts: {data['Chronological_Split'].value_counts().to_dict()}")

    specs = [
        ("sleep_quality_gradient_boosting_classifier", "Sleep_Quality_Category", "classification",
         GradientBoostingClassifier(n_estimators=100, learning_rate=0.1, max_depth=3, random_state=42), False),
        ("sleep_risk_random_forest_classifier", "Sleep_Health_Risk_Category", "classification",
         RandomForestClassifier(n_estimators=300, min_samples_leaf=2, class_weight="balanced", random_state=42, n_jobs=-1), False),
        ("sleep_quality_gradient_boosting_regressor", "Sleep_Quality_Score", "regression",
         GradientBoostingRegressor(n_estimators=150, learning_rate=0.05, max_depth=3, loss="squared_error", random_state=42), False),
        ("sleep_quality_logistic_regression", "Sleep_Quality_Category", "classification",
         LogisticRegression(max_iter=2000, class_weight="balanced", random_state=42), True),
        ("sleep_quality_random_forest_regressor", "Sleep_Quality_Score", "regression",
         RandomForestRegressor(n_estimators=300, min_samples_leaf=2, random_state=42, n_jobs=-1), False),
    ]

    results = []
    for name, target, kind, estimator, scale in specs:
        X, y, split = make_features(data, target)
        train_mask, test_mask = split.eq("train"), split.eq("test")
        X_train, X_test = X.loc[train_mask], X.loc[test_mask]
        y_train, y_test = y.loc[train_mask], y.loc[test_mask]
        if X_train.empty or X_test.empty:
            raise ValueError(f"{name}: train/test partition empty.")

        model = build_pipeline(X_train, estimator, scale_numeric=scale)
        model.fit(X_train, y_train)
        print(f"\nTraining {name}: train={len(X_train)}, test={len(X_test)}, features={X_train.shape[1]}")

        metrics = evaluate_classifier(model, X_test, y_test, name) if kind == "classification" else evaluate_regressor(model, X_test, y_test, name)
        metrics.update({"target": target, "train_rows": int(len(X_train)), "test_rows": int(len(X_test)), "raw_feature_count": int(X_train.shape[1]), "split_method": "Chronological_Split"})
        results.append(metrics)

        model_path = MODEL_DIR / f"{name}.joblib"
        joblib.dump(model, model_path)
        metadata = {
            "model_name": name, "target": target, "task": kind,
            "raw_input_features": X_train.columns.tolist(),
            "train_rows": int(len(X_train)), "test_rows": int(len(X_test)),
            "split_method": "Chronological_Split",
            "note": "Trained on synthetic sleep data; outputs are not clinical diagnoses."
        }
        (MODEL_DIR / f"{name}_metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
        print("Saved:", model_path)

    # Detailed metrics JSON and compact model comparison CSV.
    (REPORT_DIR / "evaluation_results.json").write_text(json.dumps(results, indent=2, default=str), encoding="utf-8")
    summary = []
    for r in results:
        row = {key: r[key] for key in ["model", "target", "task"]}
        for metric in ["accuracy", "macro_f1", "weighted_f1", "mae", "rmse", "r2"]:
            if metric in r:
                row[metric] = r[metric]
        summary.append(row)
    pd.DataFrame(summary).to_csv(REPORT_DIR / "model_comparison.csv", index=False)

    print("\nFinished. Models saved under:", MODEL_DIR)
    print("Detailed metrics:", REPORT_DIR / "evaluation_results.json")
    print("Comparison CSV:", REPORT_DIR / "model_comparison.csv")
    print("Note: evaluation reflects agreement with synthetic labels, not clinical validity.")


if __name__ == "__main__":
    main()
