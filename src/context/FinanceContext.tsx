import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { STORAGE_KEY, THEME_KEY } from '../data/constants';
import type { AppData, PageId } from '../types/finance';
import {
  applyDueRecurring,
  createDefaultData,
  normalizeAppData,
  pad,
  shiftMonth,
  toIsoDate,
  toMonthKey,
  uid,
} from '../utils/finance';

export interface ToastState {
  message: string;
  undo?: () => void;
}

interface FinanceContextValue {
  data: AppData;
  updateData: (updater: (prev: AppData) => AppData) => void;
  replaceData: (next: AppData) => void;
  resetAllData: () => void;
  loadSampleData: () => void;
  page: PageId;
  setPage: (p: PageId) => void;
  viewMonth: string;
  setViewMonth: (m: string) => void;
  isDark: boolean;
  toggleTheme: () => void;
  toggleHideAmounts: () => void;
  toast: ToastState | null;
  notify: (message: string, undo?: () => void) => void;
  dismissToast: () => void;
  txModalOpen: boolean;
  editingTxId: string | null;
  openTxModal: (txId?: string | null) => void;
  closeTxModal: () => void;
  csvModalOpen: boolean;
  setCsvModalOpen: (v: boolean) => void;
  isLocked: boolean;
  unlockApp: () => void;
  sidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: (v: boolean) => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const VALID_PAGES: PageId[] = [
  'dashboard',
  'budget',
  'accounts',
  'savings',
  'tools',
  'schemes',
  'learn',
  'assistant',
  'settings',
];

function readInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? normalizeAppData(JSON.parse(raw)) : createDefaultData();
    const { data: afterRec } = applyDueRecurring(parsed);
    return afterRec;
  } catch {
    return createDefaultData();
  }
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => readInitialData());
  const [page, setPageState] = useState<PageId>(() => {
    const h = window.location.hash.replace('#', '') as PageId;
    return VALID_PAGES.includes(h) ? h : 'dashboard';
  });
  const [viewMonth, setViewMonth] = useState<string>(() => toMonthKey(new Date()));
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) !== 'light';
    } catch {
      return true;
    }
  });
  const [toast, setToast] = useState<ToastState | null>(null);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [isLocked, setIsLocked] = useState<boolean>(() => Boolean(readInitialData().settings.pinHash));
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [data]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0A0D14' : '#F7F8FA');
  }, [isDark]);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace('#', '') as PageId;
      if (VALID_PAGES.includes(h)) setPageState(h);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setPage = useCallback((p: PageId) => {
    setPageState(p);
    if (window.location.hash !== `#${p}`) {
      window.location.hash = p;
    }
    window.scrollTo({ top: 0 });
  }, []);

  const notify = useCallback((message: string, undo?: () => void) => {
    setToast({ message, undo });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.undo ? 5500 : 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const updateData = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => updater(prev));
  }, []);

  const replaceData = useCallback((next: AppData) => {
    setData(normalizeAppData(next));
  }, []);

  const resetAllData = useCallback(() => {
    setData(createDefaultData());
    setViewMonth(toMonthKey(new Date()));
    setIsLocked(false);
    notify('All local data deleted');
  }, [notify]);

  const loadSampleData = useCallback(() => {
    setData((prev) => {
      const now = new Date();
      const today = toIsoDate(now);
      const next = normalizeAppData(prev);
      const bankId = next.accounts[0]?.id || 'acc_bank';
      const upiId = next.accounts[1]?.id || bankId;
      const addedTx = [...next.transactions];

      const pushTx = (
        mk: string,
        day: number,
        type: 'income' | 'expense' | 'transfer',
        category: string,
        amount: number,
        description: string,
        accountId: string,
        toAccountId?: string
      ) => {
        const date = `${mk}-${pad(day)}`;
        if (date > today) return;
        addedTx.push({
          id: uid(),
          type,
          amount,
          category,
          date,
          description,
          accountId,
          toAccountId,
          sample: true,
        });
      };

      for (let i = 2; i >= 0; i--) {
        const mk = shiftMonth(toMonthKey(now), -i);
        pushTx(mk, 1, 'income', 'Salary', 58000, 'Monthly salary credit', bankId);
        pushTx(mk, 2, 'transfer', 'Account Transfer', 6000, 'Top-up UPI Wallet', bankId, upiId);
        pushTx(mk, 3, 'expense', 'Housing', 14500, 'Apartment rent', bankId);
        pushTx(mk, 6, 'expense', 'Utilities', 2150, 'Electricity & fiber internet', upiId);
        pushTx(mk, 8, 'expense', 'Groceries', 3800 + i * 240, 'Weekly supermarket run', upiId);
        pushTx(mk, 12, 'expense', 'Transport', 1650, 'Metro card & fuel', upiId);
        pushTx(mk, 16, 'expense', 'Healthcare', 950, 'Pharmacy & vitamins', upiId);
        pushTx(mk, 19, 'expense', 'Entertainment', 1100 + i * 180, 'Weekend dinner & cinema', upiId);
        pushTx(mk, 22, 'expense', 'Shopping', 2400 - i * 300, 'Home & apparel order', bankId);
      }

      if (next.accounts[0] && next.accounts[0].openingBalance === 0) {
        next.accounts[0] = { ...next.accounts[0], openingBalance: 42000 };
      }
      if (!next.budget) next.budget = 34000;
      if (Object.keys(next.categoryBudgets).length === 0) {
        next.categoryBudgets = {
          Groceries: 7500,
          Entertainment: 2500,
          Shopping: 3500,
          Utilities: 3000,
        };
      }
      if (next.goals.length === 0) {
        next.goals.push(
          {
            id: uid(),
            name: 'Emergency Reserve',
            target: 150000,
            saved: 48000,
            date: toIsoDate(new Date(now.getFullYear() + 1, now.getMonth(), 1)),
            accountId: bankId,
          },
          {
            id: uid(),
            name: 'Laptop Upgrade',
            target: 85000,
            saved: 32000,
            date: toIsoDate(new Date(now.getFullYear(), now.getMonth() + 6, 15)),
            accountId: bankId,
          }
        );
      }
      if (next.debts.length === 0) {
        next.debts.push({
          id: uid(),
          name: 'Two-Wheeler Loan',
          lender: 'HDFC Bank',
          principal: 95000,
          remaining: 42000,
          annualRate: 10.5,
          monthlyEmi: 4100,
          dueDay: 7,
          accountId: bankId,
        });
      }

      return { ...next, transactions: addedTx };
    });
    notify('Sample dataset loaded — reset anytime in Settings');
  }, [notify]);

  const toggleTheme = useCallback(() => setIsDark((d) => !d), []);

  const toggleHideAmounts = useCallback(() => {
    setData((prev) => {
      const nextHide = !prev.settings.hide;
      notify(nextHide ? 'Amounts hidden' : 'Amounts visible');
      return { ...prev, settings: { ...prev.settings, hide: nextHide } };
    });
  }, [notify]);

  const openTxModal = useCallback((txId: string | null = null) => {
    setEditingTxId(txId);
    setTxModalOpen(true);
  }, []);

  const closeTxModal = useCallback(() => {
    setTxModalOpen(false);
    setEditingTxId(null);
  }, []);

  return (
    <FinanceContext.Provider
      value={{
        data,
        updateData,
        replaceData,
        resetAllData,
        loadSampleData,
        page,
        setPage,
        viewMonth,
        setViewMonth,
        isDark,
        toggleTheme,
        toggleHideAmounts,
        toast,
        notify,
        dismissToast,
        txModalOpen,
        editingTxId,
        openTxModal,
        closeTxModal,
        csvModalOpen,
        setCsvModalOpen,
        isLocked,
        unlockApp: () => setIsLocked(false),
        sidebarCollapsed,
        toggleSidebarCollapsed: () => setSidebarCollapsed((v) => !v),
        mobileDrawerOpen,
        setMobileDrawerOpen,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
