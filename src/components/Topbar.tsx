import { Eye, EyeOff, Moon, Plus, Sun } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { NAV_ITEMS } from './Sidebar';

export function Topbar() {
  const { page, data, isDark, toggleTheme, toggleHideAmounts, openTxModal } = useFinance();

  const currentNav = NAV_ITEMS.find((n) => n.id === page);
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const title =
    page === 'dashboard'
      ? `${timeGreeting}${data.settings.name ? `, ${data.settings.name}` : ''}`
      : currentNav?.label || 'SmartFinance';

  return (
    <header className="flex items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200 dark:border-slate-800/80 no-print">
      <div className="min-w-0">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </p>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleHideAmounts}
          aria-label={data.settings.hide ? 'Show amounts' : 'Hide amounts'}
          aria-pressed={data.settings.hide}
          title={data.settings.hide ? 'Show amounts' : 'Hide amounts'}
          className="h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 grid place-items-center transition-colors"
        >
          {data.settings.hide ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Light mode' : 'Dark mode'}
          className="h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 grid place-items-center transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => openTxModal(null)}
          className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add transaction</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>
    </header>
  );
}
