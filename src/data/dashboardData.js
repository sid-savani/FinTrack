export const initialBudgetState = {
  monthlyIncome: 1500,
  allowTimeTravel: false,
  currency: 'USD',
  weekStartDay: 'Monday',
  notificationsEnabled: true,
  defaultAccount: 'bank',
  lastProcessedPayday: '', // YYYY-MM-DD
  lastProcessedAutopayDate: '', // YYYY-MM-DD
  incomeSchedule: {
    frequency: 'Monthly', // 'Monthly', 'Bi-Weekly', 'Weekly', 'Daily', 'Custom'
    incomeDay: 1, // 1-31
    dayOfWeek: 'Monday', // 'Monday' - 'Sunday'
    nextPayday: '', // YYYY-MM-DD
  },
  categories: [
    { id: 'rent', title: 'Rent', color: '#3B82F6', budget: 600 },
    { id: 'bills', title: 'Bills', color: '#EF7185', budget: 400 },
    { id: 'groceries', title: 'Groceries', color: '#FBBF24', budget: 300 },
    { id: 'transport', title: 'Transport', color: '#10B981', budget: 150 },
  ],
  accounts: [
    { id: 'bank', title: 'Bank', color: '#3B82F6', icon: 'bank' },
    { id: 'cash', title: 'Cash', color: '#10B981', icon: 'cash' },
    { id: 'ewallet', title: 'E-Wallet', color: '#8B5CF6', icon: 'wallet' },
  ],
  expensesByCategory: {
    rent: 500,
    bills: 375,
    groceries: 250,
    transport: 125,
  },
  transactions: [
    {
      id: '1',
      title: 'Groceries',
      category: 'groceries',
      type: 'expense',
      accountId: 'bank',
      date: 'May 24, 9:30 AM',
      createdAt: new Date(2026, 4, 24, 9, 30).getTime(),
      amountValue: 45.6,
      amount: '-$45.60',
    },
    {
      id: '2',
      title: 'Electricity Bill',
      category: 'bills',
      type: 'expense',
      accountId: 'bank',
      date: 'May 23, 6:15 PM',
      createdAt: new Date(2026, 4, 23, 18, 15).getTime(),
      amountValue: 75,
      amount: '-$75.00',
    },
    {
      id: '3',
      title: 'Rent',
      category: 'rent',
      type: 'expense',
      accountId: 'bank',
      date: 'May 01, 10:00 AM',
      createdAt: new Date(2026, 4, 1, 10, 0).getTime(),
      amountValue: 500,
      amount: '-$500.00',
    },
    {
      id: '4',
      title: 'Monthly Income',
      category: 'income',
      type: 'income',
      accountId: 'bank',
      isBaseIncome: true,
      date: 'May 01, 8:00 AM',
      createdAt: new Date(2026, 4, 1, 8, 0).getTime(),
      amountValue: 1500,
      amount: '+$1,500.00',
    },
  ],
  goals: [],
  recurringExpenses: [],
};

let currentCurrencyCode = 'USD';

export const setGlobalCurrency = (currencyCode) => {
  currentCurrencyCode = currencyCode || 'USD';
};

export const getGlobalCurrency = () => {
  return currentCurrencyCode;
};

export const getCurrencySymbol = () => {
  return currentCurrencyCode === 'INR' ? '₹' : '$';
};

const formatCurrency = (amount) => {
  const numericVal = Number(amount) || 0;
  const rounded = Math.round(numericVal);
  const locale = currentCurrencyCode === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currentCurrencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rounded);
};

export const formatMoney = formatCurrency;

export const formatDailyRate = (amount) => {
  const numericVal = Number(amount) || 0;
  const locale = currentCurrencyCode === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currentCurrencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericVal);
};

export const parseTransactionAmount = (amount) => {
  if (typeof amount === 'number' && Number.isFinite(amount)) {
    return amount;
  }

  if (typeof amount !== 'string') {
    return 0;
  }

  const cleanedAmount = amount.replace(/[^0-9.-]/g, '');
  const parsedAmount = Number(cleanedAmount);

  if (!Number.isFinite(parsedAmount)) {
    return 0;
  }

  return amount.trim().startsWith('-') ? -Math.abs(parsedAmount) : Math.abs(parsedAmount);
};

