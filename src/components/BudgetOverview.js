import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors, radii, shadows, spacing } from '../theme/theme';
import SectionHeader from './SectionHeader';

export default function BudgetOverview({ budgetSummary, categorySummaries }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const activeCategories = categorySummaries.filter(cat => cat.spent > 0);
  const totalSpent = activeCategories.reduce((sum, cat) => sum + cat.spent, 0);

  const size = 140;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;
  const segments = activeCategories.map((category) => {
    const percentage = category.spent / totalSpent;
    const strokeLength = percentage * circumference;
    const angle = accumulatedPercent * 360 - 90;
    accumulatedPercent += percentage;

    return {
      key: category.id,
      stroke: category.color,
      strokeLength,
      angle,
    };
  });

  return (
    <View>
      <SectionHeader title="Budget Overview" />
      <View style={styles.content}>
        <View style={styles.chartPlaceholder}>
          <View style={styles.chartContainer}>
            <Svg width={size} height={size}>
              {/* Fallback gray track */}
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={colors.border}
                strokeWidth={strokeWidth}
                fill="none"
              />
              {/* Categories segments */}
              {totalSpent > 0 &&
                segments.map((seg) => (
                  <Circle
                    key={seg.key}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={seg.stroke}
                    strokeWidth={strokeWidth}
                    strokeDasharray={[seg.strokeLength, circumference]}
                    strokeDashoffset={0}
                    transform={`rotate(${seg.angle} ${size / 2} ${size / 2})`}
                    fill="none"
                  />
                ))}
            </Svg>
            <View style={styles.chartCenterTextContainer}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={styles.chartAmount}>
                {budgetSummary.formattedTotalExpenses}
              </Text>
              <Text style={styles.chartText}>Total Spent</Text>
            </View>
          </View>
          {activeCategories.length > 0 && (
            <View style={styles.breakdownWrapper}>
              <TouchableOpacity
                style={styles.collapseHeader}
                onPress={() => setIsExpanded(!isExpanded)}
                activeOpacity={0.7}
              >
                <Text style={styles.collapseHeaderText}>
                  Category Breakdown {isExpanded ? '▲' : '▼'}
                </Text>
              </TouchableOpacity>
              {isExpanded && (
                <View style={styles.breakdownGrid}>
                  {activeCategories.map((cat) => (
                    <View key={cat.id} style={styles.breakdownItem}>
                      <View style={styles.breakdownLeft}>
                        <View style={[styles.breakdownDot, { backgroundColor: cat.color }]} />
                        <Text numberOfLines={1} style={styles.breakdownCategoryName}>
                          {cat.title}
                        </Text>
                      </View>
                      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.breakdownAmount}>
                        {cat.formattedSpent}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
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
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  chartContainer: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  chartCenterTextContainer: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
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
  breakdownWrapper: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  collapseHeader: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.md,
  },
  collapseHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  breakdownGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    rowGap: spacing.sm,
    columnGap: spacing.sm,
    alignSelf: 'stretch',
  },
  breakdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    width: '48%',
  },
  breakdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    marginRight: spacing.xs,
  },
  breakdownDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  breakdownCategoryName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    flexShrink: 1,
  },
  breakdownAmount: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.navy,
  },
});
