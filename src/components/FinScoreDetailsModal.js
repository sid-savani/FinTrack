import { useEffect, useRef, useState } from 'react';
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

import { colors, radii, shadows, spacing } from '../theme/theme';
import { getScoreDetails } from '../data/finScoreService';

const SCREEN_HEIGHT = Dimensions.get('window').height;

export default function FinScoreDetailsModal({ visible, onClose, finScoreData }) {
  const { score, isEmpty, status, breakdown = [], recommendations = [] } = finScoreData || {};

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
                {recommendations.map((rec, index) => (
                  <View key={index} style={styles.recItem}>
                    <View style={styles.recIconContainer}>
                      <Text style={styles.recIcon}>💡</Text>
                    </View>
                    <Text style={styles.recText}>{rec}</Text>
                  </View>
                ))}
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

const styles = StyleSheet.create({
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
    gap: spacing.sm,
  },
  recItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFDFB',
    borderWidth: 1,
    borderColor: '#CBEADF',
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  recIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recIcon: {
    fontSize: 16,
  },
  recText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 18,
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
