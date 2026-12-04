import { useCallback, useEffect, useState } from 'react';
import { AuthPage } from './components/AuthPage';
import { DashboardPage } from './components/DashboardPage';
import { LayoutShell } from './components/LayoutShell';
import { SettingsPage } from './components/SettingsPage';
import { SleepHistoryPage } from './components/SleepHistoryPage';
import { SleepQuestionnairePage } from './components/SleepQuestionnairePage';
import {
  DEFAULT_DATA_PREFERENCES,
  DEFAULT_USER_PROFILE,
} from './data/demoSleepData';
import { ApiRequestError } from './services/apiClient';
import {
  clearAllSleepRecords,
  fetchDashboard,
  hasActiveSession,
  loadDataPreferences,
  loadInitialTheme,
  logoutUser,
  saveDataPreferences,
  saveThemePreference,
  saveUserProfile,
  submitSleepQuestionnaire,
} from './services/sleepApi';
import type {
  AppPage,
  DataPreferences,
  QuestionnaireFormState,
  SleepSessionRecord,
  ThemePreference,
  UserProfile,
} from './types/sleep';

function resolveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'system') {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  }
  return pref;
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    hasActiveSession()
  );
  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [records, setRecords] = useState<SleepSessionRecord[]>([]);
  const [userProfile, setUserProfile] =
    useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [selectedHistoryRecord, setSelectedHistoryRecord] =
    useState<SleepSessionRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [themePreference, setThemePreference] = useState<ThemePreference>(() =>
    loadInitialTheme()
  );
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    resolveTheme(loadInitialTheme())
  );
  const [dataPreferences, setDataPreferences] = useState<DataPreferences>(() =>
    loadDataPreferences()
  );

  useEffect(() => {
    const applyTheme = () => {
      const nextResolved = resolveTheme(themePreference);
      setResolvedTheme(nextResolved);
      const root = document.documentElement;
      if (nextResolved === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    applyTheme();
    saveThemePreference(themePreference);

    if (themePreference !== 'system' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => applyTheme();
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [themePreference]);

  const loadData = useCallback(async () => {
    if (!hasActiveSession()) {
      setIsAuthenticated(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const dashboard = await fetchDashboard();
      setUserProfile(dashboard.profile);
      setRecords(dashboard.records);
      setIsAuthenticated(true);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        setIsAuthenticated(false);
        setRecords([]);
        setUserProfile(DEFAULT_USER_PROFILE);
      } else {
        setErrorMessage(
          'Could not load your sleep insights from the server. Please retry.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void loadData();
    }
  }, [isAuthenticated, loadData]);

  const handleToggleTheme = () => {
    setThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const handleAuthenticated = (profile: UserProfile) => {
    setUserProfile(profile);
    setRecords([]);
    setSelectedHistoryRecord(null);
    setActivePage('dashboard');
    setIsAuthenticated(true);
  };

  const handleSignOut = async () => {
    await logoutUser();
    setIsAuthenticated(false);
    setRecords([]);
    setSelectedHistoryRecord(null);
    setUserProfile(DEFAULT_USER_PROFILE);
    setActivePage('dashboard');
  };

  if (!isAuthenticated) {
    return (
      <AuthPage
        resolvedTheme={resolvedTheme}
        onToggleTheme={handleToggleTheme}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const handleNavigate = (page: AppPage) => {
    if (page !== 'history') {
      setSelectedHistoryRecord(null);
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitQuestionnaire = async (form: QuestionnaireFormState) => {
    const result = await submitSleepQuestionnaire(form, records);
    setUserProfile(result.profileUsed);
    setRecords(result.allRecords);
    setSelectedHistoryRecord(null);
    setActivePage('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenRecordDetail = (record: SleepSessionRecord) => {
    setSelectedHistoryRecord(record);
    setActivePage('history');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProfile = async (profile: UserProfile) => {
    const saved = await saveUserProfile(profile);
    setUserProfile(saved);
  };

  const handleUpdateDataPreferences = (prefs: DataPreferences) => {
    setDataPreferences(prefs);
    saveDataPreferences(prefs);
  };

  const handleClearAllRecords = async () => {
    const cleared = await clearAllSleepRecords();
    setRecords(cleared);
    setSelectedHistoryRecord(null);
  };

  return (
    <LayoutShell
      activePage={activePage}
      onNavigate={handleNavigate}
      resolvedTheme={resolvedTheme}
      themePreference={themePreference}
      onToggleTheme={handleToggleTheme}
      userProfile={userProfile}
      onSignOut={handleSignOut}
    >
      {activePage === 'dashboard' && (
        <DashboardPage
          records={records}
          userProfile={userProfile}
          isLoading={isLoading}
          errorMessage={errorMessage}
          onRetry={loadData}
          onNavigate={handleNavigate}
          onOpenRecordDetail={handleOpenRecordDetail}
        />
      )}

      {activePage === 'questionnaire' && (
        <SleepQuestionnairePage
          userProfile={userProfile}
          onSubmitForm={handleSubmitQuestionnaire}
          onCancel={() => handleNavigate('dashboard')}
          onOpenSettings={() => handleNavigate('settings')}
        />
      )}

      {activePage === 'history' && (
        <SleepHistoryPage
          records={records}
          selectedRecord={selectedHistoryRecord}
          onSelectRecord={setSelectedHistoryRecord}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'settings' && (
        <SettingsPage
          userProfile={userProfile}
          onSaveProfile={handleSaveProfile}
          themePreference={themePreference}
          onChangeTheme={setThemePreference}
          dataPreferences={dataPreferences ?? DEFAULT_DATA_PREFERENCES}
          onUpdateDataPreferences={handleUpdateDataPreferences}
          onResetDemoData={async () => {}}
          onClearAllRecords={handleClearAllRecords}
          recordsCount={records.length}
        />
      )}
    </LayoutShell>
  );
}