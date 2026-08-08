import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/**
 * Capitalizes a string helper.
 */
const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * Parses date string with fallback to current year.
 */
const parseDateString = (dateStr, fallbackTime = Date.now()) => {
  if (!dateStr) return fallbackTime;
  const hasYear = /\b\d{4}\b/.test(dateStr);
  let targetStr = dateStr.trim();
  if (!hasYear) {
    const year = new Date(fallbackTime).getFullYear();
    targetStr = targetStr + ', ' + year;
  }
  const parsed = Date.parse(targetStr);
  return Number.isFinite(parsed) ? parsed : fallbackTime;
};

/**
 * Derives the canonical numeric transaction timestamp ms.
 * Respects sandbox/time-travel date testing and user date entries.
 */
export const getTransactionTimestamp = (t) => {
  if (!t) return Date.now();
  if (t.createdAt && Number.isFinite(t.createdAt)) return t.createdAt;
  if (t.paydayDate) {
    const parts = String(t.paydayDate).split('-');
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
        return new Date(y, m, d, 0, 0, 0, 0).getTime();
      }
    }
  }
  if (t.date) return parseDateString(t.date);
  return Date.now();
};

/**
 * Calculates startMs, endMs, and human-readable label for a date range preset/custom selection.
 */
export const getDateRangeBounds = ({ dateRangePreset = 'all', startDate = null, endDate = null } = {}) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const date = now.getDate();

  if (dateRangePreset === 'thisMonth') {
    const startMs = new Date(year, month, 1, 0, 0, 0, 0).getTime();
    const endMs = new Date(year, month, date, 23, 59, 59, 999).getTime();
    const startLabel = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endLabel = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return { startMs, endMs, label: `${startLabel} – ${endLabel}` };
  }

  if (dateRangePreset === 'lastMonth') {
    const startMs = new Date(year, month - 1, 1, 0, 0, 0, 0).getTime();
    const lastDayPrevMonth = new Date(year, month, 0).getDate();
    const endMs = new Date(year, month - 1, lastDayPrevMonth, 23, 59, 59, 999).getTime();
    const prevMonthDate = new Date(year, month - 1, 1);
    const startLabel = prevMonthDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endLabel = new Date(year, month - 1, lastDayPrevMonth).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return { startMs, endMs, label: `${startLabel} – ${endLabel}` };
  }

  if (dateRangePreset === 'last3Months') {
    const startMs = new Date(year, month - 3, 1, 0, 0, 0, 0).getTime();
    const endMs = new Date(year, month, date, 23, 59, 59, 999).getTime();
    const startLabel = new Date(year, month - 3, 1).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endLabel = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return { startMs, endMs, label: `${startLabel} – ${endLabel}` };
  }

  if (dateRangePreset === 'thisYear') {
    const startMs = new Date(year, 0, 1, 0, 0, 0, 0).getTime();
    const endMs = new Date(year, month, date, 23, 59, 59, 999).getTime();
    const endLabel = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return { startMs, endMs, label: `Jan 1 – ${endLabel}` };
  }

  if (dateRangePreset === 'custom' && startDate && endDate) {
    const parseCustomDate = (val, isEnd = false) => {
      if (!val) return isEnd ? Infinity : 0;
      if (typeof val === 'number') return val;
      if (typeof val === 'string') {
        const parts = val.trim().split('-');
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const d = parseInt(parts[2], 10);
          if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
            return isEnd
              ? new Date(y, m, d, 23, 59, 59, 999).getTime()
              : new Date(y, m, d, 0, 0, 0, 0).getTime();
          }
        }
      }
      const d = new Date(val);
      if (isEnd) d.setHours(23, 59, 59, 999);
      else d.setHours(0, 0, 0, 0);
      return d.getTime();
    };

    const startMs = parseCustomDate(startDate, false);
    const endMs = parseCustomDate(endDate, true);
    const startLabel = new Date(startMs).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const endLabel = new Date(endMs).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return { startMs, endMs, label: `${startLabel} – ${endLabel}` };
  }

  return { startMs: 0, endMs: Infinity, label: 'All Transactions' };
};

/**
 * Filter transactions by selected date range before any export calculations.
 */
export const filterTransactionsByDateRange = (
  transactions = [],
  { dateRangePreset = 'all', startDate = null, endDate = null } = {}
) => {
  if (!transactions || transactions.length === 0) return [];
  if (dateRangePreset === 'all') return [...transactions];

  const { startMs, endMs } = getDateRangeBounds({ dateRangePreset, startDate, endDate });

  return transactions.filter((t) => {
    const ts = getTransactionTimestamp(t);
    return ts >= startMs && ts <= endMs;
  });
};

