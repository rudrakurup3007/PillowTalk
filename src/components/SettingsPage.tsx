import {
  AlertCircle,
  CheckCircle2,
  Database,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Watch,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { calculateBmi } from '../services/sleepCalculations';
import type {
  DataPreferences,
  GenderType,
  OccupationType,
  ThemePreference,
  UserProfile,
} from '../types/sleep';

interface SettingsPageProps {
  userProfile: UserProfile;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
  themePreference: ThemePreference;
  onChangeTheme: (theme: ThemePreference) => void;
  dataPreferences: DataPreferences;
  onUpdateDataPreferences: (prefs: DataPreferences) => void;
  onResetDemoData: () => Promise<void>;
  onClearAllRecords: () => Promise<void>;
  recordsCount: number;
}

export function SettingsPage({
  userProfile,
  onSaveProfile,
  themePreference,
  onChangeTheme,
  dataPreferences,
  onUpdateDataPreferences,
  onResetDemoData,
  onClearAllRecords,
  recordsCount,
}: SettingsPageProps) {
  const [name, setName] = useState(userProfile.name);
  const [age, setAge] = useState(String(userProfile.Age));
  const [gender, setGender] = useState<GenderType>(userProfile.Gender ?? '');
  const [occupation, setOccupation] = useState<OccupationType>(
    userProfile.Occupation
  );
  const [heightCm, setHeightCm] = useState(
    userProfile.heightCm ? String(userProfile.heightCm) : ''
  );
  const [weightKg, setWeightKg] = useState(
    userProfile.weightKg ? String(userProfile.weightKg) : ''
  );
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [savedBanner, setSavedBanner] = useState(false);
  const [dataActionMessage, setDataActionMessage] = useState<string | null>(null);

  useEffect(() => {
    setName(userProfile.name);
    setAge(String(userProfile.Age));
    setGender(userProfile.Gender ?? '');
    setOccupation(userProfile.Occupation);
    setHeightCm(userProfile.heightCm ? String(userProfile.heightCm) : '');
    setWeightKg(userProfile.weightKg ? String(userProfile.weightKg) : '');
  }, [userProfile]);

  const bmiPreview = useMemo(() => {
    const h = heightCm.trim() ? Number(heightCm) : undefined;
    const w = weightKg.trim() ? Number(weightKg) : undefined;
    return calculateBmi(h, w);
  }, [heightCm, weightKg]);

  const validateProfile = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!name.trim()) {
      errs.name = 'Name is required.';
    }
    const parsedAge = Number(age);
    if (!age.trim() || !Number.isFinite(parsedAge) || parsedAge < 10 || parsedAge > 110) {
      errs.age = 'Please enter a valid age between 10 and 110.';
    }
    if (heightCm.trim()) {
      const h = Number(heightCm);
      if (!Number.isFinite(h) || h < 80 || h > 250) {
        errs.heightCm = 'Height must be between 80 cm and 250 cm.';
      }
    }
    if (weightKg.trim()) {
      const w = Number(weightKg);
      if (!Number.isFinite(w) || w < 25 || w > 300) {
        errs.weightKg = 'Weight must be between 25 kg and 300 kg.';
      }
    }
    return errs;
  };

  const clearFieldError = (field: string) => {
    setProfileErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateProfile();
    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      setSavedBanner(false);
      return;
    }

    setProfileErrors({});
    const parsedAge = Number(age);
    const parsedHeight = heightCm.trim() ? Number(heightCm) : undefined;
    const parsedWeight = weightKg.trim() ? Number(weightKg) : undefined;

    await onSaveProfile({
      ...userProfile,
      name: name.trim(),
      Age: parsedAge,
      Gender: gender,
      Occupation: occupation,
      heightCm: parsedHeight,
      weightKg: parsedWeight,
      BMI: calculateBmi(parsedHeight, parsedWeight),
    });

    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const inputClass = (hasError?: boolean) =>
    `w-full px-3.5 py-2.5 rounded-[12px] border bg-[#F7F7F2] dark:bg-[#161C1A] text-sm text-[#252C2A] dark:text-[#F2F4F2] focus:outline-none focus:ring-2 focus:ring-[#269B70] ${
      hasError
        ? 'border-[#F07862]'
        : 'border-[#E5E9E5] dark:border-[#2E3834]'
    }`;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#252C2A] dark:text-[#F2F4F2]">
          Settings
        </h1>
        <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
          Your personal profile here is automatically linked to every sleep questionnaire analysis.
        </p>
      </div>

      {/* 1. Profile (Single source of truth) */}
      <section className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="font-display text-lg font-semibold">Profile</h2>
          <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-0.5">
            These details are used together with your sleep questionnaire entries when running sleep quality analysis.
          </p>
        </div>

        <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="set-name">
                Name <span className="text-[#F07862]">*</span>
              </label>
              <input
                id="set-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError('name');
                }}
                className={inputClass(Boolean(profileErrors.name))}
              />
              {profileErrors.name && (
                <p className="text-xs text-[#F07862] mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {profileErrors.name}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="set-age">
                Age <span className="text-[#F07862]">*</span>
              </label>
              <input
                id="set-age"
                type="number"
                min={10}
                max={110}
                value={age}
                onChange={(e) => {
                  setAge(e.target.value);
                  clearFieldError('age');
                }}
                className={inputClass(Boolean(profileErrors.age))}
              />
              {profileErrors.age && (
                <p className="text-xs text-[#F07862] mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {profileErrors.age}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="set-gender">
                Gender
              </label>
              <select
                id="set-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as GenderType)}
                className={inputClass()}
              >
                <option value="">Prefer not to specify</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-binary">Non-binary</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="set-occ">
                Occupation
              </label>
              <select
                id="set-occ"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value as OccupationType)}
                className={inputClass()}
              >
                <option value="Student">Student</option>
                <option value="Working Professional">Working Professional</option>
                <option value="Self-employed">Self-employed</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="set-height">
                Height (cm)
              </label>
              <input
                id="set-height"
                type="number"
                min={80}
                max={250}
                value={heightCm}
                onChange={(e) => {
                  setHeightCm(e.target.value);
                  clearFieldError('heightCm');
                }}
                placeholder="Optional"
                className={inputClass(Boolean(profileErrors.heightCm))}
              />
              {profileErrors.heightCm && (
                <p className="text-xs text-[#F07862] mt-1">{profileErrors.heightCm}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="set-weight">
                Weight (kg)
              </label>
              <input
                id="set-weight"
                type="number"
                min={25}
                max={300}
                value={weightKg}
                onChange={(e) => {
                  setWeightKg(e.target.value);
                  clearFieldError('weightKg');
                }}
                placeholder="Optional"
                className={inputClass(Boolean(profileErrors.weightKg))}
              />
              {profileErrors.weightKg && (
                <p className="text-xs text-[#F07862] mt-1">{profileErrors.weightKg}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="px-3.5 py-2 rounded-[10px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] text-xs tabular-nums">
              <span className="text-[#737C77] dark:text-[#9AA59F]">BMI: </span>
              <span className="font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                {bmiPreview !== undefined
                  ? bmiPreview
                  : 'Enter height and weight to calculate'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {savedBanner && (
                <span className="text-xs font-semibold text-[#269B70] dark:text-[#35B585] flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Profile saved
                </span>
              )}
              <button
                type="submit"
                className="px-5 py-2.5 rounded-[12px] bg-[#269B70] hover:bg-[#1f835e] text-white text-sm font-semibold transition-colors"
              >
                Save Profile
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* 2. Appearance */}
      <section className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold mb-1">Appearance</h2>
        <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mb-4">
          Choose how PillowTalk looks across sessions. Your selection persists automatically.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { id: 'light', label: 'Light Mode', icon: Sun },
              { id: 'dark', label: 'Dark Mode', icon: Moon },
              { id: 'system', label: 'System Preference', icon: Monitor },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = themePreference === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTheme(item.id)}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-[12px] border text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#269B70] border-[#269B70] text-white'
                    : 'bg-[#F7F7F2] dark:bg-[#161C1A] border-[#E5E9E5] dark:border-[#2E3834] text-[#252C2A] dark:text-[#F2F4F2] hover:border-[#269B70]/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Data Preferences */}
      <section className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold">Data Preferences</h2>
          <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
            Review how PillowTalk handles wearable connections, manual entries, and local sample data.
          </p>
        </div>

        {/* Wearable Connection Status */}
        <div className="p-4 rounded-[12px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] flex items-start gap-3">
          <Watch className="w-5 h-5 text-[#398BD8] shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
              Wearable Status: Not Connected
            </p>
            <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-0.5 leading-relaxed">
              No live wearable hardware integration is active in this MVP. Physiological and sleep-stage charts only display imported demo snapshots or stay marked unavailable for manual logs.
            </p>
          </div>
        </div>

        {/* Local Persistence Toggle */}
        <div className="flex items-center justify-between gap-4 py-2">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#269B70] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                Save sleep records in browser storage
              </p>
              <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                Retains questionnaire submissions and profile updates after refreshing ({recordsCount} records stored).
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={dataPreferences.allowLocalPersistence}
            onClick={() =>
              onUpdateDataPreferences({
                ...dataPreferences,
                allowLocalPersistence: !dataPreferences.allowLocalPersistence,
              })
            }
            className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
              dataPreferences.allowLocalPersistence
                ? 'bg-[#269B70]'
                : 'bg-[#E5E9E5] dark:bg-[#2E3834]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                dataPreferences.allowLocalPersistence ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Sample Data Management */}
        <div className="pt-4 border-t border-[#E5E9E5] dark:border-[#2E3834] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={async () => {
                await onResetDemoData();
                setDataActionMessage('Sample sleep dataset restored.');
                setTimeout(() => setDataActionMessage(null), 3000);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] border border-[#E5E9E5] dark:border-[#2E3834] text-xs font-semibold hover:bg-[#F7F7F2] dark:hover:bg-[#262E2B] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#398BD8]" />
              <span>Restore Demo Dataset</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await onClearAllRecords();
                setDataActionMessage('All sleep records cleared.');
                setTimeout(() => setDataActionMessage(null), 3000);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] border border-[#F07862]/40 text-[#c74e39] dark:text-[#F48D79] text-xs font-semibold hover:bg-[#F07862]/10 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All Records</span>
            </button>
          </div>

          {dataActionMessage && (
            <span className="text-xs font-semibold text-[#269B70] dark:text-[#35B585]">
              {dataActionMessage}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
