import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CsvImportModal } from './components/CsvImportModal';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { TransactionModal } from './components/TransactionModal';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { AccountsDebtPage } from './pages/AccountsDebtPage';
import { AssistantPage } from './pages/AssistantPage';
import { BudgetPage } from './pages/BudgetPage';
import { DashboardPage } from './pages/DashboardPage';
import { SavingsPage } from './pages/SavingsPage';
import { LearnPage, SchemesPage } from './pages/SchemesLearnPage';
import { SettingsPage } from './pages/SettingsPage';
import { ToolsPage } from './pages/ToolsPage';
import { hashPin } from './utils/finance';

function PinLockScreen() {
  const { data, unlockApp } = useFinance();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const hashed = await hashPin(pin);
    if (hashed === data.settings.pinHash) {
      unlockApp();
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0A0D14] p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-7 text-center shadow-xl">
        <div className="w-12 h-12 rounded-2xl bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 grid place-items-center mx-auto mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">SmartFinance is locked</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
          Enter your 4-digit privacy PIN to continue.
        </p>

        <form onSubmit={handleUnlock} className="space-y-4">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            autoFocus
            value={pin}
            onChange={(e) => {
              setError(false);
              setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
            }}
            placeholder="••••"
            className="w-full text-center text-2xl font-num tracking-[0.5em] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F18] px-4 py-3 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
          />
          {error && <p className="text-xs text-rose-500">Incorrect PIN. Please try again.</p>}
          <button
            type="submit"
            disabled={pin.length !== 4}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold transition-colors"
          >
            Unlock
          </button>
        </form>
      </div>
    </div>
  );
}

function AppShell() {
  const {
    page,
    toast,
    dismissToast,
    openTxModal,
    closeTxModal,
    txModalOpen,
    isLocked,
    sidebarCollapsed,
  } = useFinance();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName || '';
      if (e.key === 'Escape' && txModalOpen) {
        closeTxModal();
        return;
      }
      if (
        e.key.toLowerCase() === 'n' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !/^(INPUT|SELECT|TEXTAREA)$/.test(tag) &&
        !txModalOpen
      ) {
        e.preventDefault();
        openTxModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openTxModal, closeTxModal, txModalOpen]);

  if (isLocked) {
    return <PinLockScreen />;
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0A0D14] text-slate-900 dark:text-slate-100 overflow-x-hidden">
      <Sidebar />

      <main
        className={`pb-24 lg:pb-12 transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          <Topbar />

          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {page === 'dashboard' && <DashboardPage />}
              {page === 'budget' && <BudgetPage />}
              {page === 'accounts' && <AccountsDebtPage />}
              {page === 'savings' && <SavingsPage />}
              {page === 'tools' && <ToolsPage />}
              {page === 'schemes' && <SchemesPage />}
              {page === 'learn' && <LearnPage />}
              {page === 'assistant' && <AssistantPage />}
              {page === 'settings' && <SettingsPage />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <TransactionModal />
      <CsvImportModal />

      {/* Toast with Undo support */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-xl bg-slate-900 dark:bg-slate-800 border border-slate-700 text-white px-4 py-2.5 text-xs font-medium shadow-xl max-w-[calc(100vw-2rem)]"
        >
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                dismissToast();
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <FinanceProvider>
      <AppShell />
    </FinanceProvider>
  );
}
