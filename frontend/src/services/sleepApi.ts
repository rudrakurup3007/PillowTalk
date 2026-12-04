import {
  createDemoSleepRecords,
  DEFAULT_DATA_PREFERENCES,
  DEFAULT_USER_PROFILE,
} from '../data/demoSleepData';
import type {
  DataPreferences,
  QuestionnaireFormState,
  SleepSessionRecord,
  ThemePreference,
  UserProfile,
} from '../types/sleep';
import {
  buildSleepRecordFromQuestionnaire,
  calculateBmi,
} from './sleepCalculations';

const STORAGE_KEYS = {
  RECORDS: 'pillowtalk_sleep_records_v1',
  PROFILE: 'pillowtalk_user_profile_v1',
  THEME: 'pillowtalk_theme_preference_v1',
  PREFS: 'pillowtalk_data_preferences_v1',
  INITIALIZED: 'pillowtalk_initialized_v1',
} as const;

/**
 * Optional backend integration endpoint configuration.
 * Currently operates in transparent Demo + LocalStorage Persistence mode
 * because no external sleep prediction backend is running.
 */
export const API_CONFIG = {
  backendAvailable: false,
  baseUrl: import.meta.env.VITE_API_BASE_URL || '',
};

function sortRecordsDescending(records: SleepSessionRecord[]): SleepSessionRecord[] {
  return [...records].sort((a, b) => {
    if (a.Date !== b.Date) return b.Date.localeCompare(a.Date);
    return b.id.localeCompare(a.id);
  });
}

export function loadInitialTheme(): ThemePreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.THEME);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

export function saveThemePreference(theme: ThemePreference): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // Ignore storage write errors
  }
}

export function loadDataPreferences(): DataPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PREFS);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DataPreferences>;
      return { ...DEFAULT_DATA_PREFERENCES, ...parsed };
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_DATA_PREFERENCES;
}

export function saveDataPreferences(prefs: DataPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(prefs));
  } catch {
    // Ignore storage write errors
  }
}

export async function fetchUserProfile(): Promise<UserProfile> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (raw) {
      const parsed = JSON.parse(raw) as UserProfile;
      if (parsed && typeof parsed.name === 'string') {
        return parsed;
      }
    }
  } catch {
    // Fallback to default demo profile
  }
  return DEFAULT_USER_PROFILE;
}

export async function saveUserProfile(profile: UserProfile): Promise<UserProfile> {
  const computedBmi = calculateBmi(profile.heightCm, profile.weightKg);
  const updated: UserProfile = {
    ...profile,
    BMI: computedBmi,
  };
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export async function fetchSleepRecords(): Promise<SleepSessionRecord[]> {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);

    if (!initialized) {
      const seeded = sortRecordsDescending(createDemoSleepRecords());
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(seeded));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
      return seeded;
    }

    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return sortRecordsDescending(parsed as SleepSessionRecord[]);
      }
    }
  } catch {
    // Fallback to in-memory demo records
    return sortRecordsDescending(createDemoSleepRecords());
  }
  return [];
}

export async function submitSleepQuestionnaire(
  form: QuestionnaireFormState,
  existingRecords: SleepSessionRecord[]
): Promise<{
  record: SleepSessionRecord;
  profileUsed: UserProfile;
  allRecords: SleepSessionRecord[];
}> {
  // Always retrieve the latest saved personal profile from Settings (single source of truth)
  const latestProfile = await fetchUserProfile();

  // Combine Settings profile data (User_ID, Age, Gender, Occupation, BMI) with
  // newly submitted sleep-session answers to form the ML model input payload.
  // Integration point: If API_CONFIG.backendAvailable is true, POST `payload` to
  // `${API_CONFIG.baseUrl}/api/sleep/analyze`.
  const { record: newRecord } = buildSleepRecordFromQuestionnaire(
    form,
    latestProfile,
    existingRecords
  );

  const allRecords = sortRecordsDescending([newRecord, ...existingRecords]);

  try {
    const prefs = loadDataPreferences();
    if (prefs.allowLocalPersistence) {
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(allRecords));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    }
  } catch {
    // Ignore storage errors
  }

  return {
    record: newRecord,
    profileUsed: latestProfile,
    allRecords,
  };
}

export async function resetToDemoDataset(userId: string): Promise<SleepSessionRecord[]> {
  const seeded = sortRecordsDescending(createDemoSleepRecords(userId));
  try {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(seeded));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
  } catch {
    // Ignore storage errors
  }
  return seeded;
}

export async function clearAllSleepRecords(): Promise<SleepSessionRecord[]> {
  try {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
  } catch {
    // Ignore storage errors
  }
  return [];
}
