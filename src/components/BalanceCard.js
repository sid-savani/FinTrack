import { useEffect, useRef } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, shadows, spacing } from '../theme/theme';
import { formatMoney } from '../data/dashboardData';

const getColorScheme = (income, remaining) => {
  if (remaining < 0) {
    return {
      barColor: '#991B1B',
      badgeBg: '#FEE2E2',
      badgeText: '#991B1B',
      text: 'Overspent',
    };
  }
  if (income === 0) {
    return {
      barColor: '#DDE8E2',
      badgeBg: '#F3F7F4',
      badgeText: '#61738A',
      text: '0% left',
    };
  }
  const ratio = remaining / income;
  const percent = Math.round(ratio * 100);
  if (ratio > 0.7) {
    return {
      barColor: '#10B981',
      badgeBg: '#DDF7EA',
      badgeText: '#0F766E',
      text: `${percent}% left`,
    };
  }
  if (ratio >= 0.3) {
    return {
      barColor: '#FBBF24',
      badgeBg: '#FEF3C7',
      badgeText: '#B45309',
      text: `${percent}% left`,
    };
  }
  return {
    barColor: '#EF7185',
    badgeBg: '#FEE2E2',
    badgeText: '#B91C1C',
    text: `${percent}% left`,
  };
};

export default function BalanceCard({ summary, onPress }) {
  const {
    income = 0,
    totalExpenses = 0,
    remainingBalance = 0,
    currentCycleRemaining = 0,
  } = summary || {};

  const clampedProgress = income > 0 ? Math.max(0, Math.min(1, currentCycleRemaining / income)) : 0;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: clampedProgress,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [clampedProgress]);

  const widthInterpolation = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const scheme = getColorScheme(income, currentCycleRemaining);

  let supportingText = '';
  if (income === 0 && totalExpenses === 0) {
    supportingText = 'Add income to start tracking your finances.';
  } else if (currentCycleRemaining < 0) {
    supportingText = `Overspent by ${formatMoney(Math.abs(currentCycleRemaining))}`;
  } else if (totalExpenses === income) {
    supportingText = 'All income has been allocated.';
  } else {
    supportingText = `${formatMoney(totalExpenses)} spent of ${formatMoney(income)} income this cycle`;
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressedCard,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.label}>Money Remaining</Text>
          <View style={[styles.badge, { backgroundColor: scheme.badgeBg }]}>
            <Text style={[styles.badgeText, { color: scheme.badgeText }]}>{scheme.text}</Text>
          </View>
        </View>
        <View style={styles.iconWrap}>
          <Image source={require('../../assets/wallet.png')} style={styles.icon} resizeMode="contain" />
        </View>
      </View>

      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.amount}>
        {formatMoney(remainingBalance)}
      </Text>

      <View style={styles.progressSection}>
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressBar,
              {
                width: widthInterpolation,
                backgroundColor: scheme.barColor,
              },
            ]}
          />
        </View>
        <Text style={styles.supportingText}>{supportingText}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: '#CBEADF',
    ...shadows.card,
    gap: spacing.md,
  },
  pressedCard: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  label: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  amount: {
    color: colors.primaryDark,
    fontSize: 34,
    fontWeight: '900',
  },
  iconWrap: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.successSoft,
    marginLeft: spacing.md,
  },
  icon: {
    width: 28,
    height: 28,
  },
  progressSection: {
    gap: spacing.sm,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  supportingText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
});
