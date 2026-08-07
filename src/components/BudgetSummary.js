import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useMemo } from 'react';

import { radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { formatMoney, parseLocalDate } from '../data/dashboardData';

const getSafeSpendTint = (discretionarySafeSpend, income, colors) => {
  if (discretionarySafeSpend < 0) {
    return {
      bg: colors.redSoft,
      border: colors.redBorder,
    };
  }
  if (income > 0 && (discretionarySafeSpend / income) < 0.3) {
    return {
      bg: colors.amberSoft,
      border: colors.amberBorder,
    };
  }
  return {
    bg: colors.surfaceMuted,
    border: colors.mintBorder,
  };
};

export default function BudgetSummary({ summary, goals = [], onPressGoal }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  const daysUntilNextIncome = summary.daysUntilNextIncome ?? 1;

  let thirdCardTitle = 'Safe Daily Spend';
  let thirdCardValue = `${formatMoney(0)}/day`;
  let thirdCardColor = null;
  let thirdCardSubtext = '';

  const income = summary.income ?? 0;
  const discretionarySafeSpend = summary.discretionarySafeSpend ?? summary.remainingBalance ?? 0;

  if (daysUntilNextIncome === 0) {
    thirdCardSubtext = 'Payday today!';
  } else if (daysUntilNextIncome === 1) {
    thirdCardSubtext = '1 day until income';
  } else {
    thirdCardSubtext = `${daysUntilNextIncome} days until income`;
  }

  const divisor = daysUntilNextIncome === 0 ? 1 : daysUntilNextIncome;

  if (discretionarySafeSpend < 0) {
    thirdCardTitle = 'Daily Recovery';
    if (daysUntilNextIncome === 0) {
      thirdCardValue = 'Review Budget';
    } else {
      const dailyRecovery = Math.abs(discretionarySafeSpend) / divisor;
      thirdCardValue = `Save ${formatMoney(dailyRecovery)}/day`;
    }
    thirdCardColor = colors.red;
  } else {
    thirdCardTitle = 'Safe Daily Spend';
    if (income === 0) {
      thirdCardValue = `${formatMoney(0)}/day`;
      thirdCardColor = null;
    } else {
      const dailySpend = discretionarySafeSpend / divisor;
      thirdCardValue = `${formatMoney(dailySpend)}/day`;

      const ratio = discretionarySafeSpend / income;
      if (ratio < 0.3) {
        thirdCardColor = colors.amber;
      } else {
        thirdCardColor = colors.primary;
      }
    }
  }

  const safeSpendTint = getSafeSpendTint(discretionarySafeSpend, income, colors);
  const additionalIncome = summary.additionalIncome ?? 0;

  const activeGoals = (goals || []).filter((g) => !g.completed);
  const activeCount = activeGoals.length;
  const activeGoal = activeCount > 0 ? activeGoals[0] : null;

  return (
    <View style={styles.row}>
      {/* Card 1: Income */}
      <View style={[styles.card, styles.incomeCard]}>
        <View style={styles.titleContainer}>
          <Text numberOfLines={2} adjustsFontSizeToFit style={styles.label}>
            Income This Month
          </Text>
        </View>
        <View style={styles.valueSection}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.value}
          >
            {summary.formattedIncome}
          </Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.subtext}>
            {additionalIncome > 0 ? `+${formatMoney(additionalIncome)} extra` : 'Base income'}
          </Text>
        </View>
      </View>

      {/* Card 2: Goal Progress (Interactive) */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => onPressGoal(activeGoal)}
        style={[styles.card, styles.goalCard]}
      >
        <View style={styles.titleContainer}>
          <Text numberOfLines={2} adjustsFontSizeToFit style={styles.label}>
            Goal Progress
          </Text>
        </View>
        {activeCount > 0 ? (
          (() => {
            if (activeCount === 1) {
              const target = activeGoal.targetAmount;
              const saved = activeGoal.savedAmount;
              const progressPercent = target > 0 ? Math.round((saved / target) * 100) : 0;

              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const targetDateObj = parseLocalDate(activeGoal.targetDate);
              const msPerDay = 24 * 60 * 60 * 1000;
              const diffMs = targetDateObj.getTime() - today.getTime();
              const daysRemaining = Math.max(0, Math.ceil(diffMs / msPerDay));

              return (
                <View style={styles.valueSection}>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.goalName}>
                    {activeGoal.type === 'savings' ? '💰' : '🛍️'} {activeGoal.name}
                  </Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
                    {formatMoney(saved)} / {formatMoney(target)}
                  </Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.subtext}>
                    {progressPercent}% • {daysRemaining}d left
                  </Text>
                </View>
              );
            } else {
              const totalSaved = activeGoals.reduce((sum, g) => sum + g.savedAmount, 0);
              const totalTarget = activeGoals.reduce((sum, g) => sum + g.targetAmount, 0);
              const progressPercent = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

              const today = new Date();
              today.setHours(0, 0, 0, 0);
              let minDaysLeft = Infinity;
              activeGoals.forEach((g) => {
                const targetDateObj = parseLocalDate(g.targetDate);
                const msPerDay = 24 * 60 * 60 * 1000;
                const diffMs = targetDateObj.getTime() - today.getTime();
                const days = Math.max(0, Math.ceil(diffMs / msPerDay));
                if (days < minDaysLeft) {
                  minDaysLeft = days;
                }
              });
              if (minDaysLeft === Infinity) minDaysLeft = 0;

              return (
                <View style={styles.valueSection}>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.goalName}>
                    🏁 {activeCount} Active Goals
                  </Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
                    {formatMoney(totalSaved)} / {formatMoney(totalTarget)}
                  </Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.subtext}>
                    {progressPercent}% • Next in {minDaysLeft}d
                  </Text>
                </View>
              );
            }
          })()
        ) : (
          <View style={styles.valueSection}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.noGoalValue}>
              No active goal
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.subtext}>
              Tap to create
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Card 3: Safe Daily Spend */}
      <View style={[styles.card, { backgroundColor: safeSpendTint.bg, borderColor: safeSpendTint.border }]}>
        <View style={styles.titleContainer}>
          <Text numberOfLines={2} adjustsFontSizeToFit style={styles.label}>
            {thirdCardTitle}
          </Text>
        </View>
        <View style={styles.valueSection}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.value, thirdCardColor ? { color: thirdCardColor } : null]}
          >
            {thirdCardValue}
          </Text>
          {thirdCardSubtext ? (
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.subtext}>
              {thirdCardSubtext}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const getStyles = (colors, isDark) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    card: {
      flex: 1,
      height: 104,
      padding: spacing.md,
      borderRadius: radii.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: 'space-between',
    },
    incomeCard: {
      backgroundColor: colors.surfaceMuted,
      borderColor: colors.mintBorder,
    },
    goalCard: {
      backgroundColor: colors.blueSoft,
      borderColor: colors.blueBorder,
    },
    titleContainer: {
      height: 36,
      justifyContent: 'flex-start',
    },
    label: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
      lineHeight: 16,
    },
    valueSection: {
      height: 38,
      justifyContent: 'center',
      gap: 2,
    },
    value: {
      color: colors.navy,
      fontSize: 14,
      fontWeight: '900',
      lineHeight: 18,
    },
    goalName: {
      color: colors.primaryDark,
      fontSize: 10,
      fontWeight: '800',
      lineHeight: 12,
    },
    noGoalValue: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '800',
    },
    subtext: {
      color: colors.textMuted,
      fontSize: 10,
      fontWeight: '700',
      lineHeight: 14,
    },
  });
