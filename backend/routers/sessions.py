from datetime import date as Date, datetime, time, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from config import get_settings
from database import get_db
from errors import ApiError
from ml import mappings as M
from models.tables import Recommendation, SleepPrediction, SleepSession, User
from routers.deps import current_user, get_ml
from schemas.api import SessionIn
from services import recommendation_service as R
from services import sleep_service as S
from services.serializers import session_out

router = APIRouter(prefix="/api/sleep-sessions", tags=["sessions"])


def _fail(field: str, msg: str):
    raise ApiError(422, "validation_error", "Please check the highlighted fields.", {field: msg})


def _time(hhmm: str | None):
    if not hhmm:
        return None
    h, m = hhmm.split(":")
    return time(int(h), int(m))


@router.post("", status_code=201)
def submit_night(body: SessionIn, user: User = Depends(current_user), db: Session = Depends(get_db),
                 ml=Depends(get_ml)):
    cfg = get_settings()

    # --- validation that needs more than one field ---
    if body.date > S.max_session_date(Date.today()):
        _fail("date", "Date cannot be in the future.")
    if db.scalar(select(SleepSession.session_id).where(SleepSession.user_id == user.user_id,
                                                      SleepSession.session_date == body.date)):
        raise ApiError(409, "duplicate_session", "A session already exists for that date.")

    latency = M.LATENCY[body.latencyCategory]
    awak = M.AWAKENINGS[body.awakeningsCategory]
    d = S.derive(body.bedtime, body.wakeUpTime, latency, awak)
    tib = d["time_in_bed_min"]
    if tib < 60:
        _fail("wakeUpTime", "Time in bed must be at least 1 hour.")
    if tib > 960:
        _fail("wakeUpTime", "Time in bed must be at most 16 hours.")

    # --- wearable fields only count when the flag is set ---
    w = body.wearableDataIncluded
    pick = (lambda v: v if w else None)
    rem, deep, light = pick(body.remDurationMin), pick(body.deepSleepDurationMin), pick(body.lightSleepDurationMin)
    stages = [rem, deep, light]
    if any(x is not None for x in stages) and any(x is None for x in stages):
        _fail("remDurationMin", "Provide all three sleep stage durations or none.")
    if all(x is not None for x in stages) and sum(stages) > tib - latency:
        _fail("remDurationMin", "Stage minutes cannot exceed time in bed minus time to fall asleep.")
    pct = S.stage_percentages(rem, deep, light)
    hr, rhr, hrv = pick(body.averageHeartRate), pick(body.restingHeartRate), pick(body.averageHrvMs)
    resp, spo2, skin = pick(body.respiratoryRate), pick(body.spo2Percent), pick(body.skinTempDeviationC)
    has_extra = any(x is not None for x in (rem, hr, rhr, hrv, resp, spo2, skin))

    # --- numbers from categories ---
    caffeine = M.CAFFEINE[body.caffeineCategory]
    last_caf = None if body.caffeineCategory == "none" else body.lastCaffeineTime
    screen_h, bed_screen = M.DAILY_SCREEN_H[body.dailyScreenCategory], M.BED_SCREEN[body.bedScreenCategory]
    exercise, nap = M.EXERCISE[body.exerciseCategory], M.NAP[body.napCategory]
    noise, temp = M.NOISE[body.noiseCategory], M.TEMPERATURE[body.temperatureCategory]

    # --- irregularity from up to 7 earlier-dated nights ---
    earlier = db.execute(
        select(SleepSession.bedtime, SleepSession.wake_up_time, SleepSession.session_id)
        .where(SleepSession.user_id == user.user_id, SleepSession.session_date < body.date)
        .order_by(SleepSession.session_date.desc()).limit(7)).all()
    irr, irr_warning = S.irregularity(body.bedtime, body.wakeUpTime,
                                      [(b.strftime("%H:%M"), w_.strftime("%H:%M")) for b, w_, _ in earlier])
    prev_score = None
    if earlier:
        prev_score = db.scalar(select(SleepPrediction.quality_score).where(SleepPrediction.session_id == earlier[0][2]))

    # --- random mappings (fresh draw every submission; drawn values are saved in model_inputs) ---
    occ_model, occ_rand = M.map_occupation(user.occupation)
    alc_model, alc_rand = M.map_alcohol(body.alcoholConsumption)
    stress_model, stress_rand = M.map_stress(body.stressLevel)

    # --- predict BEFORE saving anything (failure => 503, nothing saved) ---
    model_values = {
        "Age": user.age, "Gender": M.gender_to_model(user.gender), "Occupation": occ_model,
        "BMI": user.bmi, "Bedtime": body.bedtime, "Sleep_Onset_Time": d["sleep_onset_time"],
        "Wake_Up_Time": body.wakeUpTime, "Last_Caffeine_Time": last_caf,
        "Total_Sleep_Duration_Min": d["total_sleep_min"], "Time_In_Bed_Min": tib,
        "Sleep_Onset_Latency_Min": latency, "Wake_After_Sleep_Onset_Min": d["waso_min"],
        "Sleep_Efficiency_Percent": d["efficiency_pct"], "Sleep_Cycle_Count": d["sleep_cycle_count"],
        "Awakenings_Count": awak,
        "REM_Duration_Min": rem, "REM_Percentage": pct["rem_pct"], "REM_Latency_Min": None,
        "Deep_Sleep_Duration_Min": deep, "Deep_Sleep_Percentage": pct["deep_pct"],
        "Light_Sleep_Duration_Min": light, "Light_Sleep_Percentage": pct["light_pct"],
        "Average_Heart_Rate_BPM": hr, "Resting_Heart_Rate_BPM": rhr, "Average_HRV_ms": hrv,
        "Average_Respiratory_Rate": resp, "Blood_Oxygen_SpO2_Percent": spo2, "Skin_Temperature_Deviation_C": skin,
        "Daily_Screen_Time_Hours": screen_h, "Screen_Time_Before_Bed_Min": bed_screen, "Caffeine_Intake_Mg": caffeine,
        "Exercise_Duration_Min": exercise, "Stress_Level": stress_model,
        "Alcohol_Consumption": alc_model, "Nap_Duration_Min": nap,
        "Sleep_Environment_Noise_dB": noise, "Sleep_Environment_Temperature_C": temp,
    }
    pred = ml.predict(model_values)
    score = pred["score"]
    quality = M.quality_from_score(score, cfg.quality_excellent, cfg.quality_good, cfg.quality_fair)

    warnings = S.build_warnings(has_stages_or_body=has_extra, noise=noise, temp=temp,
                                caffeine_cat=body.caffeineCategory, age=user.age, bmi=user.bmi)
    for flag, label, ui, mv in ((occ_rand, "Occupation", user.occupation, occ_model),
                                (alc_rand, "Alcohol", body.alcoholConsumption, alc_model),
                                (stress_rand, "Stress", body.stressLevel, stress_model)):
        if flag:
            warnings.append(M.randomised_warning(label, ui, mv))
    if irr_warning:
        warnings.append(irr_warning)

    recs = R.evaluate({
        "bed_screen_min": bed_screen, "irregularity": irr, "total_sleep_min": d["total_sleep_min"],
        "risk_category": pred["risk_model"], "caffeine_mg": caffeine, "stress_level": body.stressLevel,
        "noise_db": noise, "efficiency_pct": d["efficiency_pct"], "score": score, "prev_score": prev_score,
    }, cfg)

    # --- one transaction ---
    s = SleepSession(
        user_id=user.user_id, session_date=body.date, source="wearable_demo" if w else "manual",
        bedtime=_time(body.bedtime), sleep_onset_time=_time(d["sleep_onset_time"]), wake_up_time=_time(body.wakeUpTime),
        total_sleep_min=d["total_sleep_min"], time_in_bed_min=tib, onset_latency_min=latency, waso_min=d["waso_min"],
        efficiency_pct=d["efficiency_pct"], sleep_cycle_count=d["sleep_cycle_count"], awakenings_count=awak,
        rem_min=rem, rem_pct=pct["rem_pct"], rem_latency_min=None, deep_min=deep, deep_pct=pct["deep_pct"],
        light_min=light, light_pct=pct["light_pct"], avg_heart_rate=hr, resting_heart_rate=rhr, avg_hrv_ms=hrv,
        respiratory_rate=resp, spo2_pct=spo2, skin_temp_dev_c=skin, daily_screen_hours=screen_h,
        bed_screen_min=bed_screen, caffeine_mg=caffeine, last_caffeine_time=_time(last_caf), exercise_min=exercise,
        stress_level=body.stressLevel, alcohol=body.alcoholConsumption, nap_min=nap, noise_db=noise, room_temp_c=temp,
        raw_answers=body.model_dump(mode="json"),
    )
    s.prediction = SleepPrediction(
        quality_score=score, quality_category=quality, classifier_category=pred["classifier_category"],
        risk_category=pred["risk_model"], irregularity_score=irr, warnings=warnings,
        imputed_features=pred["imputed"], model_inputs=pred["model_inputs"], model_versions=pred["versions"])
    s.recommendations = [Recommendation(rule_id=r["ruleId"], category=r["category"], title=r["title"],
                                        recommendation_text=r["explanation"], priority=r["priority"]) for r in recs]
    try:
        db.add(s)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ApiError(409, "duplicate_session", "A session already exists for that date.")
    return {"session": session_out(s)}
