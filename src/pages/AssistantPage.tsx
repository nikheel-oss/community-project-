import React, { useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { ASSISTANT_CHIPS } from '../data/constants';
import {
  computeHealthScore,
  formatMoney,
  getCategoryBreakdown,
  getGoalMetrics,
  getMonthTotals,
  getNetWorthSummary,
  getTransactionsForMonth,
  toMonthKey,
} from '../utils/finance';

interface ChatMessage {
  id: string;
  role: 'bot' | 'user';
  text: string;
}

export function AssistantPage() {
  const { data } = useFinance();
  const hide = data.settings.hide;
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      role: 'bot',
      text: 'Hello! I can summarize your monthly cash flow, account balances, net worth, loans, savings goals, or answer personal finance questions privately on your device.',
    },
  ]);
  const boxRef = useRef<HTMLDivElement>(null);

  const buildReply = (query: string): string => {
    const q = query.toLowerCase();
    const cur = toMonthKey(new Date());
    const totals = getMonthTotals(data, cur);
    const tx = getTransactionsForMonth(data, cur);
    const cats = getCategoryBreakdown(data, cur);
    const nw = getNetWorthSummary(data);

    if (/net worth|account|balance|wallet|bank/.test(q)) {
      const lines = data.accounts.map(
        (a) => `• ${a.name} (${a.type}): ${formatMoney(nw.balances[a.id] ?? 0, hide)}`
      );
      return `Your current account balances:\n${lines.join('\n')}\n\nTotal assets: ${formatMoney(nw.totalAssets, hide)} · Debt: ${formatMoney(nw.totalLiabilities, hide)} · Net worth: ${formatMoney(nw.netWorth, hide)}.`;
    }

    if (/loan|debt|emi/.test(q)) {
      if (data.debts.length === 0) {
        return 'You have no active loans recorded in Accounts & Debt.';
      }
      const totalEmi = data.debts.reduce((s, d) => s + d.monthlyEmi, 0);
      const lines = data.debts.map(
        (d) => `• ${d.name}: ${formatMoney(d.remaining, hide)} left (${d.annualRate}% APR · EMI ${formatMoney(d.monthlyEmi, hide)})`
      );
      return `Active loans & EMIs (Total monthly EMI: ${formatMoney(totalEmi, hide)}):\n${lines.join('\n')}\n\nCheck the Avalanche vs. Snowball simulator on Accounts & Debt to see how extra prepayments shorten your timeline.`;
    }

    if (/summary|how am i|this month|overview/.test(q)) {
      if (tx.length === 0) {
        return 'You have no transactions logged for this month yet. Add an entry or import a CSV statement to see your summary.';
      }
      const hs = computeHealthScore(data, cur);
      return `This month: Income ${formatMoney(totals.income, hide)}, Expenses ${formatMoney(totals.expense, hide)}, Cash flow surplus ${formatMoney(totals.balance, hide)}.\nSavings rate: ${totals.savingsRate}% · Money health score: ${hs.score}/100 (${hs.label}).\nTip: ${hs.tip}`;
    }

    if (/most|top|biggest|largest|where.*spend/.test(q)) {
      if (cats.length === 0) return 'No expenses logged this month yet.';
      return (
        'Your top spending categories this month:\n' +
        cats
          .slice(0, 4)
          .map(
            ([cat, val], idx) =>
              `${idx + 1}. ${cat} — ${formatMoney(val, hide)} (${Math.round((val / Math.max(1, totals.expense)) * 100)}%)`
          )
          .join('\n')
      );
    }

    if (/left|remaining|still spend|budget/.test(q)) {
      if (!data.budget) {
        return 'No monthly budget limit is set yet. Configure one on the Budget & Ledger page.';
      }
      const rem = data.budget - totals.expense;
      const now = new Date();
      const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
      return rem >= 0
        ? `You have ${formatMoney(rem, hide)} left of your ${formatMoney(data.budget, hide)} budget — about ${formatMoney(Math.floor(rem / daysLeft), hide)}/day for the remaining ${daysLeft} days.`
        : `You have exceeded your ${formatMoney(data.budget, hide)} budget by ${formatMoney(Math.abs(rem), hide)}.`;
    }

    if (/goal/.test(q)) {
      if (data.goals.length === 0) return 'You have no savings goals yet. Create one in Savings Goals.';
      return data.goals
        .map((g) => {
          const m = getGoalMetrics(g);
          return `• ${g.name}: ${m.pct}% (${formatMoney(g.saved, hide)} of ${formatMoney(g.target, hide)}) — ${m.paceText}`;
        })
        .join('\n');
    }

    if (/tax|regime/.test(q)) {
      return 'Use the India Tax (Old vs New) calculator on the Calculators page to compare your exact tax under the New Regime (with ₹75,000 standard deduction and Section 87A rebate up to ₹12L) versus the Old Regime (with 80C, 80D, NPS, and HRA).';
    }

    if (/upi|fraud|scam|otp|safe/.test(q)) {
      return 'Never share your UPI PIN, OTP, or banking password. A UPI PIN is only ever required to send money—never to receive funds or verify KYC. Report suspicious activity via 1930.';
    }

    return 'Try asking about your monthly summary, net worth & account balances, top spending, remaining budget, loans & EMIs, tax regime comparison, or UPI safety.';
  };

  const submitQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const reply = buildReply(trimmed);
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}_u`, role: 'user', text: trimmed },
      { id: `${Date.now()}_b`, role: 'bot', text: reply },
    ]);
    setInput('');
    setTimeout(() => {
      if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }, 20);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(input);
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6 space-y-4">
      <div
        ref={boxRef}
        className="h-96 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F18] p-4 space-y-3"
        aria-live="polite"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line leading-relaxed ${
              m.role === 'user'
                ? 'ml-auto bg-emerald-600 text-white rounded-br-sm'
                : 'mr-auto bg-white dark:bg-[#151C2C] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-sm'
            }`}
          >
            {m.text}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {ASSISTANT_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => submitQuestion(chip)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F18] text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-emerald-500 transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your budget, net worth, loans, or finance basics..."
          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100"
        />
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>Ask</span>
        </button>
      </form>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        On-device rule-based assistant — zero data leaves your browser. Educational only, not regulated financial advice.
      </p>
    </section>
  );
}
