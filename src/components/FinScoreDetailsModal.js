import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { getScoreDetails } from '../data/finScoreService';
import { formatMoney } from '../data/dashboardData';

const SCREEN_HEIGHT = Dimensions.get('window').height;

export default function FinScoreDetailsModal({
  visible,
  onClose,
  finScoreData,
  insights = [],
  onToggleRecurringPaid,
  onNavigateToTab,
  onPressQuickSave,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const { score, isEmpty, status, breakdown = [] } = finScoreData || {};

  const [shouldRender, setShouldRender] = useState(visible);
  const anim = useRef(new Animated.Value(0)).current;

  // Slide-up animations
  useEffect(() => {
    if (visible) {
      setShouldRender(true);
    } else if (shouldRender) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setShouldRender(false);
        }
      });
    }
  }, [visible, shouldRender, anim]);

  useEffect(() => {
    if (shouldRender && visible) {
      Animated.timing(anim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }).start();
    }
  }, [shouldRender, visible, anim]);

  if (!shouldRender) return null;

  const backdropOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.45],
  });

  const sheetTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT, 0],
  });

  const scoreDetails = getScoreDetails(score);

  const handleCtaPress = (insight) => {
    if (!insight.ctaAction) return;
    const { type } = insight.ctaAction;
    
    // Close modal first
    onClose();

    // Trigger action after minor delay for transition smoothness
    setTimeout(() => {
      if (type === 'QUICK_SAVE' && onPressQuickSave) {
        onPressQuickSave(insight.ctaAction.goal);
      } else if (type === 'PAY_BILL' && onToggleRecurringPaid) {
        onToggleRecurringPaid(insight.ctaAction.billId);
      } else if (type === 'NAVIGATE' && onNavigateToTab) {
        onNavigateToTab(insight.ctaAction.target);
      }
    }, 150);
  };

  return (
    <Modal
      transparent
      visible={true}
      onRequestClose={onClose}
      animationType="none"
    >
      <View style={styles.modalOverlay}>
        <Animated.View
          style={[
            styles.modalBackdrop,
            { opacity: backdropOpacity },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: sheetTranslateY }] },
          ]}
        >
          {/* Drag Handle Indicator */}
          <View style={styles.dragHandle} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Financial Health</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Large Score Card */}
            <View style={styles.scoreContainer}>
              {isEmpty ? (
                <>
                  <Text style={styles.emptyTitle}>Let's get started!</Text>
                  <Text style={styles.emptySubtitle}>
                    Add transactions to calculate your first FinScore and receive actionable advice.
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.scoreNumber}>
                    {score}
                    <Text style={styles.scoreMax}> / 100</Text>
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: scoreDetails.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: scoreDetails.color }]}>
                      {status}
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* Divider */}
            <View style={styles.divider} />

            {/* Score Breakdown Section */}
            {!isEmpty && breakdown.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Score Breakdown</Text>
                <View style={styles.breakdownList}>
                  {breakdown.map((item) => {
                    const badgeColor = item.isPositive ? '#DDF7EA' : '#FEE2E2';
                    const textColor = item.isPositive ? '#0F766E' : '#B91C1C';
                    return (
                      <View key={item.key} style={styles.breakdownRow}>
                        <View style={styles.breakdownLeft}>
                          <Text style={styles.breakdownLabel}>{item.label}</Text>
                          <Text style={styles.breakdownSub}>{item.subLabel}</Text>
                        </View>
                        <View style={[styles.scoreBadge, { backgroundColor: badgeColor }]}>
                          <Text style={[styles.scoreBadgeText, { color: textColor }]}>
                            {item.value}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
                {/* Divider */}
                <View style={styles.divider} />
              </View>
            )}

            {/* How to Improve Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>How to Improve</Text>
              <View style={styles.recommendationsList}>
                {insights.map((insight) => {
                  let cardStyle = styles.recCardLow;
                  let badgeStyle = styles.badgeLow;
                  let badgeText = '💰 LOW';

                  if (insight.priority === 'HIGH') {
                    cardStyle = styles.recCardHigh;
                    badgeStyle = styles.badgeHigh;
                    badgeText = '🔥 HIGH PRIORITY';
                  } else if (insight.priority === 'MEDIUM') {
                    cardStyle = styles.recCardMedium;
                    badgeStyle = styles.badgeMedium;
                    badgeText = '⚠️ MEDIUM';
                  } else {
                    if (insight.icon === '🏁') badgeText = '🏁 LOW';
                    else if (insight.icon === '📊') badgeText = '📊 LOW';
                    else if (insight.icon === '📈') badgeText = '📈 LOW';
                    else if (insight.icon === '🎉') badgeText = '🎉 MOTIVATIONAL';
                  }

                  return (
                    <View key={insight.id} style={[styles.recCard, cardStyle]}>
                      {/* Priority Tag */}
                      <View style={styles.cardHeaderRow}>
                        <View style={[styles.priorityBadge, badgeStyle]}>
                          <Text style={styles.priorityBadgeText}>{badgeText}</Text>
                        </View>
                        {insight.estimatedScoreGain > 0 && (
                          <View style={styles.scoreImpactBadge}>
                            <Text style={styles.scoreImpactText}>
                              +{insight.estimatedScoreGain} FinScore
                            </Text>
                          </View>
                        )}
                      </View>

                      {/* Content Row */}
                      <View style={styles.cardBody}>
                        <Text style={styles.cardIcon}>{insight.icon}</Text>
                        <View style={styles.cardTexts}>
                          <Text style={styles.cardTitle}>{insight.title}</Text>
                          <Text style={styles.cardDescription}>{insight.description}</Text>
                        </View>
                      </View>

                      {/* CTA Action button */}
                      {insight.cta && (
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => handleCtaPress(insight)}
                          style={styles.cardCtaButton}
                        >
                          <Text style={styles.cardCtaText}>{insight.cta}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Action Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onClose}
            style={styles.actionBtn}
          >
            <Text style={styles.actionBtnText}>Got it</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0B1F33',
  },
  sheet: {
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.85,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl : spacing.xl,
    ...shadows.card,
  },
  dragHandle: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.navy,
  },
  closeText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  scrollContent: {
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  scoreContainer: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  scoreNumber: {
    fontSize: 48,
    fontWeight: '900',
    color: colors.navy,
  },
  scoreMax: {
    fontSize: 20,
    color: colors.textMuted,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  statusBadgeText: {
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  breakdownList: {
    gap: spacing.md,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  breakdownLeft: {
    gap: 2,
  },
  breakdownLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.navy,
  },
  breakdownSub: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  scoreBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
  },
  scoreBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  recommendationsList: {
    gap: spacing.md,
  },
  recCard: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  recCardHigh: {
    borderColor: '#FFD1D8',
    backgroundColor: '#FFF5F6',
  },
  recCardMedium: {
    borderColor: '#FFE8B6',
    backgroundColor: '#FFFDF5',
  },
  recCardLow: {
    borderColor: '#CBEADF',
    backgroundColor: '#FAFDFB',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  badgeHigh: {
    backgroundColor: '#FEE2E2',
  },
  badgeMedium: {
    backgroundColor: '#FEF3C7',
  },
  badgeLow: {
    backgroundColor: '#D1FAE5',
  },
  priorityBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.navy,
    letterSpacing: 0.3,
  },
  scoreImpactBadge: {
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  scoreImpactText: {
    color: '#0F766E',
    fontSize: 9,
    fontWeight: '800',
  },
  cardBody: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  cardIcon: {
    fontSize: 24,
    marginTop: 2,
  },
  cardTexts: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.navy,
  },
  cardDescription: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    lineHeight: 16,
  },
  cardCtaButton: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    marginTop: 2,
  },
  cardCtaText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  actionBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.navy,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.xl,
  },
});
};