export const formatTransactionAmount = (amount, category, type) => {
  const numericAmount = Math.abs(Number(amount) || 0);
  const isIncome = type === 'income' || category === 'income';
  const sign = isIncome ? '+' : '-';

  return `${sign}${formatCurrency(numericAmount)}`;
};

export const getCurrentDateLabel = (date = new Date()) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

export const parseLocalDate = (dateVal) => {
  if (dateVal instanceof Date) {
    const d = new Date(dateVal);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (typeof dateVal === 'string') {
    const parts = dateVal.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
        return new Date(year, month, day, 0, 0, 0, 0);
      }
    }
  }
  const d = new Date(dateVal);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const getLocalDateString = (date) => {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return '';
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Returns the start-of-period date for a category based on its budget frequency.
 * 'Monthly'   → 1st of current calendar month
 * 'Weekly'    → Most recent Monday (start of ISO week)
 * 'Bi-Weekly' → 14 days ago from today
 * 'Yearly'    → January 1st of current year
 */
export const getCategoryPeriodStart = (frequency) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (frequency === 'Weekly') {
    const dayOfWeek = today.getDay(); // 0 = Sunday
    const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const monday = new Date(today);
    monday.setDate(today.getDate() - daysSinceMonday);
    return monday;
  }

  if (frequency === 'Bi-Weekly') {
    const twoWeeksAgo = new Date(today);
    twoWeeksAgo.setDate(today.getDate() - 13); // 14 days including today
    return twoWeeksAgo;
  }

  if (frequency === 'Yearly') {
    return new Date(today.getFullYear(), 0, 1, 0, 0, 0, 0);
  }

  // Default: 'Monthly' — 1st of current calendar month
  return new Date(today.getFullYear(), today.getMonth(), 1, 0, 0, 0, 0);
};

/**
 * Calculates remaining days until reset and returns formatted text.
 * E.g., "Resets in 8 days", "Resets in 1 day", "Resets today"
 */
export const getCategoryResetText = (frequency, fromDate = new Date()) => {
  const today = new Date(fromDate);
  today.setHours(0, 0, 0, 0);

  const freq = frequency || 'Monthly';
  let daysRemaining = 0;

  if (freq === 'Weekly') {
    const dayOfWeek = today.getDay(); // 0 = Sun, 1 = Mon ...
    const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    daysRemaining = 7 - daysSinceMonday;
  } else if (freq === 'Bi-Weekly') {
    const periodStart = getCategoryPeriodStart('Bi-Weekly');
    const msInDay = 24 * 60 * 60 * 1000;
    const daysElapsed = Math.max(0, Math.floor((today.getTime() - periodStart.getTime()) / msInDay));
    const cycleDays = 14;
    daysRemaining = Math.max(0, cycleDays - (daysElapsed % cycleDays));
  } else if (freq === 'Yearly') {
    const nextYear = new Date(today.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
    const msInDay = 24 * 60 * 60 * 1000;
    daysRemaining = Math.max(0, Math.ceil((nextYear.getTime() - today.getTime()) / msInDay));
  } else {
    // Default: 'Monthly'
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1, 0, 0, 0, 0);
    const msInDay = 24 * 60 * 60 * 1000;
    daysRemaining = Math.max(0, Math.ceil((nextMonth.getTime() - today.getTime()) / msInDay));
  }

  if (daysRemaining === 0) {
    return 'Resets today';
  }
  if (daysRemaining === 1) {
    return 'Resets in 1 day';
  }
  return `Resets in ${daysRemaining} days`;
};

