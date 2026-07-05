import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, shadows, spacing } from '../theme/theme';
import { getScoreDetails } from '../data/finScoreService';

export default function FinScoreCard({ finScoreData, previousCycleScore, onPress }) {
  const { score, isEmpty, status } = finScoreData || {};

  const scoreColor = getScoreDetails(score).color;
  const scoreBg = getScoreDetails(score).bg;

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

  // Calculate trend text
  let trendText = null;
  if (!isEmpty && score !== null && previousCycleScore !== null && previousCycleScore !== undefined) {
    const diff = score - previousCycleScore;
    if (diff > 0) {
      trendText = `↑ +${diff} since last cycle`;
    } else if (diff < 0) {
      trendText = `↓ ${diff} since last cycle`;
    } else {
      trendText = 'No change since last cycle';
    }
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressedCard,
      ]}
    >
      <View style={styles.leftContainer}>
        <View style={styles.healthHeader}>
          <View style={[styles.statusDot, { backgroundColor: isEmpty ? colors.textMuted : scoreColor }]} />
          <Text style={styles.healthLabel}>Financial Health</Text>
        </View>
        
        {isEmpty ? (
          <Text style={styles.emptyTitle}>Let's get started!</Text>
        ) : (
          <View style={styles.scoreRow}>
            <Text style={styles.scoreTitle}>FinScore</Text>
            <Text style={styles.scoreValue}>
              {displayScore}
              <Text style={styles.scoreMax}> / 100</Text>
            </Text>
          </View>
        )}
      </View>

      <View style={styles.rightContainer}>
        {isEmpty ? (
          <>
            <Text style={[styles.statusText, { color: colors.textMuted }]}>New</Text>
            <Text style={styles.emptySubtitle}>Add transaction</Text>
          </>
        ) : (
          <>
            <Text style={[styles.statusText, { color: scoreColor }]}>{status}</Text>
            {trendText ? (
              <Text style={styles.trendText} numberOfLines={1}>{trendText}</Text>
            ) : null}
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    height: 80,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pressedCard: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  leftContainer: {
    flex: 1.2,
    justifyContent: 'center',
    gap: 4,
  },
  rightContainer: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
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
  scoreRow: {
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
    fontSize: 20,
    fontWeight: '900',
  },
  scoreMax: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '900',
  },
  trendText: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  emptyTitle: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  emptySubtitle: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'right',
  },
});
