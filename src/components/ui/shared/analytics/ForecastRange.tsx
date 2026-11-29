'use client';

import { useState, type ReactNode } from 'react';

type ForecastRangeProps = {
  heading: ReactNode;
  sevenDays: ReactNode;
  thirtyDays: ReactNode;
};

export function ForecastRange({
  heading,
  sevenDays,
  thirtyDays,
}: ForecastRangeProps) {
  const [range, setRange] = useState<7 | 30>(7);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-2">
        {heading}

        <div
          className="flex items-center gap-1"
          role="group"
          aria-label="Review forecast range"
        >
          {([7, 30] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={range === option}
              onClick={() => setRange(option)}
              className={
                range === option
                  ? 'min-h-7 rounded-[8px] border border-[#B7410E]/15 bg-[#B7410E]/10 px-2.5 py-1.5 text-xs font-semibold leading-none text-[var(--state-due)]'
                  : 'min-h-7 rounded-[8px] border border-border px-2.5 py-1.5 text-xs font-medium leading-none text-ink-dim hover:text-ink'
              }
            >
              Next {option} days
            </button>
          ))}
        </div>
      </div>

      {range === 7 ? sevenDays : thirtyDays}
    </div>
  );
}