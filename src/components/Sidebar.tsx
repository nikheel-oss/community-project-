import {
  BookOpen,
  Calculator,
  CreditCard,
  Home,
  Landmark,
  MoreHorizontal,
  Settings,
  Sparkles,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import type { PageId } from '../types/finance';

export const NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof Home }> = [
  { id: 'dashboard', label: 'Overview', icon: Home },
  { id: 'budget', label: 'Budget & Ledger', icon: Wallet },
  { id: 'accounts', label: 'Accounts & Debt', icon: CreditCard },
  { id: 'savings', label: 'Savings Goals', icon: Target },
  { id: 'tools', label: 'Calculators', icon: Calculator },
  { id: 'schemes', label: 'Govt. Schemes', icon: Landmark },
  { id: 'learn', label: 'Learn Finance', icon: BookOpen },
  { id: 'assistant', label: 'Assistant', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY: PageId[] = ['dashboard', 'budget', 'accounts', 'savings'];
const MOBILE_MORE: PageId[] = ['tools', 'schemes', 'learn', 'assistant', 'settings'];

export function Sidebar() {
  const { page, setPage } = useFinance();
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <>
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D111A] px-4 py-6 z-20 no-print">
        <div className="px-3 mb-7 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white grid place-items-center font-bold text-base shrink-0">
            ₹
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            SmartFinance
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPage(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-400'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800/80 px-3 text-xs text-slate-500 dark:text-slate-400 space-y-1">
          <p className="font-medium text-slate-700 dark:text-slate-300">Local-first privacy</p>
          <p className="leading-relaxed">
            Press <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 font-num text-[11px]">N</kbd> anytime to add an entry.
          </p>
        </div>
      </aside>

      {/* Mobile Bottom Navigation (compact <= 64px) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0D111A]/95 backdrop-blur-md grid grid-cols-5 px-1 py-1.5 no-print"
        style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
        aria-label="Mobile navigation"
      >
        {MOBILE_PRIMARY.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = page === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMoreOpen(false);
                setPage(id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[60px]">{id === 'dashboard' ? 'Home' : id === 'accounts' ? 'Accounts' : id === 'budget' ? 'Budget' : 'Goals'}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
            MOBILE_MORE.includes(page) || moreOpen
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-xs flex items-end no-print"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-white dark:bg-[#111622] border-t border-slate-200 dark:border-slate-800 rounded-t-2xl p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">More tools</h3>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {MOBILE_MORE.map((id) => {
                const item = NAV_ITEMS.find((n) => n.id === id)!;
                const Icon = item.icon;
                const active = page === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setPage(id);
                      setMoreOpen(false);
                    }}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-sm font-medium transition-colors text-left ${
                      active
                        ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
