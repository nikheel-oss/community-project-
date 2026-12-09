import {
  DEFAULT_ACCOUNTS,
  DEFAULT_EXP_CATS,
  DEFAULT_INC_CATS,
  DEFAULT_NEEDS,
  KEYWORD_CATEGORY_RULES,
} from '../data/constants';
import type {
  Account,
  AppData,
  DebtItem,
  HealthScoreResult,
  RecurringFrequency,
  RecurringRule,
  SavingsGoal,
  Transaction,
} from '../types/finance';

export const pad = (n: number): string => String(n).padStart(2, '0');

export const toIsoDate = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const toMonthKey = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  return toMonthKey(new Date(y, m - 1 + delta, 1));
}

export function formatMonthLabel(key: string, short = false): string {
  const d = new Date(`${key}-01T00:00:00`);
  return d.toLocaleDateString('en-IN', short ? { month: 'short' } : { month: 'long', year: 'numeric' });
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function formatMoneyRaw(amount: number): string {
  const abs = Math.abs(Number(amount) || 0);
  const formatted = abs.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  return `${amount < 0 ? '-' : ''}₹${formatted}`;
}

export function formatMoney(amount: number, hide = false): string {
  return hide ? '₹ •••••' : formatMoneyRaw(amount);
}

export async function hashPin(pin: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(`sf_pin_${pin}`);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-HTTPS contexts
  let h = 2166136261;
  for (let i = 0; i < pin.length; i++) {
    h ^= pin.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

export function createDefaultData(): AppData {
  return {
    transactions: [],
    accounts: DEFAULT_ACCOUNTS.map((a) => ({ ...a })),
    budget: 0,
    goals: [],
    debts: [],
    categoryBudgets: {},
    customCategories: [],
    recurring: [],
    savedSchemes: [],
    learn: { read: [], best: 0 },
    settings: { name: '', hide: false },
  };
}

export function normalizeAppData(raw: unknown): AppData {
  const d = createDefaultData();
  if (!raw || typeof raw !== 'object') return d;
  const s = raw as Record<string, unknown>;

  if (Array.isArray(s.accounts) && s.accounts.length > 0) {
    d.accounts = s.accounts
      .filter((a): a is Account => Boolean(a && typeof a === 'object' && 'name' in a))
      .map((a) => ({
        id: a.id || uid(),
        name: String(a.name),
        type: (['bank', 'cash', 'upi', 'credit'].includes(a.type) ? a.type : 'bank'),
        openingBalance: Number(a.openingBalance) || 0,
        creditLimit: a.creditLimit !== undefined ? Number(a.creditLimit) : undefined,
        institution: a.institution ? String(a.institution) : undefined,
      }));
  }

  const defaultAccountId = d.accounts[0]?.id || 'acc_bank';

  d.transactions = (Array.isArray(s.transactions) ? s.transactions : [])
    .filter((t): t is Transaction => Boolean(t && typeof t === 'object' && 'date' in t))
    .map((t) => ({
      id: t.id || uid(),
      type: t.type === 'income' || t.type === 'transfer' ? t.type : 'expense',
      amount: Math.max(0, Number(t.amount) || 0),
      category: String(t.category || 'Other'),
      date: String(t.date),
      description: String(t.description || ''),
      accountId: t.accountId || defaultAccountId,
      toAccountId: t.toAccountId,
      splits: Array.isArray(t.splits)
        ? t.splits.map((sp) => ({ category: String(sp.category), amount: Number(sp.amount) || 0 }))
        : undefined,
      rec: t.rec,
      sample: Boolean(t.sample),
    }));

  d.budget = Math.max(0, Number(s.budget) || 0);

  d.goals = (Array.isArray(s.goals) ? s.goals : [])
    .filter((g): g is SavingsGoal => Boolean(g && typeof g === 'object' && 'name' in g))
    .map((g) => ({
      id: g.id || uid(),
      name: String(g.name),
      target: Math.max(1, Number(g.target) || 1),
      saved: Math.max(0, Number(g.saved) || 0),
      date: String(g.date || ''),
      accountId: g.accountId,
    }));

  d.debts = (Array.isArray(s.debts) ? s.debts : [])
    .filter((db): db is DebtItem => Boolean(db && typeof db === 'object' && 'name' in db))
    .map((db) => ({
      id: db.id || uid(),
      name: String(db.name),
      lender: String(db.lender || ''),
      principal: Math.max(0, Number(db.principal) || 0),
      remaining: Math.max(0, Number(db.remaining) || 0),
      annualRate: Math.max(0, Number(db.annualRate) || 0),
      monthlyEmi: Math.max(0, Number(db.monthlyEmi) || 0),
      dueDay: Math.min(31, Math.max(1, Number(db.dueDay) || 5)),
      accountId: db.accountId || defaultAccountId,
    }));

  d.categoryBudgets =
    s.categoryBudgets && typeof s.categoryBudgets === 'object'
      ? Object.fromEntries(
          Object.entries(s.categoryBudgets as Record<string, unknown>).map(([k, v]) => [
            k,
            Math.max(0, Number(v) || 0),
          ])
        )
      : {};

  d.customCategories = Array.isArray(s.customCategories)
    ? s.customCategories.filter(
        (c) => c && typeof c === 'object' && typeof c.name === 'string' && c.name.trim()
      )
    : [];

  // Migrate both legacy recurring (monthKey in `last`, no `frequency`) and new RecurringRule
  d.recurring = (Array.isArray(s.recurring) ? s.recurring : []).map((r) => {
    const rec = r as Partial<RecurringRule> & { last?: string };
    const freq: RecurringFrequency =
      rec.frequency && ['weekly', 'biweekly', 'monthly', 'quarterly', 'yearly'].includes(rec.frequency)
        ? rec.frequency
        : 'monthly';
    let last = rec.last;
    if (last && /^\d{4}-\d{2}$/.test(last)) {
      const [y, m] = last.split('-').map(Number);
      const dim = new Date(y, m, 0).getDate();
      last = `${last}-${pad(Math.min(Number(rec.day) || 1, dim))}`;
    }
    return {
      id: rec.id || uid(),
      type: rec.type === 'income' ? 'income' : 'expense',
      amount: Math.max(0, Number(rec.amount) || 0),
      frequency: freq,
      day: Math.max(0, Math.min(31, Number(rec.day) || 1)),
      startDate: rec.startDate || toIsoDate(new Date()),
      category: String(rec.category || 'Other'),
      description: String(rec.description || ''),
      accountId: rec.accountId || defaultAccountId,
      last,
      paused: Boolean(rec.paused),
      skippedDates: Array.isArray(rec.skippedDates) ? rec.skippedDates : [],
    };
  });

  d.savedSchemes = Array.isArray(s.savedSchemes)
    ? s.savedSchemes.map((n) => Number(n)).filter((n) => Number.isFinite(n))
    : [];

  const learnObj = s.learn && typeof s.learn === 'object' ? (s.learn as Record<string, unknown>) : {};
  d.learn = {
    read: Array.isArray(learnObj.read) ? learnObj.read.map(Number) : [],
    best: Number(learnObj.best) || 0,
  };

  const setObj =
    s.settings && typeof s.settings === 'object' ? (s.settings as Record<string, unknown>) : {};
  d.settings = {
    name: String(setObj.name || ''),
    hide: Boolean(setObj.hide),
    pinHash: typeof setObj.pinHash === 'string' && setObj.pinHash ? setObj.pinHash : undefined,
  };

  return d;
}

export function getCategoriesForType(
  data: AppData,
  type: 'income' | 'expense' | 'transfer'
): string[] {
  if (type === 'transfer') return ['Account Transfer'];
  const base = type === 'income' ? DEFAULT_INC_CATS : DEFAULT_EXP_CATS;
  const custom = data.customCategories.filter((c) => c.type === type).map((c) => c.name);
  return [...new Set([...base, ...custom])];
}

export function suggestCategoryFromDescription(
  description: string,
  currentType: 'income' | 'expense' | 'transfer'
): { category: string; type: 'income' | 'expense' } | null {
  if (currentType === 'transfer' || !description.trim()) return null;
  for (const rule of KEYWORD_CATEGORY_RULES) {
    if (rule.pattern.test(description)) {
      return {
        category: rule.category,
        type: rule.type || currentType,
      };
    }
  }
  return null;
}

export function getTransactionsForMonth(data: AppData, monthKey: string): Transaction[] {
  return data.transactions.filter((t) => String(t.date).slice(0, 7) === monthKey);
}

export function getMonthTotals(data: AppData, monthKey: string) {
  const ts = getTransactionsForMonth(data, monthKey);
  const income = ts
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const expense = ts
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const balance = income - expense;
  const savingsRate = income > 0 ? Math.max(0, Math.round(((income - expense) / income) * 100)) : 0;
  return { income, expense, balance, savingsRate, count: ts.length };
}

export function getCategoryBreakdown(data: AppData, monthKey: string): Array<[string, number]> {
  const counts: Record<string, number> = {};
  const ts = getTransactionsForMonth(data, monthKey).filter((t) => t.type === 'expense');
  for (const t of ts) {
    if (t.splits && t.splits.length > 0) {
      for (const sp of t.splits) {
        counts[sp.category] = (counts[sp.category] || 0) + sp.amount;
      }
    } else {
      counts[t.category] = (counts[t.category] || 0) + t.amount;
    }
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

export function computeNeedsRatio(data: AppData, monthKey: string) {
  const needNames = new Set([
    ...DEFAULT_NEEDS,
    ...data.customCategories.filter((c) => c.type === 'expense' && c.isNeed).map((c) => c.name),
  ]);
  const cats = getCategoryBreakdown(data, monthKey);
  const totals = getMonthTotals(data, monthKey);
  const needs = cats
    .filter(([name]) => needNames.has(name))
    .reduce((sum, [, val]) => sum + val, 0);
  const wants = Math.max(0, totals.expense - needs);
  const savings = Math.max(0, totals.income - totals.expense);
  return { needs, wants, savings, income: totals.income };
}

export function computeHealthScore(data: AppData, monthKey: string): HealthScoreResult {
  const t = getMonthTotals(data, monthKey);
  const tx = getTransactionsForMonth(data, monthKey);
  const sr = t.income ? (t.income - t.expense) / t.income : 0;
  const save = Math.round(Math.max(0, Math.min(1, sr / 0.2)) * 40);

  let budgetScore = 0;
  if (data.budget > 0) {
    budgetScore =
      t.expense <= data.budget
        ? 30
        : Math.max(0, Math.round(30 * (1 - (t.expense - data.budget) / data.budget)));
  } else {
    budgetScore = t.income > 0 && t.expense <= t.income ? 15 : 0;
  }

  const goalProgress = data.goals.length
    ? data.goals.reduce((a, g) => a + Math.min(1, g.saved / g.target), 0) / data.goals.length
    : 0;
  const goalScore = Math.round(goalProgress * 15);
  const trackScore = Math.min(15, tx.length * 3);

  const score = save + budgetScore + goalScore + trackScore;
  const label: HealthScoreResult['label'] =
    score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Needs attention';

  const parts = [
    { name: 'Savings rate', value: save, max: 40 },
    { name: 'Budget discipline', value: budgetScore, max: 30 },
    { name: 'Goal progress', value: goalScore, max: 15 },
    { name: 'Tracking habit', value: trackScore, max: 15 },
  ];

  const weakest = [...parts].sort((a, b) => a.value / a.max - b.value / b.max)[0].name;
  const tips: Record<string, string> = {
    'Savings rate': 'Aim to retain at least 20% of monthly income toward savings or debt payoff.',
    'Budget discipline': data.budget
      ? 'Trim discretionary categories to stay within your monthly expense cap.'
      : 'Set a monthly budget limit on the Budget page to score full points here.',
    'Goal progress': data.goals.length
      ? 'Contribute to an active savings goal this month—consistency beats size.'
      : 'Create a dedicated savings goal such as an emergency buffer.',
    'Tracking habit': 'Log transactions or import your CSV bank statement regularly.',
  };

  return {
    score,
    label,
    parts,
    tip: tips[weakest],
    hasData: tx.length > 0,
  };
}

export function getAccountBalances(data: AppData): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const acc of data.accounts) {
    balances[acc.id] = acc.openingBalance || 0;
  }
  const fallbackId = data.accounts[0]?.id;
  for (const tx of data.transactions) {
    const srcId = tx.accountId && balances[tx.accountId] !== undefined ? tx.accountId : fallbackId;
    if (!srcId) continue;
    if (tx.type === 'income') {
      balances[srcId] += tx.amount;
    } else if (tx.type === 'expense') {
      balances[srcId] -= tx.amount;
    } else if (tx.type === 'transfer') {
      balances[srcId] -= tx.amount;
      if (tx.toAccountId && balances[tx.toAccountId] !== undefined) {
        balances[tx.toAccountId] += tx.amount;
      }
    }
  }
  return balances;
}

export function getNetWorthSummary(data: AppData) {
  const balances = getAccountBalances(data);
  let liquidAssets = 0;
  let creditCardDebt = 0;
  for (const acc of data.accounts) {
    const bal = balances[acc.id] ?? 0;
    if (acc.type === 'credit') {
      if (bal < 0) creditCardDebt += Math.abs(bal);
      else liquidAssets += bal;
    } else {
      liquidAssets += bal;
    }
  }
  const goalSavings = data.goals.reduce((s, g) => s + g.saved, 0);
  const loanDebt = data.debts.reduce((s, d) => s + d.remaining, 0);
  const totalAssets = liquidAssets + goalSavings;
  const totalLiabilities = creditCardDebt + loanDebt;
  return {
    balances,
    liquidAssets,
    goalSavings,
    creditCardDebt,
    loanDebt,
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
}

/* ---------- Recurring Engine ---------- */
function addDaysToIso(isoStr: string, days: number): string {
  const d = new Date(`${isoStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

function addMonthsClamped(isoStr: string, monthsDelta: number, targetDay: number): string {
  const d = new Date(`${isoStr}T00:00:00`);
  const targetMonth = new Date(d.getFullYear(), d.getMonth() + monthsDelta, 1);
  const dim = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate();
  return `${toMonthKey(targetMonth)}-${pad(Math.min(Math.max(1, targetDay), dim))}`;
}

export function getNextOccurrenceAfter(rule: RecurringRule, afterDate?: string): string {
  if (!afterDate) {
    // First occurrence from startDate
    if (rule.frequency === 'weekly' || rule.frequency === 'biweekly') {
      const start = new Date(`${rule.startDate}T00:00:00`);
      const targetDow = rule.day % 7;
      const diff = (targetDow - start.getDay() + 7) % 7;
      return addDaysToIso(rule.startDate, diff);
    }
    const [y, m] = rule.startDate.split('-').map(Number);
    const dim = new Date(y, m, 0).getDate();
    const candidate = `${y}-${pad(m)}-${pad(Math.min(Math.max(1, rule.day), dim))}`;
    if (candidate >= rule.startDate) return candidate;
    const step = rule.frequency === 'quarterly' ? 3 : rule.frequency === 'yearly' ? 12 : 1;
    return addMonthsClamped(rule.startDate, step, rule.day);
  }

  switch (rule.frequency) {
    case 'weekly':
      return addDaysToIso(afterDate, 7);
    case 'biweekly':
      return addDaysToIso(afterDate, 14);
    case 'quarterly':
      return addMonthsClamped(afterDate, 3, rule.day);
    case 'yearly':
      return addMonthsClamped(afterDate, 12, rule.day);
    case 'monthly':
    default:
      return addMonthsClamped(afterDate, 1, rule.day);
  }
}

export function getNextDueDate(rule: RecurringRule): string {
  const today = toIsoDate(new Date());
  let next = getNextOccurrenceAfter(rule, rule.last);
  let guard = 0;
  while (
    ((rule.skippedDates && rule.skippedDates.includes(next)) || next < today && !rule.last) &&
    guard++ < 120
  ) {
    if (rule.skippedDates && rule.skippedDates.includes(next)) {
      next = getNextOccurrenceAfter(rule, next);
    } else {
      break;
    }
  }
  return next;
}

export function applyDueRecurring(data: AppData): { data: AppData; added: number } {
  const today = toIsoDate(new Date());
  let added = 0;
  const newTx: Transaction[] = [...data.transactions];
  const updatedRules = data.recurring.map((r) => {
    if (r.paused) return r;
    const rule = { ...r };
    let nextDate = getNextOccurrenceAfter(rule, rule.last);
    let guard = 0;
    while (nextDate <= today && guard++ < 60) {
      const isSkipped = rule.skippedDates?.includes(nextDate);
      if (!isSkipped) {
        newTx.push({
          id: uid(),
          type: rule.type,
          amount: rule.amount,
          category: rule.category,
          date: nextDate,
          description: rule.description,
          accountId: rule.accountId || data.accounts[0]?.id,
          rec: rule.id,
        });
        added++;
      }
      rule.last = nextDate;
      nextDate = getNextOccurrenceAfter(rule, rule.last);
    }
    return rule;
  });

  if (added === 0) return { data, added: 0 };
  return {
    data: { ...data, transactions: newTx, recurring: updatedRules },
    added,
  };
}

/* ---------- Goal Planner ---------- */
export function getGoalMetrics(g: SavingsGoal) {
  const pct = Math.min(100, Math.round((g.saved / Math.max(1, g.target)) * 100));
  const done = g.saved >= g.target;
  let paceText = 'Add a target date to calculate monthly pace';
  let daysLeft: number | null = null;
  let monthlyNeeded: number | null = null;

  if (done) {
    paceText = 'Target reached';
  } else if (g.date) {
    const targetMs = new Date(`${g.date}T00:00:00`).getTime();
    const todayMs = new Date(`${toIsoDate(new Date())}T00:00:00`).getTime();
    daysLeft = Math.ceil((targetMs - todayMs) / 86_400_000);
    if (daysLeft < 0) {
      paceText = 'Target date passed';
    } else {
      const months = Math.max(1, Math.ceil(daysLeft / 30.44));
      monthlyNeeded = Math.ceil((g.target - g.saved) / months);
      paceText = `${formatMoneyRaw(monthlyNeeded)}/mo · ${daysLeft}d left`;
    }
  }
  return { pct, done, paceText, daysLeft, monthlyNeeded };
}

/* ---------- Debt Payoff Simulator ---------- */
export interface PayoffStrategyResult {
  months: number;
  totalInterest: number;
  totalPaid: number;
  order: string[];
}

export function simulateDebtPayoff(
  debts: DebtItem[],
  extraMonthly: number,
  strategy: 'avalanche' | 'snowball'
): PayoffStrategyResult {
  const active = debts
    .filter((d) => d.remaining > 0)
    .map((d) => ({ ...d, bal: d.remaining }));
  if (active.length === 0) {
    return { months: 0, totalInterest: 0, totalPaid: 0, order: [] };
  }

  const sortFn =
    strategy === 'avalanche'
      ? (a: typeof active[0], b: typeof active[0]) => b.annualRate - a.annualRate || a.bal - b.bal
      : (a: typeof active[0], b: typeof active[0]) => a.bal - b.bal || b.annualRate - a.annualRate;

  const sortedOrder = [...active].sort(sortFn).map((d) => d.name);

  let months = 0;
  let totalInterest = 0;
  let totalPaid = 0;
  const maxMonths = 600;

  while (active.some((d) => d.bal > 0.01) && months < maxMonths) {
    months++;
    let pool = Math.max(0, extraMonthly);

    // Accrue monthly interest and pay minimums
    for (const d of active) {
      if (d.bal <= 0) continue;
      const monthlyInt = d.bal * (d.annualRate / 1200);
      totalInterest += monthlyInt;
      d.bal += monthlyInt;

      const minPay = Math.max(d.monthlyEmi || 0, monthlyInt + 1);
      const pay = Math.min(d.bal, minPay);
      d.bal -= pay;
      totalPaid += pay;
      if (d.bal <= 0.01) {
        pool += Math.max(0, minPay - pay);
        d.bal = 0;
      }
    }

    // Apply extra pool + freed minimums to priority debt
    const targets = active.filter((d) => d.bal > 0).sort(sortFn);
    for (const t of targets) {
      if (pool <= 0) break;
      const pay = Math.min(t.bal, pool);
      t.bal -= pay;
      totalPaid += pay;
      pool -= pay;
      if (t.bal <= 0.01) t.bal = 0;
    }
  }

  return {
    months,
    totalInterest: Math.round(totalInterest),
    totalPaid: Math.round(totalPaid),
    order: sortedOrder,
  };
}

/* ---------- Indian Income Tax Estimator (FY 2025-26 / 2026-27) ---------- */
export interface TaxEstimateInput {
  grossIncome: number;
  salaried: boolean;
  deduction80C: number;
  deduction80D: number;
  deductionNps80CCD1B: number;
  hraOrHomeLoan: number;
}

export function calculateIndianTax(inp: TaxEstimateInput) {
  const gross = Math.max(0, inp.grossIncome);

  // New Regime (Budget 2025 slabs: 0-4L 0%, 4-8L 5%, 8-12L 10%, 12-16L 15%, 16-20L 20%, 20-24L 25%, >24L 30%)
  const newStdDed = inp.salaried ? Math.min(gross, 75000) : 0;
  const newTaxable = Math.max(0, gross - newStdDed);

  const calcSlabTax = (inc: number, slabs: Array<[number, number]>) => {
    let tax = 0;
    let prev = 0;
    for (const [limit, rate] of slabs) {
      if (inc <= prev) break;
      const taxableSlice = Math.min(inc, limit) - prev;
      tax += taxableSlice * rate;
      prev = limit;
    }
    return tax;
  };

  let newBaseTax = calcSlabTax(newTaxable, [
    [400000, 0],
    [800000, 0.05],
    [1200000, 0.1],
    [1600000, 0.15],
    [2000000, 0.2],
    [2400000, 0.25],
    [Infinity, 0.3],
  ]);
  // Section 87A rebate up to ₹12L taxable income (marginal relief above 12L)
  if (newTaxable <= 1200000) {
    newBaseTax = 0;
  } else {
    const excessOver12L = newTaxable - 1200000;
    if (newBaseTax > excessOver12L) {
      newBaseTax = excessOver12L;
    }
  }
  const newTotalTax = Math.round(newBaseTax * 1.04); // 4% cess

  // Old Regime (0-2.5L 0%, 2.5-5L 5%, 5-10L 20%, >10L 30%)
  const oldStdDed = inp.salaried ? Math.min(gross, 50000) : 0;
  const c80 = Math.min(150000, Math.max(0, inp.deduction80C));
  const d80 = Math.min(100000, Math.max(0, inp.deduction80D));
  const nps = Math.min(50000, Math.max(0, inp.deductionNps80CCD1B));
  const otherExempt = Math.max(0, inp.hraOrHomeLoan);
  const oldDeductions = oldStdDed + c80 + d80 + nps + otherExempt;
  const oldTaxable = Math.max(0, gross - oldDeductions);

  let oldBaseTax = calcSlabTax(oldTaxable, [
    [250000, 0],
    [500000, 0.05],
    [1000000, 0.2],
    [Infinity, 0.3],
  ]);
  if (oldTaxable <= 500000) {
    oldBaseTax = 0;
  }
  const oldTotalTax = Math.round(oldBaseTax * 1.04);

  const recommended = newTotalTax <= oldTotalTax ? 'New Regime' : 'Old Regime';
  const taxSavings = Math.abs(oldTotalTax - newTotalTax);

  return {
    newTaxable,
    newTotalTax,
    oldTaxable,
    oldTotalTax,
    oldDeductions,
    recommended,
    taxSavings,
  };
}

/* ---------- CSV Parsing & Exporting ---------- */
export function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

export function normalizeFlexibleDate(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  const slashMatch = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (slashMatch) {
    let p1 = Number(slashMatch[1]);
    let p2 = Number(slashMatch[2]);
    let y = Number(slashMatch[3]);
    if (y < 100) y += 2000;
    // Prefer DD/MM/YYYY for Indian bank statements unless p2 > 12
    let day = p1;
    let month = p2;
    if (p2 > 12 && p1 <= 12) {
      month = p1;
      day = p2;
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${pad(month)}-${pad(day)}`;
    }
  }

  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return toIsoDate(parsed);
  }
  return null;
}

export function downloadTextFile(filename: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