/**
 * Generates filesystem-safe filenames reflecting the selected period.
 */
const getExportFilename = (preset, format, startDate, endDate) => {
  const today = new Date();
  const dateSuffix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
  const ext = format.toLowerCase();
  const prefix = format.toUpperCase() === 'PDF' ? 'FinTrack_Report' : 'FinTrack_Transactions';

  if (preset === 'thisMonth') {
    const monthName = today.toLocaleDateString('en-US', { month: 'long' });
    return `${prefix}_${monthName}_${today.getFullYear()}.${ext}`;
  }

  if (preset === 'lastMonth') {
    const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const monthName = prevMonthDate.toLocaleDateString('en-US', { month: 'long' });
    return `${prefix}_${monthName}_${prevMonthDate.getFullYear()}.${ext}`;
  }

  if (preset === 'custom' && startDate && endDate) {
    const cleanStr = (s) => String(s).replace(/[^a-zA-Z0-9]/g, '_');
    return `${prefix}_${cleanStr(startDate)}_to_${cleanStr(endDate)}.${ext}`;
  }

  if (preset === 'last3Months') {
    return `${prefix}_Last3Months_${dateSuffix}.${ext}`;
  }

  if (preset === 'thisYear') {
    return `${prefix}_${today.getFullYear()}.${ext}`;
  }

  return `${prefix}_All_${dateSuffix}.${ext}`;
};

/**
 * Format currency amount cleanly for report display.
 */
const formatMoneyForReport = (amount, currencySymbol = '$') => {
  const numericVal = Number(amount) || 0;
  const isNegative = numericVal < 0;
  const absFormatted = Math.abs(numericVal).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return isNegative ? `-${currencySymbol}${absFormatted}` : `${currencySymbol}${absFormatted}`;
};

/**
 * Resolves display name for transaction category.
 */
const getCategoryName = (categoryKey, categories = [], isIncome = false) => {
  if (!categoryKey) return isIncome ? 'Income' : 'General';
  const found = (categories || []).find(
    (c) => c.id === categoryKey || c.title?.toLowerCase() === categoryKey.toLowerCase()
  );
  if (found) return found.title;
  if (categoryKey.toLowerCase() === 'income') return 'Income';
  return capitalize(categoryKey);
};

/**
 * Resolves display name for transaction account.
 */
const getAccountName = (accountIdKey, accounts = []) => {
  if (!accountIdKey) return 'Bank';
  const found = (accounts || []).find(
    (a) => a.id === accountIdKey || a.title?.toLowerCase() === accountIdKey.toLowerCase()
  );
  if (found) return found.title;
  return capitalize(accountIdKey);
};

/**
 * Export transactions to PDF using expo-print and trigger native share sheet.
 * Generates a comprehensive, professional FinTrack Financial Report.
 */
