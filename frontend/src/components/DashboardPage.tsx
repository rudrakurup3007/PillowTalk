import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  MoonStar,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { generateSleepRecommendations } from '../services/recommendations';
import {
  formatDurationMin,
  formatReadableDate,
  formatShortDate,
  formatTimeDisplay,
  getScheduleConsistencyLabel,
} from '../services/sleepCalculations';
import type {
  AppPage,
  SleepSessionRecord,
  UserProfile,
} from '../types/sleep';
import { SleepScoreRing } from './SleepScoreRing';
import { SleepStageBreakdownCard } from './SleepStageBreakdownCard';
import { UserAvatar } from './UserAvatar';

interface DashboardPageProps {
  records: SleepSessionRecord[];
  userProfile: UserProfile;
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onNavigate: (page: AppPage) => void;
  onOpenRecordDetail: (record: SleepSessionRecord) => void;
}

type TrendRange = 7 | 14 | 30;
type TrendMetric = 'score' | 'duration';

function getTimeBasedGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function getScoreSummaryText(record: SleepSessionRecord): string {
  const hours = (record.Total_Sleep_Duration_Min / 60).toFixed(1);
  if (record.Sleep_Quality_Score >= 85) {
    return `Restorative ${hours}h sleep with ${record.Sleep_Efficiency_Percent}% efficiency and steady overnight recovery.`;
  }
  if (record.Sleep_Quality_Score >= 70) {
    return `Solid ${hours}h sleep session with ${record.Sleep_Efficiency_Percent}% efficiency. Minor schedule tweaks could push this higher.`;
  }
  if (record.Sleep_Quality_Score >= 50) {
    return `${hours}h recorded sleep at ${record.Sleep_Efficiency_Percent}% efficiency. Evening habits or awakenings may have lowered recovery.`;
  }
  return `Short or fragmented ${hours}h sleep (${record.Sleep_Efficiency_Percent}% efficiency). Review the insights below to recover balance.`;
}

function getRiskAccent(category: SleepSessionRecord['Sleep_Health_Risk_Category']) {
  switch (category) {
    case 'Low Risk':
      return {
        textClass: 'text-[#269B70] dark:text-[#35B585]',
        bgBarClass: 'bg-[#269B70]',
        note: 'Patterns align with steady sleep wellness.',
      };
    case 'Moderate Attention':
      return {
        textClass: 'text-[#398BD8] dark:text-[#5BA4E8]',
        bgBarClass: 'bg-[#398BD8]',
        note: 'Some variability in timing or duration.',
      };
    case 'Elevated Irregularity':
      return {
        textClass: 'text-[#F07862] dark:text-[#F48D79]',
        bgBarClass: 'bg-[#F07862]',
        note: 'Noticeable schedule shift or short sleep.',
      };
  }
}

