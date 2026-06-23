import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../theme/theme';

export default function BudgetSummary({ summary }) {
  const cards = [
    { label: 'Income', value: summary.formattedIncome },
    { label: 'Total Expenses', value: summary.formattedTotalExpenses },
    { label: 'Remaining Balance', value: summary.formattedRemainingBalance },
  ];

  return (
    <View style={styles.row}>
      {cards.map((card) => (
        <View key={card.label} style={styles.card}>
          <Text style={styles.label}>{card.label}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>{card.value}</Text>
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
    minHeight: 82,
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  value: {
    marginTop: spacing.xs,
    color: colors.navy,
    fontSize: 15,
    fontWeight: '900',
  },
});