export const getNextPaydayDate = (schedule, fromDate) => {
  const { frequency = 'Monthly', incomeDay = 1, dayOfWeek = 'Monday', nextPayday = '' } = schedule || {};
  
  const base = parseLocalDate(fromDate);
  
  if (frequency === 'Daily') {
    const next = new Date(base);
    next.setDate(base.getDate() + 1);
    return next;
  }
  
  if (frequency === 'Weekly') {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const targetDayIndex = days.indexOf(dayOfWeek);
    const currentDayIndex = base.getDay();
    
    let diff = targetDayIndex - currentDayIndex;
    if (diff <= 0) {
      diff += 7; // strictly in the future
    }
    
    const next = new Date(base);
    next.setDate(base.getDate() + diff);
    return next;
  }
  
  if (frequency === 'Bi-Weekly') {
    let anchor = parseLocalDate(nextPayday);
    if (isNaN(anchor.getTime())) {
      anchor = new Date(base);
    }
    
    const msPerDay = 24 * 60 * 60 * 1000;
    if (anchor.getTime() > base.getTime()) {
      return anchor;
    }
    
    const diffMs = base.getTime() - anchor.getTime();
    const periods = Math.floor(diffMs / (14 * msPerDay)) + 1;
    return new Date(anchor.getTime() + periods * 14 * msPerDay);
  }
  
  if (frequency === 'Monthly') {
    let year = base.getFullYear();
    let month = base.getMonth();
    
    let candidate = new Date(year, month, incomeDay);
    const maxDaysThisMonth = new Date(year, month + 1, 0).getDate();
    if (incomeDay > maxDaysThisMonth) {
      candidate = new Date(year, month, maxDaysThisMonth);
    }
    candidate.setHours(0, 0, 0, 0);
    
    if (candidate.getTime() > base.getTime()) {
      return candidate;
    }
    
    let nextMonth = month + 1;
    let nextYear = year;
    if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    
    let candidateNext = new Date(nextYear, nextMonth, incomeDay);
    const maxDaysNextMonth = new Date(nextYear, nextMonth + 1, 0).getDate();
    if (incomeDay > maxDaysNextMonth) {
      candidateNext = new Date(nextYear, nextMonth, maxDaysNextMonth);
    }
    candidateNext.setHours(0, 0, 0, 0);
    return candidateNext;
  }
  
  if (frequency === 'Custom') {
    let payday = parseLocalDate(nextPayday);
    if (isNaN(payday.getTime()) || payday.getTime() <= base.getTime()) {
      const next = new Date(base);
      next.setDate(base.getDate() + 1);
      return next;
    }
    return payday;
  }
  
  const next = new Date(base);
  next.setDate(base.getDate() + 1);
  return next;
};

/**
 * Returns the start timestamp (0:00:00.000 local time) of the current pay cycle.
 */
export const getCurrentCycleStart = (incomeSchedule, today = new Date()) => {
  const todayObj = parseLocalDate(today);
  const frequency = incomeSchedule?.frequency || 'Monthly';
  let cycleDays = 30;
  if (frequency === 'Daily') {
    cycleDays = 1;
  } else if (frequency === 'Weekly') {
    cycleDays = 7;
  } else if (frequency === 'Bi-Weekly') {
    cycleDays = 14;
  } else if (frequency === 'Monthly') {
    cycleDays = 30;
  }

  const nextPayday = getNextPaydayDate(incomeSchedule, todayObj);
  const cycleStart = new Date(nextPayday);
  if (isNaN(cycleStart.getTime())) {
    cycleStart.setTime(todayObj.getTime() - cycleDays * 24 * 60 * 60 * 1000);
  } else {
    if (frequency === 'Monthly') {
      cycleStart.setMonth(nextPayday.getMonth() - 1);
    } else if (frequency === 'Yearly') {
      cycleStart.setFullYear(nextPayday.getFullYear() - 1);
    } else {
      cycleStart.setDate(nextPayday.getDate() - cycleDays);
    }
    
    if (isNaN(cycleStart.getTime())) {
      cycleStart.setTime(todayObj.getTime() - cycleDays * 24 * 60 * 60 * 1000);
    }
  }
  cycleStart.setHours(0, 0, 0, 0);
  
  return Math.min(todayObj.getTime(), cycleStart.getTime());
};

export const getScheduledPaydaysBetween = (schedule, startDateStr, endDateStr) => {
  const paydays = [];
  if (!startDateStr || !endDateStr) {
    return paydays;
  }

  let current = parseLocalDate(startDateStr);
  const end = parseLocalDate(endDateStr);
  
  if (current.getTime() >= end.getTime()) {
    return paydays;
  }
  
  let iterations = 0;
  const maxIterations = 500;
  
  while (current.getTime() < end.getTime() && iterations < maxIterations) {
    iterations++;
    let nextPayday = getNextPaydayDate(schedule, current);
    if (nextPayday.getTime() <= current.getTime()) {
      break;
    }
    if (nextPayday.getTime() <= end.getTime()) {
      paydays.push(getLocalDateString(nextPayday));
      current = nextPayday;
    } else {
      break;
    }
  }
  
  return paydays;
};

