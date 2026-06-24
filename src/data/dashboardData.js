export const initialBudgetState = {
  monthlyIncome: 1500,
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
      isBaseIncome: true,
      date: 'May 01, 8:00 AM',
      createdAt: new Date(2026, 4, 1, 8, 0).getTime(),
      amountValue: 1500,
      amount: '+$1,500.00',
    },
  ],
};

const formatCurrency = (amount) => {
  const numericVal = Number(amount) || 0;
  const rounded = Math.round(numericVal);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rounded);
};

export const formatMoney = formatCurrency;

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

const getNextMonthlyPayday = (incomeDay) => {
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth(); // 0-indexed
  
  let candidate = new Date(currentYear, currentMonth, incomeDay);
  const maxDaysThisMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  if (incomeDay > maxDaysThisMonth) {
    candidate = new Date(currentYear, currentMonth, maxDaysThisMonth);
  }
  
  candidate.setHours(0, 0, 0, 0);
  const todayNormalized = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  
  if (candidate.getTime() >= todayNormalized.getTime()) {
    return candidate;
  }
  
  let nextMonth = currentMonth + 1;
  let nextYear = currentYear;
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
};

const getNextWeeklyPayday = (dayOfWeekStr) => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const targetDayIndex = days.indexOf(dayOfWeekStr);
  if (targetDayIndex === -1) return new Date();
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentDayIndex = today.getDay();
  
  let diff = targetDayIndex - currentDayIndex;
  if (diff < 0) {
    diff += 7;
  }
  
  const nextPayday = new Date(today);
  nextPayday.setDate(today.getDate() + diff);
  return nextPayday;
};

const getNextBiWeeklyPayday = (basePaydayStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  let payday = new Date(basePaydayStr);
  if (isNaN(payday.getTime())) {
    payday = new Date(today);
  }
  payday.setHours(0, 0, 0, 0);
  
  if (payday.getTime() >= today.getTime()) {
    return payday;
  }
  
  const msPerDay = 24 * 60 * 60 * 1000;
  const diffMs = today.getTime() - payday.getTime();
  const periods = Math.ceil(diffMs / (14 * msPerDay));
  
  return new Date(payday.getTime() + periods * 14 * msPerDay);
};

const getNextCustomPayday = (customDateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let payday = new Date(customDateStr);
  if (isNaN(payday.getTime())) {
    payday = new Date(today);
  }
  payday.setHours(0, 0, 0, 0);
  if (payday.getTime() < today.getTime()) {
    return today;
  }
  return payday;
};

export const calculateDaysUntilNextIncome = (incomeSchedule) => {
  const { frequency = 'Monthly', incomeDay = 1, dayOfWeek = 'Monday', nextPayday = '' } = incomeSchedule || {};
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  let targetPayday = new Date(today);
  
  if (frequency === 'Monthly') {
    targetPayday = getNextMonthlyPayday(Number(incomeDay) || 1);
  } else if (frequency === 'Weekly') {
    targetPayday = getNextWeeklyPayday(dayOfWeek);
  } else if (frequency === 'Bi-Weekly') {
    targetPayday = getNextBiWeeklyPayday(nextPayday || today.toISOString().split('T')[0]);
  } else if (frequency === 'Daily') {
    targetPayday = new Date(today);
    targetPayday.setDate(today.getDate() + 1);
  } else if (frequency === 'Custom') {
    targetPayday = getNextCustomPayday(nextPayday || today.toISOString().split('T')[0]);
  }
  
  const msPerDay = 24 * 60 * 60 * 1000;
  const diffMs = targetPayday.getTime() - today.getTime();
  const days = Math.round(diffMs / msPerDay);
  return Math.max(0, days);
};

export const buildDashboardData = (budgetState) => {
  const categoriesList = Array.isArray(budgetState.categories) ? budgetState.categories : [];

  // Filter out any income transactions from expenses calculation
  const totalExpenses = budgetState.transactions
    .filter(t => t.type !== 'income' && t.category !== 'income')
    .reduce((sum, t) => sum + t.amountValue, 0);

  // Sum of all additional income transactions (excluding base income transaction)
  const totalAdditionalIncome = budgetState.transactions
    .filter(t => (t.type === 'income' || t.category === 'income') && !t.isBaseIncome)
    .reduce((sum, t) => sum + t.amountValue, 0);

  const totalIncome = budgetState.monthlyIncome + totalAdditionalIncome;
  const remainingBalance = totalIncome - totalExpenses;
  
  const daysUntilNextIncome = calculateDaysUntilNextIncome(budgetState.incomeSchedule);

  const budgetSummary = {
    income: totalIncome,
    totalExpenses,
    remainingBalance,
    formattedIncome: formatCurrency(totalIncome),
    formattedTotalExpenses: formatCurrency(totalExpenses),
    formattedRemainingBalance: formatCurrency(remainingBalance),
    daysUntilNextIncome,
    additionalIncome: totalAdditionalIncome,
    expenseCount: budgetState.transactions.filter(t => t.type !== 'income' && t.category !== 'income').length,
  };

  const categorySummaries = categoriesList.map((category) => {
    const spent = budgetState.expensesByCategory[category.id] ?? 0;
    const limit = category.budget ?? 0;
    const remaining = limit - spent;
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

  return {
    budgetSummary,
    categorySummaries,
    recentTransactions: budgetState.transactions,
  };
};
