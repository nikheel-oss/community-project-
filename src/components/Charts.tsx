import { useState } from 'react';
import { CHART_PALETTE } from '../data/constants';
import { formatMoney, formatMoneyRaw, formatMonthLabel } from '../utils/finance';

export function RingProgress({
  percent,
  size = 104,
  stroke = 9,
  label,
  over = false,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
  over?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, percent || 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);
  const half = size / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0"
      role="img"
      aria-label={label ?? `${clamped}%`}
    >
      <circle
        cx={half}
        cy={half}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        className="text-slate-200 dark:text-slate-800"
      />
      <circle
        cx={half}
        cy={half}
        r={r}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${half} ${half})`}
        className={`transition-[stroke-dashoffset] duration-700 ease-out ${
          over ? 'stroke-rose-500' : 'stroke-emerald-500'
        }`}
      />
      <text
        x={half}
        y={half}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-slate-900 dark:fill-slate-100 font-semibold font-num"
        fontSize={size > 84 ? 19 : 11}
      >
        {label ?? `${clamped}%`}
      </text>
    </svg>
  );
}

export function InteractiveDonut({
  categories,
  hide,
}: {
  categories: Array<[string, number]>;
  hide: boolean;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const total = categories.reduce((sum, [, val]) => sum + val, 0);

  if (total <= 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
        Record expenses this month to visualize your category breakdown.
      </div>
    );
  }

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const active = hoveredIndex !== null ? categories[hoveredIndex] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0">
        <svg viewBox="0 0 120 120" className="w-40 h-40 overflow-visible" role="img" aria-label="Expense breakdown donut chart">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="14"
            className="text-slate-100 dark:text-slate-800/80"
          />
          {categories.map(([name, val], i) => {
            const length = (val / total) * circumference;
            const currentOffset = offset;
            offset += length;
            const isActive = hoveredIndex === i;
            const isDimmed = hoveredIndex !== null && !isActive;

            return (
              <circle
                key={name}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={CHART_PALETTE[i % CHART_PALETTE.length]}
                strokeWidth={isActive ? 17 : 14}
                strokeDasharray={`${Math.max(0, length - 1.5)} ${circumference}`}
                strokeDashoffset={-currentOffset}
                transform="rotate(-90 60 60)"
                className="cursor-pointer transition-all duration-150"
                style={{ opacity: isDimmed ? 0.35 : 1 }}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            );
          })}
          <text
            x="60"
            y="53"
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400"
            fontSize="8.5"
          >
            {active ? active[0].slice(0, 14) : 'Total spent'}
          </text>
          <text
            x="60"
            y="68"
            textAnchor="middle"
            className="fill-slate-900 dark:fill-slate-100 font-semibold font-num"
            fontSize="11.5"
          >
            {formatMoney(active ? active[1] : total, hide)}
          </text>
        </svg>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {categories.slice(0, 6).map(([name, val], i) => {
          const pct = Math.round((val / total) * 100);
          const isActive = hoveredIndex === i;
          return (
            <button
              key={name}
              type="button"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={`w-full flex items-center justify-between text-xs py-1 px-2 rounded-lg transition-colors text-left ${
                isActive
                  ? 'bg-slate-100 dark:bg-slate-800/80'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: CHART_PALETTE[i % CHART_PALETTE.length] }}
                />
                <span className="truncate text-slate-700 dark:text-slate-300 font-medium">
                  {name}
                </span>
              </span>
              <span className="flex items-center gap-3 shrink-0 font-num">
                <span className="text-slate-500 dark:text-slate-400">{pct}%</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatMoney(val, hide)}
                </span>
              </span>
            </button>
          );
        })}
        {categories.length > 6 && (
          <p className="text-xs text-slate-500 dark:text-slate-400 px-2">
            + {categories.length - 6} more categories
          </p>
        )}
      </div>
    </div>
  );
}

