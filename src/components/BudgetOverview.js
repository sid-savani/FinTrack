import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, shadows, spacing } from '../theme/theme';
import SectionHeader from './SectionHeader';

export default function BudgetOverview({ budgetSummary, categorySummaries }) {
  return (
    <View>
      <SectionHeader title="Budget Overview" />
      <View style={styles.content}>
        <View style={styles.chartPlaceholder}>
          <View style={styles.chartCircle}>
            <Text style={styles.chartAmount}>{budgetSummary.formattedIncome}</Text>
            <Text style={styles.chartText}>Budget Chart Placeholder</Text>
          </View>
        </View>
        <View style={styles.categories}>
          {categorySummaries.map((category) => (
            <View key={category.id} style={styles.categoryCard}>
              <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
              <View style={styles.categoryCopy}>
                <Text style={styles.categoryTitle}>{category.title}</Text>
                <Text style={styles.categoryAmount}>{category.amount}</Text>
              </View>
              <Text style={[styles.categoryPercent, { color: category.color }]}>
                {category.percent}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
  },
  chartPlaceholder: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  chartCircle: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: 70,
    borderWidth: 18,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  chartAmount: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
  },
  chartText: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  categories: {
    gap: spacing.sm,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryDot: {
    width: 38,
    height: 38,
    borderRadius: 14,
  },
  categoryCopy: {
    flex: 1,
  },
  categoryTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  categoryAmount: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  categoryPercent: {
    fontSize: 15,
    fontWeight: '900',
  },
});
