import { Watch } from 'lucide-react';
import {
  computeSleepStages,
  formatDurationMin,
} from '../services/sleepCalculations';
import type { SleepSessionRecord } from '../types/sleep';

interface SleepStageBreakdownCardProps {
  record: SleepSessionRecord;
  onActionClick?: () => void;
  actionLabel?: string;
}

export function SleepStageBreakdownCard({
  record,
  onActionClick,
  actionLabel = 'Log Wearable Sample',
}: SleepStageBreakdownCardProps) {
  const stages = computeSleepStages(
    record.REM_Duration_Min,
    record.Deep_Sleep_Duration_Min,
    record.Light_Sleep_Duration_Min
  );

  const stageItems = [
    {
      key: 'rem',
      label: 'REM Sleep',
      durationMin: stages.remMin,
      percentage: stages.remPct,
      color: '#7654D6',
      description: 'Memory & cognitive restoration',
    },
    {
      key: 'deep',
      label: 'Deep Sleep',
      durationMin: stages.deepMin,
      percentage: stages.deepPct,
      color: '#269B70',
      description: 'Physical recovery & repair',
    },
    {
      key: 'light',
      label: 'Light Sleep',
      durationMin: stages.lightMin,
      percentage: stages.lightPct,
      color: '#398BD8',
      description: 'Transition & core rest',
    },
  ];

  return (
    <section
      aria-label="Sleep Stage Breakdown"
      className="bg-white dark:bg-[#1E2522] border border-[#E5E9E5] dark:border-[#2E3834] rounded-[16px] p-5 sm:p-6 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
              Sleep Stage Breakdown
            </h2>
            <p className="text-sm text-[#737C77] dark:text-[#9AA59F] mt-0.5">
              {stages.available
                ? 'Calculated from recorded sleep-stage durations'
                : 'Manual session without wearable stage measurements'}
            </p>
          </div>
          {stages.available && (
            <span className="text-xs font-medium text-[#737C77] dark:text-[#9AA59F] tabular-nums whitespace-nowrap">
              {formatDurationMin(stages.remMin + stages.deepMin + stages.lightMin)} staged
            </span>
          )}
        </div>

        {stages.available ? (
          <div className="space-y-5">
            {/* Segmented horizontal bar */}
            <div
              className="h-4 w-full rounded-full overflow-hidden flex gap-0.5 bg-[#F7F7F2] dark:bg-[#151A18]"
              role="img"
              aria-label={`REM ${stages.remPct}%, Deep ${stages.deepPct}%, Light ${stages.lightPct}%`}
            >
              <div
                style={{ width: `${stages.remPct}%`, backgroundColor: '#7654D6' }}
                className="h-full transition-all duration-300"
                title={`REM Sleep: ${stages.remPct}%`}
              />
              <div
                style={{ width: `${stages.deepPct}%`, backgroundColor: '#269B70' }}
                className="h-full transition-all duration-300"
                title={`Deep Sleep: ${stages.deepPct}%`}
              />
              <div
                style={{ width: `${stages.lightPct}%`, backgroundColor: '#398BD8' }}
                className="h-full transition-all duration-300"
                title={`Light Sleep: ${stages.lightPct}%`}
              />
            </div>

            {/* Stage rows */}
            <div className="divide-y divide-[#E5E9E5] dark:divide-[#2E3834]">
              {stageItems.map((stage) => (
                <div
                  key={stage.key}
                  className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-3 rounded-[4px] shrink-0"
                      style={{ backgroundColor: stage.color }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#252C2A] dark:text-[#F2F4F2]">
                        {stage.label}
                      </p>
                      <p className="text-xs text-[#737C77] dark:text-[#9AA59F] truncate">
                        {stage.description}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
                      {formatDurationMin(stage.durationMin)}
                    </p>
                    <p className="text-xs text-[#737C77] dark:text-[#9AA59F]">
                      {stage.percentage}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-6 px-4 rounded-[12px] bg-[#F7F7F2] dark:bg-[#161C1A] border border-[#E5E9E5] dark:border-[#2E3834] text-center space-y-2.5">
            <div className="w-10 h-10 rounded-full bg-[#398BD8]/12 text-[#398BD8] flex items-center justify-center mx-auto">
              <Watch className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#252C2A] dark:text-[#F2F4F2]">
              Sleep stage data unavailable
            </p>
            <p className="text-xs text-[#737C77] dark:text-[#9AA59F] max-w-xs mx-auto">
              Connect a wearable or continue with manual sleep tracking. PillowTalk never fabricates missing REM, Deep, or Light durations.
            </p>
            {onActionClick && (
              <button
                type="button"
                onClick={onActionClick}
                className="mt-2 inline-flex items-center justify-center px-3.5 py-2 rounded-[10px] text-xs font-semibold bg-[#269B70] text-white hover:bg-[#1f835e] transition-colors"
              >
                {actionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
