import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
  Square,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { ASSISTANT_CHIPS } from '../data/constants';
import {
  computeHealthScore,
  formatMoney,
  getCategoryBreakdown,
  getGoalMetrics,
  getMonthTotals,
  getNetWorthSummary,
  getNextDueDate,
  getTransactionsForMonth,
  toMonthKey,
} from '../utils/finance';

interface ChatMessage {
  id: string;
  role: 'bot' | 'user';
  text: string;
  error?: boolean;
}

function renderInlineFormatted(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedReply({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((raw, idx) => {
        const line = raw.trimEnd();
        if (!line.trim()) return <div key={idx} className="h-1" />;
        const bulletMatch = line.match(/^[\*\-•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="text-emerald-500 shrink-0">•</span>
              <span>{renderInlineFormatted(bulletMatch[1])}</span>
            </div>
          );
        }
        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="font-num font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                {numMatch[1]}
              </span>
              <span>{renderInlineFormatted(numMatch[2])}</span>
            </div>
          );
        }
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm font-semibold text-slate-900 dark:text-slate-100 pt-1">
              {renderInlineFormatted(line.slice(4))}
            </h4>
          );
        }
        return <p key={idx}>{renderInlineFormatted(line)}</p>;
      })}
    </div>
  );
}

export function AssistantPage() {
  const { data, notify } = useFinance();
  const hide = data.settings.hide;

  const [mode, setMode] = useState<'ai' | 'local'>('ai');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const buildLocalReply = (query: string): string => {
    const q = query.toLowerCase();
    const cur = toMonthKey(new Date());
    const totals = getMonthTotals(data, cur);
    const tx = getTransactionsForMonth(data, cur);
    const cats = getCategoryBreakdown(data, cur);
    const nw = getNetWorthSummary(data);

    if (/net worth|account|balance|wallet|bank/.test(q)) {
      const lines = data.accounts.map(
        (a) => `- **${a.name}** (${a.type}): ${formatMoney(nw.balances[a.id] ?? 0, hide)}`
      );
      return `Your current account balances:\n${lines.join('\n')}\n\nTotal assets: ${formatMoney(nw.totalAssets, hide)} · Debt: ${formatMoney(nw.totalLiabilities, hide)} · **Net worth: ${formatMoney(nw.netWorth, hide)}**`;
    }

    if (/loan|debt|emi/.test(q)) {
      if (data.debts.length === 0) return 'You have no active loans recorded in Accounts & Debt.';
      const totalEmi = data.debts.reduce((s, d) => s + d.monthlyEmi, 0);
      const lines = data.debts.map(
        (d) =>
          `- **${d.name}**: ${formatMoney(d.remaining, hide)} left (${d.annualRate}% APR · EMI ${formatMoney(d.monthlyEmi, hide)})`
      );
      return `Active loans (Total monthly EMI: **${formatMoney(totalEmi, hide)}**):\n${lines.join('\n')}`;
    }

    if (/summary|how am i|this month|overview/.test(q)) {
      if (tx.length === 0) {
        return 'You have no transactions logged for this month yet. Add an entry or import a CSV statement to see your summary.';
      }
      const hs = computeHealthScore(data, cur);
      return `**This month's snapshot:**\n- Income: ${formatMoney(totals.income, hide)}\n- Expenses: ${formatMoney(totals.expense, hide)}\n- Cash flow surplus: ${formatMoney(totals.balance, hide)} (${totals.savingsRate}% savings rate)\n- Money health score: **${hs.score}/100 (${hs.label})**\n\nTip: ${hs.tip}`;
    }

    if (/most|top|biggest|largest|where.*spend/.test(q)) {
      if (cats.length === 0) return 'No expenses logged this month yet.';
      return (
        '**Top spending categories this month:**\n' +
        cats
          .slice(0, 4)
          .map(
            ([cat, val], idx) =>
              `${idx + 1}. **${cat}** — ${formatMoney(val, hide)} (${Math.round((val / Math.max(1, totals.expense)) * 100)}%)`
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
      const daysLeft =
        new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
      return rem >= 0
        ? `You have **${formatMoney(rem, hide)}** left of your ${formatMoney(data.budget, hide)} budget — about ${formatMoney(Math.floor(rem / daysLeft), hide)}/day for the remaining ${daysLeft} days.`
        : `You have exceeded your ${formatMoney(data.budget, hide)} budget by **${formatMoney(Math.abs(rem), hide)}**.`;
    }

    if (/goal/.test(q)) {
      if (data.goals.length === 0) return 'You have no savings goals yet. Create one in Savings Goals.';
      return data.goals
        .map((g) => {
          const m = getGoalMetrics(g);
          return `- **${g.name}**: ${m.pct}% (${formatMoney(g.saved, hide)} of ${formatMoney(g.target, hide)}) — ${m.paceText}`;
        })
        .join('\n');
    }

    if (/tax|regime/.test(q)) {
      return 'Use the **India Tax (Old vs New)** calculator on the Calculators page to compare your exact tax under the New Regime (₹75,000 standard deduction + 87A rebate up to ₹12L) versus the Old Regime.';
    }

    if (/upi|fraud|scam|otp|safe/.test(q)) {
      return 'Never share your **UPI PIN**, **OTP**, or banking password. A UPI PIN is only ever required to send money—never to receive funds or verify KYC. Report suspicious activity via **1930**.';
    }

    return 'Try asking about your monthly summary, net worth & account balances, top spending, remaining budget, loans & EMIs, tax regime comparison, or UPI safety.';
  };

  const buildSnapshotForAi = () => {
    const cur = toMonthKey(new Date());
    const totals = getMonthTotals(data, cur);
    const cats = getCategoryBreakdown(data, cur).slice(0, 6);
    const nw = getNetWorthSummary(data);
    const hs = computeHealthScore(data, cur);

    return {
      month: cur,
      amountsHiddenInUi: hide,
      monthlyIncome: totals.income,
      monthlyExpenses: totals.expense,
      monthlySurplus: totals.balance,
      savingsRatePct: totals.savingsRate,
      monthlyBudgetLimit: data.budget,
      healthScore: hs.hasData ? { score: hs.score, label: hs.label } : null,
      topExpenseCategories: cats.map(([category, amount]) => ({ category, amount })),
      netWorth: nw.netWorth,
      totalAssets: nw.totalAssets,
      totalLiabilities: nw.totalLiabilities,
      accounts: data.accounts.map((a) => ({
        name: a.name,
        type: a.type,
        balance: nw.balances[a.id] ?? 0,
      })),
      goals: data.goals.map((g) => ({
        name: g.name,
        saved: g.saved,
        target: g.target,
        targetDate: g.date || null,
      })),
      debts: data.debts.map((d) => ({
        name: d.name,
        remaining: d.remaining,
        apr: d.annualRate,
        monthlyEmi: d.monthlyEmi,
      })),
      upcomingRecurring: data.recurring
        .filter((r) => !r.paused)
        .slice(0, 6)
        .map((r) => ({
          description: r.description,
          type: r.type,
          amount: r.amount,
          frequency: r.frequency,
          nextDue: getNextDueDate(r),
        })),
    };
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const submitQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isStreaming) return;

    const userMsg: ChatMessage = { id: `${Date.now()}_u`, role: 'user', text: trimmed };
    const botId = `${Date.now()}_b`;
    setInput('');

    if (mode === 'local') {
      const reply = buildLocalReply(trimmed);
      setMessages((prev) => [...prev, userMsg, { id: botId, role: 'bot', text: reply }]);
      return;
    }

    const historySnapshot = messages
      .filter((m) => !m.error && m.text.trim())
      .map((m) => ({ role: m.role === 'user' ? 'user' : 'model', text: m.text }));

    setMessages((prev) => [...prev, userMsg, { id: botId, role: 'bot', text: '' }]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/assistant/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot,
          financialContext: buildSnapshotForAi(),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Request failed (${res.status})`);
      }

      if (!res.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let receivedText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine.startsWith('data:')) continue;
          const payload = trimmedLine.slice(5).trim();
          if (payload === '[DONE]') continue;

          try {
            const parsed = JSON.parse(payload) as { text?: string; error?: string };
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              receivedText += parsed.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === botId ? { ...m, text: m.text + parsed.text } : m))
              );
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
              throw parseErr;
            }
          }
        }
      }

      if (!receivedText.trim()) {
        throw new Error('No response was returned. Please try again or switch to Offline Local mode.');
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId && !m.text ? { ...m, text: 'Response stopped.' } : m
          )
        );
      } else {
        const errorMessage =
          err instanceof Error ? err.message : 'Unable to reach assistant right now.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId ? { ...m, text: errorMessage, error: true } : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      notify('Could not copy text');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitQuestion(input);
    }
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col min-h-[calc(100vh-11rem)]">
      {/* Top Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800/80">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
              mode === 'ai'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            AI Streaming
          </button>
          <button
            type="button"
            onClick={() => setMode('local')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'local'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Offline Local
          </button>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              stopStreaming();
              setMessages([]);
            }}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New chat
          </button>
        )}
      </div>

      {/* Conversation Canvas */}
      <div className="flex-1 py-6 space-y-6" aria-live="polite">
        {messages.length === 0 ? (
          <div className="py-6 sm:py-10 space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {data.settings.name ? `Hello, ${data.settings.name}` : 'SmartFinance Assistant'}
              </h2>
              <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1.5">
                Ask about your monthly cash flow, category leaks, net worth, debt payoff, or Indian tax & savings planning.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ASSISTANT_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => submitQuestion(chip)}
                  className="min-h-[52px] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] hover:border-emerald-500/50 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors active:scale-[0.99]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, idx) => {
            const isLastStreaming = isStreaming && idx === messages.length - 1 && m.role === 'bot';
            if (m.role === 'user') {
              return (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-br-sm bg-emerald-600 text-white px-4 py-3 text-sm leading-relaxed">
                    {m.text}
                  </div>
                </div>
              );
            }

            return (
              <div key={m.id} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-600/12 text-emerald-600 dark:text-emerald-400 grid place-items-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  {m.error ? (
                    <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300 space-y-2.5">
                      <p>{m.text}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('local');
                          const prevUser = [...messages]
                            .slice(0, idx)
                            .reverse()
                            .find((item) => item.role === 'user');
                          if (prevUser) {
                            const localText = buildLocalReply(prevUser.text);
                            setMessages((prev) =>
                              prev.map((item) =>
                                item.id === m.id ? { ...item, text: localText, error: false } : item
                              )
                            );
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-500/30 font-semibold text-slate-800 dark:text-slate-100"
                      >
                        Answer with Offline Local mode
                      </button>
                    </div>
                  ) : m.text ? (
                    <div className="text-slate-800 dark:text-slate-200">
                      <FormattedReply text={m.text} />
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 py-2 text-xs text-slate-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.12s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.24s]" />
                    </div>
                  )}

                  {m.text && !m.error && !isLastStreaming && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(m.id, m.text)}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 py-1 px-1.5 rounded-md"
                      >
                        {copiedId === m.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Sticky Prompt Composer */}
      <div className="sticky bottom-16 lg:bottom-4 z-10 pt-2 pb-1 bg-gradient-to-t from-[#F7F8FA] via-[#F7F8FA] to-transparent dark:from-[#0A0D14] dark:via-[#0A0D14]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(input);
          }}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] shadow-lg p-2 flex items-end gap-2"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === 'ai'
                ? 'Ask anything about your budget, cash flow, loans, or savings...'
                : 'Ask a local finance or summary question...'
            }
            className="flex-1 resize-none bg-transparent px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none max-h-40"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={stopStreaming}
              aria-label="Stop generating"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 grid place-items-center shrink-0 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-white grid place-items-center shrink-0 transition-colors active:scale-95"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          )}
        </form>
        <p className="mt-1.5 text-center text-[11px] text-slate-500 dark:text-slate-400">
          {mode === 'ai'
            ? 'AI responses use your local financial snapshot for context. Educational only, not regulated financial advice.'
            : 'Offline Local mode — instant rule-based answers computed purely in your browser.'}
        </p>
      </div>
    </div>
  );
}
