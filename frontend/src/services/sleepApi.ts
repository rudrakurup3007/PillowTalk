import { DEFAULT_DATA_PREFERENCES } from '../data/demoSleepData';
import type {
  AuthLoginPayload,
  AuthResponse,
  AuthSignUpPayload,
  DashboardResponse,
  DataPreferences,
  QuestionnaireFormState,
  SleepSessionRecord,
  ThemePreference,
  UserProfile,
} from '../types/sleep';
import { apiRequest, getAuthToken, setAuthToken } from './apiClient';

const STORAGE_KEYS = {
  THEME: 'pillowtalk_theme_preference_v1',
  PREFS: 'pillowtalk_data_preferences_v1',
  AVATAR: 'pillowtalk_user_avatar_v1',
} as const;

export function hasActiveSession(): boolean {
  return Boolean(getAuthToken());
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

function attachLocalAvatar(profile: UserProfile): UserProfile {
  try {
    const savedAvatar = localStorage.getItem(`${STORAGE_KEYS.AVATAR}_${profile.User_ID}`);
    if (savedAvatar) {
      return { ...profile, avatarUrl: savedAvatar };
    }
  } catch {
    // Ignore storage read errors
  }
  return profile;
}

export async function signUpUser(payload: AuthSignUpPayload): Promise<AuthResponse> {
  const res = await apiRequest<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  });
  setAuthToken(res.token);
  return { ...res, profile: attachLocalAvatar(res.profile) };
}

export async function loginUser(payload: AuthLoginPayload): Promise<AuthResponse> {
  const res = await apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  });
  setAuthToken(res.token);
  return { ...res, profile: attachLocalAvatar(res.profile) };
}

export async function logoutUser(): Promise<void> {
  try {
    if (getAuthToken()) {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    }
  } catch {
    // Even if network fails, clear client token immediately
  } finally {
    setAuthToken(null);
  }
}

export async function fetchDashboard(): Promise<DashboardResponse> {
  const res = await apiRequest<DashboardResponse>('/api/dashboard');
  return {
    ...res,
    profile: attachLocalAvatar(res.profile),
  };
}

export async function fetchUserProfile(): Promise<UserProfile> {
  const profile = await apiRequest<UserProfile>('/api/profile');
  return attachLocalAvatar(profile);
}

export async function saveUserProfile(profile: UserProfile): Promise<UserProfile> {
  if (profile.avatarUrl !== undefined) {
    try {
      if (profile.avatarUrl) {
        localStorage.setItem(`${STORAGE_KEYS.AVATAR}_${profile.User_ID}`, profile.avatarUrl);
      } else {
        localStorage.removeItem(`${STORAGE_KEYS.AVATAR}_${profile.User_ID}`);
      }
    } catch {
      // Ignore storage errors
    }
  }

  const body = {
    name: profile.name,
    Age: Number(profile.Age),
    Gender: profile.Gender && profile.Gender.trim() !== '' ? profile.Gender : null,
    Occupation: profile.Occupation,
    heightCm: profile.heightCm ?? null,
    weightKg: profile.weightKg ?? null,
  };

  const updated = await apiRequest<UserProfile>('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(body),
  });

  return attachLocalAvatar({
    ...updated,
    avatarUrl: profile.avatarUrl,
  });
}

export async function submitSleepQuestionnaire(
  form: QuestionnaireFormState,
  _existingRecords: SleepSessionRecord[]
): Promise<{
  record: SleepSessionRecord;
  profileUsed: UserProfile;
  allRecords: SleepSessionRecord[];
}> {
  const created = await apiRequest<{ session: SleepSessionRecord }>('/api/sleep-sessions', {
    method: 'POST',
    body: JSON.stringify(form),
  });

  const dashboard = await fetchDashboard();
  return {
    record: created.session,
    profileUsed: dashboard.profile,
    allRecords: dashboard.records,
  };
}

export async function clearAllSleepRecords(): Promise<SleepSessionRecord[]> {
  await apiRequest<{ deleted: number }>('/api/history', {
    method: 'DELETE',
  });
  return [];
}