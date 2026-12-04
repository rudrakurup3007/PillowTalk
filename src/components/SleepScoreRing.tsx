import type { SleepQualityCategory } from '../types/sleep';

interface SleepScoreRingProps {
  score: number;
  category: SleepQualityCategory;
  size?: number;
  strokeWidth?: number;
}

export function getScoreColor(category: SleepQualityCategory): string {
  switch (category) {
    case 'Excellent':
    case 'Good':
      return '#269B70'; // Emerald Green
    case 'Fair':
      return '#398BD8'; // Bright Blue
    case 'Poor':
      return '#F07862'; // Warm Coral
  }
}

export function getScoreTextColorClass(category: SleepQualityCategory): string {
  switch (category) {
    case 'Excellent':
    case 'Good':
      return 'text-[#269B70] dark:text-[#35B585]';
    case 'Fair':
      return 'text-[#398BD8] dark:text-[#5BA4E8]';
    case 'Poor':
      return 'text-[#F07862] dark:text-[#F48D79]';
  }
}

export function SleepScoreRing({
  score,
  category,
  size = 164,
  strokeWidth = 13,
}: SleepScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const strokeColor = getScoreColor(category);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Sleep quality score ${clamped} out of 100, rated ${category}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#E5E9E5] dark:text-[#2D3633]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{
            transition: 'stroke-dashoffset 500ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-4xl font-bold tracking-tight tabular-nums text-[#252C2A] dark:text-[#F2F4F2]">
          {clamped}
        </span>
        <span
          className={`text-sm font-semibold mt-0.5 ${getScoreTextColorClass(category)}`}
        >
          {category}
        </span>
      </div>
    </div>
  );
}
