export type OccupationType =
  | 'Student'
  | 'Working Professional'
  | 'Self-employed'
  | 'Other';

export type GenderType =
  | 'Female'
  | 'Male'
  | 'Non-binary'
  | 'Prefer not to say'
  | '';

export type AlcoholConsumptionType = 'Never' | 'Occasionally' | 'Frequently';

export type SleepQualityCategory = 'Poor' | 'Fair' | 'Good' | 'Excellent';

export type SleepHealthRiskCategory =
  | 'Low Risk'
  | 'Moderate Attention'
  | 'Elevated Irregularity';

export type ScheduleConsistencyLabel =
  | 'Consistent'
  | 'Slightly Variable'
  | 'Irregular';

export type RecordDataSource = 'sample' | 'manual' | 'wearable_demo';

export type PredictionSource = 'demo_estimator' | 'backend_api';

export type ThemePreference = 'light' | 'dark' | 'system';

export type AppPage = 'dashboard' | 'questionnaire' | 'history' | 'settings';

export interface UserProfile {
  User_ID: string;
  username?: string;
  name: string;
  Age: number;
  Gender?: GenderType | null;
  Occupation: OccupationType;
  heightCm?: number | null;
  weightKg?: number | null;
  BMI?: number | null;
  avatarUrl?: string;
}

export interface SleepSessionRecord {
  id: string;
  User_ID: string;
  source: RecordDataSource;
  predictionSource: PredictionSource;
  estimatesUsed?: boolean;

  // SLEEP SESSION
  Date: string; // YYYY-MM-DD
  Bedtime: string; // HH:mm
  Sleep_Onset_Time: string; // HH:mm
  Wake_Up_Time: string; // HH:mm
  Total_Sleep_Duration_Min: number;
  Time_In_Bed_Min: number;
  Sleep_Onset_Latency_Min: number;
  Wake_After_Sleep_Onset_Min: number;
  Sleep_Efficiency_Percent: number;
  Sleep_Cycle_Count: number;
  Awakenings_Count: number;

  // SLEEP STAGES (null when wearable/stage measurements are unavailable)
  REM_Duration_Min: number | null;
  REM_Percentage: number | null;
  REM_Latency_Min: number | null;
  Deep_Sleep_Duration_Min: number | null;
  Deep_Sleep_Percentage: number | null;
  Light_Sleep_Duration_Min: number | null;
  Light_Sleep_Percentage: number | null;

  // PHYSIOLOGICAL DATA (null when wearable data is unavailable)
  Average_Heart_Rate_BPM: number | null;
  Resting_Heart_Rate_BPM: number | null;
  Average_HRV_ms: number | null;
  Average_Respiratory_Rate: number | null;
  Blood_Oxygen_SpO2_Percent: number | null;
  Skin_Temperature_Deviation_C: number | null;

  // LIFESTYLE
  Daily_Screen_Time_Hours: number;
  Screen_Time_Before_Bed_Min: number;
  Caffeine_Intake_Mg: number;
  Exercise_Duration_Min: number;
  Stress_Level: number; // 1-5
  Alcohol_Consumption: AlcoholConsumptionType;
  Nap_Duration_Min: number;
  Sleep_Environment_Noise_dB: number;
  Sleep_Environment_Temperature_C: number;

  // PREDICTION / ANALYSIS TARGETS
  Sleep_Quality_Score: number; // 0-100
  Sleep_Quality_Category: SleepQualityCategory;
  Sleep_Irregularity_Score: number; // 0-100
  Sleep_Health_Risk_Category: SleepHealthRiskCategory;
  recommendations?: Recommendation[];
  insufficientHistoryMessage?: string | null;
  warnings?: string[];
  imputedFeatures?: string[];

  // INTERNAL HELPER COLUMNS (never displayed in UI)
  Night_Index?: number;
  Irregularity_Window_Nights?: number;
}

export interface DataPreferences {
  wearableConnected: boolean;
  wearableModeLabel: string;
  allowLocalPersistence: boolean;
  includeDemoRecords: boolean;
}

