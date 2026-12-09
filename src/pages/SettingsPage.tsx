import React, { useEffect, useRef, useState } from 'react';
import { Download, Lock, Plus, Trash2, Upload } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  downloadTextFile,
  hashPin,
  normalizeAppData,
} from '../utils/finance';

export function SettingsPage() {
  const {
    data,
    updateData,
    replaceData,
    resetAllData,
    loadSampleData,
    isDark,
    toggleTheme,
    toggleHideAmounts,
    notify,
  } = useFinance();

  const [name, setName] = useState(data.settings.name);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'expense' | 'income'>('expense');
  const [catIsNeed, setCatIsNeed] = useState(false);

  const [pinInput, setPinInput] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(data.settings.name);
  }, [data.settings.name]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    updateData((prev) => ({
      ...prev,
      settings: { ...prev.settings, name: name.trim() },
    }));
    notify('Profile name saved');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) return;
    if (data.customCategories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase() && c.type === catType)) {
      notify('Category already exists');
      return;
    }
    updateData((prev) => ({
      ...prev,
      customCategories: [
        ...prev.customCategories,
        { name: trimmed, type: catType, isNeed: catType === 'expense' ? catIsNeed : undefined },
      ],
    }));
    setCatName('');
    setCatIsNeed(false);
    notify(`Added custom category "${trimmed}"`);
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      notify('Enter a 4-digit numeric PIN');
      return;
    }
    const hashed = await hashPin(pinInput);
    updateData((prev) => ({
      ...prev,
      settings: { ...prev.settings, pinHash: hashed },
    }));
    setPinInput('');
    notify('4-digit privacy PIN enabled');
  };

  const handleRemovePin = () => {
    updateData((prev) => ({
      ...prev,
      settings: { ...prev.settings, pinHash: undefined },
    }));
    notify('Privacy PIN removed');
  };

  const handleBackupDownload = () => {
    downloadTextFile(
      'smartfinance-backup.json',
      'application/json',
      JSON.stringify(
        {
          app: 'SmartFinance',
          version: 3,
          exportedAt: new Date().toISOString(),
          data,
        },
        null,
        2
      )
    );
    notify('Backup JSON downloaded');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const inc = parsed.data || parsed;
      if (!Array.isArray(inc.transactions) || !Array.isArray(inc.goals)) {
        throw new Error('Invalid backup structure');
      }
      replaceData(normalizeAppData(inc));
      notify('Backup restored cleanly');
    } catch {
      notify('Could not read backup JSON file');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Profile & Display */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Profile & display</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Customize your dashboard greeting and visual preferences.
          </p>
        </div>

        <form onSubmit={handleSaveName} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Display name
            </label>
            <input
              type="text"
              maxLength={30}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Asha"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            Save name
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Theme: {isDark ? 'Obsidian Dark' : 'Crisp Light'}
          </button>
          <button
            type="button"
            onClick={toggleHideAmounts}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Amounts: {data.settings.hide ? 'Hidden' : 'Visible'}
          </button>
        </div>
      </section>

      {/* Privacy PIN Lock */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              App privacy PIN lock
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Require a 4-digit PIN before displaying your financial data on shared devices.
            </p>
          </div>
          <Lock className="w-4 h-4 text-slate-400 shrink-0" />
        </div>

        {data.settings.pinHash ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              4-digit PIN lock is active on this device.
            </span>
            <button
              type="button"
              onClick={handleRemovePin}
              className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
            >
              Disable PIN
            </button>
          </div>
        ) : (
          <form onSubmit={handleSetPin} className="flex gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              pattern="\d{4}"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Enter 4-digit PIN"
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2.5 text-sm font-num tracking-widest text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
            >
              Enable PIN
            </button>
          </form>
        )}
      </section>

      {/* Custom Categories */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Custom categories</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Add personalized categories (e.g. Subscriptions, Pets, SIPs) to use across transactions and budgets.
          </p>
        </div>

        <form onSubmit={handleAddCategory} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={28}
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name"
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            <select
              value={catType}
              onChange={(e) => setCatType(e.target.value as 'expense' | 'income')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
          {catType === 'expense' && (
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={catIsNeed}
                onChange={(e) => setCatIsNeed(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              Count as an essential &ldquo;Need&rdquo; in the 50/30/20 check
            </label>
          )}
        </form>

        {data.customCategories.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {data.customCategories.map((c) => (
              <div key={`${c.type}_${c.name}`} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-medium text-slate-900 dark:text-slate-100">{c.name}</span>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="capitalize text-slate-500 dark:text-slate-400">{c.type}</span>
                  {c.isNeed && <span className="text-slate-400"> · Essential Need</span>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateData((prev) => ({
                      ...prev,
                      customCategories: prev.customCategories.filter(
                        (item) => !(item.name === c.name && item.type === c.type)
                      ),
                    }));
                    notify(`Removed "${c.name}"`);
                  }}
                  className="p-1.5 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">No custom categories added yet.</p>
        )}
      </section>

      {/* Data Management & Backup */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Backup, restore & reset
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All records stay in this browser. Download a JSON backup regularly before clearing browser data.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleBackupDownload}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Download backup
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            Restore backup
          </button>
          <button
            type="button"
            onClick={loadSampleData}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Load sample data
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreFile}
            className="hidden"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80">
          {confirmReset ? (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 space-y-3">
              <p className="text-xs text-rose-700 dark:text-rose-300">
                This permanently deletes all transactions, accounts, loans, goals, and settings from this device.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAllData();
                    setConfirmReset(false);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                >
                  Confirm delete everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
            >
              Delete all local data...
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
