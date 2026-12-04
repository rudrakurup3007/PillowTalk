import type {
  Recommendation,
  RecommendationResult,
  SleepSessionRecord,
} from '../types/sleep';

const PRIORITY_RANK: Record<Recommendation['priority'], number> = {
  high: 3,
  medium: 2,
  positive: 1,
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Modular Rule-Based Sleep Insights Engine (MVP).
 * Designed with a stable RecommendationResult interface so it can later be
 * swapped or augmented by an agentic AI backend without modifying UI components.
 */
export function generateSleepRecommendations(
  latestRecord: SleepSessionRecord | null | undefined,
  previousRecord: SleepSessionRecord | null | undefined,
  totalRecordsCount: number
): RecommendationResult {
  if (!latestRecord) {
    return {
      recommendations: [],
      insufficientHistoryMessage:
        'Complete a sleep questionnaire to receive personalised sleep pattern insights.',
    };
  }

  const candidates: Recommendation[] = [];
  const seenRuleIds = new Set<string>();

  const addCandidate = (rec: Recommendation) => {
    if (seenRuleIds.has(rec.ruleId)) return;
    seenRuleIds.add(rec.ruleId);
    candidates.push(rec);
  };

  // RULE 1 — SCREEN TIME
  if (
    isFiniteNumber(latestRecord.Screen_Time_Before_Bed_Min) &&
    latestRecord.Screen_Time_Before_Bed_Min >= 60
  ) {
    addCandidate({
      id: `rec-screen-${latestRecord.id}`,
      ruleId: 'RULE_1_SCREEN_TIME',
      category: 'Screen Hygiene',
      title: 'Dim screens 60 minutes before bed',
      explanation: `You logged ${latestRecord.Screen_Time_Before_Bed_Min} minutes of screen exposure right before sleep. Stepping away from bright displays earlier can help natural melatonin onset.`,
      priority: 'high',
    });
  }

  // RULE 2 — CAFFEINE
  if (
    isFiniteNumber(latestRecord.Caffeine_Intake_Mg) &&
    latestRecord.Caffeine_Intake_Mg >= 200
  ) {
    addCandidate({
      id: `rec-caffeine-${latestRecord.id}`,
      ruleId: 'RULE_2_CAFFEINE',
      category: 'Caffeine Timing',
      title: 'Review afternoon caffeine intake',
      explanation: `Estimated caffeine intake reached ~${latestRecord.Caffeine_Intake_Mg} mg. Consider shifting your last caffeinated serving at least 8 hours before your target bedtime.`,
      priority: 'medium',
    });
  }

  // RULE 3 — SLEEP IRREGULARITY
  if (
    isFiniteNumber(latestRecord.Sleep_Irregularity_Score) &&
    latestRecord.Sleep_Irregularity_Score >= 60
  ) {
    addCandidate({
      id: `rec-irregularity-${latestRecord.id}`,
      ruleId: 'RULE_3_SLEEP_IRREGULARITY',
      category: 'Schedule Consistency',
      title: 'Anchor your bedtime and wake-up window',
      explanation: `Your sleep irregularity score is ${latestRecord.Sleep_Irregularity_Score}/100. Keeping bedtime and wake time within a 30-minute window supports steadier circadian rhythm.`,
      priority: 'high',
    });
  }

  // RULE 4 — SHORT SLEEP
  if (
    isFiniteNumber(latestRecord.Total_Sleep_Duration_Min) &&
    latestRecord.Total_Sleep_Duration_Min < 360
  ) {
    const hrs = (latestRecord.Total_Sleep_Duration_Min / 60).toFixed(1);
    addCandidate({
      id: `rec-short-sleep-${latestRecord.id}`,
      ruleId: 'RULE_4_SHORT_SLEEP',
      category: 'Sleep Duration',
      title: 'Allow more room for overnight rest',
      explanation: `Your recorded sleep duration was ${hrs} hours (under 6 hours). Reviewing your evening wind-down schedule to get into bed 30–45 minutes earlier can help restore recovery.`,
      priority: 'high',
    });
  }

  // RULE 5 — STRESS
  if (
    isFiniteNumber(latestRecord.Stress_Level) &&
    latestRecord.Stress_Level >= 4
  ) {
    addCandidate({
      id: `rec-stress-${latestRecord.id}`,
      ruleId: 'RULE_5_STRESS',
      category: 'Stress & Recovery',
      title: 'Add a calm wind-down ritual',
      explanation: `You rated your stress level at ${latestRecord.Stress_Level}/5. A 10–15 minute low-stimulation routine such as slow breathing or light reading can ease sleep onset.`,
      priority: 'medium',
    });
  }

  // RULE 6 — NOISY ENVIRONMENT
  if (
    isFiniteNumber(latestRecord.Sleep_Environment_Noise_dB) &&
    latestRecord.Sleep_Environment_Noise_dB >= 55
  ) {
    addCandidate({
      id: `rec-noise-${latestRecord.id}`,
      ruleId: 'RULE_6_NOISY_ENVIRONMENT',
      category: 'Sleep Environment',
      title: 'Reduce bedroom ambient noise',
      explanation: `Your sleep environment was estimated around ${latestRecord.Sleep_Environment_Noise_dB} dB. Using soft earplugs, heavy curtains, or steady low-level masking sound can cut micro-awakenings.`,
      priority: 'medium',
    });
  }

  // RULE 7 — POSITIVE REINFORCEMENT
  if (
    previousRecord &&
    isFiniteNumber(latestRecord.Sleep_Quality_Score) &&
    isFiniteNumber(previousRecord.Sleep_Quality_Score) &&
    latestRecord.Sleep_Quality_Score > previousRecord.Sleep_Quality_Score
  ) {
    const delta = latestRecord.Sleep_Quality_Score - previousRecord.Sleep_Quality_Score;
    addCandidate({
      id: `rec-positive-${latestRecord.id}`,
      ruleId: 'RULE_7_POSITIVE_REINFORCEMENT',
      category: 'Positive Momentum',
      title: `Sleep quality improved by +${delta} points`,
      explanation: `Your score rose from ${previousRecord.Sleep_Quality_Score} to ${latestRecord.Sleep_Quality_Score} compared with your previous session. Keep reinforcing the evening habits that worked well.`,
      priority: 'positive',
    });
  }

  // Sort highest priority first and cap at 3 most relevant recommendations
  const sorted = candidates
    .sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority])
    .slice(0, 3);

  const insufficientHistoryMessage =
    totalRecordsCount < 2 && sorted.length === 0
      ? 'More sleep records are needed for personalised pattern analysis. Log a few consecutive nights to uncover trends.'
      : null;

  return {
    recommendations: sorted,
    insufficientHistoryMessage,
  };
}
