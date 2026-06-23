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
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.chartAmount}>{budgetSummary.formattedIncome}</Text>
            <Text style={styles.chartText}>Budget Chart Placeholder</Text>
          </View>
        </View>
        <View style={styles.categories}>
          {categorySummaries.map((category) => {
            const isOverBudget = category.remaining < 0;
            const progressPercent = Math.min(category.percentVal, 100);

            return (
              <View key={category.id} style={styles.categoryCard}>
                <View style={styles.categoryHeader}>
                  <View style={styles.categoryTitleContainer}>
                    <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
                    <Text numberOfLines={1} style={styles.categoryTitle}>{category.title}</Text>
                  </View>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.remainingText, isOverBudget && styles.textRed]}>
                    {isOverBudget 
                      ? `Over by ${category.formattedRemaining.replace('-', '')}` 
                      : `${category.formattedRemaining} left`}
                  </Text>
                </View>

                {/* Progress Bar */}
                <View style={styles.progressBarTrack}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${progressPercent}%`,
                        backgroundColor: isOverBudget ? colors.red : category.color,
                      },
                    ]}
                  />
                </View>

                {/* Details Footer */}
                <View style={styles.categoryDetailsRow}>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.detailsTextSpent}>
                    Spent: <Text style={styles.boldText}>{category.formattedSpent}</Text>
                  </Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.detailsTextLimit}>
                    Budget: <Text style={styles.boldTextNavy}>{category.formattedLimit}</Text> ({category.percent})
                  </Text>
                </View>
              </View>
            );
          })}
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
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
    marginRight: spacing.sm,
  },
  categoryDot: {
    width: 24,
    height: 24,
    borderRadius: 8,
  },
  categoryTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    flexShrink: 1,
  },
  remainingText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
    flexShrink: 1,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  categoryDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  detailsTextSpent: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
    marginRight: spacing.sm,
  },
  boldText: {
    fontWeight: '800',
    color: colors.navy,
  },
  detailsTextLimit: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  boldTextNavy: {
    fontWeight: '800',
    color: colors.navy,
  },
  textRed: {
    color: '#C2415A',
  },
});