export const calculateDaysUntilNextIncome = (incomeSchedule) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const targetPayday = getNextPaydayDate(incomeSchedule, today);
  
  const msPerDay = 24 * 60 * 60 * 1000;
  const diffMs = targetPayday.getTime() - today.getTime();
  const days = Math.round(diffMs / msPerDay);
  return Math.max(0, days);
};

export const getVisibleSavedAmount = (goal, transactions, now = Date.now()) => {
  if (!goal || !goal.id) return 0;
  const futureSavingsTx = (transactions || []).filter(t => 
    t.category === 'savings' && 
    t.goalId === goal.id && 
    t.createdAt > now
  );
  
  const futureAdditions = futureSavingsTx
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amountValue, 0);
    
  const futureWithdrawals = futureSavingsTx
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amountValue, 0);
    
  const netFuture = futureAdditions - futureWithdrawals;
  return Math.max(0, (goal.savedAmount || 0) - netFuture);
};

export const buildDashboardData = (budgetState) => {
  const categoriesList = Array.isArray(budgetState.categories) ? budgetState.categories : [];
  
  const todayStr = getLocalDateString(new Date());
  const now = Date.now();
  
  const activeTransactions = budgetState.transactions.filter(t => {
    if (budgetState.allowTimeTravel && t.createdAt > now) {
      return false;
    }
    if (t.isScheduledIncome && t.paydayDate && t.paydayDate > todayStr) {
      return false;
    }
    return true;
  });

  const processedGoals = (budgetState.goals || []).map(g => {
    const hasUnlockTx = activeTransactions.some(t => t.goalId === g.id && t.type === 'income');
    const hasPurchaseTx = activeTransactions.some(t => t.goalId === g.id && t.type === 'expense' && t.category !== 'savings');
    const unlocked = g.unlocked && hasUnlockTx;
    const purchased = g.purchased && hasPurchaseTx;

    if (budgetState.allowTimeTravel) {
      const visibleSaved = getVisibleSavedAmount(g, budgetState.transactions, now);
      return {
        ...g,
        savedAmount: visibleSaved,
        completed: unlocked || purchased || visibleSaved >= g.targetAmount,
        unlocked,
        purchased,
      };
    }
    return {
      ...g,
      completed: unlocked || purchased || g.completed,
      unlocked,
      purchased,
    };
  });

  const totalExpenses = activeTransactions
    .filter(t => t.type !== 'income' && t.category !== 'income')
    .reduce((sum, t) => sum + t.amountValue, 0);

  const isEarnedIncomeTransaction = (t) => {
    const isIncome = t.type === 'income' || t.category === 'income';
    if (!isIncome) return false;
    if (t.category === 'savings' || t.goalId || t.isTransfer || t.isGoalUnlock) return false;
    return true;
  };

  const totalAdditionalIncome = activeTransactions
    .filter(t => isEarnedIncomeTransaction(t) && !t.isBaseIncome)
    .reduce((sum, t) => sum + t.amountValue, 0);

  const totalStartingBalance = (budgetState.accounts || []).reduce(
    (sum, acc) => sum + (Number(acc.startingBalance) || 0),
    0
  );
  const totalIncome = budgetState.monthlyIncome + totalAdditionalIncome;
  let remainingBalance = totalStartingBalance + totalIncome - totalExpenses;

  // Calculate current cycle statistics
  const currentCycleStart = getCurrentCycleStart(budgetState.incomeSchedule);
  const currentCycleTransactions = activeTransactions.filter(t => t.createdAt >= currentCycleStart);

  const currentCycleExpensesSum = currentCycleTransactions
    .filter(t => t.type !== 'income' && t.category !== 'income')
    .reduce((sum, t) => sum + t.amountValue, 0);

  const currentCycleAdditionalIncomeSum = currentCycleTransactions
    .filter(t => isEarnedIncomeTransaction(t) && !t.isBaseIncome && !t.isScheduledIncome)
    .reduce((sum, t) => sum + t.amountValue, 0);

  const currentCycleIncome = budgetState.monthlyIncome + currentCycleAdditionalIncomeSum;
  const currentCycleRemaining = currentCycleIncome - currentCycleExpensesSum;
  
  const daysUntilNextIncome = calculateDaysUntilNextIncome(budgetState.incomeSchedule);

  // Compute expenses by category, filtered to each category's budget period
  const expenseTransactions = activeTransactions.filter(
    t => t.type !== 'income' && t.category !== 'income'
  );

  // Build a map of category id → period start timestamp for fast lookups
  const categoryPeriodStartMap = {};
  categoriesList.forEach((cat) => {
    const freq = cat.frequency || 'Monthly';
    const periodStart = getCategoryPeriodStart(freq);
    categoryPeriodStartMap[cat.id] = periodStart.getTime();
  });

  // Sum spending per category, only counting transactions within the category's current period
  const expensesByCategory = {};
  expenseTransactions.forEach((t) => {
    const periodStartMs = categoryPeriodStartMap[t.category];
    // If this category has a defined period, filter by it; otherwise count all
    if (periodStartMs !== undefined) {
      if (t.createdAt >= periodStartMs) {
        expensesByCategory[t.category] = (expensesByCategory[t.category] ?? 0) + t.amountValue;
      }
    } else {
      // Uncategorized or deleted-category transactions — count all (no period)
      expensesByCategory[t.category] = (expensesByCategory[t.category] ?? 0) + t.amountValue;
    }
  });

  console.log('[FinTrack Debug] buildDashboardData', {
    today: new Date().toString(),
    categoryPeriodStartMap,
    expensesByCategory,
    transactionCount: expenseTransactions.length,
    transactions: expenseTransactions.map(t => ({
      title: t.title,
      category: t.category,
      createdAt: t.createdAt,
      createdAtDate: new Date(t.createdAt).toString(),
      amount: t.amountValue
    }))
  });

  const categorySummaries = categoriesList.map((category) => {
    const spent = expensesByCategory[category.id] ?? 0;
    const limit = category.budget ?? 0;
    const remaining = limit > 0 ? limit - spent : 0;
    const percentVal = limit > 0 ? Math.round((spent / limit) * 100) : 0;

    return {
      id: category.id,
      title: category.title,
      color: category.color,
      spent,
      formattedSpent: formatCurrency(spent),
      limit,
      formattedLimit: formatCurrency(limit),
      remaining,
      formattedRemaining: formatCurrency(remaining),
      percentVal,
      percent: `${percentVal}%`,
      amount: formatCurrency(spent),
    };
  });

  const periodFilteredTotalSpent = categorySummaries.reduce((sum, cat) => sum + cat.spent, 0);

  // Calculate committed expenses (budgets max limits + current cycle uncategorized expenses)
  const totalCommitted = categorySummaries.reduce((sum, cat) => {
    return sum + Math.max(cat.spent || 0, cat.limit || 0);
  }, 0);

  const definedCategoryIds = categoriesList.map((c) => c.id);
  const uncategorizedSpent = currentCycleTransactions
    .filter((t) => {
      const isIncome = t.type === 'income' || t.category === 'income';
      return !isIncome && !definedCategoryIds.includes(t.category);
    })
    .reduce((sum, t) => sum + t.amountValue, 0);

  const committedExpenses = totalCommitted + uncategorizedSpent;

  // Calculate recommended savings cycle for goals using processed goals and active transactions
  const activeGoals = processedGoals.filter((g) => !g.completed);
  let totalGoalSavingsCycle = 0;
  activeGoals.forEach((g) => {
    const req = calculateGoalSavingsRequired(g, budgetState.incomeSchedule, activeTransactions);
    totalGoalSavingsCycle += req.cycleSavingsRemaining;
  });

  const discretionarySafeSpend = currentCycleIncome - committedExpenses - totalGoalSavingsCycle;

  // Compute dynamic account balances
  const goalVaultAccount = {
    id: 'goal_vault',
    title: 'Savings Vault',
    color: '#D97706', // Premium gold color
    icon: 'safe-square',
    isVirtual: true,
  };

  const accountsList = [
    ...(Array.isArray(budgetState.accounts) ? budgetState.accounts : [
      { id: 'bank', title: 'Bank', color: '#3B82F6', icon: 'bank' },
      { id: 'cash', title: 'Cash', color: '#10B981', icon: 'cash' },
      { id: 'ewallet', title: 'E-Wallet', color: '#8B5CF6', icon: 'wallet' },
    ]),
    goalVaultAccount,
  ];

  const accountBalances = {};
  accountsList.forEach((acc) => {
    accountBalances[acc.id] = Number(acc.startingBalance) || 0;
  });

  let processedBaseIncome = false;
  activeTransactions.forEach((t) => {
    const accId = t.accountId || 'bank';
    const isIncome = t.type === 'income' || t.category === 'income';
    const amountVal = t.amountValue || 0;

    if (t.isBaseIncome) {
      processedBaseIncome = true;
    }

    if (t.category === 'savings' && t.goalId) {
      // Savings deposit or withdrawal is a transfer to/from the Savings Vault
      if (t.type === 'expense') {
        accountBalances[accId] = (accountBalances[accId] ?? 0) - amountVal;
        accountBalances['goal_vault'] = (accountBalances['goal_vault'] ?? 0) + amountVal;
      } else {
        accountBalances[accId] = (accountBalances[accId] ?? 0) + amountVal;
        accountBalances['goal_vault'] = (accountBalances['goal_vault'] ?? 0) - amountVal;
      }
    } else {
      if (isIncome) {
        accountBalances[accId] = (accountBalances[accId] ?? 0) + amountVal;
      } else {
        accountBalances[accId] = (accountBalances[accId] ?? 0) - amountVal;
      }
    }
  });

  if (!processedBaseIncome && budgetState.monthlyIncome > 0) {
    accountBalances['bank'] = (accountBalances['bank'] ?? 0) + budgetState.monthlyIncome;
  }

  // Set total remaining balance to the exact sum of all account balances (Net Worth)
  remainingBalance = accountsList.reduce((sum, acc) => sum + (accountBalances[acc.id] || 0), 0);

  const budgetSummary = {
    income: currentCycleIncome,
    totalExpenses: currentCycleExpensesSum,
    remainingBalance,
    formattedIncome: formatCurrency(currentCycleIncome),
    formattedTotalExpenses: formatCurrency(currentCycleExpensesSum),
    formattedRemainingBalance: formatCurrency(remainingBalance),
    daysUntilNextIncome,
    additionalIncome: currentCycleAdditionalIncomeSum,
    expenseCount: activeTransactions.filter(t => t.type !== 'income' && t.category !== 'income').length,
    discretionarySafeSpend,
    periodFilteredTotalSpent,
    formattedPeriodTotalSpent: formatCurrency(periodFilteredTotalSpent),
    committedExpenses,
    totalGoalSavingsCycle,
    currentCycleRemaining,
    accountBalances,
    accounts: accountsList,
  };

  return {
    budgetSummary,
    categorySummaries,
    recentTransactions: activeTransactions,
    processedGoals,
  };
};

