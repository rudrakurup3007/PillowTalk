from ml import mappings as M


def _n(v):
    """Whole floats -> int for tidy JSON; None stays None (never 0)."""
    if v is None:
        return None
    return int(v) if isinstance(v, float) and v.is_integer() else v


def _t(t):
    return t.strftime("%H:%M") if t else None


def profile_out(u) -> dict:
    return {
        "User_ID": str(u.user_id),
        "username": getattr(u, "username", None),
        "name": u.name,
        "Age": u.age,
        "Gender": u.gender,
        "Occupation": u.occupation,
        "heightCm": _n(u.height_cm),
        "weightKg": _n(u.weight_kg),
        "BMI": _n(u.bmi),
    }


def session_out(s) -> dict:
    p = s.prediction
    return {
        "id": str(s.session_id), "User_ID": str(s.user_id), "source": s.source,
        "predictionSource": "backend_api",
        "estimatesUsed": not (s.deep_min is not None or s.avg_heart_rate is not None or s.avg_hrv_ms is not None
                              or s.spo2_pct is not None or s.resting_heart_rate is not None),
        "Date": s.session_date.isoformat(), "Bedtime": _t(s.bedtime), "Sleep_Onset_Time": _t(s.sleep_onset_time),
        "Wake_Up_Time": _t(s.wake_up_time),
        "Total_Sleep_Duration_Min": s.total_sleep_min, "Time_In_Bed_Min": s.time_in_bed_min,
        "Sleep_Onset_Latency_Min": s.onset_latency_min, "Wake_After_Sleep_Onset_Min": s.waso_min,
        "Sleep_Efficiency_Percent": _n(s.efficiency_pct), "Sleep_Cycle_Count": s.sleep_cycle_count,
        "Awakenings_Count": s.awakenings_count,
        "REM_Duration_Min": s.rem_min, "REM_Percentage": _n(s.rem_pct), "REM_Latency_Min": s.rem_latency_min,
        "Deep_Sleep_Duration_Min": s.deep_min, "Deep_Sleep_Percentage": _n(s.deep_pct),
        "Light_Sleep_Duration_Min": s.light_min, "Light_Sleep_Percentage": _n(s.light_pct),
        "Average_Heart_Rate_BPM": _n(s.avg_heart_rate), "Resting_Heart_Rate_BPM": s.resting_heart_rate,
        "Average_HRV_ms": _n(s.avg_hrv_ms), "Average_Respiratory_Rate": _n(s.respiratory_rate),
        "Blood_Oxygen_SpO2_Percent": _n(s.spo2_pct), "Skin_Temperature_Deviation_C": _n(s.skin_temp_dev_c),
        "Daily_Screen_Time_Hours": _n(s.daily_screen_hours), "Screen_Time_Before_Bed_Min": s.bed_screen_min,
        "Caffeine_Intake_Mg": s.caffeine_mg, "Exercise_Duration_Min": s.exercise_min,
        "Stress_Level": s.stress_level, "Alcohol_Consumption": s.alcohol, "Nap_Duration_Min": s.nap_min,
        "Sleep_Environment_Noise_dB": _n(s.noise_db), "Sleep_Environment_Temperature_C": _n(s.room_temp_c),
        "Sleep_Quality_Score": p.quality_score, "Sleep_Quality_Category": p.quality_category,
        "Sleep_Irregularity_Score": p.irregularity_score,
        "Sleep_Health_Risk_Category": M.RISK_MODEL_TO_UI.get(p.risk_category, p.risk_category),
        "recommendations": [{"id": str(r.recommendation_id), "ruleId": r.rule_id, "category": r.category,
                             "title": r.title, "explanation": r.recommendation_text, "priority": r.priority}
                            for r in s.recommendations],
        "insufficientHistoryMessage": None,
        "warnings": p.warnings, "imputedFeatures": p.imputed_features,
    }


def prediction_out(s) -> dict:
    p = s.prediction
    return {"sessionId": str(s.session_id), "Sleep_Quality_Score": p.quality_score,
            "Sleep_Quality_Category": p.quality_category, "classifierCategory": p.classifier_category,
            "Sleep_Health_Risk_Category": M.RISK_MODEL_TO_UI.get(p.risk_category, p.risk_category),
            "Sleep_Irregularity_Score": p.irregularity_score, "warnings": p.warnings,
            "imputedFeatures": p.imputed_features, "modelVersions": p.model_versions,
            "createdAt": p.created_at.isoformat() if p.created_at else None}
