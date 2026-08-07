import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { getScoreDetails } from '../data/finScoreService';

export default function FinScoreCard({ finScoreData, previousCycleScore, insights = [], onPress }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  const { score, isEmpty, status } = finScoreData || {};

  const scoreColor = getScoreDetails(score).color;

  // Animation for the score
  const scoreAnim = useRef(new Animated.Value(0)).current;
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    const listenerId = scoreAnim.addListener(({ value }) => {
      setDisplayScore(Math.round(value));
    });
    return () => {
      scoreAnim.removeListener(listenerId);
    };
  }, [scoreAnim]);

  useEffect(() => {
    if (score !== null && score !== undefined) {
      Animated.timing(scoreAnim, {
        toValue: score,
        duration: 600,
        useNativeDriver: false,
      }).start();
    }
  }, [score]);

  // Next Milestone calculations
  let nextMilestone = 100;
  if (score >= 90) nextMilestone = 100;
  else if (score >= 75) nextMilestone = 90;
  else if (score >= 60) nextMilestone = 75;
  else if (score >= 40) nextMilestone = 60;
  else nextMilestone = 40;

  const pointsNeeded = nextMilestone - score;

  // Get top recommendation for coach advice
  const topInsight = insights && insights.length > 0 ? insights[0] : null;

  const getCoachText = () => {
    if (isEmpty) return 'Add transaction';
    if (!topInsight) return "You're doing great! Keep it up.";

    const milestoneStr = pointsNeeded > 0 ? ` to reach ${nextMilestone}` : '';

    if (topInsight.id.startsWith('bill-due')) {
      return `Pay your recurring bill${milestoneStr}.`;
    }
    if (topInsight.id.startsWith('category-overspent')) {
      return `Reduce spending to recover your budget${milestoneStr}.`;
    }
    if (topInsight.id.startsWith('goal-behind')) {
      return `${topInsight.title}${milestoneStr}.`;
    }
    if (topInsight.id === 'safe-spend-negative') {
      return `Stay within category budgets${milestoneStr}.`;
    }
    if (topInsight.id.startsWith('category-warning-80')) {
      return `Watch your budgets${milestoneStr}.`;
    }
    if (topInsight.id === 'safe-spend-daily') {
      return `Stay within your daily safe spending limit.`;
    }
    return topInsight.description;
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressedCard,
      ]}
    >
      {/* Row 1: Header */}
      <View style={styles.row}>
        <View style={styles.healthHeader}>
          <View style={[styles.statusDot, { backgroundColor: isEmpty ? colors.textMuted : scoreColor }]} />
          <Text style={styles.healthLabel}>Financial Health</Text>
        </View>
        <Text style={[styles.statusText, { color: isEmpty ? colors.textMuted : scoreColor }]}>
          {isEmpty ? 'New' : status}
        </Text>
      </View>

      {/* Row 2: Score & Milestones */}
      {isEmpty ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>Let's get started!</Text>
          <Text style={styles.emptySubtitle}>Log your first transaction to unlock coaching.</Text>
        </View>
      ) : (
        <View style={styles.scoreRow}>
          <View style={styles.scoreContainer}>
            <Text style={styles.scoreTitle}>FinScore</Text>
            <Text style={styles.scoreValue}>
              {displayScore}
              <Text style={styles.scoreMax}> / 100</Text>
            </Text>
          </View>
          {score < 100 && (
            <View style={styles.milestoneContainer}>
              <Text style={styles.milestoneLabel}>Next Milestone: {nextMilestone}</Text>
              <Text style={styles.milestoneNeeded}>Need +{pointsNeeded} pt{pointsNeeded === 1 ? '' : 's'}</Text>
            </View>
          )}
        </View>
      )}

      {/* Row 3: Actionable Helper Advice */}
      <View style={styles.coachDivider} />
      <View style={styles.coachContainer}>
        <Text style={styles.coachIcon}>💡</Text>
        <Text style={styles.coachText} numberOfLines={2}>
          {getCoachText()}
        </Text>
      </View>
    </Pressable>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
    card: {
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      borderRadius: radii.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadows.card,
      gap: spacing.sm,
    },
    pressedCard: {
      opacity: 0.94,
      transform: [{ scale: 0.99 }],
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    healthHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    statusDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    healthLabel: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
      lineHeight: 14,
    },
    statusText: {
      fontSize: 14,
      fontWeight: '800',
    },
    scoreRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    scoreContainer: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: spacing.xs,
    },
    scoreTitle: {
      color: colors.navy,
      fontSize: 14,
      fontWeight: '800',
    },
    scoreValue: {
      color: colors.navy,
      fontSize: 22,
      fontWeight: '900',
    },
    scoreMax: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '700',
    },
    milestoneContainer: {
      alignItems: 'flex-end',
      gap: 1,
    },
    milestoneLabel: {
      color: colors.navy,
      fontSize: 11,
      fontWeight: '800',
    },
    milestoneNeeded: {
      color: colors.textMuted,
      fontSize: 10,
      fontWeight: '700',
    },
    emptyContainer: {
      paddingVertical: 4,
      gap: 2,
    },
    emptyTitle: {
      color: colors.navy,
      fontSize: 15,
      fontWeight: '800',
    },
    emptySubtitle: {
      color: colors.textMuted,
      fontSize: 11,
      fontWeight: '600',
    },
    coachDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 2,
    },
    coachContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    coachIcon: {
      fontSize: 15,
    },
    coachText: {
      flex: 1,
      color: colors.navy,
      fontSize: 12,
      fontWeight: '700',
      lineHeight: 16,
    },
  });
};