export const calculateGoalSavingsRequired = (goal, incomeSchedule, transactions = [], today = new Date()) => {
  if (!goal || !goal.id) {
    return {
      remaining: 0,
      daysRemaining: 1,
      recommendedDailySaving: 0,
      recommendedCycleSaving: 0,
      savedThisCycle: 0,
      cycleSavingsRemaining: 0,
    };
  }

  const target = Number(goal.targetAmount || 0);
  const saved = Number(goal.savedAmount || 0);
  const remaining = Math.max(0, target - saved);

  const todayObj = new Date(today);
  todayObj.setHours(0, 0, 0, 0);

  const targetDateObj = parseLocalDate(goal.targetDate || getLocalDateString(todayObj));
  
  const msPerDay = 24 * 60 * 60 * 1000;
  const diffMs = targetDateObj.getTime() - todayObj.getTime();
  const daysRemaining = Math.max(1, Math.ceil(diffMs / msPerDay));

  const frequency = incomeSchedule?.frequency || 'Monthly';
  let cycleDays = 30;
  if (frequency === 'Daily') {
    cycleDays = 1;
  } else if (frequency === 'Weekly') {
    cycleDays = 7;
  } else if (frequency === 'Bi-Weekly') {
    cycleDays = 14;
  } else if (frequency === 'Monthly') {
    cycleDays = 30;
  }

  // Calculate start of current cycle (previous payday date)
  const cycleStartMs = getCurrentCycleStart(incomeSchedule, todayObj);

  const activeTx = Array.isArray(transactions) ? transactions : [];

  // Find savings transactions logged this cycle for this goal
  const savingsThisCycle = activeTx
    .filter(t => t && t.category === 'savings' && t.goalId === goal.id && t.createdAt && t.createdAt >= cycleStartMs && t.type === 'expense')
    .reduce((sum, t) => sum + (t.amountValue || 0), 0);

  const withdrawalsThisCycle = activeTx
    .filter(t => t && t.category === 'savings' && t.goalId === goal.id && t.createdAt && t.createdAt >= cycleStartMs && t.type === 'income')
    .reduce((sum, t) => sum + (t.amountValue || 0), 0);

  const savedThisCycle = Math.max(0, savingsThisCycle - withdrawalsThisCycle);

  const remainingAtStart = Math.max(0, target - (saved - savedThisCycle));
  
  // Calculate days remaining from cycle start date to target date to keep cycle calculations stable
  const targetDateMs = targetDateObj.getTime();
  const diffStartMs = targetDateMs - cycleStartMs;
  const daysRemainingAtStart = Math.max(1, Math.ceil(diffStartMs / msPerDay));

  const recommendedDailySavingAtStart = remainingAtStart / daysRemainingAtStart;
  const recommendedCycleSavingAtStart = Math.min(remainingAtStart, recommendedDailySavingAtStart * cycleDays);
  const cycleSavingsRemaining = Math.max(0, recommendedCycleSavingAtStart - savedThisCycle);

  const recommendedDailySaving = remaining / daysRemaining;
  const recommendedCycleSaving = Math.min(remaining, recommendedDailySaving * cycleDays);

  return {
    remaining,
    daysRemaining,
    recommendedDailySaving,
    recommendedCycleSaving,
    savedThisCycle,
    cycleSavingsRemaining,
  };
};

