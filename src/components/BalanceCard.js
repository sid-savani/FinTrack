import { useEffect, useMemo, useRef } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { formatMoney } from '../data/dashboardData';

const getColorScheme = (income, remaining, frequency = 'monthly', isDark = false) => {
  if (remaining < 0) {
    return {
      barColor: '#EF4444',
      badgeBg: isDark ? '#3D1C20' : '#FEE2E2',
      badgeText: isDark ? '#F87171' : '#991B1B',
      text: 'Overspent',
    };
  }
  if (income === 0) {
    return {
      barColor: isDark ? '#263545' : '#DDE8E2',
      badgeBg: isDark ? '#16212B' : '#F3F7F4',
      badgeText: isDark ? '#A8B5C3' : '#61738A',
      text: `0% of ${frequency} income left`,
    };
  }
  const ratio = remaining / income;
  const percent = Math.round(ratio * 100);
  if (ratio > 0.7) {
    return {
      barColor: '#10B981',
      badgeBg: isDark ? '#13382C' : '#DDF7EA',
      badgeText: isDark ? '#34D399' : '#0F766E',
      text: `${percent}% of ${frequency} income left`,
    };
  }
  if (ratio >= 0.3) {
    return {
      barColor: '#FBBF24',
      badgeBg: isDark ? '#332B19' : '#FEF3C7',
      badgeText: isDark ? '#FBBF24' : '#B45309',
      text: `${percent}% of ${frequency} income left`,
    };
  }
  return {
    barColor: '#EF7185',
    badgeBg: isDark ? '#3D1C20' : '#FEE2E2',
    badgeText: isDark ? '#F87171' : '#B91C1C',
    text: `${percent}% of ${frequency} income left`,
  };
};

export default function BalanceCard({ summary, incomeSchedule = {}, onPress }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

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

  const frequency = (incomeSchedule?.frequency || 'Monthly').toLowerCase();
  const scheme = getColorScheme(income, currentCycleRemaining, frequency, isDark);

  const remainingPercent = income > 0 ? Math.round((currentCycleRemaining / income) * 100) : 0;
  const bottomText = `${formatMoney(totalExpenses)} spent • ${remainingPercent}% remaining`;

  const CardComponent = onPress ? Pressable : View;
  const cardStyle = onPress
    ? ({ pressed }) => [styles.card, pressed && styles.pressedCard]
    : styles.card;

  return (
    <CardComponent onPress={onPress} style={cardStyle}>
      <View style={styles.header}>
        <View style={styles.balanceInfo}>
          <Text style={styles.label}>Available Balance</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.amount}>
            {formatMoney(remainingBalance)}
          </Text>
        </View>
        <View style={styles.iconWrap}>
          <Image source={require('../../assets/wallet.png')} style={styles.icon} resizeMode="contain" />
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.progressSection}>
        <Text style={styles.sectionHeader}>Current Month</Text>
        <View style={styles.incomeRow}>
          <Text style={styles.incomeLabel}>Available this month:</Text>
          <Text style={styles.incomeValue}>{formatMoney(currentCycleRemaining)}</Text>
        </View>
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
        <Text style={styles.supportingText}>{bottomText}</Text>
      </View>
    </CardComponent>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
    card: {
      padding: spacing.xl,
      borderRadius: radii.lg,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.mintBorder,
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
    balanceInfo: {
      flex: 1,
      gap: spacing.xs,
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
    divider: {
      height: 1,
      backgroundColor: colors.border,
    },
    progressSection: {
      gap: spacing.sm,
    },
    sectionHeader: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    incomeRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: spacing.xs,
    },
    incomeLabel: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '600',
    },
    incomeValue: {
      color: colors.primaryDark,
      fontSize: 18,
      fontWeight: '800',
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
};
