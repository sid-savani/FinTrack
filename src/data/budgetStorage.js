import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  formatTransactionAmount,
  getCurrentDateLabel,
  initialBudgetState,
  parseTransactionAmount,
  setGlobalCurrency,
} from './dashboardData';

const STORAGE_KEY = 'fintrack-budget-state-v1';

const getTodayDateString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const normalizeTransaction = (transaction, index) => {
  const fallbackCreatedAt = Date.now() - index;
  const normalizedCategory = String(transaction?.category ?? 'unknown');
  const type = String(transaction?.type ?? (normalizedCategory === 'income' ? 'income' : 'expense'));
  const numericAmount = Number.isFinite(transaction?.amountValue)
    ? transaction.amountValue
    : parseTransactionAmount(transaction?.amount);
  const normalizedAmount = Math.abs(numericAmount);

  const parsedCreatedAt = Number(transaction?.createdAt);
  const createdAtVal = Number.isFinite(parsedCreatedAt) ? parsedCreatedAt : fallbackCreatedAt;

  return {
    id: String(transaction?.id ?? `${fallbackCreatedAt}`),
    title: String(transaction?.title ?? ''),
    category: normalizedCategory,
    type,
    accountId: transaction?.accountId ? String(transaction.accountId) : 'bank',
    photoUri: transaction?.photoUri ? String(transaction.photoUri) : null,
    isBaseIncome: Boolean(transaction?.isBaseIncome),
    isScheduledIncome: Boolean(transaction?.isScheduledIncome),
    paydayDate: transaction?.paydayDate ? String(transaction.paydayDate) : null,
    goalId: transaction?.goalId ? String(transaction.goalId) : null,
    date: String(transaction?.date ?? getCurrentDateLabel()),
    createdAt: createdAtVal,
    amountValue: normalizedAmount,
    amount: String(transaction?.amount ?? formatTransactionAmount(normalizedAmount, normalizedCategory, type)),
  };
};

const normalizeGoal = (goal, index) => {
  const todayStr = getTodayDateString();
  return {
    id: String(goal?.id ?? `goal-${Date.now()}-${index}`),
    name: String(goal?.name ?? ''),
    targetAmount: Number.isFinite(goal?.targetAmount) ? Math.abs(goal.targetAmount) : 0,
    savedAmount: Number.isFinite(goal?.savedAmount) ? Math.abs(goal.savedAmount) : 0,
    targetDate: String(goal?.targetDate ?? todayStr),
    startDate: String(goal?.startDate ?? todayStr),
    notes: String(goal?.notes ?? ''),
    priority: ['High', 'Medium', 'Low'].includes(goal?.priority) ? goal.priority : 'Medium',
    completed: Boolean(goal?.completed),
    unlocked: Boolean(goal?.unlocked),
    purchased: Boolean(goal?.purchased),
    type: ['savings', 'spend'].includes(goal?.type) ? goal.type : 'spend',
  };
};

const normalizeRecurringExpense = (item, index) => {
  return {
    id: String(item?.id ?? `recurring-${Date.now()}-${index}`),
    name: String(item?.name ?? ''),
    amountValue: Number.isFinite(item?.amountValue) ? Math.abs(item.amountValue) : 0,
    frequency: ['Monthly', 'Weekly', 'Bi-Weekly', 'Daily'].includes(item?.frequency) ? item.frequency : 'Monthly',
    dueDay: Number.isFinite(item?.dueDay) ? item.dueDay : 1,
    category: String(item?.category ?? 'bills'),
    lastPaidCycleStart: item?.lastPaidCycleStart ? Number(item.lastPaidCycleStart) : null,
    lastTransactionId: item?.lastTransactionId ? String(item.lastTransactionId) : null,
  };
};

