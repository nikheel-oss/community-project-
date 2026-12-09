export type TransactionType = 'income' | 'expense' | 'transfer';

export type AccountType = 'bank' | 'cash' | 'upi' | 'credit';

export type RecurringFrequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'yearly';

export type PageId =
  | 'dashboard'
  | 'budget'
  | 'accounts'
  | 'savings'
  | 'tools'
  | 'schemes'
  | 'learn'
  | 'assistant'
  | 'settings';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  creditLimit?: number;
  institution?: string;
}

export interface TransactionSplit {
  category: string;
  amount: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  description: string;
  accountId?: string;
  toAccountId?: string; // used when type === 'transfer'
  splits?: TransactionSplit[];
  rec?: string; // recurring rule id
  sample?: boolean;
}

export interface RecurringRule {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  frequency: RecurringFrequency;
  day: number; // 1-31 for monthly/quarterly/yearly, or 0-6 (Sun-Sat) for weekly/biweekly
  startDate: string; // YYYY-MM-DD
  category: string;
  description: string;
  accountId?: string;
  last?: string; // YYYY-MM-DD of last auto-applied occurrence
  paused?: boolean;
  skippedDates?: string[];
}

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  saved: number;
  date: string; // YYYY-MM-DD or ''
  accountId?: string;
}

export interface DebtItem {
  id: string;
  name: string;
  lender: string;
  principal: number;
  remaining: number;
  annualRate: number;
  monthlyEmi: number;
  dueDay: number;
  accountId?: string;
}

export interface CustomCategory {
  name: string;
  type: 'income' | 'expense';
  isNeed?: boolean;
}

export interface LearnState {
  read: number[];
  best: number;
}

export interface AppSettings {
  name: string;
  hide: boolean;
  pinHash?: string; // simple SHA-256 or deterministic hash of 4-digit PIN
}

export interface AppData {
  transactions: Transaction[];
  accounts: Account[];
  budget: number;
  goals: SavingsGoal[];
  debts: DebtItem[];
  categoryBudgets: Record<string, number>;
  customCategories: CustomCategory[];
  recurring: RecurringRule[];
  savedSchemes: number[];
  learn: LearnState;
  settings: AppSettings;
}

export interface HealthScoreResult {
  score: number;
  label: 'Excellent' | 'Good' | 'Fair' | 'Needs attention';
  parts: { name: string; value: number; max: number }[];
  tip: string;
  hasData: boolean;
}