export function DashboardPage({
  records,
  userProfile,
  isLoading,
  errorMessage,
  onRetry,
  onNavigate,
  onOpenRecordDetail,
}: DashboardPageProps) {
  const [trendRange, setTrendRange] = useState<TrendRange>(14);
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('score');

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const latestRecord = records[0] ?? null;
  const previousRecord = records[1] ?? null;

  const recommendationResult = useMemo(() => {
    if (!latestRecord) {
      return { recommendations: [], insufficientHistoryMessage: null };
    }
    if (
      Array.isArray(latestRecord.recommendations) &&
      latestRecord.recommendations.length > 0
    ) {
      return {
        recommendations: latestRecord.recommendations,
        insufficientHistoryMessage: latestRecord.insufficientHistoryMessage ?? null,
      };
    }
    return generateSleepRecommendations(
      latestRecord,
      previousRecord,
      records.length
    );
  }, [latestRecord, previousRecord, records.length]);

  const chartData = useMemo(() => {
    if (records.length === 0) return [];
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - (trendRange - 1));

    const filtered = records
      .filter((r) => {
        const [y, m, d] = r.Date.split('-').map(Number);
        const recDate = new Date(y, m - 1, d);
        return recDate >= cutoff;
      })
      .slice()
      .sort((a, b) => a.Date.localeCompare(b.Date));

    return filtered.map((rec) => ({
      date: rec.Date,
      label: formatShortDate(rec.Date),
      score: rec.Sleep_Quality_Score,
      durationHours: Number((rec.Total_Sleep_Duration_Min / 60).toFixed(2)),
      durationLabel: formatDurationMin(rec.Total_Sleep_Duration_Min),
      category: rec.Sleep_Quality_Category,
    }));
  }, [records, trendRange]);

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading sleep dashboard">
        <div className="h-20 rounded-[16px] bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-72 rounded-[16px] bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] animate-pulse" />
          <div className="lg:col-span-7 h-72 rounded-[16px] bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] animate-pulse" />
        </div>
        <div className="h-72 rounded-[16px] bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] animate-pulse" />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#F07862]/15 text-[#F07862] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-semibold">Unable to load sleep data</h2>
        <p className="text-sm text-[#737C77] dark:text-[#9AA59F] max-w-md mx-auto">
          {errorMessage}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="px-5 py-2.5 rounded-[12px] bg-[#269B70] text-white text-sm font-semibold hover:bg-[#1f835e] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  const displayName = userProfile.name?.trim() || userProfile.username || 'User';

  const renderWelcomeHeader = () => (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <UserAvatar
          name={displayName}
          avatarUrl={userProfile.avatarUrl}
          sizeClass="w-12 h-12 hidden sm:block"
        />
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#737C77] dark:text-[#9AA59F] flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 text-[#269B70]" />
            <span>{todayFormatted}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#252C2A] dark:text-[#F2F4F2] mt-1">
            {getTimeBasedGreeting()}, {displayName}
          </h1>
          <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-0.5">
            Here&apos;s how your sleep has been lately.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('questionnaire')}
        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[12px] bg-[#269B70] hover:bg-[#1f835e] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#269B70]"
      >
        <Plus className="w-4 h-4" />
        <span>Log Sleep Session</span>
      </button>
    </div>
  );

  // Empty State when no records exist
  if (!latestRecord) {
    return (
      <div className="space-y-8">
        {renderWelcomeHeader()}
        <section className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-8 sm:p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#269B70]/12 text-[#269B70] flex items-center justify-center mx-auto mb-5">
            <MoonStar className="w-7 h-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#252C2A] dark:text-[#F2F4F2]">
            Your sleep journey starts here.
          </h2>
          <p className="text-sm sm:text-base text-[#737C77] dark:text-[#9AA59F] max-w-md mx-auto mt-2 mb-6">
            Complete your first guided sleep questionnaire to calculate your sleep quality score, review stage metrics, and unlock personalised insights.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('questionnaire')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[12px] bg-[#269B70] hover:bg-[#1f835e] text-white text-sm font-semibold transition-colors"
          >
            <span>Complete Sleep Questionnaire</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </div>
    );
  }

  const riskUi = getRiskAccent(latestRecord.Sleep_Health_Risk_Category);
  const consistencyLabel = getScheduleConsistencyLabel(
    latestRecord.Sleep_Irregularity_Score
  );
  const warnings = latestRecord.warnings ?? [];

  return (
    <div className="space-y-6">
      {renderWelcomeHeader()}

      {/* Backend model / estimation notices (if present) */}
      {warnings.length > 0 && (
        <div className="rounded-[14px] bg-[#398BD8]/10 border border-[#398BD8]/30 px-4 py-3 flex items-start gap-2.5 text-xs text-[#252C2A] dark:text-[#E5EAE7]">
          <Info className="w-4 h-4 text-[#398BD8] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            {warnings.map((w, idx) => (
              <p key={idx}>{w}</p>
            ))}
          </div>
        </div>
      )}

      {/* Primary Row: Sleep Quality Score (Focal Anchor) + Sleep Stage Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* B. Sleep Quality Score */}
        <section
          aria-label="Latest Sleep Quality Score"
          className="lg:col-span-6 bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                Sleep Quality Score
              </h2>
              <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-0.5">
                {formatReadableDate(latestRecord.Date)} ·{' '}
                {latestRecord.predictionSource === 'backend_api'
                  ? 'ML model prediction'
                  : 'Estimator'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenRecordDetail(latestRecord)}
              className="text-xs font-semibold text-[#269B70] dark:text-[#35B585] hover:underline whitespace-nowrap shrink-0"
            >
              Session details
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-auto py-2">
            <SleepScoreRing
              score={latestRecord.Sleep_Quality_Score}
              category={latestRecord.Sleep_Quality_Category}
              size={158}
            />
            <div className="flex-1 space-y-4 text-center sm:text-left">
              <p className="text-sm text-[#252C2A] dark:text-[#E5EAE7] leading-relaxed">
                {getScoreSummaryText(latestRecord)}
              </p>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E5E9E5] dark:border-[#2E3834] text-left">
                <div>
                  <span className="text-xs text-[#737C77] dark:text-[#9AA59F] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#398BD8]" />
                    Actual Sleep
                  </span>
                  <p className="font-display text-lg font-bold tabular-nums mt-0.5">
                    {formatDurationMin(latestRecord.Total_Sleep_Duration_Min)}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#737C77] dark:text-[#9AA59F] flex items-center gap-1">
                    <BedDouble className="w-3.5 h-3.5 text-[#7654D6]" />
                    Schedule
                  </span>
                  <p className="font-display text-sm font-semibold tabular-nums mt-1">
                    {formatTimeDisplay(latestRecord.Bedtime)} –{' '}
                    {formatTimeDisplay(latestRecord.Wake_Up_Time)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* C. Sleep Stage Breakdown */}
        <div className="lg:col-span-6 flex">
          <div className="w-full">
            <SleepStageBreakdownCard
              record={latestRecord}
              onActionClick={() => onNavigate('questionnaire')}
              actionLabel="Log New Session"
            />
          </div>
        </div>
      </div>

      {/* D. Sleep Health Indicators (3 compact indicators) */}
      <section
        aria-label="Sleep Health Indicators"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5"
      >
        {/* 1. Sleep Irregularity Score */}
        <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-[#737C77] dark:text-[#9AA59F]">
              Sleep Irregularity Score
            </h3>
            <Activity
              className={`w-4 h-4 shrink-0 ${
                latestRecord.Sleep_Irregularity_Score >= 60
                  ? 'text-[#F07862]'
                  : latestRecord.Sleep_Irregularity_Score >= 35
                  ? 'text-[#398BD8]'
                  : 'text-[#269B70]'
              }`}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-[#252C2A] dark:text-[#F2F4F2]">
              {latestRecord.Sleep_Irregularity_Score}
            </span>
            <span className="text-xs text-[#737C77] dark:text-[#9AA59F] tabular-nums">
              / 100 (lower is steadier)
            </span>
          </div>
          <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-2 leading-relaxed">
            Measures night-to-night drift across your bedtime and wake-up rhythm.
          </p>
        </div>

        {/* 2. Sleep Health Risk Category */}
        <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-[#737C77] dark:text-[#9AA59F]">
              Sleep Health Risk Category
            </h3>
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${riskUi.bgBarClass}`}
              aria-hidden="true"
            />
          </div>
          <p
            className={`font-display text-xl font-bold mt-2 ${riskUi.textClass}`}
          >
            {latestRecord.Sleep_Health_Risk_Category}
          </p>
          <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-2 leading-relaxed">
            {riskUi.note} Wellness indicator only, not a medical diagnosis.
          </p>
        </div>

        {/* 3. Sleep Schedule Consistency */}
        <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-[#737C77] dark:text-[#9AA59F]">
              Sleep Schedule Consistency
            </h3>
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                consistencyLabel === 'Consistent'
                  ? 'text-[#269B70]'
                  : consistencyLabel === 'Slightly Variable'
                  ? 'text-[#398BD8]'
                  : 'text-[#F07862]'
              }`}
            />
          </div>
          <p className="font-display text-xl font-bold mt-2 text-[#252C2A] dark:text-[#F2F4F2]">
            {consistencyLabel}
          </p>
          <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-2 leading-relaxed tabular-nums">
            Latest efficiency {latestRecord.Sleep_Efficiency_Percent}% with{' '}
            {latestRecord.Awakenings_Count}{' '}
            {latestRecord.Awakenings_Count === 1 ? 'awakening' : 'awakenings'}.
          </p>
        </div>
      </section>

      {/* Secondary Row: Historical Sleep Trends + Your Sleep Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* E. Historical Sleep Trends */}
        <section
          aria-label="Historical Sleep Trends"
          className="lg:col-span-7 bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                Historical Sleep Trends
              </h2>
              <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-0.5">
                Track changes across recent nights
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex p-1 rounded-[10px] bg-[#F7F7F2] dark:bg-[#151A18] border border-[#E5E9E5] dark:border-[#2E3834]">
                <button
                  type="button"
                  onClick={() => setTrendMetric('score')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-[7px] transition-colors whitespace-nowrap ${
                    trendMetric === 'score'
                      ? 'bg-[#269B70] text-white'
                      : 'text-[#737C77] dark:text-[#9AA59F] hover:text-[#252C2A] dark:hover:text-white'
                  }`}
                >
                  Quality Score
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMetric('duration')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-[7px] transition-colors whitespace-nowrap ${
                    trendMetric === 'duration'
                      ? 'bg-[#398BD8] text-white'
                      : 'text-[#737C77] dark:text-[#9AA59F] hover:text-[#252C2A] dark:hover:text-white'
                  }`}
                >
                  Duration
                </button>
              </div>

              <div className="inline-flex p-1 rounded-[10px] bg-[#F7F7F2] dark:bg-[#151A18] border border-[#E5E9E5] dark:border-[#2E3834]">
                {([7, 14, 30] as TrendRange[]).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setTrendRange(days)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-[7px] transition-colors whitespace-nowrap tabular-nums ${
                      trendRange === days
                        ? 'bg-[#252C2A] text-white dark:bg-[#F2F4F2] dark:text-[#151A18]'
                        : 'text-[#737C77] dark:text-[#9AA59F] hover:text-[#252C2A] dark:hover:text-white'
                    }`}
                  >
                    {days}D
                  </button>
                ))}
              </div>
            </div>
          </div>

          {chartData.length < 2 ? (
            <div className="h-[250px] flex flex-col items-center justify-center text-center px-4 rounded-[12px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834]">
              <TrendingUp className="w-7 h-7 text-[#398BD8] mb-2" />
              <p className="text-sm font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                Add more sleep records to unlock detailed sleep trends.
              </p>
              <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-1">
                At least 2 records within the selected {trendRange}-day window are needed to plot a trend line.
              </p>
            </div>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E5E9E5"
                    strokeOpacity={0.6}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#737C77' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={trendMetric === 'score' ? [0, 100] : [0, 11]}
                    tick={{ fontSize: 12, fill: '#737C77' }}
                    axisLine={false}
                    tickLine={false}
                    unit={trendMetric === 'duration' ? 'h' : ''}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const item = payload[0].payload as (typeof chartData)[number];
                      return (
                        <div className="rounded-[12px] bg-white dark:bg-[#222926] border border-[#E5E9E5] dark:border-[#323C38] px-3.5 py-2.5 shadow-sm text-xs">
                          <p className="font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                            {formatReadableDate(item.date)}
                          </p>
                          <p className="text-[#269B70] dark:text-[#35B585] font-medium mt-1 tabular-nums">
                            Quality Score: {item.score}/100 ({item.category})
                          </p>
                          <p className="text-[#398BD8] dark:text-[#5BA4E8] font-medium mt-0.5 tabular-nums">
                            Duration: {item.durationLabel}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey={trendMetric === 'score' ? 'score' : 'durationHours'}
                    stroke={trendMetric === 'score' ? '#269B70' : '#398BD8'}
                    strokeWidth={3}
                    dot={{
                      r: 4,
                      fill: trendMetric === 'score' ? '#269B70' : '#398BD8',
                      strokeWidth: 2,
                      stroke: '#ffffff',
                    }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* F. Your Sleep Insights (Rule-Based AI Recommendations) */}
        <section
          aria-label="Your Sleep Insights"
          className="lg:col-span-5 bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#252C2A] dark:text-[#F2F4F2] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#7654D6]" />
                <span>Your Sleep Insights</span>
              </h2>
              <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-0.5">
                Rule-based pattern guidance from your latest record
              </p>
            </div>
          </div>

          {recommendationResult.recommendations.length > 0 ? (
            <div className="divide-y divide-[#E5E9E5] dark:divide-[#2E3834]">
              {recommendationResult.recommendations.map((rec) => {
                const priorityLabel =
                  rec.priority === 'high'
                    ? 'High priority'
                    : rec.priority === 'medium'
                    ? 'Moderate priority'
                    : 'Positive trend';

                const priorityColor =
                  rec.priority === 'high'
                    ? 'text-[#F07862] dark:text-[#F48D79]'
                    : rec.priority === 'medium'
                    ? 'text-[#7654D6] dark:text-[#997EE8]'
                    : 'text-[#269B70] dark:text-[#35B585]';

                return (
                  <article key={rec.id} className="py-4 first:pt-1 last:pb-0">
                    <div className="flex items-center gap-2 text-xs mb-1">
                      <span className={`font-semibold ${priorityColor}`}>
                        {priorityLabel}
                      </span>
                      <span aria-hidden="true" className="text-[#737C77]">
                        ·
                      </span>
                      <span className="text-[#737C77] dark:text-[#9AA59F]">
                        {rec.category}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                      {rec.title}
                    </h3>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-1 leading-relaxed">
                      {rec.explanation}
                    </p>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="py-6 px-4 rounded-[12px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] text-center">
              <p className="text-sm font-medium text-[#252C2A] dark:text-[#F2F4F2]">
                {recommendationResult.insufficientHistoryMessage ??
                  'Your sleep habits look balanced for this session.'}
              </p>
              <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-1">
                Keep logging daily sessions so PillowTalk can monitor consistency and evening triggers.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}