export const calculateGoalStatus = (goal) => {
  const target = Number(goal?.targetAmount || 0);
  const saved = Number(goal?.savedAmount || 0);

  if (goal?.completed || Math.round(saved) >= target) {
    return { label: 'Goal Completed', color: '#10B981' };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const start = parseLocalDate(goal?.startDate || getLocalDateString(today));
  const targetDateObj = parseLocalDate(goal?.targetDate || getLocalDateString(today));

  if (today.getTime() >= targetDateObj.getTime()) {
    return { label: 'Behind Schedule', color: '#EF7185' };
  }

  const totalDuration = targetDateObj.getTime() - start.getTime();
  const elapsedDuration = today.getTime() - start.getTime();

  if (totalDuration <= 0 || elapsedDuration <= 0) {
    return { label: 'On Track', color: '#10B981' };
  }

  const expectedSaved = (elapsedDuration / totalDuration) * target;
  if (expectedSaved <= 0) {
    return { label: 'On Track', color: '#10B981' };
  }

  const ratio = saved / expectedSaved;

  if (ratio >= 1.1) {
    return { label: 'Ahead of Schedule', color: '#3B82F6' };
  } else if (ratio >= 0.9) {
    return { label: 'On Track', color: '#10B981' };
  } else if (ratio >= 0.7) {
    return { label: 'Slightly Behind', color: '#FBBF24' };
  } else {
    return { label: 'Behind Schedule', color: '#EF7185' };
  }
};

export const getNextDueDate = (expense, fromDate) => {
  const base = parseLocalDate(fromDate);
  const dueDay = expense.dueDay || 1;
  const frequency = expense.frequency || 'Monthly';

  if (frequency === 'Daily') {
    const next = new Date(base);
    next.setDate(base.getDate() + 1);
    return next;
  }

  if (frequency === 'Weekly') {
    const targetDayIndex = dueDay === 7 ? 0 : dueDay;
    const currentDayIndex = base.getDay();
    let diff = targetDayIndex - currentDayIndex;
    if (diff <= 0) {
      diff += 7;
    }
    const next = new Date(base);
    next.setDate(base.getDate() + diff);
    return next;
  }

  if (frequency === 'Bi-Weekly') {
    let anchor = parseLocalDate(expense.startDate || getLocalDateString(base));
    const msPerDay = 24 * 60 * 60 * 1000;
    if (anchor.getTime() > base.getTime()) {
      return anchor;
    }
    const diffMs = base.getTime() - anchor.getTime();
    const periods = Math.floor(diffMs / (14 * msPerDay)) + 1;
    const next = new Date(anchor);
    next.setDate(anchor.getDate() + periods * 14);
    return next;
  }

  if (frequency === 'Monthly') {
    let year = base.getFullYear();
    let month = base.getMonth();

    const maxDaysThisMonth = new Date(year, month + 1, 0).getDate();
    let candidate = new Date(year, month, Math.min(dueDay, maxDaysThisMonth), 0, 0, 0, 0);

    if (candidate.getTime() > base.getTime()) {
      return candidate;
    }

    let nextMonth = month + 1;
    let nextYear = year;
    if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    const maxDaysNextMonth = new Date(nextYear, nextMonth + 1, 0).getDate();
    let candidateNext = new Date(nextYear, nextMonth, Math.min(dueDay, maxDaysNextMonth), 0, 0, 0, 0);
    return candidateNext;
  }

  const next = new Date(base);
  next.setDate(base.getDate() + 1);
  return next;
};

export const getScheduledDueDatesBetween = (expense, startDateStr, endDateStr) => {
  const dates = [];
  if (!startDateStr || !endDateStr) {
    return dates;
  }

  let current = parseLocalDate(startDateStr);
  const end = parseLocalDate(endDateStr);

  if (current.getTime() >= end.getTime()) {
    return dates;
  }

  let iterations = 0;
  const maxIterations = 500;

  while (current.getTime() < end.getTime() && iterations < maxIterations) {
    iterations++;
    let nextDue = getNextDueDate(expense, current);
    if (nextDue.getTime() <= current.getTime()) {
      break;
    }
    if (nextDue.getTime() <= end.getTime()) {
      dates.push(getLocalDateString(nextDue));
      current = nextDue;
    } else {
      break;
    }
  }

  return dates;
};

export const getDueDateStatus = (expense, currentCycleStart, today = new Date()) => {
  const todayObj = parseLocalDate(today);
  const isPaid = expense.lastPaidCycleStart && expense.lastPaidCycleStart >= currentCycleStart;

  const nextDue = getNextDueDate(expense, todayObj);
  const msPerDay = 24 * 60 * 60 * 1000;

  if (isPaid) {
    const parsedNextDue = parseLocalDate(nextDue);
    const diff = parsedNextDue.getTime() - todayObj.getTime();
    const days = Math.max(1, Math.ceil(diff / msPerDay));
    return {
      status: 'paid',
      label: 'Paid',
      subLabel: `Next due in ${days} day${days === 1 ? '' : 's'}`,
      nextDueDate: getLocalDateString(parsedNextDue),
      days,
    };
  }

  const cycleStartDate = parseLocalDate(currentCycleStart);
  cycleStartDate.setDate(cycleStartDate.getDate() - 1);
  const cycleDueDate = parseLocalDate(getNextDueDate(expense, cycleStartDate));

  const diff = cycleDueDate.getTime() - todayObj.getTime();
  const days = Math.ceil(diff / msPerDay);

  let status = 'due_soon';
  let label = 'Due Soon';
  let subLabel = `Due in ${days} day${days === 1 ? '' : 's'}`;

  if (days < 0) {
    status = 'overdue';
    label = 'Overdue';
    subLabel = `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`;
  } else if (days === 0) {
    status = 'due_today';
    label = 'Due Today';
    subLabel = 'Payment due today';
  } else if (days === 1) {
    status = 'due_tomorrow';
    label = 'Due Tomorrow';
    subLabel = 'Due tomorrow';
  }

  return {
    status,
    label,
    subLabel,
    nextDueDate: getLocalDateString(cycleDueDate),
    days,
  };
};


