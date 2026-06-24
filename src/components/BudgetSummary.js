import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../theme/theme';
import { formatMoney } from '../data/dashboardData';

export default function BudgetSummary({ summary }) {
  const daysUntilNextIncome = summary.daysUntilNextIncome ?? 1;

  let thirdCardTitle = 'Safe Daily Spend';
  let thirdCardValue = '$0/day';
  let thirdCardColor = null; // null defaults to colors.navy style
  let thirdCardSubtext = '';

  const income = summary.income ?? 0;
  const remainingBalance = summary.remainingBalance ?? 0;

  // Format the subtext for days count
  if (daysUntilNextIncome === 0) {
    thirdCardSubtext = 'Payday today!';
  } else if (daysUntilNextIncome === 1) {
    thirdCardSubtext = '1 day until income';
  } else {
    thirdCardSubtext = `${daysUntilNextIncome} days until income`;
  }

  // Divisor to prevent divide by zero
  const divisor = daysUntilNextIncome === 0 ? 1 : daysUntilNextIncome;

  if (remainingBalance < 0) {
    thirdCardTitle = 'Daily Recovery';
    if (daysUntilNextIncome === 0) {
      thirdCardValue = 'Review Budget';
    } else {
      const dailyRecovery = Math.abs(remainingBalance) / divisor;
      thirdCardValue = `Save ${formatMoney(dailyRecovery)}/day`;
    }
    thirdCardColor = colors.red;
  } else {
    thirdCardTitle = 'Safe Daily Spend';
    if (income === 0) {
      thirdCardValue = '$0/day';
      thirdCardColor = null;
    } else {
      const dailySpend = remainingBalance / divisor;
      thirdCardValue = `${formatMoney(dailySpend)}/day`;

      const ratio = remainingBalance / income;
      if (ratio < 0.3) {
        thirdCardColor = colors.amber;
      } else {
        thirdCardColor = colors.primary;
      }
    }
  }

  const additionalIncome = summary.additionalIncome ?? 0;
  const expenseCount = summary.expenseCount ?? 0;

  const cards = [
    {
      label: 'Income',
      value: summary.formattedIncome,
      subtext: additionalIncome > 0 ? `+${formatMoney(additionalIncome)} extra` : 'Base monthly income',
    },
    {
      label: 'Total Expenses',
      value: summary.formattedTotalExpenses,
      subtext: expenseCount === 1 ? '1 expense' : `${expenseCount} expenses`,
    },
    {
      label: thirdCardTitle,
      value: thirdCardValue,
      color: thirdCardColor,
      subtext: thirdCardSubtext,
    },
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
          <View style={styles.valueSection}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.value, card.color ? { color: card.color } : null]}
            >
              {card.value}
            </Text>
            {card.subtext ? (
              <Text numberOfLines={1} adjustsFontSizeToFit style={styles.subtext}>
                {card.subtext}
              </Text>
            ) : null}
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
    height: 104,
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
  subtext: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 14,
  },
});
