from types import SimpleNamespace as NS
from services import recommendation_service as R

CFG = NS(rule_short_sleep_min=360, rule_screen_bed_min=60, rule_caffeine_mg=200, rule_noise_db=55,
         rule_efficiency_pct=85, rule_stress_level=4, rule_irregularity=60)
QUIET = dict(bed_screen_min=0, irregularity=10, total_sleep_min=450, risk_category="Low", caffeine_mg=0,
             stress_level=1, noise_db=30, efficiency_pct=95, score=70, prev_score=None)


def ids(**o):
    return [r["ruleId"] for r in R.evaluate({**QUIET, **o}, CFG, limit=99)]


def test_thresholds_inclusive_and_exclusive():
    assert "RULE_1_SCREEN_TIME" in ids(bed_screen_min=60) and "RULE_1_SCREEN_TIME" not in ids(bed_screen_min=59)
    assert "RULE_4_SHORT_SLEEP" in ids(total_sleep_min=359) and "RULE_4_SHORT_SLEEP" not in ids(total_sleep_min=360)
    assert "RULE_2_CAFFEINE" in ids(caffeine_mg=200) and "RULE_2_CAFFEINE" not in ids(caffeine_mg=190)
    assert "RULE_5_STRESS" in ids(stress_level=4) and "RULE_5_STRESS" not in ids(stress_level=3)
    assert "RULE_6_NOISY_ENVIRONMENT" in ids(noise_db=55) and "RULE_6_NOISY_ENVIRONMENT" not in ids(noise_db=54)
    assert "RULE_8_LOW_EFFICIENCY" in ids(efficiency_pct=84) and "RULE_8_LOW_EFFICIENCY" not in ids(efficiency_pct=85)
    assert "RULE_3_SLEEP_IRREGULARITY" in ids(irregularity=60) and "RULE_3_SLEEP_IRREGULARITY" not in ids(irregularity=59)
    assert "RULE_9_HIGH_RISK_PATTERN" in ids(risk_category="High")
    assert "RULE_7_POSITIVE_REINFORCEMENT" in ids(prev_score=60, score=61) and "RULE_7_POSITIVE_REINFORCEMENT" not in ids(prev_score=70)


def test_cap_and_order():
    out = R.evaluate({**QUIET, "bed_screen_min": 90, "total_sleep_min": 300, "caffeine_mg": 285,
                      "stress_level": 5, "irregularity": 80}, CFG)
    assert [r["ruleId"] for r in out] == ["RULE_1_SCREEN_TIME", "RULE_3_SLEEP_IRREGULARITY", "RULE_4_SHORT_SLEEP"]
