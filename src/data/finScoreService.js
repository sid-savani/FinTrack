import {
  getCurrentCycleStart,
  calculateDaysUntilNextIncome,
  getDueDateStatus,
  calculateGoalSavingsRequired,
  getLocalDateString,
  getVisibleSavedAmount,
  parseLocalDate,
} from './dashboardData';

// Theme colors fallback if needed
const colors = {
  green: '#10B981',
  teal: '#0F766E',
  yellow: '#FBBF24',
  orange: '#F97316',
  red: '#EF7185',
};

/**
 * Maps score to status, color, and background styles.
 */
export const getScoreDetails = (score) => {
  if (score === null || score === undefined) {
    return {
      status: 'N/A',
      color: '#61738A',
      bg: '#EAF5EF',
    };
  }
  if (score >= 90) {
    return {
      status: 'Excellent',
      color: colors.green,
      bg: '#DDF7EA',
    };
  }
  if (score >= 75) {
    return {
      status: 'Good',
      color: colors.teal,
      bg: '#E6F4F1',
    };
  }
  if (score >= 60) {
    return {
      status: 'Fair',
      color: colors.yellow,
      bg: '#FEF3C7',
    };
  }
  if (score >= 40) {
    return {
      status: 'Needs Attention',
      color: colors.orange,
      bg: '#FFEDD5',
    };
  }
  return {
    status: 'Critical',
    color: colors.red,
    bg: '#FEE2E2',
  };
};

/**
 * Calculates start-of-period date for category budget frequency at a specific target time.
 */
const getCategoryPeriodStartAt = (frequency, targetDate) => {
  const date = new Date(targetDate);
  date.setHours(0, 0, 0, 0);

  if (frequency === 'Weekly') {
    const dayOfWeek = date.getDay(); // 0 = Sunday
    const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const monday = new Date(date);
    monday.setDate(date.getDate() - daysSinceMonday);
    return monday;
  }

  if (frequency === 'Bi-Weekly') {
    const twoWeeksAgo = new Date(date);
    twoWeeksAgo.setDate(date.getDate() - 13);
    return twoWeeksAgo;
  }

  if (frequency === 'Yearly') {
    return new Date(date.getFullYear(), 0, 1, 0, 0, 0, 0);
  }

  // Default: 'Monthly'
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
};

/**
 * Helper to compute financial metrics at a specific timestamp.
 */
