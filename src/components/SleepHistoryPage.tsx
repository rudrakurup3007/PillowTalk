import {
  Activity,
  ArrowLeft,
  Calendar,
  ChevronRight,
  Clock,
  HeartPulse,
  MoonStar,
  Sparkles,
  Watch,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { generateSleepRecommendations } from '../services/recommendations';
import {
  formatDurationMin,
  formatReadableDate,
  formatTimeDisplay,
} from '../services/sleepCalculations';
import type { AppPage, SleepSessionRecord } from '../types/sleep';
import { getScoreTextColorClass, SleepScoreRing } from './SleepScoreRing';
import { SleepStageBreakdownCard } from './SleepStageBreakdownCard';

interface SleepHistoryPageProps {
  records: SleepSessionRecord[];
  selectedRecord: SleepSessionRecord | null;
  onSelectRecord: (record: SleepSessionRecord | null) => void;
  onNavigate: (page: AppPage) => void;
}

type HistoryRange = 7 | 14 | 30;

export function SleepHistoryPage({
  records,
  selectedRecord,
  onSelectRecord,
  onNavigate,
}: SleepHistoryPageProps) {
  const [rangeDays, setRangeDays] = useState<HistoryRange>(30);
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');

  const filteredRecords = useMemo(() => {
    if (selectedDateFilter) {
      return records.filter((rec) => rec.Date === selectedDateFilter);
    }
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - (rangeDays - 1));

    return records.filter((rec) => {
      const [y, m, d] = rec.Date.split('-').map(Number);
      const recDate = new Date(y, m - 1, d);
      return recDate >= cutoff;
    });
  }, [records, rangeDays, selectedDateFilter]);

  // Detailed Daily View
  if (selectedRecord) {
    const selectedIndex = records.findIndex((r) => r.id === selectedRecord.id);
    const priorRecord =
      selectedIndex >= 0 && selectedIndex + 1 < records.length
        ? records[selectedIndex + 1]
        : null;

    const detailInsights = generateSleepRecommendations(
      selectedRecord,
      priorRecord,
      records.length
    );

    const hasPhysiology =
      selectedRecord.Average_Heart_Rate_BPM !== null ||
      selectedRecord.Resting_Heart_Rate_BPM !== null ||
      selectedRecord.Average_HRV_ms !== null ||
      selectedRecord.Blood_Oxygen_SpO2_Percent !== null;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectRecord(null)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#269B70] dark:text-[#35B585] hover:underline self-start"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Sleep History</span>
          </button>
          <span className="text-xs text-[#737C77] dark:text-[#9AA59F]">
            {selectedRecord.source === 'manual'
              ? 'Manual sleep log'
              : selectedRecord.source === 'wearable_demo'
              ? 'Questionnaire + demo wearable sample'
              : 'Sample dataset session'}{' '}
            ·{' '}
            {selectedRecord.predictionSource === 'backend_api'
              ? 'Backend prediction'
              : 'Demo estimator'}
          </span>
        </div>

        {/* Detail Header & Score */}
        <section className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-7">
          <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
            <SleepScoreRing
              score={selectedRecord.Sleep_Quality_Score}
              category={selectedRecord.Sleep_Quality_Category}
              size={156}
            />
            <div className="flex-1 w-full space-y-4">
              <div>
                <p className="text-xs font-medium text-[#737C77] dark:text-[#9AA59F]">
                  Session Report
                </p>
                <h1 className="font-display text-2xl font-bold text-[#252C2A] dark:text-[#F2F4F2] mt-0.5">
                  {formatReadableDate(selectedRecord.Date)}
                </h1>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#E5E9E5] dark:border-[#2E3834] tabular-nums">
                <div>
                  <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                    Bedtime
                  </p>
                  <p className="font-display text-base font-bold mt-0.5">
                    {formatTimeDisplay(selectedRecord.Bedtime)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                    Wake-up Time
                  </p>
                  <p className="font-display text-base font-bold mt-0.5">
                    {formatTimeDisplay(selectedRecord.Wake_Up_Time)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                    Total Sleep
                  </p>
                  <p className="font-display text-base font-bold text-[#269B70] dark:text-[#35B585] mt-0.5">
                    {formatDurationMin(selectedRecord.Total_Sleep_Duration_Min)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                    Time in Bed
                  </p>
                  <p className="font-display text-base font-bold mt-0.5">
                    {formatDurationMin(selectedRecord.Time_In_Bed_Min)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Sleep Timing Efficiency & Health Indicators */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5">
            <p className="text-xs text-[#737C77] dark:text-[#9AA59F] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#398BD8]" />
              Sleep Onset Latency
            </p>
            <p className="font-display text-xl font-bold tabular-nums mt-1.5">
              {selectedRecord.Sleep_Onset_Latency_Min} min
            </p>
          </div>
          <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5">
            <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
              Sleep Efficiency
            </p>
            <p className="font-display text-xl font-bold tabular-nums mt-1.5 text-[#269B70] dark:text-[#35B585]">
              {selectedRecord.Sleep_Efficiency_Percent}%
            </p>
          </div>
          <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5">
            <p className="text-xs text-[#737C77] dark:text-[#9AA59F] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#7654D6]" />
              Sleep Irregularity Score
            </p>
            <p className="font-display text-xl font-bold tabular-nums mt-1.5">
              {selectedRecord.Sleep_Irregularity_Score} / 100
            </p>
          </div>
          <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5">
            <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
              Sleep Health Risk Category
            </p>
            <p
              className={`font-display text-lg font-bold mt-1.5 ${
                selectedRecord.Sleep_Health_Risk_Category === 'Low Risk'
                  ? 'text-[#269B70] dark:text-[#35B585]'
                  : selectedRecord.Sleep_Health_Risk_Category === 'Moderate Attention'
                  ? 'text-[#398BD8] dark:text-[#5BA4E8]'
                  : 'text-[#F07862] dark:text-[#F48D79]'
              }`}
            >
              {selectedRecord.Sleep_Health_Risk_Category}
            </p>
            <p className="text-[11px] text-[#737C77] dark:text-[#9AA59F] mt-0.5">
              Not a medical diagnosis
            </p>
          </div>
        </div>

        {/* Stages + Physiology + Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6">
            <SleepStageBreakdownCard
              record={selectedRecord}
              onActionClick={() => onNavigate('questionnaire')}
              actionLabel="Log New Session"
            />
          </div>

          <div className="lg:col-span-6 space-y-6">
            {/* Physiological Data */}
            <section className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2 mb-3">
                <HeartPulse className="w-4 h-4 text-[#398BD8]" />
                <span>Physiological Measurements</span>
              </h2>
              {hasPhysiology ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm tabular-nums">
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Avg Heart Rate</p>
                    <p className="font-semibold mt-0.5">
                      {selectedRecord.Average_Heart_Rate_BPM ?? '—'} bpm
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Resting HR</p>
                    <p className="font-semibold mt-0.5">
                      {selectedRecord.Resting_Heart_Rate_BPM ?? '—'} bpm
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Average HRV</p>
                    <p className="font-semibold mt-0.5">
                      {selectedRecord.Average_HRV_ms ?? '—'} ms
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Respiratory Rate</p>
                    <p className="font-semibold mt-0.5">
                      {selectedRecord.Average_Respiratory_Rate ?? '—'} br/min
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">SpO2</p>
                    <p className="font-semibold mt-0.5">
                      {selectedRecord.Blood_Oxygen_SpO2_Percent ?? '—'}%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">Skin Temp Dev.</p>
                    <p className="font-semibold mt-0.5">
                      {selectedRecord.Skin_Temperature_Deviation_C !== null
                        ? `${selectedRecord.Skin_Temperature_Deviation_C > 0 ? '+' : ''}${selectedRecord.Skin_Temperature_Deviation_C}°C`
                        : '—'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-4 px-4 rounded-[12px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] flex items-center gap-3 text-xs text-[#737C77] dark:text-[#9AA59F]">
                  <Watch className="w-4 h-4 text-[#398BD8] shrink-0" />
                  <span>
                    No wearable physiological measurements were recorded for this session.
                  </span>
                </div>
              )}
            </section>

            {/* Session Recommendations */}
            <section className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-[#7654D6]" />
                <span>Relevant Recommendations</span>
              </h2>
              {detailInsights.recommendations.length > 0 ? (
                <div className="divide-y divide-[#E5E9E5] dark:divide-[#2E3834]">
                  {detailInsights.recommendations.map((rec) => (
                    <div key={rec.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-xs font-semibold text-[#7654D6] dark:text-[#997EE8]">
                        {rec.category}
                      </p>
                      <h3 className="text-sm font-semibold mt-0.5">{rec.title}</h3>
                      <p className="text-xs text-[#737C77] dark:text-[#9AA59F] mt-1 leading-relaxed">
                        {rec.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                  No specific habit triggers flagged for this session. Lifestyle indicators were within balanced ranges.
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    );
  }

  // History List View
  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#252C2A] dark:text-[#F2F4F2]">
            Your Sleep History
          </h1>
          <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-1">
            Track your sleep patterns and progress over time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Range Filter */}
          <div className="inline-flex p-1 rounded-[12px] bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834]">
            {([7, 14, 30] as HistoryRange[]).map((days) => {
              const active = !selectedDateFilter && rangeDays === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    setSelectedDateFilter('');
                    setRangeDays(days);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-[8px] transition-colors whitespace-nowrap tabular-nums ${
                    active
                      ? 'bg-[#269B70] text-white'
                      : 'text-[#737C77] dark:text-[#9AA59F] hover:text-[#252C2A] dark:hover:text-white'
                  }`}
                >
                  Last {days} Days
                </button>
              );
            })}
          </div>

          {/* Calendar Date Selection */}
          <div className="relative flex items-center">
            <Calendar className="w-4 h-4 text-[#737C77] absolute left-3 pointer-events-none" />
            <input
              type="date"
              aria-label="Filter by specific calendar date"
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="pl-9 pr-3 py-2 rounded-[12px] bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] text-xs font-medium text-[#252C2A] dark:text-[#F2F4F2] focus:outline-none focus:ring-2 focus:ring-[#269B70]"
            />
            {selectedDateFilter && (
              <button
                type="button"
                onClick={() => setSelectedDateFilter('')}
                aria-label="Clear date filter"
                className="ml-1.5 p-1.5 rounded-lg bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] text-[#737C77] hover:text-[#F07862]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Records Content */}
      {records.length === 0 ? (
        <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-10 text-center space-y-4">
          <MoonStar className="w-8 h-8 text-[#269B70] mx-auto" />
          <h2 className="font-display text-xl font-semibold">
            Your sleep journey starts here.
          </h2>
          <p className="text-sm text-[#737C77] dark:text-[#9AA59F] max-w-md mx-auto">
            No sleep sessions recorded yet. Complete the questionnaire to start building your history.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('questionnaire')}
            className="px-5 py-2.5 rounded-[12px] bg-[#269B70] text-white text-sm font-semibold hover:bg-[#1f835e] transition-colors"
          >
            Complete Sleep Questionnaire
          </button>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-8 text-center space-y-3">
          <p className="text-sm font-semibold">
            No sleep sessions found for the selected filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedDateFilter('');
              setRangeDays(30);
            }}
            className="text-xs font-semibold text-[#269B70] hover:underline"
          >
            Reset filters to Last 30 Days
          </button>
        </div>
      ) : (
        <>
          {/* Desktop & Tablet Table (md+) */}
          <div className="hidden md:block bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E9E5] dark:border-[#2E3834] text-xs font-semibold text-[#737C77] dark:text-[#9AA59F] bg-[#F7F7F2]/60 dark:bg-[#161C1A]/60">
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-4">Bedtime</th>
                  <th className="py-3.5 px-4">Wake-up Time</th>
                  <th className="py-3.5 px-4 text-right">Total Sleep</th>
                  <th className="py-3.5 px-4 text-right">Quality Score</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 pr-5 w-10" aria-label="Details" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9E5] dark:divide-[#2E3834] text-sm">
                {filteredRecords.map((rec) => (
                  <tr
                    key={rec.id}
                    onClick={() => onSelectRecord(rec)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectRecord(rec);
                      }
                    }}
                    className="cursor-pointer hover:bg-[#F7F7F2] dark:hover:bg-[#252D2A] transition-colors focus-visible:outline-none focus-visible:bg-[#F7F7F2] dark:focus-visible:bg-[#252D2A]"
                  >
                    <td className="py-3.5 px-5 font-medium text-[#252C2A] dark:text-[#F2F4F2]">
                      {formatReadableDate(rec.Date)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#737C77] dark:text-[#9AA59F]">
                      {formatTimeDisplay(rec.Bedtime)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#737C77] dark:text-[#9AA59F]">
                      {formatTimeDisplay(rec.Wake_Up_Time)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold tabular-nums">
                      {formatDurationMin(rec.Total_Sleep_Duration_Min)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-display font-bold tabular-nums">
                      {rec.Sleep_Quality_Score}
                    </td>
                    <td
                      className={`py-3.5 px-5 font-semibold ${getScoreTextColorClass(
                        rec.Sleep_Quality_Category
                      )}`}
                    >
                      {rec.Sleep_Quality_Category}
                    </td>
                    <td className="py-3.5 pr-5 text-right text-[#737C77]">
                      <ChevronRight className="w-4 h-4 inline" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Daily Record Cards (< md) */}
          <div className="md:hidden space-y-3">
            {filteredRecords.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => onSelectRecord(rec)}
                className="w-full text-left bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-4 space-y-3 active:scale-[0.99] transition-transform"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                    {formatReadableDate(rec.Date)}
                  </span>
                  <span
                    className={`font-display text-sm font-bold tabular-nums ${getScoreTextColorClass(
                      rec.Sleep_Quality_Category
                    )}`}
                  >
                    {rec.Sleep_Quality_Score} · {rec.Sleep_Quality_Category}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E5E9E5] dark:border-[#2E3834] text-xs tabular-nums">
                  <div>
                    <p className="text-[#737C77] dark:text-[#9AA59F]">Bedtime</p>
                    <p className="font-semibold mt-0.5">
                      {formatTimeDisplay(rec.Bedtime)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737C77] dark:text-[#9AA59F]">Wake-up</p>
                    <p className="font-semibold mt-0.5">
                      {formatTimeDisplay(rec.Wake_Up_Time)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#737C77] dark:text-[#9AA59F]">Duration</p>
                    <p className="font-semibold mt-0.5">
                      {formatDurationMin(rec.Total_Sleep_Duration_Min)}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
