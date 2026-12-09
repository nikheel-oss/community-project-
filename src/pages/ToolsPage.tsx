import { useMemo, useState } from 'react';
import { YearlyGrowthChart } from '../components/Charts';
import { calculateIndianTax, formatMoneyRaw } from '../utils/finance';

type ToolTab = 'emi' | 'sip' | 'comp' | 'goal' | 'tax';

export function ToolsPage() {
  const [tab, setTab] = useState<ToolTab>('emi');

  // EMI state
  const [emiPrincipal, setEmiPrincipal] = useState('500000');
  const [emiRate, setEmiRate] = useState('9.5');
  const [emiYears, setEmiYears] = useState('5');

  // SIP state
  const [sipMonthly, setSipMonthly] = useState('10000');
  const [sipRate, setSipRate] = useState('12');
  const [sipYears, setSipYears] = useState('10');

  // Compounding / FD state
  const [fdPrincipal, setFdPrincipal] = useState('100000');
  const [fdRate, setFdRate] = useState('7.2');
  const [fdYears, setFdYears] = useState('5');
  const [fdFreq, setFdFreq] = useState('4');

  // Goal planner state
  const [goalTarget, setGoalTarget] = useState('1000000');
  const [goalYears, setGoalYears] = useState('5');
  const [goalRate, setGoalRate] = useState('8');

  // Indian Tax state
  const [taxIncome, setTaxIncome] = useState('1400000');
  const [taxSalaried, setTaxSalaried] = useState(true);
  const [tax80C, setTax80C] = useState('150000');
  const [tax80D, setTax80D] = useState('25000');
  const [taxNps, setTaxNps] = useState('50000');
  const [taxHra, setTaxHra] = useState('120000');

  const emiResult = useMemo(() => {
    const p = Number(emiPrincipal) || 0;
    const r = Number(emiRate) || 0;
    const y = Math.min(60, Math.max(0, Number(emiYears) || 0));
    if (p <= 0 || y <= 0) return null;
    const n = y * 12;
    const i = r / 1200;
    const emi = i > 0 ? (p * i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1) : p / n;
    const total = emi * n;
    const interest = Math.max(0, total - p);
    return { emi, total, interest, p };
  }, [emiPrincipal, emiRate, emiYears]);

  const sipResult = useMemo(() => {
    const m = Number(sipMonthly) || 0;
    const r = Number(sipRate) || 0;
    const y = Math.min(60, Math.max(0, Number(sipYears) || 0));
    if (m <= 0 || y <= 0) return null;
    const i = r / 1200;
    const fv = (months: number) =>
      i > 0 ? m * ((Math.pow(1 + i, months) - 1) / i) * (1 + i) : m * months;
    const chartYears = Math.max(1, Math.min(50, Math.round(y)));
    const totalVal = fv(y * 12);
    const invested = m * y * 12;
    const series = Array.from({ length: chartYears }, (_, idx) => {
      const yr = idx + 1;
      const inv = m * yr * 12;
      const val = fv(yr * 12);
      return { year: yr, principal: inv, gains: Math.max(0, val - inv) };
    });
    return { invested, totalVal, gains: totalVal - invested, series };
  }, [sipMonthly, sipRate, sipYears]);

  const fdResult = useMemo(() => {
    const p = Number(fdPrincipal) || 0;
    const r = Number(fdRate) || 0;
    const y = Math.min(60, Math.max(0, Number(fdYears) || 0));
    const f = Number(fdFreq) || 4;
    if (p <= 0 || y <= 0) return null;
    const chartYears = Math.max(1, Math.min(50, Math.round(y)));
    const fv = (yr: number) => p * Math.pow(1 + r / 100 / f, f * yr);
    const maturity = fv(y);
    const series = Array.from({ length: chartYears }, (_, idx) => {
      const yr = idx + 1;
      return { year: yr, principal: p, gains: Math.max(0, fv(yr) - p) };
    });
    return { principal: p, interest: maturity - p, maturity, series };
  }, [fdPrincipal, fdRate, fdYears, fdFreq]);

  const goalResult = useMemo(() => {
    const t = Number(goalTarget) || 0;
    const y = Math.min(60, Math.max(0, Number(goalYears) || 0));
    const r = Number(goalRate) || 0;
    if (t <= 0 || y <= 0) return null;
    const n = y * 12;
    const i = r / 1200;
    const pmt = i > 0 ? (t * i) / ((Math.pow(1 + i, n) - 1) * (1 + i)) : t / n;
    const contributed = pmt * n;
    const growth = Math.max(0, t - contributed);
    return { pmt, contributed, growth };
  }, [goalTarget, goalYears, goalRate]);

  const taxResult = useMemo(
    () =>
      calculateIndianTax({
        grossIncome: Number(taxIncome) || 0,
        salaried: taxSalaried,
        deduction80C: Number(tax80C) || 0,
        deduction80D: Number(tax80D) || 0,
        deductionNps80CCD1B: Number(taxNps) || 0,
        hraOrHomeLoan: Number(taxHra) || 0,
      }),
    [taxIncome, taxSalaried, tax80C, tax80D, taxNps, taxHra]
  );

  const tabs: Array<{ id: ToolTab; label: string }> = [
    { id: 'emi', label: 'Loan EMI' },
    { id: 'sip', label: 'SIP Investing' },
    { id: 'comp', label: 'FD / Lump Sum' },
    { id: 'goal', label: 'Goal Planner' },
    { id: 'tax', label: 'India Tax (Old vs New)' },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
      {/* Segmented filter tabs */}
      <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mb-6 max-w-full w-fit overflow-x-auto no-scrollbar">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'emi' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Loan amount (₹)
              </label>
              <input
                type="number"
                value={emiPrincipal}
                onChange={(e) => setEmiPrincipal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Annual interest rate (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={emiRate}
                onChange={(e) => setEmiRate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Tenure (years)
              </label>
              <input
                type="number"
                min="1"
                max="40"
                value={emiYears}
                onChange={(e) => setEmiYears(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            {emiResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Monthly EMI</p>
                    <p className="text-lg font-bold font-num text-emerald-600 dark:text-emerald-400 mt-1">
                      {formatMoneyRaw(Math.round(emiResult.emi))}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Total interest</p>
                    <p className="text-lg font-bold font-num text-amber-600 dark:text-amber-400 mt-1">
                      {formatMoneyRaw(Math.round(emiResult.interest))}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Total payable</p>
                    <p className="text-lg font-bold font-num text-slate-900 dark:text-slate-100 mt-1">
                      {formatMoneyRaw(Math.round(emiResult.total))}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="h-3 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${(emiResult.p / emiResult.total) * 100}%` }}
                    />
                    <div
                      className="bg-amber-500 h-full"
                      style={{ width: `${(emiResult.interest / emiResult.total) * 100}%` }}
                    />
                  </div>
                  <div className="flex gap-4 mt-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>Principal {Math.round((emiResult.p / emiResult.total) * 100)}%</span>
                    <span>Interest {Math.round((emiResult.interest / emiResult.total) * 100)}%</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">Enter valid positive loan values.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'sip' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Monthly SIP amount (₹)
              </label>
              <input
                type="number"
                value={sipMonthly}
                onChange={(e) => setSipMonthly(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Expected annual return (%)
              </label>
              <input
                type="number"
                step="0.5"
                value={sipRate}
                onChange={(e) => setSipRate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Horizon (years)
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={sipYears}
                onChange={(e) => setSipYears(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            {sipResult ? (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Total invested</p>
                    <p className="text-lg font-bold font-num text-slate-900 dark:text-slate-100 mt-1">
                      {formatMoneyRaw(Math.round(sipResult.invested))}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Estimated gains</p>
                    <p className="text-lg font-bold font-num text-amber-600 dark:text-amber-400 mt-1">
                      {formatMoneyRaw(Math.round(sipResult.gains))}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Future value</p>
                    <p className="text-lg font-bold font-num text-emerald-600 dark:text-emerald-400 mt-1">
                      {formatMoneyRaw(Math.round(sipResult.totalVal))}
                    </p>
                  </div>
                </div>
                <YearlyGrowthChart series={sipResult.series} />
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">Enter valid positive investment values.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'comp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Lump sum amount (₹)
              </label>
              <input
                type="number"
                value={fdPrincipal}
                onChange={(e) => setFdPrincipal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Annual interest rate (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={fdRate}
                onChange={(e) => setFdRate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Years
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={fdYears}
                  onChange={(e) => setFdYears(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Compounding
                </label>
                <select
                  value={fdFreq}
                  onChange={(e) => setFdFreq(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm"
                >
                  <option value="1">Yearly (1x)</option>
                  <option value="2">Half-yearly (2x)</option>
                  <option value="4">Quarterly (4x)</option>
                  <option value="12">Monthly (12x)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {fdResult ? (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Invested</p>
                    <p className="text-lg font-bold font-num text-slate-900 dark:text-slate-100 mt-1">
                      {formatMoneyRaw(Math.round(fdResult.principal))}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Interest earned</p>
                    <p className="text-lg font-bold font-num text-amber-600 dark:text-amber-400 mt-1">
                      {formatMoneyRaw(Math.round(fdResult.interest))}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Maturity value</p>
                    <p className="text-lg font-bold font-num text-emerald-600 dark:text-emerald-400 mt-1">
                      {formatMoneyRaw(Math.round(fdResult.maturity))}
                    </p>
                  </div>
                </div>
                <YearlyGrowthChart series={fdResult.series} />
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">Enter valid deposit inputs.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'goal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Target corpus (₹)
              </label>
              <input
                type="number"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Years to goal
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={goalYears}
                onChange={(e) => setGoalYears(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Expected annual return (%)
              </label>
              <input
                type="number"
                step="0.5"
                value={goalRate}
                onChange={(e) => setGoalRate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            {goalResult ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Save per month</p>
                  <p className="text-lg font-bold font-num text-emerald-600 dark:text-emerald-400 mt-1">
                    {formatMoneyRaw(Math.ceil(goalResult.pmt))}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Your contributions</p>
                  <p className="text-lg font-bold font-num text-slate-900 dark:text-slate-100 mt-1">
                    {formatMoneyRaw(Math.round(goalResult.contributed))}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F18] border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Est. market growth</p>
                  <p className="text-lg font-bold font-num text-amber-600 dark:text-amber-400 mt-1">
                    {formatMoneyRaw(Math.round(goalResult.growth))}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">Enter valid target values.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'tax' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Annual gross income (₹)
              </label>
              <input
                type="number"
                min="0"
                step="10000"
                value={taxIncome}
                onChange={(e) => setTaxIncome(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={taxSalaried}
                onChange={(e) => setTaxSalaried(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              Salaried taxpayer (includes standard deduction: ₹75k New / ₹50k Old)
            </label>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Sec 80C (max ₹1.5L)
                </label>
                <input
                  type="number"
                  min="0"
                  max="150000"
                  value={tax80C}
                  onChange={(e) => setTax80C(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-xs font-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Sec 80D Health Ins.
                </label>
                <input
                  type="number"
                  min="0"
                  max="100000"
                  value={tax80D}
                  onChange={(e) => setTax80D(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-xs font-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  NPS 80CCD(1B) (₹50k)
                </label>
                <input
                  type="number"
                  min="0"
                  max="50000"
                  value={taxNps}
                  onChange={(e) => setTaxNps(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-xs font-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  HRA / Home Loan Int.
                </label>
                <input
                  type="number"
                  min="0"
                  value={taxHra}
                  onChange={(e) => setTaxHra(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-xs font-num"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={`p-5 rounded-xl border ${
                  taxResult.recommended === 'New Regime'
                    ? 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F18]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-900 dark:text-slate-100">New Tax Regime</span>
                  {taxResult.recommended === 'New Regime' && (
                    <span className="text-emerald-600 dark:text-emerald-400">Lower tax</span>
                  )}
                </div>
                <p className="text-2xl font-bold font-num text-slate-900 dark:text-slate-100 mt-2">
                  {formatMoneyRaw(taxResult.newTotalTax)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-num">
                  Taxable income: {formatMoneyRaw(taxResult.newTaxable)}
                </p>
              </div>

              <div
                className={`p-5 rounded-xl border ${
                  taxResult.recommended === 'Old Regime'
                    ? 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F18]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-900 dark:text-slate-100">Old Tax Regime</span>
                  {taxResult.recommended === 'Old Regime' && (
                    <span className="text-emerald-600 dark:text-emerald-400">Lower tax</span>
                  )}
                </div>
                <p className="text-2xl font-bold font-num text-slate-900 dark:text-slate-100 mt-2">
                  {formatMoneyRaw(taxResult.oldTotalTax)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-num">
                  Taxable income: {formatMoneyRaw(taxResult.oldTaxable)}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F18] text-xs text-slate-700 dark:text-slate-300">
              <strong>{taxResult.recommended}</strong> saves you{' '}
              <span className="font-num font-semibold text-emerald-600 dark:text-emerald-400">
                {formatMoneyRaw(taxResult.taxSavings)}
              </span>{' '}
              (including 4% Health & Education Cess).
            </div>
          </div>
        </div>
      )}

      <p className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
        Illustrative estimates based on your inputs and standard slab formulas. Consult official bank/tax portals before filing or committing.
      </p>
    </section>
  );
}
