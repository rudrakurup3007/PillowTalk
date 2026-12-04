"""Derived sleep values (frontend formulas, contract section 7) and irregularity (section 8)."""
from datetime import date

from ml import mappings as M

DAY = 1440


def js_round(x: float) -> int:
    """Math.round semantics (half up), unlike Python's banker's rounding."""
    return int(x + 0.5) if x >= 0 else -int(-x + 0.5)


def to_min(hhmm: str) -> int:
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


def to_hhmm(minutes: int) -> str:
    minutes %= DAY
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def circ_diff(a: int, b: int) -> int:
    d = abs(a - b) % DAY
    return min(d, DAY - d)


def time_in_bed(bed: int, wake: int) -> int:
    return (wake - bed) % DAY


def derive(bedtime: str, wake_time: str, latency_min: int, awakenings: int) -> dict:
    bed, wake = to_min(bedtime), to_min(wake_time)
    tib = time_in_bed(bed, wake)
    waso = awakenings * 10
    total = max(30, tib - latency_min - waso)
    eff = min(99, max(35, js_round(total / tib * 100))) if tib else 35
    return {
        "time_in_bed_min": tib,
        "waso_min": waso,
        "total_sleep_min": total,
        "sleep_onset_time": to_hhmm(bed + latency_min),
        "efficiency_pct": eff,
        "sleep_cycle_count": max(1, js_round(total / 90)),
    }


def stage_percentages(rem, deep, light) -> dict:
    """Only when all three stage minutes are supplied; otherwise all None."""
    if None in (rem, deep, light):
        return {"rem_pct": None, "deep_pct": None, "light_pct": None}
    s = rem + deep + light
    if s <= 0:
        return {"rem_pct": None, "deep_pct": None, "light_pct": None}
    return {k: js_round(v / s * 100) for k, v in (("rem_pct", rem), ("deep_pct", deep), ("light_pct", light))}


def irregularity(bedtime: str, wake_time: str, earlier: list[tuple[str, str]]):
    """earlier = (bedtime, wake) of up to 7 earlier-dated nights. Returns (score, warning|None).
    Version 1.0, same as the frontend formula."""
    bed, wake = to_min(bedtime), to_min(wake_time)
    if not earlier:
        drift = (circ_diff(bed, 23 * 60) + circ_diff(wake, 7 * 60)) / 2
        score = min(100, js_round(drift * 0.45))
        return score, "First night: irregularity is a baseline estimate against 23:00 bedtime and 07:00 wake time."
    prev = earlier[:7]
    bed_avg = sum(circ_diff(bed, to_min(b)) for b, _ in prev) / len(prev)
    wake_avg = sum(circ_diff(wake, to_min(w)) for _, w in prev) / len(prev)
    avg = (bed_avg + wake_avg) / 2
    return min(100, max(5, js_round(avg * 0.72 + 8))), None


def build_warnings(*, has_stages_or_body: bool, noise: float, temp: float, caffeine_cat: str,
                   age: int, bmi: float | None) -> list[str]:
    w = []
    if not has_stages_or_body:
        w.append("Estimated without sleep-stage and body measurements.")
    if noise < 25 or noise > 61:
        w.append("Noise level is outside the range the models were trained on (25-61 dB).")
    if temp < 19 or temp > 31:
        w.append("Room temperature is outside the range the models were trained on (19-31 C).")
    if caffeine_cat == "none":
        w.append("Training data had no zero-caffeine nights; this estimate may be less reliable.")
    if age < 20 or age > 78:
        w.append("Age is outside the range the models were trained on (20-78).")
    if bmi is not None and (bmi < 16 or bmi > 36):
        w.append("BMI is outside the range the models were trained on (16-36).")
    return w


def bmi_of(height_cm, weight_kg):
    if height_cm and weight_kg:
        return round(weight_kg / ((height_cm / 100) ** 2), 1)
    return None


def max_session_date(today: date) -> date:
    from datetime import timedelta
    return today + timedelta(days=1)
