import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Edit3,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { Account, AccountType, DebtItem } from '../types/finance';
import {
  formatMoney,
  formatMoneyRaw,
  getNetWorthSummary,
  simulateDebtPayoff,
  toIsoDate,
  uid,
} from '../utils/finance';

const ACCOUNT_ICONS: Record<AccountType, typeof Building2> = {
  bank: Building2,
  upi: Smartphone,
  cash: Wallet,
  credit: CreditCard,
};

export function AccountsDebtPage() {
  const { data, updateData, openTxModal, notify } = useFinance();
  const hide = data.settings.hide;
  const nw = useMemo(() => getNetWorthSummary(data), [data]);

  // Add / Edit account state
  const accFormRef = useRef<HTMLFormElement>(null);
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<AccountType>('bank');
  const [accOpening, setAccOpening] = useState('0');
  const [accCreditLimit, setAccCreditLimit] = useState('');

  // Add / Edit debt state
  const debtFormRef = useRef<HTMLFormElement>(null);
  const [editingDebtId, setEditingDebtId] = useState<string | null>(null);
  const [debtName, setDebtName] = useState('');
  const [debtLender, setDebtLender] = useState('');
  const [debtRemaining, setDebtRemaining] = useState('');
  const [debtRate, setDebtRate] = useState('');
  const [debtEmi, setDebtEmi] = useState('');
  const [debtDueDay, setDebtDueDay] = useState('5');
  const [debtAccountId, setDebtAccountId] = useState(data.accounts[0]?.id || 'acc_bank');

  // Payoff simulator
  const [extraMonthly, setExtraMonthly] = useState('3000');

  const avalanche = useMemo(
    () => simulateDebtPayoff(data.debts, Number(extraMonthly) || 0, 'avalanche'),
    [data.debts, extraMonthly]
  );
  const snowball = useMemo(
    () => simulateDebtPayoff(data.debts, Number(extraMonthly) || 0, 'snowball'),
    [data.debts, extraMonthly]
  );

  const resetAccForm = () => {
    setEditingAccId(null);
    setAccName('');
    setAccType('bank');
    setAccOpening('0');
    setAccCreditLimit('');
  };

  const startEditAcc = (acc: Account) => {
    setEditingAccId(acc.id);
    setAccName(acc.name);
    setAccType(acc.type);
    setAccOpening(String(acc.openingBalance));
    setAccCreditLimit(acc.creditLimit ? String(acc.creditLimit) : '');
    accFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim()) return;
    const limitVal = accType === 'credit' && Number(accCreditLimit) > 0 ? Number(accCreditLimit) : undefined;
    const openVal = Number(accOpening) || 0;

    if (editingAccId) {
      updateData((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === editingAccId
            ? {
                ...a,
                name: accName.trim(),
                type: accType,
                openingBalance: openVal,
                creditLimit: limitVal,
              }
            : a
        ),
      }));
      notify('Account updated');
    } else {
      updateData((prev) => ({
        ...prev,
        accounts: [
          ...prev.accounts,
          {
            id: uid(),
            name: accName.trim(),
            type: accType,
            openingBalance: openVal,
            creditLimit: limitVal,
          },
        ],
      }));
      notify('Account added');
    }
    resetAccForm();
  };

  const resetDebtForm = () => {
    setEditingDebtId(null);
    setDebtName('');
    setDebtLender('');
    setDebtRemaining('');
    setDebtRate('');
    setDebtEmi('');
    setDebtDueDay('5');
    setDebtAccountId(data.accounts[0]?.id || 'acc_bank');
  };

  const startEditDebt = (debt: DebtItem) => {
    setEditingDebtId(debt.id);
    setDebtName(debt.name);
    setDebtLender(debt.lender);
    setDebtRemaining(String(debt.remaining));
    setDebtRate(String(debt.annualRate));
    setDebtEmi(String(debt.monthlyEmi));
    setDebtDueDay(String(debt.dueDay));
    setDebtAccountId(debt.accountId || data.accounts[0]?.id || 'acc_bank');
    debtFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleSaveDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const rem = Number(debtRemaining);
    const emi = Number(debtEmi);
    if (!debtName.trim() || rem < 0 || Number.isNaN(rem) || !(emi > 0) || (!editingDebtId && !(rem > 0))) {
      notify('Enter loan name, valid remaining balance, and monthly EMI');
      return;
    }

    const rateVal = Math.max(0, Number(debtRate) || 0);
    const dueVal = Math.min(31, Math.max(1, Number(debtDueDay) || 5));

    if (editingDebtId) {
      updateData((prev) => ({
        ...prev,
        debts: prev.debts.map((d) =>
          d.id === editingDebtId
            ? {
                ...d,
                name: debtName.trim(),
                lender: debtLender.trim(),
                principal: Math.max(d.principal, rem),
                remaining: rem,
                annualRate: rateVal,
                monthlyEmi: emi,
                dueDay: dueVal,
                accountId: debtAccountId,
              }
            : d
        ),
      }));
      notify('Loan / EMI updated');
    } else {
      const newDebt: DebtItem = {
        id: uid(),
        name: debtName.trim(),
        lender: debtLender.trim(),
        principal: rem,
        remaining: rem,
        annualRate: rateVal,
        monthlyEmi: emi,
        dueDay: dueVal,
        accountId: debtAccountId,
      };
      updateData((prev) => ({ ...prev, debts: [...prev.debts, newDebt] }));
      notify('Loan / EMI added');
    }
    resetDebtForm();
  };

  const recordEmiPayment = (debt: DebtItem) => {
    const payAmt = Math.min(debt.remaining, debt.monthlyEmi || debt.remaining);
    if (!(payAmt > 0)) return;
    const emiTxId = uid();
    const prevRemaining = debt.remaining;
    updateData((prev) => ({
      ...prev,
      debts: prev.debts.map((d) =>
        d.id === debt.id ? { ...d, remaining: Math.max(0, Math.round((d.remaining - payAmt) * 100) / 100) } : d
      ),
      transactions: [
        ...prev.transactions,
        {
          id: emiTxId,
          type: 'expense',
          amount: payAmt,
          category: 'Debt / EMI',
          date: toIsoDate(new Date()),
          description: `EMI payment: ${debt.name}`,
          accountId: debt.accountId || prev.accounts[0]?.id,
        },
      ],
    }));
    notify(`Recorded ${formatMoneyRaw(payAmt)} payment toward ${debt.name}`, () => {
      updateData((prev) => ({
        ...prev,
        debts: prev.debts.map((d) => (d.id === debt.id ? { ...d, remaining: prevRemaining } : d)),
        transactions: prev.transactions.filter((t) => t.id !== emiTxId),
      }));
    });
  };

  return (
    <div className="space-y-6">
      {/* Net Worth Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Liquid account balances</p>
          <p className="mt-2 text-2xl font-bold font-num text-slate-900 dark:text-slate-100">
            {formatMoney(nw.liquidAssets, hide)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Earmarked goal savings</p>
          <p className="mt-2 text-2xl font-bold font-num text-emerald-600 dark:text-emerald-400">
            {formatMoney(nw.goalSavings, hide)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total debt & card dues</p>
          <p className="mt-2 text-2xl font-bold font-num text-rose-600 dark:text-rose-400">
            {formatMoney(nw.totalLiabilities, hide)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Estimated net worth</p>
          <p className="mt-2 text-2xl font-bold font-num text-slate-900 dark:text-slate-100">
            {formatMoney(nw.netWorth, hide)}
          </p>
        </div>
      </div>

      {/* Wallets & Bank Accounts */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Accounts & wallets</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Track bank accounts, UPI wallets, cash, and credit cards separately. Use Transfers to move money between them.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openTxModal(null)}
            className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Transfer / entry
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {data.accounts.map((acc) => {
            const Icon = ACCOUNT_ICONS[acc.type];
            const bal = nw.balances[acc.id] ?? 0;
            const utilPct =
              acc.type === 'credit' && acc.creditLimit && bal < 0
                ? Math.min(100, Math.round((Math.abs(bal) / acc.creditLimit) * 100))
                : null;
            return (
              <div
                key={acc.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F18] p-4 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 grid place-items-center text-emerald-600 dark:text-emerald-400 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {acc.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        {acc.type} {acc.institution ? `· ${acc.institution}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditAcc(acc)}
                      className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg"
                      aria-label={`Edit ${acc.name}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {data.accounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (editingAccId === acc.id) resetAccForm();
                          updateData((prev) => ({
                            ...prev,
                            accounts: prev.accounts.filter((a) => a.id !== acc.id),
                          }));
                          notify(`${acc.name} removed`, () => {
                            updateData((prev) => ({ ...prev, accounts: [...prev.accounts, acc] }));
                          });
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg"
                        aria-label={`Remove ${acc.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <p className={`text-xl font-bold font-num ${bal < 0 ? 'text-rose-500' : 'text-slate-900 dark:text-slate-100'}`}>
                    {formatMoney(bal, hide)}
                  </p>
                  {utilPct !== null && (
                    <div className="mt-2">
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        <span>Credit utilization</span>
                        <span className="font-num">{utilPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${utilPct > 30 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${utilPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <form ref={accFormRef} onSubmit={handleSaveAccount} className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
          {editingAccId && (
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Editing account: {accName}
              </span>
              <button
                type="button"
                onClick={resetAccForm}
                className="text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Cancel editing
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input
              type="text"
              required
              maxLength={36}
              value={accName}
              onChange={(e) => setAccName(e.target.value)}
              placeholder="New account name (e.g. SBI Savings)"
              className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            />
            <select
              value={accType}
              onChange={(e) => setAccType(e.target.value as AccountType)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="bank">Bank Account</option>
              <option value="upi">UPI Wallet</option>
              <option value="cash">Cash Wallet</option>
              <option value="credit">Credit Card</option>
            </select>
            <input
              type="number"
              step="0.01"
              value={accOpening}
              onChange={(e) => setAccOpening(e.target.value)}
              placeholder="Opening balance (₹)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100"
            />
            {accType === 'credit' ? (
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  value={accCreditLimit}
                  onChange={(e) => setAccCreditLimit(e.target.value)}
                  placeholder="Limit (₹)"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
                >
                  {editingAccId ? 'Update' : 'Add'}
                </button>
              </div>
            ) : (
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {editingAccId ? 'Update account' : 'Add account'}
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Debt & EMI Payoff Planner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Active loans & EMIs</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Log an EMI payment in one click to update both your remaining loan balance and your expense ledger.
              </p>
            </div>
            {editingDebtId && (
              <button
                type="button"
                onClick={resetDebtForm}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Cancel editing
              </button>
            )}
          </div>

          <form ref={debtFormRef} onSubmit={handleSaveDebt} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <input
              type="text"
              required
              value={debtName}
              onChange={(e) => setDebtName(e.target.value)}
              placeholder="Loan name (e.g. Car Loan)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={debtLender}
              onChange={(e) => setDebtLender(e.target.value)}
              placeholder="Lender (e.g. SBI)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              min={editingDebtId ? '0' : '1'}
              step="0.01"
              required
              value={debtRemaining}
              onChange={(e) => setDebtRemaining(e.target.value)}
              placeholder="Remaining balance (₹)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-sm font-num text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              min="0"
              step="0.1"
              value={debtRate}
              onChange={(e) => setDebtRate(e.target.value)}
              placeholder="Interest % p.a."
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-sm font-num text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={debtEmi}
              onChange={(e) => setDebtEmi(e.target.value)}
              placeholder="Monthly EMI (₹)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-sm font-num text-slate-900 dark:text-slate-100"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="31"
                value={debtDueDay}
                onChange={(e) => setDebtDueDay(e.target.value)}
                placeholder="Due day"
                title="EMI due day of month"
                className="w-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2 py-2 text-sm font-num text-slate-900 dark:text-slate-100"
              />
              <select
                value={debtAccountId}
                onChange={(e) => setDebtAccountId(e.target.value)}
                aria-label="EMI payment account"
                className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {data.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
              >
                {editingDebtId ? 'Update' : 'Add loan'}
              </button>
            </div>
          </form>

          {data.debts.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-3">
              {data.debts.map((debt) => {
                const paidPct =
                  debt.principal > 0
                    ? Math.min(100, Math.round(((debt.principal - debt.remaining) / debt.principal) * 100))
                    : 0;
                return (
                  <div key={debt.id} className="py-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {debt.name}
                          {debt.lender ? (
                            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                              {' '}
                              · {debt.lender}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-num mt-0.5">
                          {debt.annualRate}% p.a. · EMI {formatMoney(debt.monthlyEmi, hide)} · Due day {debt.dueDay}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold font-num text-slate-900 dark:text-slate-100 mr-1">
                          {formatMoney(debt.remaining, hide)} left
                        </span>
                        {debt.remaining > 0 ? (
                          <button
                            type="button"
                            onClick={() => recordEmiPayment(debt)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
                          >
                            Pay EMI
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 mr-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Paid off
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => startEditDebt(debt)}
                          className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg"
                          aria-label={`Edit ${debt.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingDebtId === debt.id) resetDebtForm();
                            updateData((prev) => ({
                              ...prev,
                              debts: prev.debts.filter((d) => d.id !== debt.id),
                            }));
                            notify(`${debt.name} removed`, () => {
                              updateData((prev) => ({ ...prev, debts: [...prev.debts, debt] }));
                            });
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg"
                          aria-label={`Delete ${debt.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${paidPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No active loans recorded. Add a loan or credit card balance to track payoff.
            </p>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Payoff strategy comparison
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Compare Avalanche (highest APR first) vs. Snowball (smallest balance first) when adding extra monthly payments.
          </p>

          <div className="mb-5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Extra monthly prepayment (₹)
            </label>
            <input
              type="number"
              min="0"
              step="500"
              value={extraMonthly}
              onChange={(e) => setExtraMonthly(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num text-slate-900 dark:text-slate-100"
            />
          </div>

          {data.debts.some((d) => d.remaining > 0) ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-500/10">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <span>Avalanche (Lowest total interest)</span>
                  <span className="font-num">{avalanche.months} months</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 font-num">
                  Total interest: {formatMoney(avalanche.totalInterest, hide)}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Order: {avalanche.order.join(' → ')}
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F18]">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <span>Snowball (Fastest quick wins)</span>
                  <span className="font-num">{snowball.months} months</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 font-num">
                  Total interest: {formatMoney(snowball.totalInterest, hide)}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Order: {snowball.order.join(' → ')}
                </p>
              </div>

              {snowball.totalInterest > avalanche.totalInterest && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  Avalanche saves {formatMoney(snowball.totalInterest - avalanche.totalInterest, hide)} in interest over Snowball.
                </p>
              )}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Add at least one active loan on the left to simulate your debt-free timeline.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