export const getFinancialStatsAt = (budgetState, targetTimeMs = Date.now()) => {
  const categoriesList = Array.isArray(budgetState.categories) ? budgetState.categories : [];
  const targetDate = new Date(targetTimeMs);
  const todayStr = getLocalDateString(targetDate);

  // Filter transactions up to target time
  const activeTransactions = budgetState.transactions.filter(t => {
    if (t.createdAt > targetTimeMs) {
      return false;
    }
    if (t.isScheduledIncome && t.paydayDate && t.paydayDate > todayStr) {
      return false;
    }
    return true;
  });

  // Calculate goals progress, strictly matching allowTimeTravel configuration
  const processedGoals = (budgetState.goals || []).map(g => {
    let saved = g.savedAmount;
    let completed = g.completed;
    if (budgetState.allowTimeTravel) {
      const visibleSaved = getVisibleSavedAmount(g, budgetState.transactions, targetTimeMs);
      saved = visibleSaved;
      completed = Math.round(visibleSaved) >= g.targetAmount;
    }

    // Fallback logic for legacy goals that lack a startDate
    let startDate = g.startDate;
    if (!startDate) {
      const goalTx = (budgetState.transactions || []).filter(t => t.goalId === g.id);
      if (goalTx.length > 0) {
        const earliestTime = Math.min(...goalTx.map(t => t.createdAt));
        startDate = getLocalDateString(new Date(earliestTime));
      } else {
        const targetMs = parseLocalDate(g.targetDate || getLocalDateString(new Date(targetTimeMs))).getTime();
        const fallbackTime = Math.min(targetTimeMs, targetMs - 90 * 24 * 60 * 60 * 1000);
        startDate = getLocalDateString(new Date(fallbackTime));
      }
    }

    return {
      ...g,
      savedAmount: saved,
      completed,
      startDate,
    };
  });

  // Calculate overall expenses vs income
  const totalExpenses = activeTransactions
    .filter(t => t.type !== 'income' && t.category !== 'income')
    .reduce((sum, t) => sum + t.amountValue, 0);

  const totalAdditionalIncome = activeTransactions
    .filter(t => (t.type === 'income' || t.category === 'income') && !t.isBaseIncome)
    .reduce((sum, t) => sum + t.amountValue, 0);

  const totalStartingBalance = (budgetState.accounts || []).reduce(
    (sum, acc) => sum + (Number(acc.startingBalance) || 0),
    0
  );

  const totalIncome = budgetState.monthlyIncome + totalAdditionalIncome;
  const remainingBalance = totalStartingBalance + totalIncome - totalExpenses;

  // Cycle statistics
  const currentCycleStart = getCurrentCycleStart(budgetState.incomeSchedule, targetDate);
  const currentCycleTransactions = activeTransactions.filter(t => t.createdAt >= currentCycleStart);

  const currentCycleExpensesSum = currentCycleTransactions
    .filter(t => t.type !== 'income' && t.category !== 'income')
    .reduce((sum, t) => sum + t.amountValue, 0);

  const currentCycleAdditionalIncomeSum = currentCycleTransactions
    .filter(t => (t.type === 'income' || t.category === 'income') && !t.isBaseIncome && !t.isScheduledIncome)
    .reduce((sum, t) => sum + t.amountValue, 0);

  const currentCycleIncome = budgetState.monthlyIncome + currentCycleAdditionalIncomeSum;
  const currentCycleRemaining = currentCycleIncome - currentCycleExpensesSum;

  const daysUntilNextIncome = calculateDaysUntilNextIncome(budgetState.incomeSchedule);

  // Compute expenses by category in their periods as of targetTimeMs
  const expensesByCategory = {};
  const expenseTransactions = activeTransactions.filter(
    t => t.type !== 'income' && t.category !== 'income'
  );

  // Build category period starts constrained by currentCycleStart to prevent leakage
  const categoryPeriodStartMap = {};
  categoriesList.forEach((cat) => {
    const freq = cat.frequency || 'Monthly';
    const periodStart = getCategoryPeriodStartAt(freq, targetDate);
    // Align strictly with current pay cycle start (do not persist transactions from previous cycle)
    categoryPeriodStartMap[cat.id] = Math.max(currentCycleStart, periodStart.getTime());
  });

  expenseTransactions.forEach((t) => {
    const periodStartMs = categoryPeriodStartMap[t.category];
    if (periodStartMs !== undefined) {
      if (t.createdAt >= periodStartMs) {
        expensesByCategory[t.category] = (expensesByCategory[t.category] ?? 0) + t.amountValue;
      }
    } else {
      // If category has been deleted or is uncategorized, count only in current cycle
      if (t.createdAt >= currentCycleStart) {
        expensesByCategory[t.category] = (expensesByCategory[t.category] ?? 0) + t.amountValue;
      }
    }
  });

  const categorySummaries = categoriesList.map((category) => {
    const spent = expensesByCategory[category.id] ?? 0;
    const limit = category.budget ?? 0;
    const remaining = limit - spent;
    const percentVal = limit > 0 ? Math.round((spent / limit) * 100) : 0;

    return {
      id: category.id,
      title: category.title,
      color: category.color,
      spent,
      limit,
      remaining,
      percentVal,
    };
  });

  const periodFilteredTotalSpent = categorySummaries.reduce((sum, cat) => sum + cat.spent, 0);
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

  // Recommended goal savings this cycle
  const activeGoals = processedGoals.filter((g) => !g.completed);
  let totalGoalSavingsCycle = 0;
  activeGoals.forEach((g) => {
    const req = calculateGoalSavingsRequired(g, budgetState.incomeSchedule, activeTransactions, targetDate);
    totalGoalSavingsCycle += req.cycleSavingsRemaining;
  });

  const discretionarySafeSpend = currentCycleIncome - committedExpenses - totalGoalSavingsCycle;

  return {
    activeTransactions,
    processedGoals,
    categorySummaries,
    currentCycleTransactions,
    currentCycleIncome,
    committedExpenses,
    totalGoalSavingsCycle,
    discretionarySafeSpend,
    remainingBalance,
    daysUntilNextIncome,
    currentCycleStart,
  };
};

