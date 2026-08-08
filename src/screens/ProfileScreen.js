import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import ExportDataModal from '../components/ExportDataModal';
import FinScoreCard from '../components/FinScoreCard';
import FinScoreDetailsModal from '../components/FinScoreDetailsModal';
import SectionHeader from '../components/SectionHeader';
import { formatMoney, getCurrentCycleStart } from '../data/dashboardData';
import { exportTransactionsToPDF } from '../data/exportService';
import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function ProfileScreen({
  budgetSummary,
  transactions = [],
  accounts = [],
  categories = [],
  currency = 'USD',
  finScoreData,
  previousCycleScore,
  insights = [],
  onToggleRecurringPaid,
  onNavigateToTab,
  onOpenProfile,
  onOpenSettings,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const [finScoreModalVisible, setFinScoreModalVisible] = useState(false);
  const [exportModalVisible, setExportModalVisible] = useState(false);

  // Export Data Handler
  const handleExportPDF = async (options = {}) => {
    await exportTransactionsToPDF({
      transactions,
      accounts,
      categories,
      currency,
      ...options,
    });
  };

  // Financial Snapshot Calculations
  const snapshotData = useMemo(() => {
    const netWorth = budgetSummary?.remainingBalance ?? 0;
    const monthlyIncome = budgetSummary?.income ?? 0;
    const monthlyExpenses = budgetSummary?.totalExpenses ?? 0;

    // Calculate Savings this month (transactions with category 'savings' in current cycle)
    const currentCycleStart = getCurrentCycleStart();
    const savingsThisMonth = (transactions || [])
      .filter((t) => t.createdAt >= currentCycleStart && t.category === 'savings' && t.type === 'expense')
      .reduce((sum, t) => sum + t.amountValue, 0);

    return {
      netWorth: formatMoney(netWorth),
      monthlyIncome: formatMoney(monthlyIncome),
      monthlyExpenses: formatMoney(monthlyExpenses),
      savingsThisMonth: formatMoney(savingsThisMonth),
    };
  }, [budgetSummary, transactions]);

  // Lifetime Statistics Calculations
  const lifetimeStats = useMemo(() => {
    const totalTransactions = transactions.length;

    const totalIncomeSum = transactions
      .filter((t) => t.type === 'income' || t.category === 'income')
      .reduce((sum, t) => sum + t.amountValue, 0);

    const totalExpensesSum = transactions
      .filter((t) => t.type !== 'income' && t.category !== 'income')
      .reduce((sum, t) => sum + t.amountValue, 0);

    const activeAccountsCount = accounts.length;

    return {
      totalTransactions,
      totalIncome: formatMoney(totalIncomeSum),
      totalExpenses: formatMoney(totalExpensesSum),
      activeAccountsCount,
    };
  }, [transactions, accounts]);

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Profile"
        subtitle="Personal Finance Hub"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Section 1: Profile Header */}
        <View style={[styles.card, styles.headerCard]}>
          <View style={styles.avatarContainer}>
            <Image
              source={require('../../assets/profile.png')}
              style={styles.avatar}
              resizeMode="contain"
            />
            <View style={styles.badgeOnline}>
              <Text style={styles.badgeOnlineText}>Offline Mode</Text>
            </View>
          </View>
          <Text style={styles.userName}>User</Text>
          <Text style={styles.userSubtitle}>Track your financial journey</Text>

          <Pressable
            style={({ pressed }) => [styles.editProfileBtn, pressed && styles.pressed]}
            onPress={() => {}}
          >
            <Text style={styles.editProfileBtnText}>Edit Profile</Text>
          </Pressable>
        </View>

        {/* Section 2: Financial Snapshot */}
        <View style={styles.section}>
          <SectionHeader title="Financial Snapshot" />
          <View style={styles.gridContainer}>
            <View style={[styles.gridCard, { borderLeftColor: colors.primary, borderLeftWidth: 4 }]}>
              <Text style={styles.gridLabel}>Net Worth</Text>
              <Text style={styles.gridValuePrimary}>{snapshotData.netWorth}</Text>
            </View>

            <View style={[styles.gridCard, { borderLeftColor: colors.blue, borderLeftWidth: 4 }]}>
              <Text style={styles.gridLabel}>Month Income</Text>
              <Text style={styles.gridValue}>{snapshotData.monthlyIncome}</Text>
            </View>

            <View style={[styles.gridCard, { borderLeftColor: colors.red, borderLeftWidth: 4 }]}>
              <Text style={styles.gridLabel}>Month Expenses</Text>
              <Text style={styles.gridValue}>{snapshotData.monthlyExpenses}</Text>
            </View>

            <View style={[styles.gridCard, { borderLeftColor: colors.amber, borderLeftWidth: 4 }]}>
              <Text style={styles.gridLabel}>Savings This Month</Text>
              <Text style={styles.gridValue}>{snapshotData.savingsThisMonth}</Text>
            </View>
          </View>
        </View>

        {/* Section 3: FinScore Card */}
        <View style={styles.section}>
          <FinScoreCard
            finScoreData={finScoreData}
            previousCycleScore={previousCycleScore}
            insights={insights}
            onPress={() => setFinScoreModalVisible(true)}
          />
        </View>

        {/* Section 4: Lifetime Statistics */}
        <View style={styles.section}>
          <SectionHeader title="Lifetime Statistics" />
          <View style={styles.statsCard}>
            <View style={styles.statRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{lifetimeStats.totalTransactions}</Text>
                <Text style={styles.statLabel}>Total Transactions</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{lifetimeStats.activeAccountsCount}</Text>
                <Text style={styles.statLabel}>Active Accounts</Text>
              </View>
            </View>
            <View style={styles.horizontalDivider} />
            <View style={styles.statRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.primary }]}>{lifetimeStats.totalIncome}</Text>
                <Text style={styles.statLabel}>Total Income</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.navy }]}>{lifetimeStats.totalExpenses}</Text>
                <Text style={styles.statLabel}>Total Expenses</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Section 5: Quick Actions */}
        <View style={styles.section}>
          <SectionHeader title="Quick Actions" />
          <View style={styles.quickActionsContainer}>
            {/* Working Actions */}
            <Pressable
              style={({ pressed }) => [styles.actionCard, pressed && styles.pressedCard]}
              onPress={() => onNavigateToTab && onNavigateToTab('manageAccounts')}
            >
              <View style={styles.actionIconContainer}>
                <Image source={require('../../assets/bank.png')} style={styles.actionIcon} resizeMode="contain" />
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionTitle}>Manage Accounts</Text>
                <Text style={styles.actionSubtitle}>Add or configure payment methods</Text>
              </View>
              <Text style={styles.actionChevron}>›</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.actionCard, pressed && styles.pressedCard]}
              onPress={() => onNavigateToTab && onNavigateToTab('recurringExpenses')}
            >
              <View style={styles.actionIconContainer}>
                <Image source={require('../../assets/reccuringexpenses.png')} style={styles.actionIcon} />
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionTitle}>Recurring Payments</Text>
                <Text style={styles.actionSubtitle}>Manage automated subscriptions & bills</Text>
              </View>
              <Text style={styles.actionChevron}>›</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.actionCard, pressed && styles.pressedCard]}
              onPress={() => setExportModalVisible(true)}
            >
              <View style={styles.actionIconContainer}>
                <Text style={styles.actionEmoji}>📤</Text>
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionTitle}>Export Data</Text>
                <Text style={styles.actionSubtitle}>Export financial report as PDF</Text>
              </View>
              <Text style={styles.actionChevron}>›</Text>
            </Pressable>

            <View style={[styles.actionCard, styles.actionCardDisabled]}>
              <View style={styles.actionIconContainerDisabled}>
                <Text style={styles.actionEmoji}>☁️</Text>
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionTitleDisabled}>Backup & Sync</Text>
                <Text style={styles.actionSubtitle}>Cloud backup and multi-device sync</Text>
              </View>
              <View style={styles.comingSoonBadge}>
                <Text style={styles.comingSoonBadgeText}>Coming Soon</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Section 6: Achievements */}
        <View style={styles.section}>
          <SectionHeader title="Achievements" />
          <View style={styles.card}>
            <View style={styles.achievementsGrid}>
              <View style={styles.achievementBadgeItem}>
                <Text style={styles.achievementEmoji}>🌟</Text>
                <Text style={styles.achievementTitle}>First Transaction</Text>
                <View style={styles.comingSoonMiniBadge}>
                  <Text style={styles.comingSoonMiniBadgeText}>Coming Soon</Text>
                </View>
              </View>

              <View style={styles.achievementBadgeItem}>
                <Text style={styles.achievementEmoji}>🏆</Text>
                <Text style={styles.achievementTitle}>Budget Master</Text>
                <View style={styles.comingSoonMiniBadge}>
                  <Text style={styles.comingSoonMiniBadgeText}>Coming Soon</Text>
                </View>
              </View>

              <View style={styles.achievementBadgeItem}>
                <Text style={styles.achievementEmoji}>💰</Text>
                <Text style={styles.achievementTitle}>Saver</Text>
                <View style={styles.comingSoonMiniBadge}>
                  <Text style={styles.comingSoonMiniBadgeText}>Coming Soon</Text>
                </View>
              </View>

              <View style={styles.achievementBadgeItem}>
                <Text style={styles.achievementEmoji}>🔥</Text>
                <Text style={styles.achievementTitle}>Streak</Text>
                <View style={styles.comingSoonMiniBadge}>
                  <Text style={styles.comingSoonMiniBadgeText}>Coming Soon</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* FinScore Details Modal */}
      <FinScoreDetailsModal
        visible={finScoreModalVisible}
        onClose={() => setFinScoreModalVisible(false)}
        finScoreData={finScoreData}
        insights={insights}
        onToggleRecurringPaid={onToggleRecurringPaid}
        onNavigateToTab={onNavigateToTab}
      />

      {/* Export Data Modal */}
      <ExportDataModal
        visible={exportModalVisible}
        onClose={() => setExportModalVisible(false)}
        onExportPDF={handleExportPDF}
        transactions={transactions}
      />
    </View>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl * 2,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.xs,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  headerCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  avatarContainer: {
    position: 'relative',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
  },
  badgeOnline: {
    position: 'absolute',
    bottom: -6,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  badgeOnlineText: {
    color: colors.primaryDark,
    fontSize: 10,
    fontWeight: '800',
  },
  userName: {
    color: colors.navy,
    fontSize: 24,
    fontWeight: '900',
  },
  userSubtitle: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  editProfileBtn: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  editProfileBtnText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  gridCard: {
    flex: 1,
    minWidth: '45%',
    padding: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  gridLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  gridValuePrimary: {
    color: colors.primaryDark,
    fontSize: 18,
    fontWeight: '900',
  },
  gridValue: {
    color: colors.navy,
    fontSize: 17,
    fontWeight: '800',
  },
  statsCard: {
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '900',
  },
  statLabel: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: colors.border,
  },
  horizontalDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  quickActionsContainer: {
    gap: spacing.sm,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    gap: spacing.md,
  },
  pressedCard: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  actionCardDisabled: {
    opacity: 0.75,
    backgroundColor: isDark ? colors.surfaceMuted : '#F8FAF9',
  },
  actionIconContainer: {
    width: 42,
    height: 42,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIconContainerDisabled: {
    width: 42,
    height: 42,
    borderRadius: radii.sm,
    backgroundColor: isDark ? colors.border : '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIcon: {
    width: 44,
    height: 44,
    resizeMode: 'contain',
  },
  actionEmoji: {
    fontSize: 18,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionTitle: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  actionTitleDisabled: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '800',
  },
  actionSubtitle: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  actionChevron: {
    color: colors.textMuted,
    fontSize: 22,
    fontWeight: '600',
  },
  comingSoonBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.sm,
    backgroundColor: isDark ? colors.amberSoft : '#FEF3C7',
    borderWidth: 1,
    borderColor: isDark ? colors.amberBorder : '#F59E0B',
  },
  comingSoonBadgeText: {
    color: isDark ? colors.amber : '#92400E',
    fontSize: 10,
    fontWeight: '800',
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  achievementBadgeItem: {
    flex: 1,
    minWidth: '40%',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  achievementEmoji: {
    fontSize: 28,
    marginBottom: spacing.xs,
  },
  achievementTitle: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  comingSoonMiniBadge: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radii.sm,
    backgroundColor: '#FEF3C7',
  },
  comingSoonMiniBadgeText: {
    color: '#92400E',
    fontSize: 9,
    fontWeight: '800',
  },
});
};
