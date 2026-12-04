import type {
  QuestionnaireFormState,
  ScheduleConsistencyLabel,
  SleepHealthRiskCategory,
  SleepQualityCategory,
  SleepSessionRecord,
} from '../types/sleep';

/**
 * Calculates BMI rounded to 1 decimal place when valid height (cm) and weight (kg) are provided.
 */
export function calculateBmi(heightCm?: number, weightKg?: number): number | undefined {
  if (
    typeof heightCm !== 'number' ||
    typeof weightKg !== 'number' ||
    !Number.isFinite(heightCm) ||
    !Number.isFinite(weightKg) ||
    heightCm <= 50 ||
    weightKg <= 20
  ) {
    return undefined;
  }
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

/**
 * Parses HH:mm string to total minutes from midnight (0 - 1439).
 */
export function parseTimeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':');
  if (parts.length !== 2) return 0;
  const hours = Number(parts[0]);
  const mins = Number(parts[1]);
  if (!Number.isFinite(hours) || !Number.isFinite(mins)) return 0;
  return ((hours % 24) + 24) % 24 * 60 + Math.max(0, Math.min(59, mins));
}

/**
 * Calculates elapsed minutes between bedtime and wake-up time, properly handling overnight schedules.
 */
export function calculateMinutesBetween(bedtime: string, wakeUpTime: string): number {
  const start = parseTimeToMinutes(bedtime);
  const end = parseTimeToMinutes(wakeUpTime);
  if (end >= start) {
    return end - start;
  }
  return 24 * 60 - start + end;
}

/**
 * Adds minutes to a 24h HH:mm string and wraps across midnight.
 */