export interface QuestionnaireFormState {
  // Step 1: Sleep Schedule
  date: string;
  bedtime: string;
  wakeUpTime: string;
  latencyCategory: 'lt15' | '15to30' | '30to60' | 'gt60';
  awakeningsCategory: '0' | '1to2' | '3to4' | '5plus';

  // Step 2: Lifestyle Habits
  dailyScreenCategory: 'lt2' | '2to4' | '4to6' | 'gt6';
  bedScreenCategory: 'none' | 'lt15' | '15to30' | '30to60' | 'gt60';
  caffeineCategory: 'none' | 'one' | 'two' | 'threePlus';
  exerciseCategory: 'none' | 'lt30' | '30to60' | 'gt60';
  stressLevel: number; // 1-5
  alcoholConsumption: AlcoholConsumptionType;
  napCategory: 'none' | 'lt30' | '30to60' | 'gt60';

  // Step 3: Sleep Environment
  noiseCategory: 'very_quiet' | 'slightly_noisy' | 'moderately_noisy' | 'very_noisy';
  temperatureCategory: 'cold' | 'comfortable' | 'warm' | 'hot';

  // Step 4: Physiological / Wearable Data (optional)
  wearableDataIncluded: boolean;
  wearableSourceLabel: string;
  averageHeartRate: number | null;
  restingHeartRate: number | null;
  averageHrvMs: number | null;
  respiratoryRate: number | null;
  spo2Percent: number | null;
  skinTempDeviationC: number | null;
  remDurationMin: number | null;
  deepSleepDurationMin: number | null;
  lightSleepDurationMin: number | null;
}

export interface ModelPredictionPayload {
  // USER PROFILE (sourced from Settings)
  User_ID: string;
  Age: number;
  Gender?: GenderType;
  Occupation: OccupationType;
  BMI?: number;
  // SLEEP SESSION & LIFESTYLE
  Date: string;
  Bedtime: string;
  Sleep_Onset_Time: string;
  Wake_Up_Time: string;
  Total_Sleep_Duration_Min: number;
  Time_In_Bed_Min: number;
  Sleep_Onset_Latency_Min: number;
  Wake_After_Sleep_Onset_Min: number;
  Sleep_Efficiency_Percent: number;
  Sleep_Cycle_Count: number;
  Awakenings_Count: number;
  REM_Duration_Min: number | null;
  Deep_Sleep_Duration_Min: number | null;
  Light_Sleep_Duration_Min: number | null;
  Average_Heart_Rate_BPM: number | null;
  Resting_Heart_Rate_BPM: number | null;
  Average_HRV_ms: number | null;
  Average_Respiratory_Rate: number | null;
  Blood_Oxygen_SpO2_Percent: number | null;
  Skin_Temperature_Deviation_C: number | null;
  Daily_Screen_Time_Hours: number;
  Screen_Time_Before_Bed_Min: number;
  Caffeine_Intake_Mg: number;
  Exercise_Duration_Min: number;
  Stress_Level: number;
  Alcohol_Consumption: AlcoholConsumptionType;
  Nap_Duration_Min: number;
  Sleep_Environment_Noise_dB: number;
  Sleep_Environment_Temperature_C: number;
  Sleep_Irregularity_Score: number;
}

export type RecommendationPriority = 'high' | 'medium' | 'positive';

export type RecommendationCategory =
  | 'Screen Hygiene'
  | 'Caffeine Timing'
  | 'Schedule Consistency'
  | 'Sleep Duration'
  | 'Stress & Recovery'
  | 'Sleep Environment'
  | 'Positive Momentum';

export interface Recommendation {
  id: string;
  ruleId: string;
  category: RecommendationCategory;
  title: string;
  explanation: string;
  priority: RecommendationPriority;
}

export interface RecommendationResult {
  recommendations: Recommendation[];
  insufficientHistoryMessage: string | null;
}

export interface AuthSignUpPayload {
  username: string;
  password: string;
  name: string;
  Age: number;
  Gender: GenderType | null;
  Occupation: OccupationType;
  heightCm: number | null;
  weightKg: number | null;
}

export interface AuthLoginPayload {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  profile: UserProfile;
}

export interface DashboardResponse {
  profile: UserProfile;
  latest: SleepSessionRecord | null;
  records: SleepSessionRecord[];
  totalSessions: number;
}