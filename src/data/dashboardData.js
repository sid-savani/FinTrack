export const initialBudgetState = {
  monthlyIncome: 1500,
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
      date: 'May 24, 9:30 AM',
      createdAt: new Date(2026, 4, 24, 9, 30).getTime(),
      amountValue: 45.6,
      amount: '-$45.60',
    },
    {
      id: '2',
      title: 'Electricity Bill',
      category: 'bills',
      date: 'May 23, 6:15 PM',
      createdAt: new Date(2026, 4, 23, 18, 15).getTime(),
      amountValue: 75,
      amount: '-$75.00',
    },
    {
      id: '3',
      title: 'Rent',
      category: 'rent',
      date: 'May 01, 10:00 AM',
      createdAt: new Date(2026, 4, 1, 10, 0).getTime(),
      amountValue: 500,
      amount: '-$500.00',
    },
    {
      id: '4',
      title: 'Monthly Income',
      category: 'income',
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

export const formatTransactionAmount = (amount, category) => {
  const numericAmount = Math.abs(Number(amount) || 0);
  const sign = category === 'income' ? '+' : '-';

  return `${sign}${formatCurrency(numericAmount)}`;
};

export const getCurrentDateLabel = (date = new Date()) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

export const buildDashboardData = (budgetState) => {
  const categoriesList = Array.isArray(budgetState.categories) ? budgetState.categories : [];

  const totalExpenses = Object.values(budgetState.expensesByCategory).reduce(
    (total, amount) => total + amount,
    0
  );
  const remainingBalance = budgetState.monthlyIncome - totalExpenses;

  const budgetSummary = {
    income: budgetState.monthlyIncome,
    totalExpenses,
    remainingBalance,
    formattedIncome: formatCurrency(budgetState.monthlyIncome),
    formattedTotalExpenses: formatCurrency(totalExpenses),
    formattedRemainingBalance: formatCurrency(remainingBalance),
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