export function addMinutesToTime(timeStr: string, minutesToAdd: number): string {
  const base = parseTimeToMinutes(timeStr);
  const wrapped = ((base + Math.round(minutesToAdd)) % 1440 + 1440) % 1440;
  const hh = Math.floor(wrapped / 60)
    .toString()
    .padStart(2, '0');
  const mm = (wrapped % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDurationMin(totalMinutes: number | null | undefined): string {
  if (typeof totalMinutes !== 'number' || !Number.isFinite(totalMinutes) || totalMinutes < 0) {
    return '—';
  }
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h 0m`;
  return `${hours}h ${mins}m`;
}

export function formatTimeDisplay(time24: string): string {
  if (!time24 || !time24.includes(':')) return '—';
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '—';
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}

export function formatReadableDate(dateStr: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export interface ValidatedSleepStages {
  available: boolean;
  remMin: number;
  deepMin: number;
  lightMin: number;
  remPct: number;
  deepPct: number;
  lightPct: number;
}

/**
 * Computes sleep stage percentages solely from valid non-negative stage durations.
 * Never fabricates stage breakdown when wearable stage measurements are absent.
 */
export function computeSleepStages(
  remMin: number | null | undefined,
  deepMin: number | null | undefined,
  lightMin: number | null | undefined
): ValidatedSleepStages {
  const valid =
    typeof remMin === 'number' &&
    Number.isFinite(remMin) &&
    remMin >= 0 &&
    typeof deepMin === 'number' &&
    Number.isFinite(deepMin) &&
    deepMin >= 0 &&
    typeof lightMin === 'number' &&
    Number.isFinite(lightMin) &&
    lightMin >= 0;

  if (!valid) {
    return {
      available: false,
      remMin: 0,
      deepMin: 0,
      lightMin: 0,
      remPct: 0,
      deepPct: 0,
      lightPct: 0,
    };
  }

  const total = remMin + deepMin + lightMin;
  if (total <= 0) {
    return {
      available: false,
      remMin: 0,
      deepMin: 0,
      lightMin: 0,
      remPct: 0,
      deepPct: 0,
      lightPct: 0,
    };
  }

  const remPct = Math.round((remMin / total) * 100);
  const deepPct = Math.round((deepMin / total) * 100);
  const lightPct = Math.max(0, 100 - remPct - deepPct);

  return {
    available: true,
    remMin,
    deepMin,
    lightMin,
    remPct,
    deepPct,
    lightPct,
  };
}

// Questionnaire categorical mappers (user-reported estimates)
export function mapLatencyMinutes(cat: QuestionnaireFormState['latencyCategory']): number {
  switch (cat) {
    case 'lt15':
      return 10;
    case '15to30':
      return 22;
    case '30to60':
      return 45;
    case 'gt60':
      return 70;
  }
}

export function mapAwakeningsCount(cat: QuestionnaireFormState['awakeningsCategory']): number {
  switch (cat) {
    case '0':
      return 0;
    case '1to2':
      return 1;
    case '3to4':
      return 3;
    case '5plus':
      return 5;
  }
}

export function mapDailyScreenHours(cat: QuestionnaireFormState['dailyScreenCategory']): number {
  switch (cat) {
    case 'lt2':
      return 1.5;
    case '2to4':
      return 3.0;
    case '4to6':
      return 5.0;
    case 'gt6':
      return 7.5;
  }
}

export function mapBedScreenMinutes(cat: QuestionnaireFormState['bedScreenCategory']): number {
  switch (cat) {
    case 'none':
      return 0;
    case 'lt15':
      return 10;
    case '15to30':
      return 22;
    case '30to60':
      return 45;
    case 'gt60':
      return 75;
  }
}

export function mapCaffeineMg(cat: QuestionnaireFormState['caffeineCategory']): number {
  switch (cat) {
    case 'none':
      return 0;
    case 'one':
      return 95;
    case 'two':
      return 190;
    case 'threePlus':
      return 285;
  }
}

export function mapExerciseMinutes(cat: QuestionnaireFormState['exerciseCategory']): number {
  switch (cat) {
    case 'none':
      return 0;
    case 'lt30':
      return 20;
    case '30to60':
      return 45;
    case 'gt60':
      return 75;
  }
}

export function mapNapMinutes(cat: QuestionnaireFormState['napCategory']): number {
  switch (cat) {
    case 'none':
      return 0;
    case 'lt30':
      return 20;
    case '30to60':
      return 45;
    case 'gt60':
      return 75;
  }
}

export function mapNoiseDb(cat: QuestionnaireFormState['noiseCategory']): number {
  switch (cat) {
    case 'very_quiet':
      return 30;
    case 'slightly_noisy':
      return 42;
    case 'moderately_noisy':
      return 56;
    case 'very_noisy':
      return 68;
  }
}

export function mapTemperatureC(cat: QuestionnaireFormState['temperatureCategory']): number {
  switch (cat) {
    case 'cold':
      return 15;
    case 'comfortable':
      return 19;
    case 'warm':
      return 23;
    case 'hot':
      return 27;
  }
}

function circularTimeDistanceMin(timeA: string, timeB: string): number {
  const a = parseTimeToMinutes(timeA);
  const b = parseTimeToMinutes(timeB);
  const diff = Math.abs(a - b);
  return Math.min(diff, 1440 - diff);
}

/**
 * Computes Sleep Irregularity Score (0-100) comparing bedtime and wake-up time against recent history.
 */
export function computeSleepIrregularityScore(
  bedtime: string,
  wakeUpTime: string,
  recentRecords: SleepSessionRecord[]
): number {
  const windowRecords = recentRecords.slice(0, 7);
  if (windowRecords.length === 0) {
    // Baseline estimate relative to typical 23:00 bedtime / 07:00 wake-up when no prior history exists
    const bedDrift = circularTimeDistanceMin(bedtime, '23:00');
    const wakeDrift = circularTimeDistanceMin(wakeUpTime, '07:00');
    return Math.min(100, Math.round(((bedDrift + wakeDrift) / 2) * 0.45));
  }

  const totalBedDiff = windowRecords.reduce(
    (sum, rec) => sum + circularTimeDistanceMin(bedtime, rec.Bedtime),
    0
  );
  const totalWakeDiff = windowRecords.reduce(
    (sum, rec) => sum + circularTimeDistanceMin(wakeUpTime, rec.Wake_Up_Time),
    0
  );

  const avgDriftMin = (totalBedDiff + totalWakeDiff) / (2 * windowRecords.length);
  // 0 min drift -> ~8, 60 min avg drift -> ~48, 120+ min -> ~88-100
  return Math.max(5, Math.min(100, Math.round(avgDriftMin * 0.72 + 8)));
}

export function getQualityCategory(score: number): SleepQualityCategory {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Fair';
  return 'Poor';
}

export function getHealthRiskCategory(
  irregularityScore: number,
  qualityScore: number,
  totalSleepMin: number
): SleepHealthRiskCategory {
  if (irregularityScore >= 60 || qualityScore < 50 || totalSleepMin < 330) {
    return 'Elevated Irregularity';
  }
  if (irregularityScore >= 35 || qualityScore < 70 || totalSleepMin < 390) {
    return 'Moderate Attention';
  }
  return 'Low Risk';
}

export function getScheduleConsistencyLabel(
  irregularityScore: number
): ScheduleConsistencyLabel {
  if (irregularityScore < 30) return 'Consistent';
  if (irregularityScore < 60) return 'Slightly Variable';
  return 'Irregular';
}

/**
 * Builds a complete SleepSessionRecord using transparent demo estimation heuristics
 * when no backend ML prediction endpoint is available.
 */
export function buildSleepRecordFromQuestionnaire(
  form: QuestionnaireFormState,
  userId: string,
  existingRecords: SleepSessionRecord[]
): SleepSessionRecord {
  const timeInBedMin = Math.max(60, calculateMinutesBetween(form.bedtime, form.wakeUpTime));
  const latencyMin = mapLatencyMinutes(form.latencyCategory);
  const awakeningsCount = mapAwakeningsCount(form.awakeningsCategory);
  const wasoMin = awakeningsCount * 10;

  const totalSleepDurationMin = Math.max(30, timeInBedMin - latencyMin - wasoMin);
  const sleepOnsetTime = addMinutesToTime(form.bedtime, latencyMin);
  const sleepEfficiencyPercent = Math.min(
    99,
    Math.max(35, Math.round((totalSleepDurationMin / timeInBedMin) * 100))
  );
  const sleepCycleCount = Math.max(1, Math.round(totalSleepDurationMin / 90));

  const dailyScreenHours = mapDailyScreenHours(form.dailyScreenCategory);
  const bedScreenMin = mapBedScreenMinutes(form.bedScreenCategory);
  const caffeineMg = mapCaffeineMg(form.caffeineCategory);
  const exerciseMin = mapExerciseMinutes(form.exerciseCategory);
  const napMin = mapNapMinutes(form.napCategory);
  const noiseDb = mapNoiseDb(form.noiseCategory);
  const tempC = mapTemperatureC(form.temperatureCategory);

  const priorRecords = existingRecords.filter((r) => r.Date !== form.date);
  const irregularityScore = computeSleepIrregularityScore(
    form.bedtime,
    form.wakeUpTime,
    priorRecords
  );

  // Transparent heuristic demo score (0-100) — clearly labelled as demo_estimator
  let score = 78;
  // Duration impact (optimal 420-540 min)
  if (totalSleepDurationMin >= 420 && totalSleepDurationMin <= 540) {
    score += 10;
  } else if (totalSleepDurationMin >= 360) {
    score += 2;
  } else if (totalSleepDurationMin >= 300) {
    score -= 12;
  } else {
    score -= 22;
  }

  // Efficiency & awakenings impact
  score += Math.round((sleepEfficiencyPercent - 82) * 0.35);
  score -= awakeningsCount * 3;

  // Lifestyle factors
  if (bedScreenMin >= 60) score -= 7;
  else if (bedScreenMin >= 30) score -= 3;
  else if (bedScreenMin === 0) score += 3;

  if (caffeineMg >= 200) score -= 7;
  else if (caffeineMg >= 150) score -= 3;

  if (form.stressLevel >= 4) score -= 7;
  else if (form.stressLevel <= 2) score += 3;

  if (exerciseMin >= 30) score += 4;
  if (form.alcoholConsumption === 'Frequently') score -= 7;
  else if (form.alcoholConsumption === 'Occasionally') score -= 2;

  if (noiseDb >= 55) score -= 6;
  if (tempC < 16 || tempC > 24) score -= 4;
  if (irregularityScore >= 60) score -= 6;

  const clampedScore = Math.max(15, Math.min(98, Math.round(score)));
  const qualityCategory = getQualityCategory(clampedScore);
  const riskCategory = getHealthRiskCategory(
    irregularityScore,
    clampedScore,
    totalSleepDurationMin
  );

  // Validate wearable stages only if provided (never invent missing stage durations)
  const stageResult = form.wearableDataIncluded
    ? computeSleepStages(
        form.remDurationMin,
        form.deepSleepDurationMin,
        form.lightSleepDurationMin
      )
    : null;

  const hasValidStages = stageResult?.available === true;

  return {
    id: `sleep_${form.date}_${Date.now()}`,
    User_ID: userId,
    source: form.wearableDataIncluded ? 'wearable_demo' : 'manual',
    predictionSource: 'demo_estimator',
    estimatesUsed: true,
    Date: form.date,
    Bedtime: form.bedtime,
    Sleep_Onset_Time: sleepOnsetTime,
    Wake_Up_Time: form.wakeUpTime,
    Total_Sleep_Duration_Min: totalSleepDurationMin,
    Time_In_Bed_Min: timeInBedMin,
    Sleep_Onset_Latency_Min: latencyMin,
    Wake_After_Sleep_Onset_Min: wasoMin,
    Sleep_Efficiency_Percent: sleepEfficiencyPercent,
    Sleep_Cycle_Count: sleepCycleCount,
    Awakenings_Count: awakeningsCount,
    REM_Duration_Min: hasValidStages ? stageResult.remMin : null,
    REM_Percentage: hasValidStages ? stageResult.remPct : null,
    REM_Latency_Min: hasValidStages ? 82 : null,
    Deep_Sleep_Duration_Min: hasValidStages ? stageResult.deepMin : null,
    Deep_Sleep_Percentage: hasValidStages ? stageResult.deepPct : null,
    Light_Sleep_Duration_Min: hasValidStages ? stageResult.lightMin : null,
    Light_Sleep_Percentage: hasValidStages ? stageResult.lightPct : null,
    Average_Heart_Rate_BPM: form.wearableDataIncluded ? form.averageHeartRate : null,
    Resting_Heart_Rate_BPM: form.wearableDataIncluded ? form.restingHeartRate : null,
    Average_HRV_ms: form.wearableDataIncluded ? form.averageHrvMs : null,
    Average_Respiratory_Rate: form.wearableDataIncluded ? form.respiratoryRate : null,
    Blood_Oxygen_SpO2_Percent: form.wearableDataIncluded ? form.spo2Percent : null,
    Skin_Temperature_Deviation_C: form.wearableDataIncluded ? form.skinTempDeviationC : null,
    Daily_Screen_Time_Hours: dailyScreenHours,
    Screen_Time_Before_Bed_Min: bedScreenMin,
    Caffeine_Intake_Mg: caffeineMg,
    Exercise_Duration_Min: exerciseMin,
    Stress_Level: form.stressLevel,
    Alcohol_Consumption: form.alcoholConsumption,
    Nap_Duration_Min: napMin,
    Sleep_Environment_Noise_dB: noiseDb,
    Sleep_Environment_Temperature_C: tempC,
    Sleep_Quality_Score: clampedScore,
    Sleep_Quality_Category: qualityCategory,
    Sleep_Irregularity_Score: irregularityScore,
    Sleep_Health_Risk_Category: riskCategory,
  };
}
