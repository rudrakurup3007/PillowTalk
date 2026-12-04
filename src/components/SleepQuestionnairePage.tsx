import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Check,
  Edit3,
  HeartPulse,
  Sparkles,
  Watch,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DEMO_WEARABLE_SNAPSHOT } from '../data/demoSleepData';
import {
  calculateBmi,
  calculateMinutesBetween,
  formatDurationMin,
  formatReadableDate,
  formatTimeDisplay,
  mapAwakeningsCount,
  mapCaffeineMg,
  mapLatencyMinutes,
  mapNoiseDb,
  mapTemperatureC,
} from '../services/sleepCalculations';
import type {
  AlcoholConsumptionType,
  GenderType,
  OccupationType,
  QuestionnaireFormState,
  UserProfile,
} from '../types/sleep';

interface SleepQuestionnairePageProps {
  userProfile: UserProfile;
  onSubmitForm: (form: QuestionnaireFormState) => Promise<void>;
  onCancel: () => void;
}

const STEP_TITLES = [
  'Personal Profile',
  'Sleep Schedule',
  'Lifestyle Habits',
  'Sleep Environment',
  'Physiological / Wearable',
  'Review & Submit',
] as const;

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function SleepQuestionnairePage({
  userProfile,
  onSubmitForm,
  onCancel,
}: SleepQuestionnairePageProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [form, setForm] = useState<QuestionnaireFormState>({
    name: userProfile.name || '',
    age: userProfile.Age ? String(userProfile.Age) : '',
    gender: userProfile.Gender ?? '',
    occupation: userProfile.Occupation || 'Working Professional',
    heightCm: userProfile.heightCm ? String(userProfile.heightCm) : '',
    weightKg: userProfile.weightKg ? String(userProfile.weightKg) : '',

    date: getTodayIso(),
    bedtime: '23:15',
    wakeUpTime: '07:00',
    latencyCategory: '15to30',
    awakeningsCategory: '1to2',

    dailyScreenCategory: '4to6',
    bedScreenCategory: '15to30',
    caffeineCategory: 'one',
    exerciseCategory: '30to60',
    stressLevel: 3,
    alcoholConsumption: 'Never',
    napCategory: 'none',

    noiseCategory: 'very_quiet',
    temperatureCategory: 'comfortable',

    wearableDataIncluded: false,
    wearableSourceLabel: '',
    averageHeartRate: null,
    restingHeartRate: null,
    averageHrvMs: null,
    respiratoryRate: null,
    spo2Percent: null,
    skinTempDeviationC: null,
    remDurationMin: null,
    deepSleepDurationMin: null,
    lightSleepDurationMin: null,
  });

  const updateField = <K extends keyof QuestionnaireFormState>(
    key: K,
    value: QuestionnaireFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const liveBmi = useMemo(() => {
    const h = form.heightCm.trim() ? Number(form.heightCm) : undefined;
    const w = form.weightKg.trim() ? Number(form.weightKg) : undefined;
    return calculateBmi(h, w);
  }, [form.heightCm, form.weightKg]);

  const schedulePreview = useMemo(() => {
    const timeInBedMin = calculateMinutesBetween(form.bedtime, form.wakeUpTime);
    const latencyMin = mapLatencyMinutes(form.latencyCategory);
    const wasoMin = mapAwakeningsCount(form.awakeningsCategory) * 10;
    const actualSleepMin = Math.max(0, timeInBedMin - latencyMin - wasoMin);
    return { timeInBedMin, latencyMin, wasoMin, actualSleepMin };
  }, [
    form.bedtime,
    form.wakeUpTime,
    form.latencyCategory,
    form.awakeningsCategory,
  ]);

  const validateStep = (step: number): Record<string, string> => {
    const stepErrors: Record<string, string> = {};

    if (step === 1) {
      if (!form.name.trim()) {
        stepErrors.name = 'Please enter your name.';
      }
      const ageNum = Number(form.age);
      if (!form.age.trim() || !Number.isFinite(ageNum) || ageNum < 10 || ageNum > 110) {
        stepErrors.age = 'Please enter a valid age between 10 and 110.';
      }
      if (form.heightCm.trim()) {
        const h = Number(form.heightCm);
        if (!Number.isFinite(h) || h < 80 || h > 250) {
          stepErrors.heightCm = 'Height should be between 80 cm and 250 cm.';
        }
      }
      if (form.weightKg.trim()) {
        const w = Number(form.weightKg);
        if (!Number.isFinite(w) || w < 25 || w > 300) {
          stepErrors.weightKg = 'Weight should be between 25 kg and 300 kg.';
        }
      }
    }

    if (step === 2) {
      if (!form.date) {
        stepErrors.date = 'Please choose the sleep session date.';
      }
      if (!form.bedtime) {
        stepErrors.bedtime = 'Please select your bedtime.';
      }
      if (!form.wakeUpTime) {
        stepErrors.wakeUpTime = 'Please select your wake-up time.';
      }
      if (form.bedtime && form.wakeUpTime) {
        const mins = calculateMinutesBetween(form.bedtime, form.wakeUpTime);
        if (mins < 60) {
          stepErrors.wakeUpTime =
            'Time in bed must be at least 1 hour. Check AM/PM on your bedtime and wake-up time.';
        }
      }
    }

    return stepErrors;
  };

  const handleNext = () => {
    const stepErrors = validateStep(currentStep);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setCurrentStep((s) => Math.min(6, s + 1));
  };

  const handleBack = () => {
    setErrors({});
    setCurrentStep((s) => Math.max(1, s - 1));
  };

  const handleLoadDemoWearable = () => {
    setForm((prev) => ({
      ...prev,
      wearableDataIncluded: true,
      wearableSourceLabel: DEMO_WEARABLE_SNAPSHOT.wearableSourceLabel,
      averageHeartRate: DEMO_WEARABLE_SNAPSHOT.averageHeartRate,
      restingHeartRate: DEMO_WEARABLE_SNAPSHOT.restingHeartRate,
      averageHrvMs: DEMO_WEARABLE_SNAPSHOT.averageHrvMs,
      respiratoryRate: DEMO_WEARABLE_SNAPSHOT.respiratoryRate,
      spo2Percent: DEMO_WEARABLE_SNAPSHOT.spo2Percent,
      skinTempDeviationC: DEMO_WEARABLE_SNAPSHOT.skinTempDeviationC,
      remDurationMin: DEMO_WEARABLE_SNAPSHOT.remDurationMin,
      deepSleepDurationMin: DEMO_WEARABLE_SNAPSHOT.deepSleepDurationMin,
      lightSleepDurationMin: DEMO_WEARABLE_SNAPSHOT.lightSleepDurationMin,
    }));
  };

  const handleClearWearable = () => {
    setForm((prev) => ({
      ...prev,
      wearableDataIncluded: false,
      wearableSourceLabel: '',
      averageHeartRate: null,
      restingHeartRate: null,
      averageHrvMs: null,
      respiratoryRate: null,
      spo2Percent: null,
      skinTempDeviationC: null,
      remDurationMin: null,
      deepSleepDurationMin: null,
      lightSleepDurationMin: null,
    }));
  };

  const handleFinalSubmit = async () => {
    // Validate all required steps before submitting
    const step1Errors = validateStep(1);
    const step2Errors = validateStep(2);
    const combined = { ...step1Errors, ...step2Errors };
    if (Object.keys(combined).length > 0) {
      setErrors(combined);
      if (Object.keys(step1Errors).length > 0) {
        setCurrentStep(1);
      } else {
        setCurrentStep(2);
      }
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      await onSubmitForm(form);
    } catch {
      setSubmitError('Could not save your sleep analysis. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const optionCardClass = (selected: boolean) =>
    `text-left px-4 py-3 rounded-[12px] border text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#269B70] ${
      selected
        ? 'bg-[#269B70] border-[#269B70] text-white'
        : 'bg-[#F7F7F2] dark:bg-[#161C1A] border-[#E5E9E5] dark:border-[#2E3834] text-[#252C2A] dark:text-[#F2F4F2] hover:border-[#269B70]/60'
    }`;

  const inputClass = (hasError?: boolean) =>
    `w-full px-3.5 py-2.5 rounded-[12px] border bg-[#F7F7F2] dark:bg-[#161C1A] text-sm text-[#252C2A] dark:text-[#F2F4F2] focus:outline-none focus:ring-2 focus:ring-[#269B70] ${
      hasError
        ? 'border-[#F07862]'
        : 'border-[#E5E9E5] dark:border-[#2E3834]'
    }`;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header & Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#252C2A] dark:text-[#F2F4F2]">
            Sleep Questionnaire
          </h1>
          <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-0.5">
            Step {currentStep} of 6 · {STEP_TITLES[currentStep - 1]}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="self-start sm:self-auto text-sm font-medium text-[#737C77] dark:text-[#9AA59F] hover:text-[#252C2A] dark:hover:text-white"
        >
          Back to Dashboard
        </button>
      </div>

      {/* 6-Segment Progress Bar */}
      <div className="space-y-2">
        <div className="grid grid-cols-6 gap-2" role="progressbar" aria-valuenow={currentStep} aria-valuemin={1} aria-valuemax={6}>
          {STEP_TITLES.map((title, index) => {
            const stepNum = index + 1;
            const isCompleted = stepNum < currentStep;
            const isActive = stepNum === currentStep;
            return (
              <button
                key={title}
                type="button"
                onClick={() => {
                  if (stepNum < currentStep) {
                    setErrors({});
                    setCurrentStep(stepNum);
                  }
                }}
                disabled={stepNum > currentStep}
                title={title}
                className={`h-2 rounded-full transition-colors ${
                  isActive
                    ? 'bg-[#269B70]'
                    : isCompleted
                    ? 'bg-[#269B70]/55 cursor-pointer'
                    : 'bg-[#E5E9E5] dark:bg-[#2E3834] cursor-default'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-7">
        {/* STEP 1 — PERSONAL PROFILE */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                Personal Profile
              </h2>
              <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
                Basic context helps tailor sleep duration benchmarks. Optional fields can be left blank.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="pt-name">
                  Name <span className="text-[#F07862]">*</span>
                </label>
                <input
                  id="pt-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Enter your name"
                  className={inputClass(Boolean(errors.name))}
                />
                {errors.name && (
                  <p className="text-xs text-[#F07862] mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="pt-age">
                  Age <span className="text-[#F07862]">*</span>
                </label>
                <input
                  id="pt-age"
                  type="number"
                  min={10}
                  max={110}
                  value={form.age}
                  onChange={(e) => updateField('age', e.target.value)}
                  placeholder="e.g., 29"
                  className={inputClass(Boolean(errors.age))}
                />
                {errors.age && (
                  <p className="text-xs text-[#F07862] mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.age}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Occupation
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    'Student',
                    'Working Professional',
                    'Self-employed',
                    'Other',
                  ] as OccupationType[]
                ).map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => updateField('occupation', occ)}
                    className={optionCardClass(form.occupation === occ)}
                  >
                    {occ}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="pt-gender">
                  Gender (optional)
                </label>
                <select
                  id="pt-gender"
                  value={form.gender}
                  onChange={(e) => updateField('gender', e.target.value as GenderType)}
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
                <label className="block text-sm font-medium mb-1.5" htmlFor="pt-height">
                  Height in cm (optional)
                </label>
                <input
                  id="pt-height"
                  type="number"
                  min={80}
                  max={250}
                  value={form.heightCm}
                  onChange={(e) => updateField('heightCm', e.target.value)}
                  placeholder="e.g., 170"
                  className={inputClass(Boolean(errors.heightCm))}
                />
                {errors.heightCm && (
                  <p className="text-xs text-[#F07862] mt-1">{errors.heightCm}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="pt-weight">
                  Weight in kg (optional)
                </label>
                <input
                  id="pt-weight"
                  type="number"
                  min={25}
                  max={300}
                  value={form.weightKg}
                  onChange={(e) => updateField('weightKg', e.target.value)}
                  placeholder="e.g., 65"
                  className={inputClass(Boolean(errors.weightKg))}
                />
                {errors.weightKg && (
                  <p className="text-xs text-[#F07862] mt-1">{errors.weightKg}</p>
                )}
              </div>
            </div>

            {liveBmi !== undefined && (
              <div className="px-4 py-3 rounded-[12px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] flex items-center justify-between text-sm">
                <span className="text-[#737C77] dark:text-[#9AA59F]">
                  Calculated BMI (from optional height &amp; weight)
                </span>
                <span className="font-display font-bold tabular-nums text-[#269B70] dark:text-[#35B585]">
                  {liveBmi}
                </span>
              </div>
            )}
          </div>
        )}

        {/* STEP 2 — SLEEP SCHEDULE */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                Sleep Schedule
              </h2>
              <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
                Overnight schedules crossing midnight are automatically calculated, separating time in bed from estimated actual sleep.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="pt-date">
                  Session Date <span className="text-[#F07862]">*</span>
                </label>
                <input
                  id="pt-date"
                  type="date"
                  value={form.date}
                  max={getTodayIso()}
                  onChange={(e) => updateField('date', e.target.value)}
                  className={inputClass(Boolean(errors.date))}
                />
                {errors.date && (
                  <p className="text-xs text-[#F07862] mt-1">{errors.date}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="pt-bedtime">
                  Bedtime <span className="text-[#F07862]">*</span>
                </label>
                <input
                  id="pt-bedtime"
                  type="time"
                  value={form.bedtime}
                  onChange={(e) => updateField('bedtime', e.target.value)}
                  className={inputClass(Boolean(errors.bedtime))}
                />
                {errors.bedtime && (
                  <p className="text-xs text-[#F07862] mt-1">{errors.bedtime}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="pt-wakeup">
                  Wake-up Time <span className="text-[#F07862]">*</span>
                </label>
                <input
                  id="pt-wakeup"
                  type="time"
                  value={form.wakeUpTime}
                  onChange={(e) => updateField('wakeUpTime', e.target.value)}
                  className={inputClass(Boolean(errors.wakeUpTime))}
                />
                {errors.wakeUpTime && (
                  <p className="text-xs text-[#F07862] mt-1">{errors.wakeUpTime}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Average time taken to fall asleep
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'lt15', label: 'Less than 15 minutes' },
                    { id: '15to30', label: '15–30 minutes' },
                    { id: '30to60', label: '30–60 minutes' },
                    { id: 'gt60', label: 'More than 60 minutes' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('latencyCategory', opt.id)}
                    className={optionCardClass(form.latencyCategory === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Number of night-time awakenings
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: '0', label: '0 times' },
                    { id: '1to2', label: '1–2 times' },
                    { id: '3to4', label: '3–4 times' },
                    { id: '5plus', label: '5 or more' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('awakeningsCategory', opt.id)}
                    className={optionCardClass(form.awakeningsCategory === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Duration Breakdown Preview */}
            <div className="p-4 rounded-[12px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                  Total Time in Bed
                </p>
                <p className="font-display text-lg font-bold tabular-nums text-[#252C2A] dark:text-[#F2F4F2] mt-0.5">
                  {formatDurationMin(schedulePreview.timeInBedMin)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                  Estimated Actual Sleep
                </p>
                <p className="font-display text-lg font-bold tabular-nums text-[#269B70] dark:text-[#35B585] mt-0.5">
                  {formatDurationMin(schedulePreview.actualSleepMin)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 — LIFESTYLE HABITS */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                Lifestyle Habits
              </h2>
              <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
                Selections such as caffeine servings are mapped to estimated quantities for pattern analysis.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Daily screen time
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'lt2', label: '< 2 hours' },
                    { id: '2to4', label: '2–4 hours' },
                    { id: '4to6', label: '4–6 hours' },
                    { id: 'gt6', label: '> 6 hours' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('dailyScreenCategory', opt.id)}
                    className={optionCardClass(form.dailyScreenCategory === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Screen time before bed
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'none', label: 'No screen time' },
                    { id: 'lt15', label: 'Less than 15 min' },
                    { id: '15to30', label: '15–30 minutes' },
                    { id: '30to60', label: '30–60 minutes' },
                    { id: 'gt60', label: 'More than 60 min' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('bedScreenCategory', opt.id)}
                    className={optionCardClass(form.bedScreenCategory === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Caffeine intake today{' '}
                <span className="text-xs font-normal text-[#737C77] dark:text-[#9AA59F]">
                  (mapped to estimated mg)
                </span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'none', label: 'None (0 mg est.)' },
                    { id: 'one', label: 'One serving (~95 mg est.)' },
                    { id: 'two', label: 'Two servings (~190 mg est.)' },
                    { id: 'threePlus', label: 'Three or more (~285 mg est.)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('caffeineCategory', opt.id)}
                    className={optionCardClass(form.caffeineCategory === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Exercise duration
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'none', label: 'No exercise' },
                    { id: 'lt30', label: '< 30 min' },
                    { id: '30to60', label: '30–60 min' },
                    { id: 'gt60', label: '> 60 min' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('exerciseCategory', opt.id)}
                    className={optionCardClass(form.exerciseCategory === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Stress Slider 1-5 */}
            <div className="p-4 rounded-[12px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium" htmlFor="pt-stress">
                  Stress level
                </label>
                <span className="font-display text-sm font-bold tabular-nums text-[#7654D6] dark:text-[#997EE8]">
                  {form.stressLevel} / 5
                </span>
              </div>
              <input
                id="pt-stress"
                type="range"
                min={1}
                max={5}
                step={1}
                value={form.stressLevel}
                onChange={(e) => updateField('stressLevel', Number(e.target.value))}
                className="w-full pt-slider bg-[#E5E9E5] dark:bg-[#2E3834]"
              />
              <div className="flex justify-between text-xs text-[#737C77] dark:text-[#9AA59F]">
                <span>1 · Very Calm</span>
                <span>3 · Moderate</span>
                <span>5 · Very High</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Alcohol consumption
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Never', 'Occasionally', 'Frequently'] as AlcoholConsumptionType[]).map(
                    (opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField('alcoholConsumption', opt)}
                        className={optionCardClass(form.alcoholConsumption === opt)}
                      >
                        {opt}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Daytime nap duration
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'none', label: 'No naps' },
                      { id: 'lt30', label: '< 30 min' },
                      { id: '30to60', label: '30–60 min' },
                      { id: 'gt60', label: '> 60 min' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateField('napCategory', opt.id)}
                      className={optionCardClass(form.napCategory === opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 — SLEEP ENVIRONMENT */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                Sleep Environment
              </h2>
              <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
                Selections represent user-reported estimates for bedroom noise and thermal comfort.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Noise level in your sleeping environment
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'very_quiet',
                      label: 'Very quiet',
                      hint: 'Est. ~30 dB · Peaceful room',
                    },
                    {
                      id: 'slightly_noisy',
                      label: 'Slightly noisy',
                      hint: 'Est. ~42 dB · Soft distant sounds',
                    },
                    {
                      id: 'moderately_noisy',
                      label: 'Moderately noisy',
                      hint: 'Est. ~56 dB · Street or indoor noise',
                    },
                    {
                      id: 'very_noisy',
                      label: 'Very noisy',
                      hint: 'Est. ~68 dB · Frequent disruptions',
                    },
                  ] as const
                ).map((opt) => {
                  const selected = form.noiseCategory === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateField('noiseCategory', opt.id)}
                      className={optionCardClass(selected)}
                    >
                      <div className="font-semibold">{opt.label}</div>
                      <div
                        className={`text-xs mt-0.5 ${
                          selected
                            ? 'text-white/85'
                            : 'text-[#737C77] dark:text-[#9AA59F]'
                        }`}
                      >
                        {opt.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Room temperature
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    { id: 'cold', label: 'Cold', hint: 'Est. ~15°C' },
                    { id: 'comfortable', label: 'Comfortable', hint: 'Est. ~19°C' },
                    { id: 'warm', label: 'Warm', hint: 'Est. ~23°C' },
                    { id: 'hot', label: 'Hot', hint: 'Est. ~27°C' },
                  ] as const
                ).map((opt) => {
                  const selected = form.temperatureCategory === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateField('temperatureCategory', opt.id)}
                      className={optionCardClass(selected)}
                    >
                      <div className="font-semibold">{opt.label}</div>
                      <div
                        className={`text-xs mt-0.5 ${
                          selected
                            ? 'text-white/85'
                            : 'text-[#737C77] dark:text-[#9AA59F]'
                        }`}
                      >
                        {opt.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 5 — PHYSIOLOGICAL / WEARABLE DATA (OPTIONAL) */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                  Physiological &amp; Wearable Data
                </h2>
                <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
                  Optional step. Do not guess metrics like HRV, SpO2, or sleep stages manually—skip this section if no wearable measurement is available.
                </p>
              </div>
              <Watch className="w-6 h-6 text-[#398BD8] shrink-0" />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleLoadDemoWearable}
                className="px-4 py-2.5 rounded-[12px] bg-[#7654D6] hover:bg-[#6444c2] text-white text-sm font-semibold transition-colors"
              >
                Load Demo Wearable Snapshot
              </button>
              {form.wearableDataIncluded && (
                <button
                  type="button"
                  onClick={handleClearWearable}
                  className="px-4 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] text-sm font-medium text-[#252C2A] dark:text-[#F2F4F2] hover:bg-[#F7F7F2] dark:hover:bg-[#262E2B]"
                >
                  Clear &amp; Continue Manual
                </button>
              )}
            </div>

            {form.wearableDataIncluded ? (
              <div className="p-4 sm:p-5 rounded-[14px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#7654D6] dark:text-[#997EE8] flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4" />
                    {form.wearableSourceLabel}
                  </span>
                  <span className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                    Sample demonstration metrics
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm tabular-nums">
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Avg Heart Rate</p>
                    <p className="font-semibold">{form.averageHeartRate} bpm</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Resting HR</p>
                    <p className="font-semibold">{form.restingHeartRate} bpm</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Average HRV</p>
                    <p className="font-semibold">{form.averageHrvMs} ms</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Respiratory Rate</p>
                    <p className="font-semibold">{form.respiratoryRate} br/min</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Blood Oxygen SpO2</p>
                    <p className="font-semibold">{form.spo2Percent}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Skin Temp Dev.</p>
                    <p className="font-semibold">+{form.skinTempDeviationC}°C</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">REM Duration</p>
                    <p className="font-semibold text-[#7654D6]">
                      {formatDurationMin(form.remDurationMin)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Deep Sleep</p>
                    <p className="font-semibold text-[#269B70]">
                      {formatDurationMin(form.deepSleepDurationMin)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Light Sleep</p>
                    <p className="font-semibold text-[#398BD8]">
                      {formatDurationMin(form.lightSleepDurationMin)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-[14px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] text-center space-y-2">
                <p className="text-sm font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                  Manual sleep tracking selected
                </p>
                <p className="text-xs text-[#737C77] dark:text-[#9AA59F] max-w-md mx-auto">
                  No live wearable is connected. Sleep stage breakdown and physiological metrics will remain marked as unavailable for this record.
                </p>
              </div>
            )}
          </div>
        )}

        {/* STEP 6 — REVIEW AND SUBMIT */}
        {currentStep === 6 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                Review &amp; Submit
              </h2>
              <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
                Confirm your details below. Predictions will be computed using the PillowTalk demo estimator since no backend ML service is connected.
              </p>
            </div>

            {submitError && (
              <div className="p-3.5 rounded-[12px] bg-[#F07862]/15 text-[#c74e39] dark:text-[#F48D79] text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="divide-y divide-[#E5E9E5] dark:divide-[#2E3834] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[14px] px-4 sm:px-5">
              {/* Summary Section 1 */}
              <div className="py-4 flex items-start justify-between gap-4">
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                    1. Personal Profile
                  </p>
                  <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                    {form.name} · Age {form.age} · {form.occupation}
                    {liveBmi !== undefined ? ` · BMI ${liveBmi}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="text-xs font-semibold text-[#269B70] dark:text-[#35B585] inline-flex items-center gap-1 hover:underline shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>

              {/* Summary Section 2 */}
              <div className="py-4 flex items-start justify-between gap-4">
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-[#252C2A] dark:text-[#F2F4F2] flex items-center gap-1.5">
                    <BedDouble className="w-4 h-4 text-[#269B70]" />
                    2. Sleep Schedule
                  </p>
                  <p className="text-xs text-[#737C77] dark:text-[#9AA59F] tabular-nums">
                    {formatReadableDate(form.date)} · {formatTimeDisplay(form.bedtime)} to{' '}
                    {formatTimeDisplay(form.wakeUpTime)} · Actual Sleep:{' '}
                    {formatDurationMin(schedulePreview.actualSleepMin)} (Time in bed:{' '}
                    {formatDurationMin(schedulePreview.timeInBedMin)})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="text-xs font-semibold text-[#269B70] dark:text-[#35B585] inline-flex items-center gap-1 hover:underline shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>

              {/* Summary Section 3 */}
              <div className="py-4 flex items-start justify-between gap-4">
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                    3. Lifestyle Habits
                  </p>
                  <p className="text-xs text-[#737C77] dark:text-[#9AA59F] tabular-nums">
                    Caffeine ~{mapCaffeineMg(form.caffeineCategory)} mg (est.) · Stress{' '}
                    {form.stressLevel}/5 · Alcohol: {form.alcoholConsumption}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="text-xs font-semibold text-[#269B70] dark:text-[#35B585] inline-flex items-center gap-1 hover:underline shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>

              {/* Summary Section 4 */}
              <div className="py-4 flex items-start justify-between gap-4">
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                    4. Sleep Environment
                  </p>
                  <p className="text-xs text-[#737C77] dark:text-[#9AA59F] tabular-nums">
                    Est. noise ~{mapNoiseDb(form.noiseCategory)} dB · Est. room temp ~
                    {mapTemperatureC(form.temperatureCategory)}°C
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(4)}
                  className="text-xs font-semibold text-[#269B70] dark:text-[#35B585] inline-flex items-center gap-1 hover:underline shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>

              {/* Summary Section 5 */}
              <div className="py-4 flex items-start justify-between gap-4">
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                    5. Physiological &amp; Wearable Data
                  </p>
                  <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                    {form.wearableDataIncluded
                      ? `${form.wearableSourceLabel} (HR ${form.averageHeartRate} bpm · HRV ${form.averageHrvMs} ms)`
                      : 'Skipped — manual sleep tracking only'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(5)}
                  className="text-xs font-semibold text-[#269B70] dark:text-[#35B585] inline-flex items-center gap-1 hover:underline shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-4 pt-6 mt-6 border-t border-[#E5E9E5] dark:border-[#2E3834]">
          <button
            type="button"
            onClick={handleBack}
            disabled={currentStep === 1 || isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] text-sm font-medium text-[#252C2A] dark:text-[#F2F4F2] hover:bg-[#F7F7F2] dark:hover:bg-[#262E2B] disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {currentStep < 6 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#269B70] hover:bg-[#1f835e] text-white text-sm font-semibold transition-colors"
            >
              <span>{currentStep === 5 && !form.wearableDataIncluded ? 'Skip & Review' : 'Next'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-[12px] bg-[#269B70] hover:bg-[#1f835e] text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {isSubmitting ? (
                <span>Analysing...</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analyse My Sleep</span>
                  <Check className="w-4 h-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
