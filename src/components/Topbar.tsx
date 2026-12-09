import { Eye, EyeOff, Menu, Moon, Plus, Sun } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { NAV_ITEMS } from './Sidebar';

export function Topbar() {
  const {
    page,
    data,
    isDark,
    toggleTheme,
    toggleHideAmounts,
    openTxModal,
    setMobileDrawerOpen,
  } = useFinance();

  const currentNav = NAV_ITEMS.find((n) => n.id === page);
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const title =
    page === 'dashboard'
      ? `${timeGreeting}${data.settings.name ? `, ${data.settings.name}` : ''}`
      : currentNav?.label || 'SmartFinance';

  return (
    <header className="sticky top-0 z-20 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3.5 mb-5 bg-[#F7F8FA]/90 dark:bg-[#0A0D14]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 no-print">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden min-w-[44px] min-h-[44px] -ml-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 grid place-items-center transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </p>
          <h1 className="text-base sm:text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleHideAmounts}
          aria-label={data.settings.hide ? 'Show amounts' : 'Hide amounts'}
          aria-pressed={data.settings.hide}
          title={data.settings.hide ? 'Show amounts' : 'Hide amounts'}
          className="min-h-[44px] min-w-[44px] sm:h-10 sm:w-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 grid place-items-center transition-colors active:scale-95"
        >
          {data.settings.hide ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Light mode' : 'Dark mode'}
          className="min-h-[44px] min-w-[44px] sm:h-10 sm:w-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 grid place-items-center transition-colors active:scale-95"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => openTxModal(null)}
          className="min-h-[44px] sm:h-10 px-3.5 sm:px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add transaction</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>
    </header>
  );
}
