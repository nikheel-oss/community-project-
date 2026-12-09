import React, { useEffect, useState } from 'react';
import { Plus, Split, Trash2, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { TransactionSplit, TransactionType } from '../types/finance';
import {
  formatMoneyRaw,
  getCategoriesForType,
  suggestCategoryFromDescription,
  toIsoDate,
  toMonthKey,
  uid,
} from '../utils/finance';

export function TransactionModal() {
  const {
    data,
    updateData,
    txModalOpen,
    editingTxId,
    closeTxModal,
    notify,
    setViewMonth,
  } = useFinance();

  const existing = editingTxId ? data.transactions.find((t) => t.id === editingTxId) : undefined;
  const defaultAccountId = data.accounts[0]?.id || 'acc_bank';
  const secondAccountId = data.accounts[1]?.id || defaultAccountId;

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [category, setCategory] = useState('Groceries');
  const [description, setDescription] = useState('');
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [toAccountId, setToAccountId] = useState(secondAccountId);
  const [splitMode, setSplitMode] = useState(false);
  const [splits, setSplits] = useState<TransactionSplit[]>([
    { category: 'Groceries', amount: 0 },
    { category: 'Shopping', amount: 0 },
  ]);
  const [categoryTouched, setCategoryTouched] = useState(false);

  useEffect(() => {
    if (!txModalOpen) return;
    if (existing) {
      setType(existing.type);
      setAmount(String(existing.amount));
      setDate(existing.date);
      setCategory(existing.category);
      setDescription(existing.description);
      setAccountId(existing.accountId || defaultAccountId);
      setToAccountId(existing.toAccountId || secondAccountId);
      if (existing.splits && existing.splits.length > 0) {
        setSplitMode(true);
        setSplits(existing.splits);
      } else {
        setSplitMode(false);
        setSplits([
          { category: existing.category, amount: existing.amount },
          { category: 'Other', amount: 0 },
        ]);
      }
      setCategoryTouched(true);
    } else {
      setType('expense');
      setAmount('');
      setDate(toIsoDate(new Date()));
      setCategory(getCategoriesForType(data, 'expense')[0] || 'Groceries');
      setDescription('');
      setAccountId(defaultAccountId);
      setToAccountId(secondAccountId);
      setSplitMode(false);
      setSplits([
        { category: 'Groceries', amount: 0 },
        { category: 'Shopping', amount: 0 },
      ]);
      setCategoryTouched(false);
    }
  }, [txModalOpen, editingTxId, existing, data, defaultAccountId, secondAccountId]);

  if (!txModalOpen) return null;

  const categories = getCategoriesForType(data, type);
  const numericAmount = Number(amount) || 0;
  const splitSum = splits.reduce((s, item) => s + (Number(item.amount) || 0), 0);
  const splitDiff = Math.round((numericAmount - splitSum) * 100) / 100;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (nextType !== 'expense') setSplitMode(false);
    const nextCats = getCategoriesForType(data, nextType);
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0] || 'Other');
    }
  };

  const handleDescChange = (val: string) => {
    setDescription(val);
    if (!categoryTouched && !splitMode && type !== 'transfer') {
      const suggestion = suggestCategoryFromDescription(val, type);
      if (suggestion && categories.includes(suggestion.category)) {
        setCategory(suggestion.category);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!(numericAmount > 0)) {
      notify('Enter a valid amount greater than zero');
      return;
    }
    if (type === 'transfer' && accountId === toAccountId) {
      notify('Select two different accounts for a transfer');
      return;
    }
    if (splitMode && type === 'expense') {
      const validSplits = splits.filter((s) => s.amount > 0);
      if (validSplits.length < 2) {
        notify('Add at least two split amounts or turn off split mode');
        return;
      }
      if (Math.abs(splitDiff) > 0.01) {
        notify(`Split amounts must equal ${formatMoneyRaw(numericAmount)}`);
        return;
      }
    }

    const cleanSplits =
      splitMode && type === 'expense'
        ? splits.filter((s) => s.amount > 0).map((s) => ({ ...s, amount: Number(s.amount) }))
        : undefined;

    const record = {
      type,
      amount: numericAmount,
      category: type === 'transfer' ? 'Account Transfer' : cleanSplits ? cleanSplits[0].category : category,
      date,
      description: description.trim(),
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      splits: cleanSplits,
    };

    updateData((prev) => {
      if (existing) {
        return {
          ...prev,
          transactions: prev.transactions.map((t) => (t.id === existing.id ? { ...t, ...record } : t)),
        };
      }
      return {
        ...prev,
        transactions: [...prev.transactions, { id: uid(), ...record }],
      };
    });

    // Fix: smoothly switch viewMonth if user logged a transaction in another past/current month
    const txMonth = date.slice(0, 7);
    const currentMonth = toMonthKey(new Date());
    if (txMonth <= currentMonth) {
      setViewMonth(txMonth);
    }

    notify(existing ? 'Transaction updated' : 'Transaction recorded');
    closeTxModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={closeTxModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 id="tx-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {existing ? 'Edit transaction' : 'Add transaction'}
          </h2>
          <button
            type="button"
            onClick={closeTxModal}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 grid place-items-center"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {/* Type segmented control */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(['expense', 'income', 'transfer'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleTypeChange(t)}
                className={`py-2 text-xs font-semibold rounded-lg capitalize transition-colors ${
                  type === t
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Amount (₹)
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                required
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 1250"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Description
            </label>
            <input
              type="text"
              maxLength={90}
              value={description}
              onChange={(e) => handleDescChange(e.target.value)}
              placeholder={type === 'transfer' ? 'e.g. Top up UPI wallet' : 'e.g. Swiggy groceries or electricity bill'}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {type === 'transfer' ? 'From account' : 'Account'}
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                {data.accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            {type === 'transfer' ? (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  To account
                </label>
                <select
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  {data.accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : !splitMode ? (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setCategoryTouched(true);
                  }}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-end pb-2 text-xs text-slate-500 dark:text-slate-400">
                Split across multiple categories below
              </div>
            )}
          </div>

          {type === 'expense' && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSplitMode((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <Split className="w-3.5 h-3.5" />
                {splitMode ? 'Use single category' : 'Split receipt across categories'}
              </button>

              {splitMode && (
                <div className="mt-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F18] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Category splits</span>
                    <span
                      className={`font-num font-medium ${
                        Math.abs(splitDiff) < 0.01
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {Math.abs(splitDiff) < 0.01
                        ? 'Balanced'
                        : `${splitDiff > 0 ? 'Remaining' : 'Over by'}: ${formatMoneyRaw(Math.abs(splitDiff))}`}
                    </span>
                  </div>

                  {splits.map((sp, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={sp.category}
                        onChange={(e) =>
                          setSplits((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, category: e.target.value } : item))
                          )
                        }
                        className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111622] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                      >
                        {categories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={sp.amount || ''}
                        placeholder="0"
                        onChange={(e) =>
                          setSplits((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, amount: Number(e.target.value) || 0 } : item
                            )
                          )
                        }
                        className="w-28 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111622] px-2.5 py-2 text-xs font-num text-slate-900 dark:text-slate-100"
                      />
                      {splits.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setSplits((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-slate-400 hover:text-rose-500"
                          aria-label="Remove split row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setSplits((prev) => [...prev, { category: categories[0] || 'Other', amount: 0 }])
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add split line
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeTxModal}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
            >
              {existing ? 'Save changes' : 'Save transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