const normalizeBudgetState = (storedState) => {
  const storedTransactions = Array.isArray(storedState?.transactions) ? storedState.transactions : null;
  const incomeSchedule = storedState?.incomeSchedule ?? initialBudgetState.incomeSchedule;
  const lastProcessedPayday = storedState?.lastProcessedPayday ?? getTodayDateString();
  const lastProcessedAutopayDate = storedState?.lastProcessedAutopayDate ?? getTodayDateString();
  const currency = storedState?.currency ?? initialBudgetState.currency;

  let categories = storedState?.categories;
  if (!Array.isArray(categories)) {
    const oldBudgets = storedState?.categoryBudgets ?? {};
    categories = [
      { id: 'rent', title: 'Rent', color: '#3B82F6', budget: Number.isFinite(oldBudgets.rent) ? oldBudgets.rent : 600 },
      { id: 'bills', title: 'Bills', color: '#EF7185', budget: Number.isFinite(oldBudgets.bills) ? oldBudgets.bills : 400 },
      { id: 'groceries', title: 'Groceries', color: '#FBBF24', budget: Number.isFinite(oldBudgets.groceries) ? oldBudgets.groceries : 300 },
      { id: 'transport', title: 'Transport', color: '#10B981', budget: Number.isFinite(oldBudgets.transport) ? oldBudgets.transport : 150 },
    ];
  }

  let accounts = storedState?.accounts;
  if (!Array.isArray(accounts)) {
    accounts = [
      { id: 'bank', title: 'Bank', color: '#3B82F6', icon: 'bank' },
      { id: 'cash', title: 'Cash', color: '#10B981', icon: 'cash' },
      { id: 'ewallet', title: 'E-Wallet', color: '#8B5CF6', icon: 'wallet' },
    ];
  }

  const hasStoredTransactions = storedTransactions !== null;

  const normalizedTransactions = hasStoredTransactions
    ? storedTransactions.map((t, idx) => normalizeTransaction(t, idx))
    : initialBudgetState.transactions;

  const expensesByCategory = hasStoredTransactions
    ? normalizedTransactions.reduce((acc, t) => {
        const isIncome = t.type === 'income' || t.category === 'income';
        if (!isIncome) {
          acc[t.category] = (acc[t.category] ?? 0) + t.amountValue;
        }
        return acc;
      }, {})
    : initialBudgetState.expensesByCategory;

  const storedGoals = Array.isArray(storedState?.goals) ? storedState.goals : [];
  const normalizedGoals = storedGoals.map((g, idx) => {
    const goal = normalizeGoal(g, idx);
    const hasUnlockTx = normalizedTransactions.some(t => t.goalId === goal.id && t.type === 'income');
    const hasPurchaseTx = normalizedTransactions.some(t => t.goalId === goal.id && t.type === 'expense' && t.category !== 'savings');
    return {
      ...goal,
      unlocked: goal.unlocked && hasUnlockTx,
      purchased: goal.purchased && hasPurchaseTx,
    };
  });

  const storedRecurringExpenses = Array.isArray(storedState?.recurringExpenses) ? storedState.recurringExpenses : [];
  const normalizedRecurringExpenses = storedRecurringExpenses.map((re, idx) => normalizeRecurringExpense(re, idx));

  return {
    ...initialBudgetState,
    monthlyIncome: Number.isFinite(storedState?.monthlyIncome)
      ? storedState.monthlyIncome
      : initialBudgetState.monthlyIncome,
    allowTimeTravel: storedState?.allowTimeTravel !== undefined ? Boolean(storedState.allowTimeTravel) : false,
    incomeSchedule,
    lastProcessedPayday,
    lastProcessedAutopayDate,
    categories,
    accounts,
    expensesByCategory,
    transactions: normalizedTransactions,
    goals: normalizedGoals,
    recurringExpenses: normalizedRecurringExpenses,
    currency,
    weekStartDay: storedState?.weekStartDay ?? initialBudgetState.weekStartDay,
    notificationsEnabled: storedState?.notificationsEnabled !== undefined ? Boolean(storedState.notificationsEnabled) : initialBudgetState.notificationsEnabled,
    defaultAccount: storedState?.defaultAccount ?? initialBudgetState.defaultAccount,
  };
};

export const loadBudgetState = async () => {
  console.log('[FinTrack] loadBudgetState:start');
  const storedValue = await AsyncStorage.getItem(STORAGE_KEY);

  console.log('[FinTrack] loadBudgetState:raw', storedValue);

  if (!storedValue) {
    console.log('[FinTrack] loadBudgetState:fallback-default');
    setGlobalCurrency(initialBudgetState.currency);
    return initialBudgetState;
  }

  try {
    const parsedValue = JSON.parse(storedValue);
    console.log('[FinTrack] loadBudgetState:parsed', parsedValue);
    const normalized = normalizeBudgetState(parsedValue);
    setGlobalCurrency(normalized.currency);
    return normalized;
  } catch {
    console.log('[FinTrack] loadBudgetState:parse-error-fallback-default');
    setGlobalCurrency(initialBudgetState.currency);
    return initialBudgetState;
  }
};

export const saveBudgetState = async (budgetState) => {
  console.log('[FinTrack] saveBudgetState:start', {
    monthlyIncome: budgetState.monthlyIncome,
    totalTransactions: budgetState.transactions.length,
    categories: budgetState.expensesByCategory,
    lastProcessedPayday: budgetState.lastProcessedPayday,
  });
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(budgetState));
  console.log('[FinTrack] saveBudgetState:done');
};