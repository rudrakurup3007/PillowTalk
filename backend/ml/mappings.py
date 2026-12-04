"""All frontend-value -> model-value translations live here (contract sections 2 and 9, v2.0 revised).
Random picks exist ONLY for occupation, alcohol ('Occasionally') and stress. They use an injectable
random source so tests can fix it (set_rng). Gender and the category answers are never randomised."""
import random

# ---- injectable random source -------------------------------------------------------------
_rng = random.Random()


def set_rng(rng) -> None:
    """Inject any object with .choice(seq) (e.g. random.Random(0)) - used by tests."""
    global _rng
    _rng = rng


def get_rng():
    return _rng


# ---- occupation groups (editable: set_groups / OCCUPATION_GROUPS_JSON in .env) --------------
DEFAULT_OCCUPATION_GROUPS = {
    "Student": ["Student or part-time"],
    "Working Professional": ["Office or administrative", "Software or IT", "Sales or marketing",
                             "Teaching or education", "Healthcare (nursing or clinical)", "Other professional"],
    "Self-employed": ["Freelance or creative", "Construction or trades", "Retail or hospitality",
                      "Transport or logistics"],
    "Other": ["Other professional", "Retired", "Manufacturing (shift work)", "Emergency services or security"],
}
OCCUPATION_GROUPS = {k: list(v) for k, v in DEFAULT_OCCUPATION_GROUPS.items()}


def set_groups(groups: dict) -> None:
    for k in DEFAULT_OCCUPATION_GROUPS:
        if not groups.get(k):
            raise ValueError(f"Occupation group '{k}' must list at least one model occupation")
    OCCUPATION_GROUPS.clear()
    OCCUPATION_GROUPS.update({k: list(v) for k, v in groups.items()})


# ---- random mappings: each returns (model_value, was_randomised) ---------------------------
ALCOHOL_FIXED = {"Never": "No alcohol", "Frequently": "Heavy"}
ALCOHOL_OCCASIONALLY = ["Light", "Moderate"]  # 50/50
STRESS_PAIRS = {1: (1, 2), 2: (3, 4), 3: (5, 6), 4: (7, 8), 5: (9, 10)}


def map_occupation(ui: str) -> tuple[str, bool]:
    group = OCCUPATION_GROUPS[ui]
    return (group[0], False) if len(group) == 1 else (_rng.choice(group), True)


def map_alcohol(ui: str) -> tuple[str, bool]:
    if ui in ALCOHOL_FIXED:
        return ALCOHOL_FIXED[ui], False
    return _rng.choice(ALCOHOL_OCCASIONALLY), True


def map_stress(ui_value: int) -> tuple[int, bool]:
    return _rng.choice(STRESS_PAIRS[ui_value]), True


def randomised_warning(field: str, ui_value, model_value) -> str:
    return f"{field} '{ui_value}' was randomly mapped to '{model_value}' for this estimate."


# ---- never randomised ----------------------------------------------------------------------
GENDERS_UI = {"Female", "Male", "Non-binary"}


def gender_to_model(ui: str | None):
    return ui if ui in GENDERS_UI else None  # None -> NaN -> pipeline imputes (never invented)


RISK_MODEL_TO_UI = {"Low": "Low Risk", "Moderate": "Moderate Attention", "High": "Elevated Irregularity"}
RISK_UI_TO_MODEL = {v: k for k, v in RISK_MODEL_TO_UI.items()}

# category -> one fixed midpoint (minutes / hours / mg / dB / C)
LATENCY = {"lt15": 10, "15to30": 22, "30to60": 45, "gt60": 70}
AWAKENINGS = {"0": 0, "1to2": 1, "3to4": 3, "5plus": 5}
DAILY_SCREEN_H = {"lt2": 1.5, "2to4": 3, "4to6": 5, "gt6": 7.5}
BED_SCREEN = {"none": 0, "lt15": 10, "15to30": 22, "30to60": 45, "gt60": 75}
CAFFEINE = {"none": 0, "one": 95, "two": 190, "threePlus": 285}
EXERCISE = {"none": 0, "lt30": 20, "30to60": 45, "gt60": 75}
NAP = EXERCISE
NOISE = {"very_quiet": 30, "slightly_noisy": 42, "moderately_noisy": 56, "very_noisy": 68}
TEMPERATURE = {"cold": 15, "comfortable": 19, "warm": 23, "hot": 27}


def quality_from_score(score: int, excellent=85, good=70, fair=50) -> str:
    if score >= excellent:
        return "Excellent"
    if score >= good:
        return "Good"
    if score >= fair:
        return "Fair"
    return "Poor"
