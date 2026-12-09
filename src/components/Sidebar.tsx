import {
  BookOpen,
  Calculator,
  CreditCard,
  Home,
  Landmark,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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

const MOBILE_PRIMARY: PageId[] = ['dashboard', 'budget', 'accounts', 'assistant'];
const MOBILE_MORE: PageId[] = ['savings', 'tools', 'schemes', 'learn', 'settings'];

export function Sidebar() {
  const {
    page,
    setPage,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
  } = useFinance();
  const [moreOpen, setMoreOpen] = useState(false);

  const navigate = (id: PageId) => {
    setPage(id);
    setMobileDrawerOpen(false);
    setMoreOpen(false);
  };

  return (
    <>
      {/* Desktop Collapsible Rail / Expanded Sidebar */}
      <aside
        className={`hidden lg:flex fixed inset-y-0 left-0 flex-col border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D111A] py-5 z-20 no-print transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'w-[72px] px-2.5' : 'w-64 px-4'
        }`}
      >
        <div
          className={`mb-6 flex items-center ${
            sidebarCollapsed ? 'justify-center' : 'justify-between px-2'
          }`}
        >
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white grid place-items-center font-bold text-base shrink-0">
                ₹
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
                SmartFinance
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-9 h-9 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60 grid place-items-center transition-colors shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto no-scrollbar" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center rounded-xl text-sm font-medium transition-colors whitespace-nowrap min-h-[42px] active:scale-[0.98] ${
                  sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3'
                } ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-400'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800/80 px-3 text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <p className="font-medium text-slate-700 dark:text-slate-300">Local-first privacy</p>
            <p className="leading-relaxed">
              Press{' '}
              <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 font-num text-[11px]">
                N
              </kbd>{' '}
              anytime to add an entry.
            </p>
          </div>
        )}
      </aside>

      {/* Slide-over Navigation Drawer for Mobile & Tablet */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="lg:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex no-print"
            onClick={() => setMobileDrawerOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              className="w-72 max-w-[82vw] h-full bg-white dark:bg-[#0D111A] border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-2 mb-6">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white grid place-items-center font-bold text-base">
                    ₹
                  </div>
                  <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                    SmartFinance
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 grid place-items-center"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Mobile drawer navigation">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = page === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors active:scale-[0.98] ${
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
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Tab Bar (Compact <= 58px height) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0D111A]/95 backdrop-blur-md grid grid-cols-5 px-1 py-1 no-print"
        style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
        aria-label="Mobile quick navigation"
      >
        {MOBILE_PRIMARY.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = page === id;
          const shortLabel =
            id === 'dashboard'
              ? 'Home'
              : id === 'budget'
              ? 'Budget'
              : id === 'accounts'
              ? 'Accounts'
              : 'Assistant';
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition-colors active:scale-95 ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[60px]">{shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition-colors active:scale-95 ${
            MOBILE_MORE.includes(page) || moreOpen
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Bottom Sheet for More Destinations */}
      <AnimatePresence>
        {moreOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="lg:hidden fixed inset-0 z-40 bg-black/55 backdrop-blur-xs flex items-end no-print"
            onClick={() => setMoreOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full bg-white dark:bg-[#111622] border-t border-slate-200 dark:border-slate-800 rounded-t-3xl px-5 pt-3 pb-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3" />
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  More tools
                </h3>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 grid place-items-center"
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
                      onClick={() => navigate(id)}
                      className={`flex items-center gap-3 px-3.5 min-h-[48px] rounded-xl border text-sm font-medium transition-colors text-left active:scale-[0.98] ${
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
