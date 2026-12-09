import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Printer,
  Repeat,
  Scale,
  Wallet,
} from 'lucide-react';
import { CashFlowBarChart, InteractiveDonut, RingProgress } from '../components/Charts';
import { useFinance } from '../context/FinanceContext';
import { CHART_PALETTE } from '../data/constants';
import {
  computeHealthScore,
  computeNeedsRatio,
  formatMoney,
  formatMonthLabel,
  getCategoryBreakdown,
  getGoalMetrics,
  getMonthTotals,
  getNetWorthSummary,
  getNextDueDate,
  getTransactionsForMonth,
  shiftMonth,
  toMonthKey,
} from '../utils/finance';

function formatDeltaText(cur: number, prev: number): string {
  if (!prev && !cur) return 'No prior data';
  if (!prev) return 'First active month';
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return 'Same as last month';
  return `${pct > 0 ? '+' : ''}${pct}% vs last month`;
}

export function DashboardPage() {
  const {
    data,
    viewMonth,
    setViewMonth,
    setPage,
    openTxModal,
    setCsvModalOpen,
    loadSampleData,
  } = useFinance();

  const currentMonth = toMonthKey(new Date());
  const prevMonth = shiftMonth(viewMonth, -1);
  const hide = data.settings.hide;

  const totals = getMonthTotals(data, viewMonth);
  const prevTotals = getMonthTotals(data, prevMonth);
  const health = computeHealthScore(data, viewMonth);
  const categories = getCategoryBreakdown(data, viewMonth);
  const ratio = computeNeedsRatio(data, viewMonth);
  const netWorth = getNetWorthSummary(data);
  const monthTx = getTransactionsForMonth(data, viewMonth);

  const isEmptyState = data.transactions.length === 0 && data.goals.length === 0 && data.debts.length === 0;
  const budgetPct = data.budget > 0 ? Math.round((totals.expense / data.budget) * 100) : 0;

  const sixMonths = Array.from({ length: 6 }, (_, idx) => {
    const key = shiftMonth(viewMonth, idx - 5);
    const t = getMonthTotals(data, key);
    return { key, income: t.income, expense: t.expense };
  });

  const recentTx = [...monthTx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  const insights: string[] = [];
  if (monthTx.length === 0) {
    insights.push('Record income and expenses or import a CSV statement to unlock monthly insights.');
  } else {
    if (data.budget > 0) {
      insights.push(
        budgetPct > 100
          ? `You are ${formatMoney(totals.expense - data.budget, hide)} over your monthly budget limit.`
          : `You have used ${budgetPct}% of your ${formatMoney(data.budget, hide)} monthly limit.`
      );
    }
    if (prevTotals.expense > 0 && totals.expense > 0) {
      const diff = Math.round(((totals.expense - prevTotals.expense) / prevTotals.expense) * 100);
      if (Math.abs(diff) >= 5) {
        insights.push(
          `Spending is ${Math.abs(diff)}% ${diff > 0 ? 'higher' : 'lower'} than ${formatMonthLabel(prevMonth, true)}.`
        );
      }
    }
    const biggest = [...monthTx.filter((t) => t.type === 'expense')].sort((a, b) => b.amount - a.amount)[0];
    if (biggest) {
      insights.push(`Largest expense: ${biggest.description || biggest.category} (${formatMoney(biggest.amount, hide)}).`);
    }
    const overCats = Object.entries(data.categoryBudgets)
      .filter(([cat, lim]) => (categories.find((c) => c[0] === cat)?.[1] || 0) > lim)
      .map(([cat]) => cat);
    if (overCats.length > 0) {
      insights.push(`Category limits exceeded: ${overCats.join(', ')}.`);
    }
  }

  const upcomingRecurring = data.recurring
    .filter((r) => !r.paused)
    .map((r) => ({ ...r, due: getNextDueDate(r) }))
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {isEmptyState && (
        <section className="rounded-2xl border border-emerald-500/30 bg-emerald-600 text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="text-lg font-bold tracking-tight">Welcome to your private finance command center</h2>
            <p className="text-sm text-emerald-50/90 mt-1">
              Everything stays locally on your device. Add your first transaction, import a bank CSV, or load a sample dataset to explore.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openTxModal(null)}
              className="px-4 py-2.5 rounded-xl bg-white text-emerald-800 text-xs font-semibold hover:bg-emerald-50 transition-colors whitespace-nowrap"
            >
              Add transaction
            </button>
            <button
              type="button"
              onClick={() => setCsvModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-700/70 hover:bg-emerald-700 text-white border border-white/25 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Import CSV
            </button>
            <button
              type="button"
              onClick={loadSampleData}
              className="px-4 py-2.5 rounded-xl bg-emerald-700/70 hover:bg-emerald-700 text-white border border-white/25 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Try sample data
            </button>
          </div>
        </section>
      )}

      {/* Toolbar Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-0.5">
          <button
            type="button"
            onClick={() => setViewMonth(shiftMonth(viewMonth, -1))}
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] grid place-items-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="min-w-[128px] sm:min-w-[140px] text-center text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 px-2">
            {formatMonthLabel(viewMonth)}
          </span>
          <button
            type="button"
            disabled={viewMonth >= currentMonth}
            onClick={() => setViewMonth(shiftMonth(viewMonth, 1))}
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] grid place-items-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors active:scale-95"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCsvModalOpen(true)}
            className="min-h-[44px] sm:min-h-[36px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.98]"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] sm:min-h-[36px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.98]"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip (2x2 on mobile, 4-col on xl) */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="truncate">Monthly income</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="mt-2 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-num truncate">
            {formatMoney(totals.income, hide)}
          </div>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
            {formatDeltaText(totals.income, prevTotals.income)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="truncate">Monthly expenses</span>
            <ArrowDownLeft className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <div className="mt-2 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-num truncate">
            {formatMoney(totals.expense, hide)}
          </div>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
            {formatDeltaText(totals.expense, prevTotals.expense)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="truncate">Cash flow surplus</span>
            <Wallet className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <div
            className={`mt-2 text-lg sm:text-2xl font-bold tracking-tight font-num truncate ${
              totals.balance < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatMoney(totals.balance, hide)}
          </div>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
            Savings rate · <span className="font-num font-semibold text-slate-700 dark:text-slate-200">{totals.savingsRate}%</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="truncate">Net worth</span>
            <Scale className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="mt-2 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-num truncate">
            {formatMoney(netWorth.netWorth, hide)}
          </div>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
            Assets {formatMoney(netWorth.totalAssets, hide)} · Debt {formatMoney(netWorth.totalLiabilities, hide)}
          </p>
        </div>
      </div>

      {/* Health Score + Monthly Budget Limit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Money health score</h2>
            <span
              className={`text-xs font-medium ${
                !health.hasData
                  ? 'text-slate-500 dark:text-slate-400'
                  : health.score >= 60
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : health.score >= 40
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {health.hasData ? health.label : 'No activity'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <RingProgress
              percent={health.hasData ? health.score : 0}
              size={108}
              stroke={10}
              label={health.hasData ? String(health.score) : '—'}
              over={health.hasData && health.score < 40}
            />
            <div className="flex-1 w-full space-y-3">
              {health.parts.map((part) => (
                <div key={part.name}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-600 dark:text-slate-300">{part.name}</span>
                    <span className="font-num text-slate-500 dark:text-slate-400">
                      {part.value}/{part.max}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${(part.value / part.max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
            {health.hasData ? health.tip : 'Log transactions for this month to compute your score.'}
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Monthly budget discipline</h2>
            <span
              className={`text-xs font-medium ${
                !data.budget
                  ? 'text-slate-500 dark:text-slate-400'
                  : budgetPct > 100
                  ? 'text-rose-600 dark:text-rose-400'
                  : budgetPct >= 80
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {!data.budget ? 'Limit not set' : budgetPct > 100 ? 'Over budget' : budgetPct >= 80 ? 'Near limit' : 'On track'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <RingProgress
              percent={Math.min(100, budgetPct)}
              size={108}
              stroke={10}
              label={`${budgetPct}%`}
              over={budgetPct > 100}
            />
            <div className="flex-1 w-full">
              <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-num">
                {formatMoney(totals.expense, hide)}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {data.budget > 0 ? (
                  <>
                    of <span className="font-num font-medium text-slate-700 dark:text-slate-300">{formatMoney(data.budget, hide)}</span> planned limit
                  </>
                ) : (
                  'Configure a monthly spending cap to track pacing.'
                )}
              </p>
              <p className="text-xs mt-2 font-medium text-slate-700 dark:text-slate-300">
                {data.budget > 0
                  ? budgetPct > 100
                    ? `${formatMoney(totals.expense - data.budget, hide)} above monthly cap`
                    : `${formatMoney(data.budget - totals.expense, hide)} remaining for ${formatMonthLabel(viewMonth, true)}`
                  : ''}
              </p>
              <button
                type="button"
                onClick={() => setPage('budget')}
                className="mt-4 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {data.budget > 0 ? 'Adjust limits' : 'Set monthly budget'}
              </button>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{Object.keys(data.categoryBudgets).length} category caps active</span>
            <span>{monthTx.length} transactions this month</span>
          </div>
        </section>
      </div>

      {/* Interactive Donut & Cash Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Expense breakdown</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">{formatMonthLabel(viewMonth, true)}</span>
          </div>
          <InteractiveDonut categories={categories} hide={hide} />
        </section>

        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">6-month cash flow trend</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Hover bars for exact figures</span>
          </div>
          <CashFlowBarChart months={sixMonths} currentMonth={viewMonth} hide={hide} />
        </section>
      </div>

      {/* 50/30/20 Check & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">50 / 30 / 20 allocation check</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Guideline</span>
          </div>

          {ratio.income > 0 ? (
            <div className="space-y-4">
              {[
                { label: 'Needs (Essentials)', val: ratio.needs, target: 50, color: 'bg-blue-500' },
                { label: 'Wants (Flexible)', val: ratio.wants, target: 30, color: 'bg-amber-500' },
                { label: 'Savings & Surplus', val: ratio.savings, target: 20, color: 'bg-emerald-500' },
              ].map((row) => {
                const actualPct = Math.round((row.val / ratio.income) * 100);
                return (
                  <div key={row.label}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-700 dark:text-slate-200">{row.label}</span>
                      <span className="font-num text-slate-500 dark:text-slate-400">
                        <strong className="text-slate-900 dark:text-slate-100">{actualPct}%</strong> / {row.target}% target · {formatMoney(row.val, hide)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.color} transition-all duration-500`}
                        style={{ width: `${Math.min(100, (actualPct / row.target) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Record income for {formatMonthLabel(viewMonth, true)} to compare against the 50/30/20 allocation rule.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Account balances & insights</h2>
            <button
              type="button"
              onClick={() => setPage('accounts')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Manage accounts
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mb-4">
            {data.accounts.slice(0, 4).map((acc) => {
              const bal = netWorth.balances[acc.id] ?? 0;
              return (
                <div key={acc.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">{acc.name}</span>
                    <span className="text-slate-400 mx-1.5">·</span>
                    <span className="capitalize text-slate-500 dark:text-slate-400">{acc.type}</span>
                  </div>
                  <span className={`font-num font-semibold ${bal < 0 ? 'text-rose-500' : 'text-slate-900 dark:text-slate-100'}`}>
                    {formatMoney(bal, hide)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
            {insights.slice(0, 3).map((text, idx) => (
              <p key={idx} className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                • {text}
              </p>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Transactions & Goals/Upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent activity</h2>
            <button
              type="button"
              onClick={() => setPage('budget')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              View ledger
            </button>
          </div>

          {recentTx.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentTx.map((tx) => {
                const accName = data.accounts.find((a) => a.id === tx.accountId)?.name;
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => openTxModal(tx.id)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/30 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {tx.description || tx.category}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {tx.splits ? `Split (${tx.splits.length})` : tx.category}
                        {accName ? ` · ${accName}` : ''} · {tx.date}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-semibold font-num shrink-0 ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : tx.type === 'transfer'
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '−'}
                      {formatMoney(tx.amount, hide)}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">No entries recorded for {formatMonthLabel(viewMonth, true)}.</p>
              <button
                type="button"
                onClick={() => openTxModal(null)}
                className="mt-3 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                Add transaction
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Savings goals</h2>
              <button
                type="button"
                onClick={() => setPage('savings')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Manage
              </button>
            </div>
            {data.goals.length > 0 ? (
              <div className="space-y-3">
                {data.goals.slice(0, 3).map((g, idx) => {
                  const m = getGoalMetrics(g);
                  return (
                    <div key={g.id} className="flex items-center gap-3">
                      <RingProgress percent={m.pct} size={44} stroke={4.5} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-900 dark:text-slate-100 truncate">{g.name}</span>
                          <span className="font-num text-slate-500 dark:text-slate-400 shrink-0 ml-2">
                            {formatMoney(g.saved, hide)} / {formatMoney(g.target, hide)}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-1.5">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${m.pct}%`,
                              backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length],
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No savings goals yet. Set a target in Savings Goals.
              </p>
            )}
          </div>

          <div className="pt-5 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Upcoming recurring</h2>
              <button
                type="button"
                onClick={() => setPage('budget')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Configure
              </button>
            </div>
            {upcomingRecurring.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {upcomingRecurring.map((r) => (
                  <div key={r.id} className="py-2 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Repeat className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {r.description}
                      </span>
                      <span className="text-slate-400 shrink-0">· {r.due}</span>
                    </div>
                    <span className={`font-num font-semibold shrink-0 ml-2 ${r.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'}`}>
                      {r.type === 'income' ? '+' : '−'}
                      {formatMoney(r.amount, hide)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automate rent, salary, SIPs, or subscriptions on the Budget page.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
