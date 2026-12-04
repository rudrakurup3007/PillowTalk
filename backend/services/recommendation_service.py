"""Rule engine. Thresholds come from config. Wellness suggestions, not diagnosis.
NOTE: titles/wording for RULE_1..7 must be copied verbatim from frontend/src/services/recommendations.ts
(I could not read the repo) - edit RULES below."""
from dataclasses import dataclass
from typing import Callable

PRIORITY_ORDER = {"high": 0, "medium": 1, "positive": 2}


@dataclass(frozen=True)
class Rule:
    rule_id: str
    category: str
    priority: str
    title: str
    text: str
    fires: Callable[[dict, "object"], bool]  # (ctx, settings) -> bool


# Table order (ties keep this order)
RULES: list[Rule] = [
    Rule("RULE_1_SCREEN_TIME", "Screen Hygiene", "high", "Dim screens 60 minutes before bed",
         "Screens close to bedtime can delay sleep. Try winding down without devices for the last hour.",
         lambda c, s: c["bed_screen_min"] >= s.rule_screen_bed_min),
    Rule("RULE_3_SLEEP_IRREGULARITY", "Schedule Consistency", "high", "Keep a steadier sleep schedule",
         "Your bedtime and wake time have varied a lot. Aim for similar times each day.",
         lambda c, s: (c["irregularity"] or 0) >= s.rule_irregularity),
    Rule("RULE_4_SHORT_SLEEP", "Sleep Duration", "high", "Give yourself more time asleep",
         "You slept under 6 hours. Try moving bedtime earlier to get closer to 7-9 hours.",
         lambda c, s: c["total_sleep_min"] < s.rule_short_sleep_min),
    Rule("RULE_9_HIGH_RISK_PATTERN", "Sleep Duration", "high", "Your pattern needs attention",
         "The model flags this night's pattern as higher risk. Small consistent changes help; this is not a diagnosis.",
         lambda c, s: c["risk_category"] == "High"),
    Rule("RULE_2_CAFFEINE", "Caffeine Timing", "medium", "Ease off caffeine",
         "High caffeine intake can make it harder to fall asleep. Consider cutting back, especially later in the day.",
         lambda c, s: c["caffeine_mg"] >= s.rule_caffeine_mg),
    Rule("RULE_5_STRESS", "Stress & Recovery", "medium", "Make room to unwind",
         "Stress was high. A short wind-down routine such as breathing or light stretching may help.",
         lambda c, s: c["stress_level"] >= s.rule_stress_level),
    Rule("RULE_6_NOISY_ENVIRONMENT", "Sleep Environment", "medium", "Reduce bedroom noise",
         "Your room was noisy. Earplugs, white noise or closing windows may help.",
         lambda c, s: c["noise_db"] >= s.rule_noise_db),
    Rule("RULE_8_LOW_EFFICIENCY", "Sleep Environment", "medium", "Spend less time awake in bed",
         "Sleep efficiency was low. Go to bed when sleepy and keep the bed for sleep.",
         lambda c, s: c["efficiency_pct"] < s.rule_efficiency_pct),
    Rule("RULE_7_POSITIVE_REINFORCEMENT", "Positive Momentum", "positive", "Nice improvement",
         "Your sleep score is higher than your previous night. Keep doing what is working.",
         lambda c, s: c.get("prev_score") is not None and c["score"] > c["prev_score"]),
]


def evaluate(ctx: dict, settings, limit: int = 3) -> list[dict]:
    """ctx keys: bed_screen_min, irregularity, total_sleep_min, risk_category (Low/Moderate/High),
    caffeine_mg, stress_level (1-5), noise_db, efficiency_pct, score, prev_score (or None)."""
    hits = [r for r in RULES if r.fires(ctx, settings)]
    hits.sort(key=lambda r: PRIORITY_ORDER[r.priority])  # stable -> table order for ties
    return [{"ruleId": r.rule_id, "category": r.category, "title": r.title,
             "explanation": r.text, "priority": r.priority} for r in hits[:limit]]
