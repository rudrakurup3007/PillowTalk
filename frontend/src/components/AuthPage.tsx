import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Moon, Sun, User } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ApiRequestError } from '../services/apiClient';
import { loginUser, signUpUser } from '../services/sleepApi';
import type { GenderType, OccupationType, UserProfile } from '../types/sleep';

interface AuthPageProps {
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  onAuthenticated: (profile: UserProfile) => void;
}

const OCCUPATION_OPTIONS: OccupationType[] = [
  'Student',
  'Working Professional',
  'Self-employed',
  'Other',
];

const GENDER_OPTIONS: GenderType[] = [
  'Female',
  'Male',
  'Non-binary',
  'Prefer not to say',
];

export function AuthPage({
  resolvedTheme,
  onToggleTheme,
  onAuthenticated,
}: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Sign In + Shared Credentials
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Sign Up Profile Fields (later displayed/edited in Settings)
  const [name, setName] = useState('');
  const [age, setAge] = useState('28');
  const [gender, setGender] = useState<GenderType>('');
  const [occupation, setOccupation] = useState<OccupationType>('Working Professional');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');

  const switchMode = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode);
    setErrorMessage(null);
    setFieldErrors({});
  };

  const fillDemoUser = (demoUsername: string) => {
    setMode('signin');
    setUsername(demoUsername);
    setPassword('PillowTalk@123');
    setErrorMessage(null);
    setFieldErrors({});
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      if (mode === 'signin') {
        const res = await loginUser({ username: username.trim(), password });
        onAuthenticated(res.profile);
      } else {
        const parsedAge = Number(age);
        const parsedHeight = heightCm.trim() === '' ? null : Number(heightCm);
        const parsedWeight = weightKg.trim() === '' ? null : Number(weightKg);

        const res = await signUpUser({
          username: username.trim(),
          password,
          name: name.trim(),
          Age: parsedAge,
          Gender: gender === '' ? null : gender,
          Occupation: occupation,
          heightCm: parsedHeight,
          weightKg: parsedWeight,
        });
        onAuthenticated(res.profile);
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fields);
      } else {
        setErrorMessage(
          'Unable to connect to PillowTalk server. Make sure FastAPI is running on port 8000.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F2] dark:bg-[#151A18] text-[#252C2A] dark:text-[#F2F4F2] flex flex-col justify-between px-4 py-6 sm:px-6">
      {/* Top bar with theme toggle */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle color theme"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-white dark:bg-[#1E2522] text-xs font-medium text-[#252C2A] dark:text-[#F2F4F2] hover:border-[#269B70]/60 transition-colors"
        >
          {resolvedTheme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-[#269B70]" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-[#7654D6]" />
              <span>Dark Mode</span>
            </>
          )}
        </button>
      </div>

      {/* Centered Brand Header + Auth Card */}
      <div className="max-w-md w-full mx-auto my-auto py-4">
        {/* Prominent PillowTalk Logo & Name */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-14 h-14 rounded-[18px] bg-[#269B70] flex items-center justify-center text-white shadow-sm mb-3">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M17.5 14.2A6.5 6.5 0 0 1 9.8 6.5c0-.66.1-1.3.28-1.9A7.5 7.5 0 1 0 19.4 13.9c-.6.19-1.24.3-1.9.3Z"
                fill="currentColor"
              />
              <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" />
            </svg>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#252C2A] dark:text-[#F2F4F2]">
            PillowTalk
          </h1>
          <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
            Personal Sleep Quality &amp; Lifestyle Insights
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[20px] p-6 sm:p-7 shadow-sm">
          {/* Sign In / Sign Up Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[12px] bg-[#F7F7F2] dark:bg-[#151A18] mb-6">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`py-2 text-sm font-semibold rounded-[9px] transition-colors ${
                mode === 'signin'
                  ? 'bg-[#269B70] text-white'
                  : 'text-[#737C77] dark:text-[#9AA59F] hover:text-[#252C2A] dark:hover:text-[#F2F4F2]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`py-2 text-sm font-semibold rounded-[9px] transition-colors ${
                mode === 'signup'
                  ? 'bg-[#269B70] text-white'
                  : 'text-[#737C77] dark:text-[#9AA59F] hover:text-[#252C2A] dark:hover:text-[#F2F4F2]'
              }`}
            >
              Sign Up
            </button>
          </div>

          {errorMessage && (
            <div className="mb-4 p-3 rounded-[12px] bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div>
              <label className="block text-xs font-semibold text-[#252C2A] dark:text-[#F2F4F2] mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#737C77] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  placeholder={mode === 'signin' ? 'e.g. aarav' : 'Choose a username'}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#151A18] text-sm focus:outline-none focus:border-[#269B70]"
                />
              </div>
              {fieldErrors.username && (
                <p className="text-xs text-red-500 mt-1">{fieldErrors.username}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-[#252C2A] dark:text-[#F2F4F2] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#737C77] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  placeholder={mode === 'signin' ? 'Enter your password' : 'At least 6 characters'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#151A18] text-sm focus:outline-none focus:border-[#269B70]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737C77] hover:text-[#252C2A] dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-red-500 mt-1">{fieldErrors.password}</p>
              )}
            </div>

            {/* Extra Profile Details collected on Sign Up and displayed later in Settings */}
            {mode === 'signup' && (
              <div className="pt-2 border-t border-[#E5E9E5] dark:border-[#2E3834] space-y-4">
                <p className="text-xs font-medium text-[#737C77] dark:text-[#9AA59F]">
                  Profile details (used for sleep scoring &amp; editable anytime in Settings)
                </p>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Maya Lin"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#151A18] text-sm focus:outline-none focus:border-[#269B70]"
                  />
                  {fieldErrors.name && (
                    <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Age</label>
                    <input
                      type="number"
                      required
                      min={10}
                      max={110}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#151A18] text-sm focus:outline-none focus:border-[#269B70]"
                    />
                    {fieldErrors.Age && (
                      <p className="text-xs text-red-500 mt-1">{fieldErrors.Age}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as GenderType)}
                      className="w-full px-3 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#151A18] text-sm focus:outline-none focus:border-[#269B70]"
                    >
                      <option value="">Prefer not to specify</option>
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Occupation</label>
                  <select
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value as OccupationType)}
                    className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#151A18] text-sm focus:outline-none focus:border-[#269B70]"
                  >
                    {OCCUPATION_OPTIONS.map((occ) => (
                      <option key={occ} value={occ}>
                        {occ}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Height (cm) <span className="text-[#737C77] font-normal">Optional</span>
                    </label>
                    <input
                      type="number"
                      min={80}
                      max={250}
                      step="0.1"
                      placeholder="168"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#151A18] text-sm focus:outline-none focus:border-[#269B70]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Weight (kg) <span className="text-[#737C77] font-normal">Optional</span>
                    </label>
                    <input
                      type="number"
                      min={25}
                      max={300}
                      step="0.1"
                      placeholder="64"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#151A18] text-sm focus:outline-none focus:border-[#269B70]"
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-[12px] bg-[#269B70] hover:bg-[#218762] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors mt-2"
            >
              <span>
                {isSubmitting
                  ? mode === 'signin'
                    ? 'Signing In...'
                    : 'Creating Account...'
                  : mode === 'signin'
                  ? 'Sign In to Dashboard'
                  : 'Create Account & Continue'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Account Switcher for Prototype Rehearsal */}
          {mode === 'signin' && (
            <div className="mt-6 pt-4 border-t border-[#E5E9E5] dark:border-[#2E3834]">
              <p className="text-[11px] font-medium text-[#737C77] dark:text-[#9AA59F] mb-2">
                Seeded Prototype Accounts (click to autofill):
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'aarav', label: 'Aarav (Good)' },
                  { id: 'priya', label: 'Priya (Fair)' },
                  { id: 'rohan', label: 'Rohan (Risk)' },
                ].map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => fillDemoUser(demo.id)}
                    className="py-1.5 px-2 rounded-[9px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#151A18] text-[11px] font-medium text-[#252C2A] dark:text-[#F2F4F2] hover:border-[#269B70] transition-colors truncate"
                  >
                    {demo.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-[#737C77] dark:text-[#9AA59F]">
        Wellness estimates only — not a medical diagnosis.
      </p>
    </div>
  );
}