/**
 * Calculates FinScore, Breakdown, and Recommendations centrally.
 */
export const calculateFinScore = (budgetState, targetTimeMs = Date.now()) => {
  const stats = getFinancialStatsAt(budgetState, targetTimeMs);
  const {
    activeTransactions,
    processedGoals,
    categorySummaries,
    currentCycleTransactions,
    currentCycleIncome,
    discretionarySafeSpend,
    daysUntilNextIncome,
    currentCycleStart,
  } = stats;

  // Empty State: Check if there are no transactions logged at all
  if (activeTransactions.length === 0) {
    return {
      score: null,
      isEmpty: true,
      status: "Let's get started!",
      color: '#61738A',
      breakdown: [],
      recommendations: ["Add your first transaction to generate your FinScore."],
    };
  }

  let totalMaxWeight = 0;
  let totalEarnedPoints = 0;
  const rawBreakdown = [];

  // 1. Budget Discipline (Max 25 pts) - Severity-based Overspending Penalty
  const hasBudgets = categorySummaries.length > 0;
  if (hasBudgets) {
    const disciplineScores = categorySummaries.map(c => {
      if (c.spent <= c.limit) {
        return 25; // Fully disciplined
      }
      const overspentAmount = c.spent - c.limit;
      const limitDivisor = c.limit > 0 ? c.limit : 1;
      const overspentRatio = overspentAmount / limitDivisor;
      // Deduct score based on overspent severity ratio, clamped at 0
      return Math.max(0, 25 - overspentRatio * 25);
    });

    const disciplineScore = disciplineScores.reduce((sum, s) => sum + s, 0) / categorySummaries.length;
    
    totalMaxWeight += 25;
    totalEarnedPoints += disciplineScore;
    rawBreakdown.push({
      key: 'budgetDiscipline',
      score: disciplineScore,
      max: 25,
      label: 'Within Budget',
      negLabel: 'Category Overspent',
    });
  }

  // 2. Savings Goals (Max 20 pts) - Expected vs Actual Progress (On-Track Model)
  const hasGoals = processedGoals.length > 0;
  if (hasGoals) {
    const goalScores = processedGoals.map(g => {
      const targetAmount = g.targetAmount || 0;
      const savedAmount = g.savedAmount || 0;

      if (g.completed || Math.round(savedAmount) >= targetAmount) {
        return 20; // Completed goals contribute 20/20 points
      }

      if (targetAmount <= 0) {
        return 20; // Ignore safely to prevent divide-by-zero
      }

      // Calculate progress relative to expected schedule today
      const startMs = parseLocalDate(g.startDate).getTime();
      const targetMs = parseLocalDate(g.targetDate || getLocalDateString(new Date(targetTimeMs))).getTime();
      
      const totalDurationMs = Math.max(24 * 60 * 60 * 1000, targetMs - startMs); // Guard: minimum 1 day duration
      const elapsedMs = Math.max(0, targetTimeMs - startMs);

      let expectedProgress = elapsedMs / totalDurationMs;
      expectedProgress = Math.min(1, Math.max(0, expectedProgress));

      const actualProgress = Math.min(1, Math.max(0, savedAmount / targetAmount));

      let goalScore = 20;
      if (actualProgress >= expectedProgress) {
        goalScore = 20; // On schedule or ahead
      } else {
        const deficit = expectedProgress - actualProgress;
        if (deficit <= 0.05) {
          goalScore = 20; // Grace zone: 5% tolerance awards full points
        } else {
          // Linear score reduction outside the grace zone down to 0 points at 0% saved
          const range = expectedProgress - 0.05;
          if (range > 0) {
            goalScore = 20 * Math.max(0, 1 - (deficit - 0.05) / range);
          } else {
            goalScore = 20;
          }
        }
      }

      // Overdue severity: If deadline passed and goal is incomplete, apply gradual deduction
      if (targetTimeMs > targetMs && actualProgress < 1) {
        const daysOverdue = (targetTimeMs - targetMs) / (24 * 60 * 60 * 1000);
        // Gradually subtract up to 50% of the score over 30 days overdue
        const overduePenaltyRatio = Math.min(0.5, daysOverdue / 30);
        goalScore = goalScore * (1 - overduePenaltyRatio);
      }

      return goalScore;
    });

    const savingsScore = goalScores.reduce((sum, s) => sum + s, 0) / processedGoals.length;

    totalMaxWeight += 20;
    totalEarnedPoints += savingsScore;
    rawBreakdown.push({
      key: 'savingsGoals',
      score: savingsScore,
      max: 20,
      label: 'Savings Progress',
      negLabel: 'Savings Behind',
    });
  }

  // 3. Recurring Bills (Max 10 pts) - Only Overdue Bills Penalize
  const recurringExpenses = budgetState.recurringExpenses || [];
  const hasRecurring = recurringExpenses.length > 0;
  if (hasRecurring) {
    const overdueCount = recurringExpenses.filter(e => {
      const dueStatus = getDueDateStatus(e, currentCycleStart, new Date(targetTimeMs));
      return dueStatus.status === 'overdue';
    }).length;
    
    // Only bills strictly overdue reduce the score. Paid / due soon do not.
    const recurringScore = 10 - (overdueCount / recurringExpenses.length) * 10;

    totalMaxWeight += 10;
    totalEarnedPoints += recurringScore;
    rawBreakdown.push({
      key: 'recurringBills',
      score: recurringScore,
      max: 10,
      label: 'Recurring Bills',
      negLabel: 'Bills Overdue',
    });
  }

  // 4. Safe Spending (Max 15 pts) - Always Active
  let safeSpendingScore = 15;
  if (discretionarySafeSpend < 0) {
    const divisor = Math.max(1, currentCycleIncome);
    const overspendRatio = Math.abs(discretionarySafeSpend) / divisor;
    // Gradual linear deduction based on overspend ratio
    safeSpendingScore = Math.max(0, 15 - overspendRatio * 15);
  }
  totalMaxWeight += 15;
  totalEarnedPoints += safeSpendingScore;
  rawBreakdown.push({
    key: 'safeSpending',
    score: safeSpendingScore,
    max: 15,
    label: 'Safe Spending',
    negLabel: 'Safe Spend Overdraft',
  });

  // 5. Overall Budget Usage (Max 20 pts) - Piecewise spending check
  if (hasBudgets) {
    const totalBudgetLimit = categorySummaries.reduce((sum, c) => sum + c.limit, 0);
    const totalSpent = categorySummaries.reduce((sum, c) => sum + c.spent, 0);
    const ratio = totalBudgetLimit > 0 ? totalSpent / totalBudgetLimit : (totalSpent > 0 ? 999 : 0);
    
    let usageScore = 20;
    if (ratio <= 0.5) {
      usageScore = 20; // 0% to 50% spent: full points
    } else if (ratio <= 1.0) {
      usageScore = 20 - (ratio - 0.5) * 20; // 50% to 100% spent: scales from 20 down to 10
    } else {
      usageScore = Math.max(0, 10 - (ratio - 1.0) * 20); // > 100% spent (overspent): scales from 10 down to 0
    }

    totalMaxWeight += 20;
    totalEarnedPoints += usageScore;
    rawBreakdown.push({
      key: 'overallBudget',
      score: usageScore,
      max: 20,
      label: 'Budget Usage',
      negLabel: 'Bills Overspent',
    });
  }

  // 6. Consistency Bonus (Max 10 pts) - Always active daily habits check
  const hasOverspentCategory = categorySummaries.some(c => c.spent > c.limit);
  const isSafeSpendPositive = discretionarySafeSpend >= 0;

  const todayStartMs = new Date(targetTimeMs).setHours(0, 0, 0, 0);
  const todayExpenses = currentCycleTransactions
    .filter(t => t.type !== 'income' && t.category !== 'income' && t.createdAt >= todayStartMs)
    .reduce((sum, t) => sum + t.amountValue, 0);

  const dailyLimit = discretionarySafeSpend > 0 ? (discretionarySafeSpend / Math.max(1, daysUntilNextIncome)) : 0;
  const staysWithinDailyLimit = todayExpenses <= dailyLimit || todayExpenses === 0;

  const consistencyScore = (hasOverspentCategory ? 0 : 4) + (isSafeSpendPositive ? 3 : 0) + (staysWithinDailyLimit ? 3 : 0);

  totalMaxWeight += 10;
  totalEarnedPoints += consistencyScore;
  rawBreakdown.push({
    key: 'consistencyBonus',
    score: consistencyScore,
    max: 10,
    label: 'Consistency Bonus',
    negLabel: 'High Daily Spending',
  });

  // Calculate final score with proportional redistribution
  const finalScore = totalMaxWeight > 0 ? Math.round((totalEarnedPoints / totalMaxWeight) * 100) : 100;
  const clampedScore = Math.max(0, Math.min(100, finalScore));

  // Build final formatted breakdown list with absolute transparency
  const isScaled = totalMaxWeight !== 100;
  const breakdownList = rawBreakdown.map(item => {
    const scaledScore = Math.round((item.score / totalMaxWeight) * 100);
    const scaledMax = Math.round((item.max / totalMaxWeight) * 100);
    const ratio = item.max > 0 ? item.score / item.max : 0;

    // A category counts as positive if user earned >= 70% of points
    const isPositive = ratio >= 0.7;
    const value = isPositive ? scaledScore : (scaledMax - scaledScore);
    const displayVal = `${isPositive ? '+' : '-'}${value}`;

    // Sub-labels explain exactly how raw points map to the final score contribution/deductions
    let subLabel = `Score: ${Math.round(item.score)}/${item.max} pts`;
    if (isScaled) {
      if (isPositive) {
        subLabel = `Score: ${Math.round(item.score)}/${item.max} pts (Contributes ${scaledScore} pts)`;
      } else {
        subLabel = `Score: ${Math.round(item.score)}/${item.max} pts (Deducts ${scaledMax - scaledScore} pts)`;
      }
    } else {
      if (!isPositive) {
        subLabel = `Score: ${Math.round(item.score)}/${item.max} pts (Deducts ${item.max - Math.round(item.score)} pts)`;
      }
    }

    return {
      key: item.key,
      isPositive,
      value: displayVal,
      label: isPositive ? item.label : item.negLabel,
      subLabel,
    };
  });

  // Recommendation Generation Engine
  const recommendations = [];

  // Recommendations: Overspent categories
  categorySummaries.forEach(cat => {
    if (cat.spent > cat.limit) {
      recommendations.push(`Reduce ${cat.title} spending`);
    } else if (cat.percentVal >= 80) {
      recommendations.push(`Watch your ${cat.title} spending`);
    }
  });

  // Recommendations: Goals progress
  processedGoals.forEach(g => {
    if (g.completed) return;
    const startMs = parseLocalDate(g.startDate).getTime();
    const targetMs = parseLocalDate(g.targetDate || getLocalDateString(new Date(targetTimeMs))).getTime();
    const elapsedMs = Math.max(0, targetTimeMs - startMs);
    const totalDurationMs = Math.max(24 * 60 * 60 * 1000, targetMs - startMs);
    const expectedProgress = Math.min(1, Math.max(0, elapsedMs / totalDurationMs));
    const actualProgress = g.targetAmount > 0 ? Math.min(1, Math.max(0, g.savedAmount / g.targetAmount)) : 0;
    
    if (actualProgress < expectedProgress) {
      recommendations.push(`Increase savings contribution for ${g.name}`);
    } else if (actualProgress >= 0.8) {
      recommendations.push(`Finish Goal ${g.name}`);
    }
  });

  // Recommendations: Recurring Bills
  const unpaidRecurring = recurringExpenses.filter(e => !e.lastPaidCycleStart || e.lastPaidCycleStart < currentCycleStart);
  if (unpaidRecurring.length > 0) {
    const overdueBill = unpaidRecurring.find(e => {
      const dueStatus = getDueDateStatus(e, currentCycleStart, new Date(targetTimeMs));
      return dueStatus.status === 'overdue';
    });
    if (overdueBill) {
      recommendations.push(`Pay remaining recurring bill: ${overdueBill.name}`);
    } else {
      recommendations.push(`Pay remaining recurring bills`);
    }
  }

  // Recommendations: Safe Spend
  if (discretionarySafeSpend < 0) {
    recommendations.push('Avoid unnecessary expenses');
  }

  // Fallbacks if no specific recommendations were triggered
  if (recommendations.length === 0) {
    if (processedGoals.filter(g => !g.completed).length > 0) {
      recommendations.push(`Save for ${processedGoals.filter(g => !g.completed)[0].name}`);
    } else {
      recommendations.push('Create a new savings goal');
    }
    recommendations.push('Keep up the good budget discipline!');
  }

  const details = getScoreDetails(clampedScore);

  return {
    score: clampedScore,
    isEmpty: false,
    status: details.status,
    color: details.color,
    breakdown: breakdownList,
    recommendations: recommendations.slice(0, 4), // Cap recommendations at 4 items
  };
};

