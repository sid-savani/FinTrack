import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../theme/theme';
import { formatMoney } from '../data/dashboardData';

const getDaysRemainingInMonth = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth(); // 0-indexed
  const totalDays = new Date(year, month + 1, 0).getDate();
  const currentDay = today.getDate();
  return totalDays - currentDay + 1;
};

export default function BudgetSummary({ summary }) {
  const daysRemaining = getDaysRemainingInMonth();

  let thirdCardTitle = 'Safe Daily Spend';
  let thirdCardValue = '$0/day';
  let thirdCardColor = null; // null defaults to colors.navy style

  const income = summary.income ?? 0;
  const remainingBalance = summary.remainingBalance ?? 0;

  if (remainingBalance < 0) {
    thirdCardTitle = 'Daily Recovery';
    if (daysRemaining <= 0) {
      thirdCardValue = 'Review Budget';
    } else {
      const dailyRecovery = Math.abs(remainingBalance) / daysRemaining;
      thirdCardValue = `Save ${formatMoney(dailyRecovery)}/day`;
    }
    thirdCardColor = colors.red;
  } else {
    thirdCardTitle = 'Safe Daily Spend';
    if (income === 0 || daysRemaining <= 0) {
      thirdCardValue = '$0/day';
      thirdCardColor = null;
    } else {
      const dailySpend = remainingBalance / daysRemaining;
      thirdCardValue = `${formatMoney(dailySpend)}/day`;

      const ratio = remainingBalance / income;
      if (ratio < 0.3) {
        thirdCardColor = colors.amber;
      } else {
        thirdCardColor = colors.primary;
      }
    }
  }

  const cards = [
    { label: 'Income', value: summary.formattedIncome },
    { label: 'Total Expenses', value: summary.formattedTotalExpenses },
    { label: thirdCardTitle, value: thirdCardValue, color: thirdCardColor },
  ];

  return (
    <View style={styles.row}>
      {cards.map((card) => (
        <View key={card.label} style={styles.card}>
          <View style={styles.titleContainer}>
            <Text numberOfLines={2} adjustsFontSizeToFit style={styles.label}>
              {card.label}
            </Text>
          </View>
          <View style={styles.valueContainer}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.value, card.color ? { color: card.color } : null]}
            >
              {card.value}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  card: {
    flex: 1,
    height: 96,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'space-between',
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
  valueContainer: {
    height: 24,
    justifyContent: 'center',
  },
  value: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 18,
  },
});
