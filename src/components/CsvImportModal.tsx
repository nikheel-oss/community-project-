import React, { useEffect, useMemo, useState } from 'react';
import { Check, FileSpreadsheet, Upload, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { Transaction } from '../types/finance';
import {
  formatMoneyRaw,
  getCategoriesForType,
  normalizeFlexibleDate,
  parseCsvText,
  suggestCategoryFromDescription,
  uid,
} from '../utils/finance';

interface ParsedPreviewRow {
  id: string;
  date: string;
  description: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  isDuplicate: boolean;
  selected: boolean;
}

export function CsvImportModal() {
  const { data, updateData, csvModalOpen, setCsvModalOpen, notify } = useFinance();

  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [dateCol, setDateCol] = useState(0);
  const [descCol, setDescCol] = useState(1);
  const [mode, setMode] = useState<'single' | 'split'>('single');
  const [amountCol, setAmountCol] = useState(2);
  const [typeCol, setTypeCol] = useState(-1);
  const [debitCol, setDebitCol] = useState(2);
  const [creditCol, setCreditCol] = useState(3);
  const [accountId, setAccountId] = useState(data.accounts[0]?.id || 'acc_bank');
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [typeOverrides, setTypeOverrides] = useState<Record<string, 'income' | 'expense'>>({});
  const [catOverrides, setCatOverrides] = useState<Record<string, string>>({});
  const [previewLimit, setPreviewLimit] = useState(60);

  useEffect(() => {
    if (data.accounts.length > 0 && !data.accounts.some((a) => a.id === accountId)) {
      setAccountId(data.accounts[0].id);
    }
  }, [data.accounts, accountId]);

  const expenseCategories = useMemo(() => getCategoriesForType(data, 'expense'), [data]);
  const incomeCategories = useMemo(() => getCategoriesForType(data, 'income'), [data]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const rows = parseCsvText(text);
    if (rows.length < 2) {
      notify('CSV needs a header row and at least one data row');
      return;
    }
    const hdr = rows[0];
    setHeaders(hdr);
    setRawRows(rows.slice(1, 301));
    setExcludedIds(new Set());
    setTypeOverrides({});
    setCatOverrides({});
    setPreviewLimit(60);

    // Smart auto-detect columns
    const lower = hdr.map((h) => h.toLowerCase());
    const dIdx = lower.findIndex((h) => /date|txn date|value date/.test(h));
    const descIdx = lower.findIndex((h) => /desc|narration|particular|remark|merchant|note/.test(h));
    const debIdx = lower.findIndex((h) => /debit|withdrawal|dr\b/.test(h));
    const credIdx = lower.findIndex((h) => /credit|deposit|cr\b/.test(h));
    const amtIdx = lower.findIndex((h) => /amount|amt|value/.test(h));
    const tIdx = lower.findIndex((h) => /\btype\b|dr\/cr/.test(h));

    if (dIdx >= 0) setDateCol(dIdx);
    if (descIdx >= 0) setDescCol(descIdx);
    if (debIdx >= 0 && credIdx >= 0) {
      setMode('split');
      setDebitCol(debIdx);
      setCreditCol(credIdx);
    } else {
      setMode('single');
      if (amtIdx >= 0) setAmountCol(amtIdx);
      if (tIdx >= 0) setTypeCol(tIdx);
    }
    e.target.value = '';
  };

  const previewRows = useMemo<ParsedPreviewRow[]>(() => {
    if (rawRows.length === 0) return [];
    const existingKeys = new Set(
      data.transactions.map((t) => `${t.date}|${t.type}|${Math.round(t.amount * 100)}`)
    );

    const out: ParsedPreviewRow[] = [];
    rawRows.forEach((row, idx) => {
      const date = normalizeFlexibleDate(row[dateCol] || '');
      if (!date) return;
      const description = (row[descCol] || 'Imported transaction').trim();

      let detectedType: 'income' | 'expense' = 'expense';
      let amount = 0;

      if (mode === 'split') {
        const deb = Number(String(row[debitCol] || '').replace(/[^0-9.-]/g, '')) || 0;
        const cred = Number(String(row[creditCol] || '').replace(/[^0-9.-]/g, '')) || 0;
        if (cred > 0) {
          detectedType = 'income';
          amount = Math.abs(cred);
        } else if (deb > 0) {
          detectedType = 'expense';
          amount = Math.abs(deb);
        }
      } else {
        const rawAmt = Number(String(row[amountCol] || '').replace(/[^0-9.-]/g, '')) || 0;
        amount = Math.abs(rawAmt);
        if (typeCol >= 0) {
          const typeVal = String(row[typeCol] || '').toLowerCase();
          detectedType = /cr|credit|inc|deposit|\+/.test(typeVal) ? 'income' : 'expense';
        } else {
          detectedType =
            rawAmt > 0 && /salary|credit|refund|deposit/i.test(description)
              ? 'income'
              : 'expense';
        }
      }

      if (!(amount > 0)) return;
      const rowId = `csv_${idx}`;
      const type = typeOverrides[rowId] ?? detectedType;
      const catsForType = type === 'income' ? incomeCategories : expenseCategories;
      const suggestion = suggestCategoryFromDescription(description, type);
      const suggestedCat =
        suggestion && catsForType.includes(suggestion.category) ? suggestion.category : 'Other';
      const overrideCat = catOverrides[rowId];
      const category =
        overrideCat && catsForType.includes(overrideCat) ? overrideCat : suggestedCat;

      const dupKey = `${date}|${type}|${Math.round(amount * 100)}`;
      const isDuplicate = existingKeys.has(dupKey);

      out.push({
        id: rowId,
        date,
        description,
        type,
        amount,
        category,
        isDuplicate,
        selected: !isDuplicate && !excludedIds.has(rowId),
      });
    });

    return out;
  }, [
    rawRows,
    dateCol,
    descCol,
    mode,
    amountCol,
    typeCol,
    debitCol,
    creditCol,
    data.transactions,
    excludedIds,
    typeOverrides,
    catOverrides,
    incomeCategories,
    expenseCategories,
  ]);

  if (!csvModalOpen) return null;

  const nonDuplicateRows = previewRows.filter((r) => !r.isDuplicate);
  const selectedRows = previewRows.filter((r) => r.selected);
  const allNonDupSelected =
    nonDuplicateRows.length > 0 && nonDuplicateRows.every((r) => r.selected);

  const toggleRowSelection = (rowId: string) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  };

  const toggleAllRows = () => {
    if (allNonDupSelected) {
      setExcludedIds(new Set(nonDuplicateRows.map((r) => r.id)));
    } else {
      setExcludedIds(new Set());
    }
  };

  const handleRowTypeChange = (rowId: string, nextType: 'income' | 'expense') => {
    setTypeOverrides((prev) => ({ ...prev, [rowId]: nextType }));
    const validCats = nextType === 'income' ? incomeCategories : expenseCategories;
    const currentOverride = catOverrides[rowId];
    if (currentOverride && !validCats.includes(currentOverride)) {
      setCatOverrides((prev) => ({ ...prev, [rowId]: validCats[0] || 'Other' }));
    }
  };

  const handleImport = () => {
    if (selectedRows.length === 0) {
      notify('No rows selected to import');
      return;
    }
    const toAdd: Transaction[] = selectedRows.map((r) => ({
      id: uid(),
      type: r.type,
      amount: r.amount,
      category: r.category,
      date: r.date,
      description: r.description,
      accountId,
    }));

    updateData((prev) => ({
      ...prev,
      transactions: [...prev.transactions, ...toAdd],
    }));

    notify(`Imported ${toAdd.length} transaction${toAdd.length > 1 ? 's' : ''}`);
    setCsvModalOpen(false);
    setHeaders([]);
    setRawRows([]);
    setExcludedIds(new Set());
    setTypeOverrides({});
    setCatOverrides({});
  };

  const visibleRows = previewRows.slice(0, previewLimit);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => setCsvModalOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
    >
      <div
        className="w-full sm:max-w-4xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2 id="csv-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              Import bank or UPI statement (CSV)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCsvModalOpen(false)}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 grid place-items-center shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F18]">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Choose a .csv statement exported from your bank or UPI app
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Processed privately in your browser. Duplicate transactions are automatically skipped.
              </p>
            </div>
            <label className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap">
              <Upload className="w-4 h-4" />
              Select CSV file
              <input type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
            </label>
          </div>

          {headers.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Import into account
                  </label>
                  <select
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {data.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Date column
                  </label>
                  <select
                    value={dateCol}
                    onChange={(e) => setDateCol(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h || `Col ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Description column
                  </label>
                  <select
                    value={descCol}
                    onChange={(e) => setDescCol(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h || `Col ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Amount layout
                  </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as 'single' | 'split')}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="single">Single Amount column</option>
                    <option value="split">Debit & Credit columns</option>
                  </select>
                </div>
              </div>

              {mode === 'single' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Amount column
                    </label>
                    <select
                      value={amountCol}
                      onChange={(e) => setAmountCol(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `Col ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Type column (optional)
                    </label>
                    <select
                      value={typeCol}
                      onChange={(e) => setTypeCol(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value={-1}>Auto-detect</option>
                      {headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `Col ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Debit / Withdrawal column
                    </label>
                    <select
                      value={debitCol}
                      onChange={(e) => setDebitCol(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `Col ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Credit / Deposit column
                    </label>
                    <select
                      value={creditCol}
                      onChange={(e) => setCreditCol(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `Col ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span>
                    {previewRows.length} valid rows · <span className="font-num font-medium text-slate-800 dark:text-slate-200">{selectedRows.length}</span> ready to import
                  </span>
                  {nonDuplicateRows.length > 0 && (
                    <button
                      type="button"
                      onClick={toggleAllRows}
                      className="font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      {allNonDupSelected ? 'Deselect all' : 'Select all non-duplicates'}
                    </button>
                  )}
                </div>

                {/* Mobile Card Preview */}
                <div className="md:hidden max-h-72 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80">
                  {visibleRows.map((r) => {
                    const rowCats = r.type === 'income' ? incomeCategories : expenseCategories;
                    return (
                      <div key={r.id} className={`p-3 space-y-2.5 ${r.isDuplicate ? 'opacity-50' : ''}`}>
                        <div className="flex items-start gap-2.5">
                          <label className="min-w-[32px] min-h-[32px] flex items-center justify-center shrink-0 pt-0.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={r.selected}
                              disabled={r.isDuplicate}
                              onChange={() => toggleRowSelection(r.id)}
                              className="w-4 h-4 rounded accent-emerald-600"
                            />
                          </label>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                                {r.description}
                              </p>
                              <span
                                className={`text-xs font-semibold font-num shrink-0 ${
                                  r.type === 'income'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {r.type === 'income' ? '+' : '−'}
                                {formatMoneyRaw(r.amount)}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-num mt-0.5">
                              {r.date}
                              {r.isDuplicate ? ' · Duplicate skipped' : ''}
                            </p>
                          </div>
                        </div>

                        {!r.isDuplicate && (
                          <div className="grid grid-cols-2 gap-2 pl-10">
                            <select
                              value={r.type}
                              onChange={(e) =>
                                handleRowTypeChange(r.id, e.target.value as 'income' | 'expense')
                              }
                              aria-label="Row transaction type"
                              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                            >
                              <option value="expense">Expense</option>
                              <option value="income">Income</option>
                            </select>
                            <select
                              value={r.category}
                              onChange={(e) =>
                                setCatOverrides((prev) => ({ ...prev, [r.id]: e.target.value }))
                              }
                              aria-label="Row category"
                              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                            >
                              {rowCats.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table Preview */}
                <div className="hidden md:block max-h-64 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 sticky top-0 z-10">
                      <tr>
                        <th className="py-2 px-3 text-left font-medium">Use</th>
                        <th className="py-2 px-3 text-left font-medium">Date</th>
                        <th className="py-2 px-3 text-left font-medium">Description</th>
                        <th className="py-2 px-3 text-left font-medium">Type</th>
                        <th className="py-2 px-3 text-left font-medium">Category</th>
                        <th className="py-2 px-3 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {visibleRows.map((r) => {
                        const rowCats = r.type === 'income' ? incomeCategories : expenseCategories;
                        return (
                          <tr key={r.id} className={r.isDuplicate ? 'opacity-50' : ''}>
                            <td className="py-2 px-3">
                              <input
                                type="checkbox"
                                checked={r.selected}
                                disabled={r.isDuplicate}
                                onChange={() => toggleRowSelection(r.id)}
                                className="rounded accent-emerald-600"
                              />
                            </td>
                            <td className="py-2 px-3 font-num whitespace-nowrap">{r.date}</td>
                            <td className="py-2 px-3 max-w-[200px] truncate">
                              {r.description}
                              {r.isDuplicate && (
                                <span className="ml-2 text-amber-600 dark:text-amber-400">
                                  (Duplicate)
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-2">
                              <select
                                value={r.type}
                                disabled={r.isDuplicate}
                                onChange={(e) =>
                                  handleRowTypeChange(r.id, e.target.value as 'income' | 'expense')
                                }
                                aria-label="Row transaction type"
                                className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                              >
                                <option value="expense">Expense</option>
                                <option value="income">Income</option>
                              </select>
                            </td>
                            <td className="py-1.5 px-2">
                              <select
                                value={r.category}
                                disabled={r.isDuplicate}
                                onChange={(e) =>
                                  setCatOverrides((prev) => ({ ...prev, [r.id]: e.target.value }))
                                }
                                aria-label="Row category"
                                className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F18] px-2 py-1 text-xs text-slate-900 dark:text-slate-100 max-w-[140px]"
                              >
                                {rowCats.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td
                              className={`py-2 px-3 text-right font-num font-medium whitespace-nowrap ${
                                r.type === 'income'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {r.type === 'income' ? '+' : '−'}
                              {formatMoneyRaw(r.amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {previewRows.length > previewLimit && (
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => setPreviewLimit(previewRows.length)}
                      className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Show all {previewRows.length} rows
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setCsvModalOpen(false)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selectedRows.length === 0}
            onClick={handleImport}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            Import {selectedRows.length} rows
          </button>
        </div>
      </div>
    </div>
  );
}