/**
 * Calculates previous cycle's FinScore dynamically.
 */
export const calculatePreviousCycleScore = (budgetState) => {
  const currentCycleStart = getCurrentCycleStart(budgetState.incomeSchedule);
  
  // Previous cycle start & end
  const currentStart = new Date(currentCycleStart);
  const frequency = budgetState.incomeSchedule?.frequency || 'Monthly';
  let prevStart = new Date(currentStart);
  
  if (frequency === 'Daily') {
    prevStart.setDate(currentStart.getDate() - 1);
  } else if (frequency === 'Weekly') {
    prevStart.setDate(currentStart.getDate() - 7);
  } else if (frequency === 'Bi-Weekly') {
    prevStart.setDate(currentStart.getDate() - 14);
  } else if (frequency === 'Monthly') {
    prevStart.setMonth(currentStart.getMonth() - 1);
  } else {
    prevStart.setDate(currentStart.getDate() - 30);
  }
  prevStart.setHours(0, 0, 0, 0);

  const prevStartMs = prevStart.getTime();
  const prevEndMs = currentCycleStart;

  // Check if there are any transactions in the previous cycle
  const prevTransactions = budgetState.transactions.filter(
    t => t.createdAt >= prevStartMs && t.createdAt < prevEndMs
  );

  if (prevTransactions.length === 0) {
    return null; // Omit trend if previous cycle data is unavailable
  }

  // Calculate score at the last millisecond of the previous cycle
  const prevScoreData = calculateFinScore(budgetState, prevEndMs - 1);
  return prevScoreData.isEmpty ? null : prevScoreData.score;
};
