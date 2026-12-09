import React, { useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { RingProgress } from '../components/Charts';
import { useFinance } from '../context/FinanceContext';
import type { SavingsGoal } from '../types/finance';
import { formatMoney, getGoalMetrics, uid } from '../utils/finance';

export function SavingsPage() {
  const { data, updateData, notify } = useFinance();
  const hide = data.settings.hide;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('0');
  const [date, setDate] = useState('');

  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setTarget('');
    setSaved('0');
    setDate('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = Number(target);
    const s = Number(saved) || 0;
    if (!name.trim() || !(t > 0) || s < 0) {
      notify('Enter a valid goal name and target amount');
      return;
    }

    const rec = {
      name: name.trim(),
      target: t,
      saved: s,
      date,
    };

    updateData((prev) => ({
      ...prev,
      goals: editingId
        ? prev.goals.map((g) => (g.id === editingId ? { ...g, ...rec } : g))
        : [...prev.goals, { id: uid(), ...rec }],
    }));

    notify(editingId ? 'Savings goal updated' : 'Savings goal created');
    resetForm();
  };

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoal) return;
    const amt = Number(depositAmount);
    if (!(amt > 0)) return;
    const wasIncomplete = depositGoal.saved < depositGoal.target;
    updateData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === depositGoal.id ? { ...g, saved: g.saved + amt } : g
      ),
    }));
    notify(
      wasIncomplete && depositGoal.saved + amt >= depositGoal.target
        ? 'Goal target reached!'
        : 'Savings progress updated'
    );
    setDepositGoal(null);
    setDepositAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit savings goal' : 'Create a savings goal'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Cancel edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Goal name
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Emergency reserve or House deposit"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Target amount (₹)
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="e.g. 150000"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Already saved (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={saved}
                onChange={(e) => setSaved(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Target date (optional)
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                {editingId ? 'Save changes' : 'Create goal'}
              </button>
            </div>
          </form>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Pay yourself first
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              Automate a small transfer into your savings reserve as soon as monthly income lands, rather than waiting to see what is left at month end.
            </p>
          </div>
          <div className="mt-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            A practical baseline is keeping 3–6 months of essential household expenses in a liquid emergency reserve separate from planned shopping goals.
          </div>
        </section>
      </div>

      {/* Goal Cards Grid */}
      {data.goals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.goals.map((g) => {
            const m = getGoalMetrics(g);
            return (
              <div
                key={g.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-5 flex flex-col justify-between"
              >
                <div className="flex items-center gap-4">
                  <RingProgress percent={m.pct} size={64} stroke={6.5} />
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {g.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-num mt-0.5">
                      {formatMoney(g.saved, hide)} of {formatMoney(g.target, hide)}
                    </p>
                    <p
                      className={`text-xs mt-1 ${
                        m.done
                          ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {m.paceText}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => {
                      setDepositGoal(g);
                      setDepositAmount('');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add funds
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(g.id);
                        setName(g.name);
                        setTarget(String(g.target));
                        setSaved(String(g.saved));
                        setDate(g.date);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={`Edit ${g.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateData((prev) => ({
                          ...prev,
                          goals: prev.goals.filter((item) => item.id !== g.id),
                        }));
                        notify('Goal deleted', () => {
                          updateData((prev) => ({ ...prev, goals: [...prev.goals, g] }));
                        });
                      }}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={`Delete ${g.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          No savings goals yet. Create your first goal above.
        </div>
      )}

      {/* Quick Add Funds Modal */}
      {depositGoal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDepositGoal(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add to {depositGoal.name}
              </h3>
              <button
                type="button"
                onClick={() => setDepositGoal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Contribution amount (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  autoFocus
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="e.g. 2000"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {[500, 1000, 2000, 5000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setDepositAmount((prev) => String((Number(prev) || 0) + v))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-num font-medium text-slate-700 dark:text-slate-300 hover:border-emerald-500"
                  >
                    +{v.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDepositGoal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Add savings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
