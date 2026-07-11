import { getFinancialStatsAt, calculateFinScore } from './finScoreService';
import { getDueDateStatus, parseLocalDate, getLocalDateString, formatMoney } from './dashboardData';

/**
 * Dynamically generates a sorted list of actionable financial insights/recommendations.
 * Consumes current budgetState and finScoreData.
 */
export const generateInsights = (budgetState, targetTimeMs = Date.now()) => {
  const stats = getFinancialStatsAt(budgetState, targetTimeMs);
  const finScore = calculateFinScore(budgetState, targetTimeMs);

  const {
    processedGoals,
    categorySummaries,
    currentCycleTransactions,
    currentCycleIncome,
    discretionarySafeSpend,
    daysUntilNextIncome,
    currentCycleStart,
    remainingBalance,
  } = stats;

  const totalMaxWeight = finScore.isEmpty ? 100 : (categorySummaries.length > 0 ? 45 : 0) + (processedGoals.length > 0 ? 20 : 0) + ((budgetState.recurringExpenses || []).length > 0 ? 10 : 0) + 15 + 10;

  const recommendations = [];

  // 1. Recurring bills check (Due today, tomorrow, or overdue)
  const recurringExpenses = budgetState.recurringExpenses || [];
  const unpaidRecurring = recurringExpenses.filter(e => !e.lastPaidCycleStart || e.lastPaidCycleStart < currentCycleStart);

  unpaidRecurring.forEach(e => {
    const dueStatus = getDueDateStatus(e, currentCycleStart, new Date(targetTimeMs));
    const nextDue = dueStatus.nextDueDate ? parseLocalDate(dueStatus.nextDueDate) : parseLocalDate(targetTimeMs);
    const msPerDay = 24 * 60 * 60 * 1000;
    const todayObj = parseLocalDate(targetTimeMs);
    const diff = nextDue.getTime() - todayObj.getTime();
    const days = Math.ceil(diff / msPerDay);

    const totalRecurring = recurringExpenses.length;
    const rawGain = totalRecurring > 0 ? (10 / totalRecurring) : 0;
    const scaledGain = totalMaxWeight > 0 ? Math.round((rawGain / totalMaxWeight) * 100) : 0;
    const scoreGain = Math.max(1, scaledGain);

    if (days === 0) {
      recommendations.push({
        id: `bill-due-today-${e.id}`,
        priority: 'HIGH',
        title: 'Bill Due Today',
        description: `Pay your recurring bill "${e.name}" (${formatMoney(e.amountValue)}) today.`,
        icon: '🔥',
        severity: 'high',
        estimatedScoreGain: scoreGain,
        cta: 'Mark Paid',
        ctaAction: { type: 'PAY_BILL', billId: e.id },
        sortOrder: 1,
      });
    } else if (days === 1) {
      recommendations.push({
        id: `bill-due-tomorrow-${e.id}`,
        priority: 'HIGH',
        title: 'Bill Due Tomorrow',
        description: `"${e.name}" (${formatMoney(e.amountValue)}) is due tomorrow.`,
        icon: '⚠️',
        severity: 'high',
        estimatedScoreGain: scoreGain,
        cta: 'Mark Paid',
        ctaAction: { type: 'PAY_BILL', billId: e.id },
        sortOrder: 2,
      });
    } else if (days < 0) {
      recommendations.push({
        id: `bill-overdue-${e.id}`,
        priority: 'HIGH',
        title: 'Bill Overdue',
        description: `"${e.name}" (${formatMoney(e.amountValue)}) is overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}.`,
        icon: '🔥',
        severity: 'high',
        estimatedScoreGain: scoreGain,
        cta: 'Mark Paid',
        ctaAction: { type: 'PAY_BILL', billId: e.id },
        sortOrder: 0.5, // Even higher than due today
      });
    }
  });

  // 2. Overspent Category budgets
  const hasBudgets = categorySummaries.length > 0;
  if (hasBudgets) {
    categorySummaries.forEach(c => {
      if (c.spent > c.limit && c.limit > 0) {
        const overspentAmount = c.spent - c.limit;
        const rawGain = (25 / categorySummaries.length) * Math.min(1.0, overspentAmount / c.limit);
        const scaledGain = totalMaxWeight > 0 ? Math.round((rawGain / totalMaxWeight) * 100) : 0;

        recommendations.push({
          id: `category-overspent-${c.id}`,
          priority: 'HIGH',
          title: 'Category Overspent',
          description: `"${c.title}" budget exceeded by ${formatMoney(overspentAmount)}. Reduce spending in ${c.title}.`,
          icon: '⚠️',
          severity: 'high',
          estimatedScoreGain: Math.max(2, scaledGain),
          cta: 'View Budgets',
          ctaAction: { type: 'NAVIGATE', target: 'budgets', categoryId: c.id },
          sortOrder: 3,
        });
      }
    });
  }

  // 3. Goal Falling Behind schedule
  processedGoals.forEach(g => {
    if (g.completed || Math.round(g.savedAmount) >= g.targetAmount) return;
    const startMs = parseLocalDate(g.startDate).getTime();
    const targetMs = parseLocalDate(g.targetDate || getLocalDateString(new Date(targetTimeMs))).getTime();
    const totalDurationMs = Math.max(24 * 60 * 60 * 1000, targetMs - startMs);
    const elapsedMs = Math.max(0, targetTimeMs - startMs);

    let expectedProgress = elapsedMs / totalDurationMs;
    expectedProgress = Math.min(1, Math.max(0, expectedProgress));

    const actualProgress = g.targetAmount > 0 ? Math.min(1, Math.max(0, g.savedAmount / g.targetAmount)) : 0;

    if (actualProgress < expectedProgress - 0.05) {
      const requiredAmount = Math.max(1, Math.round(expectedProgress * g.targetAmount - g.savedAmount));
      const deficit = expectedProgress - actualProgress;
      const rawGain = ((deficit - 0.05) / Math.max(0.01, expectedProgress - 0.05) * 20) / processedGoals.length;
      const scaledGain = totalMaxWeight > 0 ? Math.round((rawGain / totalMaxWeight) * 100) : 0;

      recommendations.push({
        id: `goal-behind-${g.id}`,
        priority: 'HIGH',
        title: 'Goal Falling Behind',
        description: `Save ${formatMoney(requiredAmount)} today to stay on schedule for your ${g.name} goal.`,
        icon: '🔥',
        severity: 'high',
        estimatedScoreGain: Math.max(2, scaledGain),
        cta: 'Save Now',
        ctaAction: { type: 'QUICK_SAVE', goal: g, amount: requiredAmount },
        sortOrder: 4,
      });
    }
  });

  // 4. Negative Safe Spend / Daily Recovery
  if (discretionarySafeSpend < 0) {
    const divisor = daysUntilNextIncome === 0 ? 1 : daysUntilNextIncome;
    const dailyRecovery = Math.abs(discretionarySafeSpend) / divisor;
    const rawGain = Math.min(15, (Math.abs(discretionarySafeSpend) / Math.max(1, currentCycleIncome)) * 15);
    const scaledGain = totalMaxWeight > 0 ? Math.round((rawGain / totalMaxWeight) * 100) : 0;

    recommendations.push({
      id: 'safe-spend-negative',
      priority: 'HIGH',
      title: 'Safe Spend Overdraft',
      description: `Your safe spending cushion is negative. Save ${formatMoney(dailyRecovery)}/day to recover.`,
      icon: '💸',
      severity: 'high',
      estimatedScoreGain: Math.max(2, scaledGain),
      cta: 'View Budgets',
      ctaAction: { type: 'NAVIGATE', target: 'budgets' },
      sortOrder: 5,
    });
  }

  // 5. Very low remaining money
  if (remainingBalance < 0.15 * currentCycleIncome || remainingBalance < 50) {
    recommendations.push({
      id: 'low-balance',
      priority: 'MEDIUM',
      title: 'Low Remaining Balance',
      description: `Your remaining balance is very low (${formatMoney(remainingBalance)}). Avoid unnecessary expenses.`,
      icon: '⚠️',
      severity: 'medium',
      estimatedScoreGain: 2,
      cta: 'View Transactions',
      ctaAction: { type: 'NAVIGATE', target: 'transactions' },
      sortOrder: 6,
    });
  }

  // 6. Category nearing limit (> 80%)
  if (hasBudgets) {
    categorySummaries.forEach(c => {
      const ratio = c.limit > 0 ? c.spent / c.limit : 0;
      if (ratio >= 0.8 && ratio <= 1.0 && c.limit > 0) {
        const percent = Math.round(ratio * 100);
        const dailyLimitForCategory = Math.max(0, c.limit - c.spent) / Math.max(1, daysUntilNextIncome);

        recommendations.push({
          id: `category-warning-80-${c.id}`,
          priority: 'MEDIUM',
          title: 'Budget Nearing Limit',
          description: `"${c.title}" budget is ${percent}% used. Try staying below ${formatMoney(dailyLimitForCategory)}/day.`,
          icon: '⚠️',
          severity: 'medium',
          estimatedScoreGain: 2,
          cta: 'View Budgets',
          ctaAction: { type: 'NAVIGATE', target: 'budgets', categoryId: c.id },
          sortOrder: 7,
        });
      }
    });
  }

  // 7. Category warning (> 60% and < 80%)
  if (hasBudgets) {
    categorySummaries.forEach(c => {
      const ratio = c.limit > 0 ? c.spent / c.limit : 0;
      if (ratio >= 0.6 && ratio < 0.8 && c.limit > 0) {
        const percent = Math.round(ratio * 100);
        recommendations.push({
          id: `category-warning-60-${c.id}`,
          priority: 'LOW',
          title: 'Budget Watch',
          description: `"${c.title}" budget is ${percent}% used. You have ${formatMoney(c.limit - c.spent)} left.`,
          icon: '📊',
          severity: 'low',
          estimatedScoreGain: 1,
          cta: 'View Budgets',
          ctaAction: { type: 'NAVIGATE', target: 'budgets', categoryId: c.id },
          sortOrder: 8,
        });
      }
    });
  }

  // 8. Daily Safe Spend reminder
  if (discretionarySafeSpend > 0) {
    const divisor = daysUntilNextIncome === 0 ? 1 : daysUntilNextIncome;
    const dailySpend = discretionarySafeSpend / divisor;

    // Calculate total spent today in the current cycle
    const todayStr = getLocalDateString(new Date(targetTimeMs));
    const spentToday = currentCycleTransactions
      .filter((t) => {
        const isIncome = t.type === 'income' || t.category === 'income';
        if (isIncome) return false;
        if (!t.date) return false;
        const tDateStr = t.date.split('T')[0];
        return tDateStr === todayStr;
      })
      .reduce((sum, t) => sum + (t.amountValue || 0), 0);

    if (spentToday > dailySpend) {
      recommendations.push({
        id: 'safe-spend-daily-exceeded',
        priority: 'MEDIUM',
        title: 'Daily Limit Exceeded',
        description: `You spent ${formatMoney(spentToday)} today, which is ${formatMoney(spentToday - dailySpend)} over your daily safe spending limit of ${formatMoney(dailySpend)}.`,
        icon: '⚠️',
        severity: 'medium',
        estimatedScoreGain: 0,
        cta: null,
        ctaAction: null,
        sortOrder: 5.5, // Sort higher under alerts when exceeded
      });
    } else if (spentToday > 0) {
      const remainingToday = dailySpend - spentToday;
      recommendations.push({
        id: 'safe-spend-daily-remaining',
        priority: 'LOW',
        title: 'Daily Safe Spend',
        description: `You spent ${formatMoney(spentToday)} today. You have ${formatMoney(remainingToday)} left of your daily safe spending limit.`,
        icon: '💰',
        severity: 'low',
        estimatedScoreGain: 0,
        cta: null,
        ctaAction: null,
        sortOrder: 9,
      });
    } else {
      recommendations.push({
        id: 'safe-spend-daily',
        priority: 'LOW',
        title: 'Safe to Spend',
        description: `You can safely spend ${formatMoney(dailySpend)} today without affecting your savings.`,
        icon: '💰',
        severity: 'low',
        estimatedScoreGain: 0,
        cta: null,
        ctaAction: null,
        sortOrder: 9,
      });
    }
  }

  // 9. Goal almost complete (>= 80% and < 100%)
  processedGoals.forEach(g => {
    if (g.completed || Math.round(g.savedAmount) >= g.targetAmount) return;
    const actualProgress = g.targetAmount > 0 ? g.savedAmount / g.targetAmount : 0;
    if (actualProgress >= 0.8 && actualProgress < 1.0) {
      const remainingAmount = g.targetAmount - g.savedAmount;

      recommendations.push({
        id: `goal-almost-complete-${g.id}`,
        priority: 'LOW',
        title: 'Goal Almost Complete',
        description: `You are ${Math.round(actualProgress * 100)}% of the way to "${g.name}"! Save ${formatMoney(remainingAmount)} more to finish.`,
        icon: '🏁',
        severity: 'low',
        estimatedScoreGain: 2,
        cta: 'Save Now',
        ctaAction: { type: 'QUICK_SAVE', goal: g, amount: remainingAmount },
        sortOrder: 10,
      });
    }
  });

  // 10. FinScore improved
  const previousCycleScore = budgetState.previousCycleScore ?? null;
  if (previousCycleScore !== null && finScore.score > previousCycleScore) {
    recommendations.push({
      id: 'score-improved',
      priority: 'LOW',
      title: 'Score Improved!',
      description: `Your financial health score is up by +${finScore.score - previousCycleScore} points since last cycle.`,
      icon: '📈',
      severity: 'low',
      estimatedScoreGain: 0,
      cta: null,
      ctaAction: null,
      sortOrder: 11,
    });
  }

  // 11. Perfect Budgeting Celebration
  const hasOverspentCategory = categorySummaries.some(c => c.spent > c.limit);
  const allGoalsOnTrack = processedGoals.every(g => {
    if (g.completed) return true;
    const startMs = parseLocalDate(g.startDate).getTime();
    const targetMs = parseLocalDate(g.targetDate || getLocalDateString(new Date(targetTimeMs))).getTime();
    const totalDurationMs = Math.max(24 * 60 * 60 * 1000, targetMs - startMs);
    const elapsedMs = Math.max(0, targetTimeMs - startMs);
    const expectedProgress = Math.min(1, Math.max(0, elapsedMs / totalDurationMs));
    const actualProgress = g.targetAmount > 0 ? g.savedAmount / g.targetAmount : 0;
    return actualProgress >= expectedProgress - 0.05;
  });

  if (hasBudgets && !hasOverspentCategory && discretionarySafeSpend >= 0 && allGoalsOnTrack) {
    recommendations.push({
      id: 'perfect-budgeting-celebration',
      priority: 'LOW',
      title: 'Excellent Work',
      description: "You've stayed inside every budget and kept your goals on track. Keep it up!",
      icon: '🎉',
      severity: 'low',
      estimatedScoreGain: 0,
      cta: null,
      ctaAction: null,
      sortOrder: 12,
    });
  }

  // Sort recommendations by sortOrder
  recommendations.sort((a, b) => a.sortOrder - b.sortOrder);

  // 12. Fallback motivational message
  if (recommendations.length === 0) {
    recommendations.push({
      id: 'fallback-motivation',
      priority: 'LOW',
      title: 'Everything Looks Great!',
      description: "You're managing your money really well this cycle. Keep it up!",
      icon: '🎉',
      severity: 'low',
      estimatedScoreGain: 0,
      cta: null,
      ctaAction: null,
      sortOrder: 13,
    });
  }

  return recommendations;
};