export function CashFlowBarChart({
  months,
  currentMonth,
  hide,
}: {
  months: Array<{ key: string; income: number; expense: number }>;
  currentMonth: string;
  hide: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));

  return (
    <div className="relative">
      <div className="h-44 flex items-end gap-3 pt-6 pb-1 border-b border-slate-200 dark:border-slate-800">
        {months.map((m, idx) => {
          const incPct = m.income > 0 ? Math.max(3, (m.income / maxVal) * 100) : 0;
          const expPct = m.expense > 0 ? Math.max(3, (m.expense / maxVal) * 100) : 0;
          const isHovered = hovered === idx;

          return (
            <div
              key={m.key}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="relative flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
            >
              {isHovered && (
                <div className="absolute -top-2 z-10 -translate-y-full whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] shadow-lg pointer-events-none">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 mb-0.5">
                    {formatMonthLabel(m.key)}
                  </div>
                  <div className="text-emerald-600 dark:text-emerald-400 font-num">
                    In: {formatMoney(m.income, hide)}
                  </div>
                  <div className="text-amber-600 dark:text-amber-400 font-num">
                    Out: {formatMoney(m.expense, hide)}
                  </div>
                </div>
              )}
              <div className="w-full h-full flex items-end justify-center gap-1.5 px-1">
                <div
                  className={`w-full max-w-[18px] rounded-t-md bg-emerald-500 transition-all duration-300 ${
                    isHovered ? 'brightness-110' : 'opacity-90'
                  }`}
                  style={{ height: `${incPct}%` }}
                />
                <div
                  className={`w-full max-w-[18px] rounded-t-md bg-amber-500 transition-all duration-300 ${
                    isHovered ? 'brightness-110' : 'opacity-85'
                  }`}
                  style={{ height: `${expPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-3 pt-2">
        {months.map((m) => (
          <div
            key={m.key}
            className={`flex-1 text-center text-[11px] ${
              m.key === currentMonth
                ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {formatMonthLabel(m.key, true)}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-5 mt-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
          Income
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
          Expenses
        </span>
      </div>
    </div>
  );
}

export function YearlyGrowthChart({
  series,
}: {
  series: Array<{ year: number; principal: number; gains: number }>;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(1, ...series.map((s) => s.principal + s.gains));
  const labelStep = Math.ceil(series.length / 10);

  return (
    <div className="mt-4">
      <div className="relative h-36 flex items-end gap-1 border-b border-slate-200 dark:border-slate-800 pb-0.5">
        {series.map((s, idx) => {
          const pH = (s.principal / maxVal) * 100;
          const gH = (s.gains / maxVal) * 100;
          const active = hovered === idx;
          return (
            <div
              key={s.year}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="relative flex-1 h-full flex flex-col justify-end cursor-pointer"
            >
              {active && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-10 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] shadow-lg pointer-events-none">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    Year {s.year}
                  </div>
                  <div className="font-num text-emerald-600 dark:text-emerald-400">
                    Invested: {formatMoneyRaw(Math.round(s.principal))}
                  </div>
                  <div className="font-num text-amber-600 dark:text-amber-400">
                    Gains: {formatMoneyRaw(Math.round(s.gains))}
                  </div>
                  <div className="font-num font-semibold text-slate-900 dark:text-slate-100">
                    Total: {formatMoneyRaw(Math.round(s.principal + s.gains))}
                  </div>
                </div>
              )}
              <div
                className={`w-full rounded-t-sm bg-amber-500 transition-opacity ${
                  hovered !== null && !active ? 'opacity-45' : 'opacity-95'
                }`}
                style={{ height: `${gH}%` }}
              />
              <div
                className={`w-full bg-emerald-500 transition-opacity ${
                  hovered !== null && !active ? 'opacity-45' : 'opacity-95'
                }`}
                style={{ height: `${pH}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-1 mt-1.5">
        {series.map((s) => (
          <span
            key={s.year}
            className="flex-1 text-center text-[10px] text-slate-500 dark:text-slate-400 font-num"
          >
            {s.year === 1 || s.year % labelStep === 0 ? s.year : ''}
          </span>
        ))}
      </div>
      <div className="flex items-center justify-center gap-5 mt-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
          Invested
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
          Growth
        </span>
      </div>
    </div>
  );
}
