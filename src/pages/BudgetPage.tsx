import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Pause,
  Play,
  Plus,
  Search,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { RecurringFrequency, RecurringRule, Transaction } from '../types/finance';
import {
  applyDueRecurring,
  downloadTextFile,
  formatMoney,
  formatMonthLabel,
  getCategoriesForType,
  getCategoryBreakdown,
  getNextDueDate,
  getNextOccurrenceAfter,
  toIsoDate,
  toMonthKey,
  uid,
} from '../utils/finance';

export function BudgetPage() {
  const { data, updateData, openTxModal, setCsvModalOpen, notify } = useFinance();
  const hide = data.settings.hide;
  const currentMonth = toMonthKey(new Date());

  // Monthly budget form
  const [budgetVal, setBudgetVal] = useState(String(data.budget || ''));

  useEffect(() => {
    setBudgetVal(data.budget ? String(data.budget) : '');
  }, [data.budget]);

  // Category budget form
  const expCats = getCategoriesForType(data, 'expense');
  const [catBudgetName, setCatBudgetName] = useState(expCats[0] || 'Groceries');
  const [catBudgetLimit, setCatBudgetLimit] = useState('');

  // Recurring form (Add / Edit)
  const [editingRecId, setEditingRecId] = useState<string | null>(null);
  const [recType, setRecType] = useState<'income' | 'expense'>('expense');
  const [recAmount, setRecAmount] = useState('');
  const [recFrequency, setRecFrequency] = useState<RecurringFrequency>('monthly');
  const [recDay, setRecDay] = useState('1');
  const [recCategory, setRecCategory] = useState(expCats[0] || 'Housing');
  const [recDesc, setRecDesc] = useState('');
  const [recAccountId, setRecAccountId] = useState(data.accounts[0]?.id || 'acc_bank');

  useEffect(() => {
    if (data.accounts.length > 0 && !data.accounts.some((a) => a.id === recAccountId)) {
      setRecAccountId(data.accounts[0].id);
    }
  }, [data.accounts, recAccountId]);

  // Ledger filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense' | 'transfer'>('all');
  const [catFilter, setCatFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'new' | 'old' | 'high' | 'low'>('new');
  const [limit, setLimit] = useState(50);

  const monthSpendByCategory = useMemo(
    () => Object.fromEntries(getCategoryBreakdown(data, currentMonth)),
    [data, currentMonth]
  );

  const availableMonths = useMemo(
    () =>
      [...new Set(data.transactions.map((t) => String(t.date).slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m)))]
        .sort()
        .reverse(),
    [data.transactions]
  );

  const allCategories = useMemo(
    () =>
      [
        ...new Set([
          ...getCategoriesForType(data, 'expense'),
          ...getCategoriesForType(data, 'income'),
          ...data.transactions.map((t) => t.category),
        ]),
      ].sort(),
    [data]
  );

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (catFilter !== 'all' && t.category !== catFilter && !t.splits?.some((s) => s.category === catFilter))
        return false;
      if (accountFilter !== 'all' && t.accountId !== accountFilter && t.toAccountId !== accountFilter)
        return false;
      if (monthFilter !== 'all' && String(t.date).slice(0, 7) !== monthFilter) return false;
      if (q) {
        const hay = `${t.description} ${t.category} ${t.splits?.map((s) => s.category).join(' ') || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'new') return b.date.localeCompare(a.date);
      if (sortBy === 'old') return a.date.localeCompare(b.date);
      if (sortBy === 'high') return b.amount - a.amount;
      return a.amount - b.amount;
    });

    return list;
  }, [data.transactions, search, typeFilter, catFilter, accountFilter, monthFilter, sortBy]);

  const ledgerIncome = filteredTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const ledgerExpense = filteredTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const saveMonthlyBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Number(budgetVal) || 0);
    updateData((prev) => ({ ...prev, budget: val }));
    notify('Monthly budget limit saved');
  };

  const saveCategoryBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(catBudgetLimit);
    if (!(amt > 0)) {
      notify('Enter a valid positive limit');
      return;
    }
    updateData((prev) => ({
      ...prev,
      categoryBudgets: { ...prev.categoryBudgets, [catBudgetName]: amt },
    }));
    setCatBudgetLimit('');
    notify(`Limit set for ${catBudgetName}`);
  };

  const resetRecForm = () => {
    setEditingRecId(null);
    setRecType('expense');
    setRecAmount('');
    setRecFrequency('monthly');
    setRecDay('1');
    setRecCategory(expCats[0] || 'Housing');
    setRecDesc('');
    setRecAccountId(data.accounts[0]?.id || 'acc_bank');
  };

  const startEditRec = (r: RecurringRule) => {
    setEditingRecId(r.id);
    setRecType(r.type);
    setRecAmount(String(r.amount));
    setRecFrequency(r.frequency);
    setRecDay(String(r.day));
    setRecCategory(r.category);
    setRecDesc(r.description);
    setRecAccountId(r.accountId || data.accounts[0]?.id || 'acc_bank');
  };

  const saveRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(recAmount);
    const rawDay = Math.round(Number(recDay));
    const dayNum =
      recFrequency === 'weekly' || recFrequency === 'biweekly'
        ? Math.max(0, Math.min(6, Number.isFinite(rawDay) ? rawDay : 1))
        : Math.max(1, Math.min(31, Number.isFinite(rawDay) ? rawDay : 1));
    if (!(amt > 0) || !recDesc.trim()) {
      notify('Enter a valid description and amount');
      return;
    }

    updateData((prev) => {
      const nextList = editingRecId
        ? prev.recurring.map((r) =>
            r.id === editingRecId
              ? {
                  ...r,
                  type: recType,
                  amount: amt,
                  frequency: recFrequency,
                  day: dayNum,
                  category: recCategory,
                  description: recDesc.trim(),
                  accountId: recAccountId,
                }
              : r
          )
        : [
            ...prev.recurring,
            {
              id: uid(),
              type: recType,
              amount: amt,
              frequency: recFrequency,
              day: dayNum,
              startDate: toIsoDate(new Date()),
              category: recCategory,
              description: recDesc.trim(),
              accountId: recAccountId,
              paused: false,
              skippedDates: [],
            },
          ];
      const { data: synced } = applyDueRecurring({ ...prev, recurring: nextList });
      return synced;
    });

    notify(editingRecId ? 'Recurring rule updated' : 'Recurring rule added');
    resetRecForm();
  };

  const postRecurringNow = (r: RecurringRule) => {
    const newTx: Transaction = {
      id: uid(),
      type: r.type,
      amount: r.amount,
      category: r.category,
      date: toIsoDate(new Date()),
      description: r.description,
      accountId: r.accountId || data.accounts[0]?.id,
      rec: r.id,
    };
    updateData((prev) => ({
      ...prev,
      transactions: [...prev.transactions, newTx],
    }));
    notify(`Logged "${r.description}" today`, () => {
      updateData((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== newTx.id),
      }));
    });
  };

  const handleDeleteTx = (tx: Transaction) => {
    updateData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((item) => item.id !== tx.id),
    }));
    notify('Transaction deleted', () => {
      updateData((prev) => ({
        ...prev,
        transactions: [...prev.transactions, tx],
      }));
    });
  };

  const handleExportCsv = () => {
    if (data.transactions.length === 0) {
      notify('No transactions to export');
      return;
    }
    const accMap = Object.fromEntries(data.accounts.map((a) => [a.id, a.name]));
    const rows = [
      ['Date', 'Type', 'Account', 'Category', 'Description', 'Amount'],
      ...[...data.transactions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((t) => [
          t.date,
          t.type,
          accMap[t.accountId || ''] || '',
          t.splits ? t.splits.map((s) => `${s.category}:${s.amount}`).join(' | ') : t.category,
          t.description,
          String(t.amount),
        ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    downloadTextFile('smartfinance-transactions.csv', 'text/csv', csv);
    notify('CSV exported');
  };

  const recCats = getCategoriesForType(data, recType);
  const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <div className="space-y-6">
      {/* Monthly Limit & Category Limits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Monthly budget cap</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Compare total monthly expenses against a single household ceiling.
          </p>
          <form onSubmit={saveMonthlyBudget} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Monthly expense limit (₹)
              </label>
              <input
                type="number"
                min="0"
                inputMode="decimal"
                value={budgetVal}
                onChange={(e) => setBudgetVal(e.target.value)}
                placeholder="e.g. 30000"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
            >
              Save monthly limit
            </button>
          </form>
        </section>

        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Category spending limits</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Set granular monthly ceilings for Groceries, Shopping, Utilities, or custom categories.
          </p>

          <form onSubmit={saveCategoryBudget} className="flex flex-col sm:flex-row gap-3 mb-5">
            <select
              value={catBudgetName}
              onChange={(e) => setCatBudgetName(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            >
              {expCats.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              inputMode="decimal"
              required
              value={catBudgetLimit}
              onChange={(e) => setCatBudgetLimit(e.target.value)}
              placeholder="Monthly limit (₹)"
              className="sm:w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
            >
              Save limit
            </button>
          </form>

          {Object.keys(data.categoryBudgets).length > 0 ? (
            <div className="space-y-3 divide-y divide-slate-100 dark:divide-slate-800/80">
              {Object.entries(data.categoryBudgets)
                .sort((a, b) => a[0].localeCompare(b[0]))
                .map(([cat, lim]) => {
                  const spent = monthSpendByCategory[cat] || 0;
                  const pct = lim > 0 ? Math.round((spent / lim) * 100) : 0;
                  const over = pct > 100;
                  return (
                    <div key={cat} className="pt-3 first:pt-0">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{cat}</span>
                        <div className="flex items-center gap-3">
                          <span className={`font-num ${over ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-600 dark:text-slate-300'}`}>
                            {formatMoney(spent, hide)} / {formatMoney(lim, hide)} ({pct}%)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              updateData((prev) => {
                                const next = { ...prev.categoryBudgets };
                                delete next[cat];
                                return { ...prev, categoryBudgets: next };
                              });
                              notify(`${cat} limit removed`);
                            }}
                            className="text-slate-400 hover:text-rose-500"
                            aria-label={`Remove ${cat} limit`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${over ? 'bg-rose-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No category limits set yet.
            </p>
          )}
        </section>
      </div>

      {/* Upgraded Recurring Transactions */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recurring bills & income
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Supports weekly, bi-weekly, monthly, quarterly, and yearly schedules with edit, pause, and skip controls.
            </p>
          </div>
          {editingRecId && (
            <button
              type="button"
              onClick={resetRecForm}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            >
              Cancel editing
            </button>
          )}
        </div>

        <form onSubmit={saveRecurring} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pb-5 border-b border-slate-100 dark:border-slate-800/80">
          <select
            value={recType}
            onChange={(e) => {
              const t = e.target.value as 'income' | 'expense';
              setRecType(t);
              setRecCategory(getCategoriesForType(data, t)[0] || 'Other');
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>

          <input
            type="text"
            required
            maxLength={60}
            value={recDesc}
            onChange={(e) => setRecDesc(e.target.value)}
            placeholder="e.g. House rent or SIP"
            className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
          />

          <input
            type="number"
            min="1"
            step="0.01"
            inputMode="decimal"
            required
            value={recAmount}
            onChange={(e) => setRecAmount(e.target.value)}
            placeholder="Amount (₹)"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100"
          />

          <select
            value={recFrequency}
            onChange={(e) => {
              const f = e.target.value as RecurringFrequency;
              setRecFrequency(f);
              if (f === 'weekly' || f === 'biweekly') setRecDay('1');
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
            <option value="biweekly">Bi-weekly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </select>

          {recFrequency === 'weekly' || recFrequency === 'biweekly' ? (
            <select
              value={recDay}
              onChange={(e) => setRecDay(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            >
              {weekdayNames.map((w, idx) => (
                <option key={w} value={idx}>
                  {w}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="number"
              min="1"
              max="31"
              required
              value={recDay}
              onChange={(e) => setRecDay(e.target.value)}
              placeholder="Day (1-31)"
              title="Day of month"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100"
            />
          )}

          <select
            value={recCategory}
            onChange={(e) => setRecCategory(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
          >
            {recCats.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={recAccountId}
              onChange={(e) => setRecAccountId(e.target.value)}
              aria-label="Account for recurring rule"
              className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            >
              {data.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
            >
              {editingRecId ? 'Update' : 'Add'}
            </button>
          </div>
        </form>

        {data.recurring.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
            {data.recurring.map((r) => {
              const nextDate = getNextDueDate(r);
              const accName = data.accounts.find((a) => a.id === r.accountId)?.name;
              return (
                <div key={r.id} className={`py-3 flex flex-wrap items-center justify-between gap-3 ${r.paused ? 'opacity-60' : ''}`}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {r.description}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                      {r.frequency} · {r.category}
                      {accName ? ` · ${accName}` : ''} · {r.paused ? 'Paused' : `Next: ${nextDate}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <span
                      className={`text-sm font-semibold font-num ${
                        r.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {r.type === 'income' ? '+' : '−'}
                      {formatMoney(r.amount, hide)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Log this occurrence today"
                        onClick={() => postRecurringNow(r)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        Post now
                      </button>

                      <button
                        type="button"
                        title={r.paused ? 'Resume' : 'Pause'}
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            recurring: prev.recurring.map((item) =>
                              item.id === r.id ? { ...item, paused: !item.paused } : item
                            ),
                          }))
                        }
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label={r.paused ? 'Resume recurring item' : 'Pause recurring item'}
                      >
                        {r.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        title="Skip next occurrence"
                        onClick={() => {
                          const target = getNextOccurrenceAfter(r, r.last);
                          updateData((prev) => ({
                            ...prev,
                            recurring: prev.recurring.map((item) =>
                              item.id === r.id
                                ? { ...item, skippedDates: [...(item.skippedDates || []), target], last: target }
                                : item
                            ),
                          }));
                          notify(`Skipped ${target} for ${r.description}`);
                        }}
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Skip next occurrence"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        title="Edit"
                        onClick={() => startEditRec(r)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Edit recurring rule"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        title="Delete"
                        onClick={() => {
                          updateData((prev) => ({
                            ...prev,
                            recurring: prev.recurring.filter((item) => item.id !== r.id),
                          }));
                          notify('Recurring rule removed', () => {
                            updateData((prev) => ({ ...prev, recurring: [...prev.recurring, r] }));
                          });
                        }}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Delete recurring rule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-4">
            No recurring rules yet. Add rent, salary, EMIs, or monthly subscriptions above.
          </p>
        )}
      </section>

      {/* Transactions Ledger */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Transactions ledger</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-num">
              {filteredTx.length} matching · Income {formatMoney(ledgerIncome, hide)} · Expenses {formatMoney(ledgerExpense, hide)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCsvModalOpen(true)}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => openTxModal(null)}
              className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              New entry
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 mb-4">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setLimit(50);
              }}
              placeholder="Search description or category..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
            <option value="transfer">Transfers</option>
          </select>

          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All accounts</option>
            {data.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All categories</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="all">All months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="new">Newest</option>
              <option value="old">Oldest</option>
              <option value="high">Highest</option>
              <option value="low">Lowest</option>
            </select>
          </div>
        </div>

        {filteredTx.length > 0 ? (
          <>
            {/* Mobile Tap-List View */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredTx.slice(0, limit).map((tx) => {
                const acc = data.accounts.find((a) => a.id === tx.accountId)?.name || '—';
                const toAcc = tx.toAccountId
                  ? data.accounts.find((a) => a.id === tx.toAccountId)?.name
                  : undefined;
                return (
                  <div
                    key={tx.id}
                    className="py-3 flex items-center justify-between gap-2 min-h-[58px]"
                  >
                    <button
                      type="button"
                      onClick={() => openTxModal(tx.id)}
                      className="flex-1 min-w-0 text-left py-1 active:opacity-75"
                    >
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {tx.description || tx.category}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {tx.splits ? `Split (${tx.splits.length})` : tx.category} ·{' '}
                        {toAcc ? `${acc} → ${toAcc}` : acc} · {tx.date}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`text-sm font-semibold font-num mr-1 ${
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
                      <button
                        type="button"
                        onClick={() => handleDeleteTx(tx)}
                        className="min-w-[40px] min-h-[40px] grid place-items-center rounded-lg text-slate-400 hover:text-rose-500"
                        aria-label="Delete transaction"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-3 text-left font-medium">Date</th>
                    <th className="py-2.5 px-3 text-left font-medium">Description</th>
                    <th className="py-2.5 px-3 text-left font-medium">Category</th>
                    <th className="py-2.5 px-3 text-left font-medium">Account</th>
                    <th className="py-2.5 px-3 text-right font-medium">Amount</th>
                    <th className="py-2.5 px-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredTx.slice(0, limit).map((tx) => {
                    const acc = data.accounts.find((a) => a.id === tx.accountId)?.name || '—';
                    const toAcc = tx.toAccountId
                      ? data.accounts.find((a) => a.id === tx.toAccountId)?.name
                      : undefined;
                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3 px-3 text-xs font-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {tx.date}
                        </td>
                        <td className="py-3 px-3 text-sm font-medium text-slate-900 dark:text-slate-100 max-w-[240px] truncate">
                          {tx.description || '—'}
                          {tx.rec && (
                            <span className="ml-2 text-[11px] text-slate-400 font-normal">· Recurring</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {tx.splits
                            ? `Split: ${tx.splits.map((s) => s.category).join(', ')}`
                            : tx.category}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {toAcc ? `${acc} → ${toAcc}` : acc}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-num font-semibold whitespace-nowrap ${
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : tx.type === 'transfer'
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '−'}
                          {formatMoney(tx.amount, hide)}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openTxModal(tx.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                              aria-label="Edit transaction"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTx(tx)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                              aria-label="Delete transaction"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredTx.length > limit && (
              <div className="pt-4 text-center">
                <button
                  type="button"
                  onClick={() => setLimit((l) => l + 50)}
                  className="min-h-[44px] px-5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Show more ({filteredTx.length - limit} remaining)
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching transactions found. Adjust your filters or add a new entry.
          </div>
        )}
      </section>
    </div>
  );
}