export async function exportTransactionsToPDF({
  transactions = [],
  accounts = [],
  categories = [],
  currency = 'USD',
  dateRangePreset = 'all',
  startDate = null,
  endDate = null,
}) {
  // Filter transactions BEFORE any calculations or HTML rendering
  const filteredTransactions = filterTransactionsByDateRange(transactions, {
    dateRangePreset,
    startDate,
    endDate,
  });

  if (!filteredTransactions || filteredTransactions.length === 0) {
    throw new Error('No transactions found for this date range.');
  }

  // Treat input transactions as strictly read-only and sort local shallow copy (newest first for table)
  const sortedTransactions = [...filteredTransactions].sort(
    (a, b) => getTransactionTimestamp(b) - getTransactionTimestamp(a)
  );

  const currencySymbol = currency === 'INR' ? '₹' : '$';

  // 1. Calculate Period & Span
  const { label: rangePeriodLabel } = getDateRangeBounds({ dateRangePreset, startDate, endDate });

  const earliestTx = sortedTransactions.reduce(
    (min, t) => (getTransactionTimestamp(t) < getTransactionTimestamp(min) ? t : min),
    sortedTransactions[0]
  );
  const latestTx = sortedTransactions.reduce(
    (max, t) => (getTransactionTimestamp(t) > getTransactionTimestamp(max) ? t : max),
    sortedTransactions[0]
  );

  const startMs = getTransactionTimestamp(earliestTx);
  const endMs = getTransactionTimestamp(latestTx);
  const periodDays = Math.max(1, Math.ceil(Math.abs(endMs - startMs) / (1000 * 60 * 60 * 24)) + 1);

  const periodLabel = dateRangePreset === 'all'
    ? (earliestTx === latestTx ? earliestTx.date : `${earliestTx.date || new Date(startMs).toLocaleDateString()} – ${latestTx.date || new Date(endMs).toLocaleDateString()}`)
    : rangePeriodLabel;

  // 2. Financial Aggregations & Reconciliations
  let totalIncome = 0;
  let totalExpenses = 0;
  let largestExpense = null;
  let largestIncome = null;

  const expenseCategoryMap = {};
  const incomeCategoryMap = {};
  const accountMap = {};
  const monthlyMap = {};

  sortedTransactions.forEach((t) => {
    const isIncome = t.type === 'income' || t.category === 'income';
    const amountVal = Number(t.amountValue) || 0;
    const catName = getCategoryName(t.category, categories, isIncome);
    const accName = getAccountName(t.accountId, accounts);

    // Monthly Key (YYYY-MM)
    const txDate = new Date(getTransactionTimestamp(t));
    const monthKey = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}`;
    const monthLabel = txDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

    if (!monthlyMap[monthKey]) {
      monthlyMap[monthKey] = {
        label: monthLabel,
        income: 0,
        expenses: 0,
        sortTime: new Date(txDate.getFullYear(), txDate.getMonth(), 1).getTime(),
      };
    }

    if (!accountMap[accName]) {
      accountMap[accName] = { income: 0, expenses: 0 };
    }

    if (isIncome) {
      totalIncome += amountVal;
      incomeCategoryMap[catName] = (incomeCategoryMap[catName] || 0) + amountVal;
      accountMap[accName].income += amountVal;
      monthlyMap[monthKey].income += amountVal;

      if (!largestIncome || amountVal > largestIncome.amountValue) {
        largestIncome = { title: t.title || 'Income', amountValue: amountVal };
      }
    } else {
      totalExpenses += amountVal;
      expenseCategoryMap[catName] = (expenseCategoryMap[catName] || 0) + amountVal;
      accountMap[accName].expenses += amountVal;
      monthlyMap[monthKey].expenses += amountVal;

      if (!largestExpense || amountVal > largestExpense.amountValue) {
        largestExpense = { title: t.title || 'Expense', amountValue: amountVal };
      }
    }
  });

  const netCashFlow = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? Math.max(0, ((totalIncome - totalExpenses) / totalIncome) * 100) : 0;
  const avgDailySpending = totalExpenses / periodDays;

  // Sorted Category Breakdowns
  const sortedExpenseCategories = Object.entries(expenseCategoryMap).sort((a, b) => b[1] - a[1]);
  const sortedIncomeCategories = Object.entries(incomeCategoryMap).sort((a, b) => b[1] - a[1]);
  const sortedAccountList = Object.entries(accountMap).sort((a, b) => (b[1].income + b[1].expenses) - (a[1].income + a[1].expenses));
  const sortedMonthlyList = Object.values(monthlyMap).sort((a, b) => a.sortTime - b.sortTime);

  // 3. Dynamic Insights Generation (3-5 bullet points)
  const insights = [];

  if (sortedExpenseCategories.length > 0) {
    const [topCatName, topCatAmt] = sortedExpenseCategories[0];
    const topCatPct = totalExpenses > 0 ? ((topCatAmt / totalExpenses) * 100).toFixed(1) : 0;
    insights.push(`<strong>${topCatName}</strong> was your largest expense category at ${currencySymbol}${topCatAmt.toFixed(2)} (${topCatPct}% of total expenses).`);
  }

  if (largestExpense) {
    insights.push(`Your largest individual expense was <strong>${largestExpense.title}</strong> at ${currencySymbol}${largestExpense.amountValue.toFixed(2)}.`);
  }

  insights.push(`Your average daily spending was <strong>${currencySymbol}${avgDailySpending.toFixed(2)}</strong> across ${periodDays} day${periodDays === 1 ? '' : 's'}.`);

  if (totalIncome > 0) {
    insights.push(`Your net savings rate for this period was <strong>${savingsRate.toFixed(1)}%</strong>.`);
  }

  insights.push(`A total of <strong>${sortedTransactions.length}</strong> transaction${sortedTransactions.length === 1 ? '' : 's'} were recorded in this range.`);

  // 4. HTML Renderers for Sections

  // Expense Breakdown Rows
  const expenseRowsHtml = sortedExpenseCategories
    .map(([catName, amt]) => {
      const pct = totalExpenses > 0 ? (amt / totalExpenses) * 100 : 0;
      return `
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; font-weight: 600; color: #1E293B;">${catName}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; text-align: right; font-weight: 700; color: #B91C1C;">-${currencySymbol}${amt.toFixed(2)}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; text-align: right; width: 140px;">
            <div style="display: flex; align-items: center; justify-content: flex-end; gap: 8px;">
              <span style="font-weight: 600; color: #64748B;">${pct.toFixed(1)}%</span>
              <div style="width: 60px; height: 6px; background-color: #E2E8F0; border-radius: 3px; overflow: hidden;">
                <div style="width: ${Math.min(100, Math.max(2, pct))}%; height: 100%; background-color: #EF4444;"></div>
              </div>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  // Income Breakdown Rows
  const incomeRowsHtml = sortedIncomeCategories
    .map(([catName, amt]) => {
      const pct = totalIncome > 0 ? (amt / totalIncome) * 100 : 0;
      return `
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; font-weight: 600; color: #1E293B;">${catName}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; text-align: right; font-weight: 700; color: #0F766E;">+${currencySymbol}${amt.toFixed(2)}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; text-align: right; width: 140px;">
            <div style="display: flex; align-items: center; justify-content: flex-end; gap: 8px;">
              <span style="font-weight: 600; color: #64748B;">${pct.toFixed(1)}%</span>
              <div style="width: 60px; height: 6px; background-color: #E2E8F0; border-radius: 3px; overflow: hidden;">
                <div style="width: ${Math.min(100, Math.max(2, pct))}%; height: 100%; background-color: #10B981;"></div>
              </div>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  // Account Activity Rows
  const accountRowsHtml = sortedAccountList
    .map(([accName, val]) => {
      const accNet = val.income - val.expenses;
      const netColor = accNet >= 0 ? '#0F766E' : '#B91C1C';
      return `
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; font-weight: 600; color: #1E293B;">${accName}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; text-align: right; color: #0F766E; font-weight: 600;">+${currencySymbol}${val.income.toFixed(2)}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; text-align: right; color: #B91C1C; font-weight: 600;">-${currencySymbol}${val.expenses.toFixed(2)}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; text-align: right; font-weight: 700; color: ${netColor};">${formatMoneyForReport(accNet, currencySymbol)}</td>
        </tr>
      `;
    })
    .join('');

  // Monthly Activity Rows (rendered if >= 2 months)
  const showMonthlySection = sortedMonthlyList.length >= 2;
  const monthlyRowsHtml = showMonthlySection
    ? sortedMonthlyList
        .map((m) => {
          const mNet = m.income - m.expenses;
          const netColor = mNet >= 0 ? '#0F766E' : '#B91C1C';
          return `
            <tr>
              <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; font-weight: 600; color: #1E293B;">${m.label}</td>
              <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; text-align: right; color: #0F766E; font-weight: 600;">+${currencySymbol}${m.income.toFixed(2)}</td>
              <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; text-align: right; color: #B91C1C; font-weight: 600;">-${currencySymbol}${m.expenses.toFixed(2)}</td>
              <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; text-align: right; font-weight: 700; color: ${netColor};">${formatMoneyForReport(mNet, currencySymbol)}</td>
            </tr>
          `;
        })
        .join('')
    : '';

  // Transaction Table Rows
  const tableRowsHtml = sortedTransactions
    .map((t, index) => {
      const isIncome = t.type === 'income' || t.category === 'income';
      const numericVal = Number(t.amountValue) || 0;
      const typeLabel = isIncome ? 'Income' : 'Expense';
      const categoryName = getCategoryName(t.category, categories, isIncome);
      const accountName = getAccountName(t.accountId, accounts);
      const dateStr = t.date || (t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-US') : '');

      const amountFormatted = isIncome
        ? `+${currencySymbol}${numericVal.toFixed(2)}`
        : `-${currencySymbol}${numericVal.toFixed(2)}`;

      const amountColor = isIncome ? '#0F766E' : '#B91C1C';
      const rowBg = index % 2 === 1 ? '#F8FAFC' : '#FFFFFF';

      return `
        <tr style="background-color: ${rowBg};">
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; color: #334155; white-space: nowrap;">${dateStr}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; font-weight: 600; color: #0F172A; word-break: break-word;">${t.title || 'Untitled'}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; color: #475569;">${categoryName}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; color: #475569;">${accountName}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; font-weight: 600; color: ${isIncome ? '#0F766E' : '#475569'};">${typeLabel}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; font-weight: 700; text-align: right; color: ${amountColor}; white-space: nowrap;">${amountFormatted}</td>
        </tr>
      `;
    })
    .join('');

  const today = new Date();
  const generatedDateStr = today.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const netCashFlowColor = netCashFlow >= 0 ? '#0F766E' : '#B91C1C';

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>FinTrack Financial Report</title>
        <style>
          @page {
            size: A4;
            margin: 15mm 12mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #0F172A;
            margin: 0;
            padding: 0;
            background-color: #FFFFFF;
            -webkit-print-color-adjust: exact;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #10B981;
            padding-bottom: 14px;
            margin-bottom: 18px;
          }
          .brand {
            font-size: 24px;
            font-weight: 900;
            color: #0F766E;
            letter-spacing: 0.5px;
          }
          .brand-subtitle {
            font-size: 13px;
            color: #64748B;
            margin-top: 2px;
            font-weight: 700;
          }
          .meta {
            text-align: right;
            font-size: 11px;
            color: #475569;
            line-height: 1.5;
          }
          .meta-item {
            font-weight: 500;
          }
          .meta-value {
            font-weight: 700;
            color: #0F172A;
          }
          .summary-grid {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            margin-bottom: 20px;
          }
          .summary-card {
            flex: 1;
            min-width: 18%;
            padding: 10px 12px;
            background-color: #F8FAFC;
            border: 1px solid #E2E8F0;
            border-radius: 6px;
            box-sizing: border-box;
          }
          .summary-card.income-card {
            background-color: #ECFDF5;
            border-color: #A7F3D0;
          }
          .summary-card.expense-card {
            background-color: #FEF2F2;
            border-color: #FECACA;
          }
          .summary-label {
            font-size: 10px;
            font-weight: 700;
            color: #64748B;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
          }
          .summary-label.income-label {
            color: #047857;
          }
          .summary-label.expense-label {
            color: #B91C1C;
          }
          .summary-value {
            font-size: 16px;
            font-weight: 800;
            color: #0F172A;
          }
          .summary-value.income {
            color: #0F766E;
          }
          .summary-value.expense {
            color: #B91C1C;
          }
          .section-title {
            font-size: 13px;
            font-weight: 800;
            color: #1E293B;
            margin-top: 18px;
            margin-bottom: 10px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            border-left: 3px solid #10B981;
            padding-left: 8px;
          }
          .two-column {
            display: flex;
            gap: 16px;
            margin-bottom: 16px;
          }
          .column {
            flex: 1;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 4px;
          }
          thead {
            display: table-header-group;
          }
          tr {
            page-break-inside: avoid;
          }
          th {
            background-color: #F1F5F9;
            color: #334155;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 8px 10px;
            border-bottom: 2px solid #CBD5E1;
            text-align: left;
          }
          th.amount-col {
            text-align: right;
          }
          .insights-box {
            background-color: #F0FDF4;
            border: 1px solid #BBF7D0;
            border-radius: 8px;
            padding: 12px 16px;
            margin-bottom: 20px;
          }
          .insights-title {
            font-size: 12px;
            font-weight: 800;
            color: #166534;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 8px;
          }
          .insights-list {
            margin: 0;
            padding-left: 18px;
            font-size: 12px;
            color: #14532D;
            line-height: 1.6;
          }
          .insights-list li {
            margin-bottom: 4px;
          }
          .footer {
            margin-top: 24px;
            padding-top: 10px;
            border-top: 1px solid #E2E8F0;
            font-size: 10px;
            color: #94A3B8;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <!-- Header -->
        <div class="header">
          <div>
            <div class="brand">FINTRACK</div>
            <div class="brand-subtitle">Financial Report</div>
          </div>
          <div class="meta">
            <div><span class="meta-item">Report Period:</span> <span class="meta-value">${periodLabel}</span></div>
            <div><span class="meta-item">Generated:</span> <span class="meta-value">${generatedDateStr}</span></div>
            <div><span class="meta-item">Total Transactions:</span> <span class="meta-value">${sortedTransactions.length}</span></div>
            <div><span class="meta-item">Currency:</span> <span class="meta-value">${currency} (${currencySymbol})</span></div>
          </div>
        </div>

        <!-- Financial Summary Grid -->
        <div class="summary-grid">
          <div class="summary-card income-card">
            <div class="summary-label income-label">Total Income</div>
            <div class="summary-value income">+${formatMoneyForReport(totalIncome, currencySymbol)}</div>
          </div>
          <div class="summary-card expense-card">
            <div class="summary-label expense-label">Total Expenses</div>
            <div class="summary-value expense">-${formatMoneyForReport(totalExpenses, currencySymbol)}</div>
          </div>
          <div class="summary-card">
            <div class="summary-label">Net Cash Flow</div>
            <div class="summary-value" style="color: ${netCashFlowColor};">${formatMoneyForReport(netCashFlow, currencySymbol)}</div>
          </div>
          <div class="summary-card">
            <div class="summary-label">Savings Rate</div>
            <div class="summary-value" style="color: #0F766E;">${savingsRate.toFixed(1)}%</div>
          </div>
          <div class="summary-card">
            <div class="summary-label">Daily Average</div>
            <div class="summary-value" style="color: #475569;">${currencySymbol}${avgDailySpending.toFixed(2)}</div>
          </div>
        </div>

        <!-- Spending Insights -->
        ${
          insights.length > 0
            ? `
          <div class="insights-box">
            <div class="insights-title">💡 Spending Insights</div>
            <ul class="insights-list">
              ${insights.map((insight) => `<li>${insight}</li>`).join('')}
            </ul>
          </div>
        `
            : ''
        }

        <!-- Two Column: Expense Breakdown & Income Breakdown -->
        <div class="two-column">
          ${
            sortedExpenseCategories.length > 0
              ? `
            <div class="column">
              <div class="section-title">Expense Breakdown</div>
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th style="text-align: right;">Amount</th>
                    <th style="text-align: right;">% Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${expenseRowsHtml}
                </tbody>
              </table>
            </div>
          `
              : ''
          }

          ${
            sortedIncomeCategories.length > 0
              ? `
            <div class="column">
              <div class="section-title">Income Breakdown</div>
              <table>
                <thead>
                  <tr>
                    <th>Category / Source</th>
                    <th style="text-align: right;">Amount</th>
                    <th style="text-align: right;">% Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${incomeRowsHtml}
                </tbody>
              </table>
            </div>
          `
              : ''
          }
        </div>

        <!-- Account Activity (if accounts exist) -->
        ${
          sortedAccountList.length > 0
            ? `
          <div class="section-title">Account Activity</div>
          <table>
            <thead>
              <tr>
                <th>Account</th>
                <th style="text-align: right;">Income</th>
                <th style="text-align: right;">Expenses</th>
                <th style="text-align: right;">Net Activity</th>
              </tr>
            </thead>
            <tbody>
              ${accountRowsHtml}
            </tbody>
          </table>
        `
            : ''
        }

        <!-- Monthly Activity (if >= 2 months exist) -->
        ${
          showMonthlySection
            ? `
          <div class="section-title">Monthly Activity</div>
          <table>
            <thead>
              <tr>
                <th>Month</th>
                <th style="text-align: right;">Income</th>
                <th style="text-align: right;">Expenses</th>
                <th style="text-align: right;">Net Cash Flow</th>
              </tr>
            </thead>
            <tbody>
              ${monthlyRowsHtml}
            </tbody>
          </table>
        `
            : ''
        }

        <!-- Detailed Transactions Table -->
        <div class="section-title">Detailed Transactions (${sortedTransactions.length})</div>

        <table>
          <thead>
            <tr>
              <th style="width: 18%;">Date</th>
              <th style="width: 30%;">Description</th>
              <th style="width: 18%;">Category</th>
              <th style="width: 14%;">Account</th>
              <th style="width: 10%;">Type</th>
              <th style="width: 10%;" class="amount-col">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>

        <div class="footer">
          Generated automatically by FinTrack Offline Personal Budgeting App • Confidential Financial Record
        </div>
      </body>
    </html>
  `;

  const printResult = await Print.printToFileAsync({ html: htmlContent });

  const isSharingAvailable = await Sharing.isAvailableAsync();
  if (isSharingAvailable) {
    await Sharing.shareAsync(printResult.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Export FinTrack Financial Report PDF',
      UTI: 'com.adobe.pdf',
    });
  } else {
    throw new Error('Sharing is not available on this device.');
  }
}
