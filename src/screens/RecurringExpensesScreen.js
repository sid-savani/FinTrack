import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import AppHeader from '../components/AppHeader';
import SectionHeader from '../components/SectionHeader';
import RecurringExpenseModal from '../components/RecurringExpenseModal';
import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { formatMoney, getDueDateStatus } from '../data/dashboardData';

const RecurringExpensesScreen = forwardRef(function RecurringExpensesScreen({
  recurringExpenses = [],
  categories = [],
  accounts = [],
  currentCycleStart,
  remainingBalance = 0,
  onSaveRecurringExpense,
  onUpdateRecurringExpense,
  onDeleteRecurringExpense,
  onToggleRecurringPaid,
  onOpenProfile,
  onOpenSettings,
  modalVisible,
  setModalVisible,
  editingExpense,
  setEditingExpense,
}, ref) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const flatListRef = useRef(null);

  useImperativeHandle(ref, () => ({
    scrollToTop() {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    }
  }));

  // Selection mode states
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Helper: Get category info (color, title)
  const getCategoryInfo = (catId) => {
    const cat = categories.find((c) => c.id === catId);
    return {
      title: cat?.title || 'Bills',
      color: cat?.color || colors.primary,
    };
  };

  // Calculations for Summary Header
  const totalAmount = recurringExpenses.reduce((sum, item) => sum + item.amountValue, 0);
  
  const paidExpenses = recurringExpenses.filter(
    (item) => item.lastPaidCycleStart && item.lastPaidCycleStart >= currentCycleStart
  );
  const paidAmount = paidExpenses.reduce((sum, item) => sum + item.amountValue, 0);
  const remainingAmount = Math.max(0, totalAmount - paidAmount);

  const handleEditPress = (expense) => {
    setEditingExpense(expense);
    setModalVisible(true);
  };

  const handleAddPress = () => {
    setEditingExpense(null);
    setModalVisible(true);
  };

  const handleDeletePress = (expense) => {
    Alert.alert(
      'Delete Recurring Expense',
      `Are you sure you want to delete "${expense.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteRecurringExpense(expense.id),
        },
      ]
    );
  };

  const handleCancelSelection = () => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;

    Alert.alert(
      'Delete Selected?',
      `Are you sure you want to delete the ${selectedIds.size} selected recurring expenses?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: () => {
            const idsToDelete = Array.from(selectedIds);
            onDeleteRecurringExpense(idsToDelete);
            handleCancelSelection();
          },
        },
      ]
    );
  };

  const handleRecurringPress = (item) => {
    if (isSelectionMode) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(item.id)) {
          next.delete(item.id);
        } else {
          next.add(item.id);
        }
        return next;
      });
    } else {
      handleEditPress(item);
    }
  };

  const handleRecurringLongPress = (item) => {
    setIsSelectionMode(true);
    setSelectedIds(new Set([item.id]));
  };

  const renderExpenseItem = ({ item }) => {
    const isPaid = item.lastPaidCycleStart && item.lastPaidCycleStart >= currentCycleStart;
    const catInfo = getCategoryInfo(item.category);
    const accountInfo = accounts.find((a) => a.id === (item.accountId || 'bank'));
    const isSelected = selectedIds.has(item.id);
    
    // Calculate status and next pay due dates
    const dueStatus = getDueDateStatus(item, currentCycleStart);

    // Balance checks:
    // 1. If unpaid and current balance is less than the bill amount -> Insufficient balance
    // 2. If paid and balance is negative -> Account went negative to pay this
    const isBalanceInsufficient = !isPaid && remainingBalance < item.amountValue;
    const isOverdrawnPaid = isPaid && remainingBalance < 0;

    let badgeBg = isDark ? colors.surfaceMuted : '#F3F4F6';
    let badgeTextColor = colors.textMuted;
    
    if (dueStatus.status === 'paid') {
      badgeBg = colors.successSoft;
      badgeTextColor = colors.primaryDark;
    } else if (dueStatus.status === 'overdue') {
      badgeBg = isDark ? colors.redSoft : '#FEE2E2';
      badgeTextColor = isDark ? colors.red : '#B91C1C';
    } else if (dueStatus.status === 'due_today' || dueStatus.status === 'due_tomorrow') {
      badgeBg = isDark ? colors.amberSoft : '#FEF3C7';
      badgeTextColor = isDark ? colors.amber : '#B45309';
    }

    return (
      <TouchableOpacity
        onPress={() => handleRecurringPress(item)}
        onLongPress={() => handleRecurringLongPress(item)}
        activeOpacity={0.7}
        style={[styles.card, isPaid && styles.cardPaid, isSelected && styles.cardSelected]}
      >
        <View style={[styles.categoryIndicator, { backgroundColor: catInfo.color }]} />
        
        <View style={styles.cardContent}>
          {isSelectionMode && (
            <View style={[styles.checkboxContainer, isSelected && styles.checkboxSelected]}>
              {isSelected && <View style={styles.checkboxInner} />}
            </View>
          )}

          <View style={styles.infoSection}>
            {/* Top Row: Expense Name & Amount */}
            <View style={styles.topRow}>
              <View style={styles.nameBadgeContainer}>
                <Text numberOfLines={1} style={styles.itemName}>
                  {item.name}
                </Text>
                
                {/* Due Date Status Badge */}
                <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
                  <Text style={[styles.statusBadgeText, { color: badgeTextColor }]}>
                    {dueStatus.label}
                  </Text>
                </View>
              </View>

              <Text style={styles.itemAmount}>{formatMoney(item.amountValue)}</Text>
            </View>

            {/* Second Row: Category • Account */}
            <View style={styles.metaRow}>
              <View style={[styles.categoryDot, { backgroundColor: catInfo.color }]} />
              <Text style={styles.categoryName}>{catInfo.title}</Text>
              {accountInfo && (
                <>
                  <Text style={styles.bullet}>•</Text>
                  <View style={[styles.accountBadge, { backgroundColor: `${accountInfo.color}18` }]}>
                    <Text style={[styles.accountBadgeText, { color: accountInfo.color }]}>
                      {accountInfo.title}
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* Third Row: Due information */}
            <View style={styles.dueRow}>
              <Text style={styles.dueText}>{dueStatus.subLabel}</Text>
            </View>

            {/* Warnings Area */}
            {isBalanceInsufficient && (
              <View style={[styles.warningBadge, styles.warningInsufficient]}>
                <Text style={styles.warningBadgeText}>⚠️ Insufficient Balance to Autopay</Text>
              </View>
            )}
            {isOverdrawnPaid && (
              <View style={[styles.warningBadge, styles.warningOverdrawn]}>
                <Text style={styles.warningBadgeText}>⚠️ Account Overdrawn (Low Funds)</Text>
              </View>
            )}
          </View>

          {/* Manual Payment Trigger Switch */}
          <TouchableOpacity
            onPress={() => {
              if (isSelectionMode) {
                handleRecurringPress(item);
              } else {
                onToggleRecurringPaid(item.id);
              }
            }}
            style={[
              styles.paymentToggleBtn,
              isPaid ? styles.paymentTogglePaid : styles.paymentToggleUnpaid,
            ]}
            accessibilityRole="checkbox"
            accessibilityLabel={`Mark ${item.name} as ${isPaid ? 'unpaid' : 'paid'}`}
          >
            <Text style={[styles.paymentToggleCheck, isPaid && styles.paymentToggleCheckPaid]}>
              {isPaid ? '✓' : ''}
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Recurring"
        subtitle="Manage regular payments"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />

      {isSelectionMode && (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionTitle}>{selectedIds.size} Selected</Text>
          <View style={styles.selectionActions}>
            <TouchableOpacity
              onPress={handleCancelSelection}
              style={styles.selectionCancelButton}
            >
              <Text style={styles.selectionCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleBulkDelete}
              disabled={selectedIds.size === 0}
              style={[
                styles.selectionDeleteButton,
                selectedIds.size === 0 && styles.disabledButton,
              ]}
            >
              <Text style={styles.selectionDeleteText}>Delete ({selectedIds.size})</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.container}>
        {/* Insufficient Funds Global Alert Banner */}
        {remainingBalance < 0 && (
          <View style={styles.globalWarningBanner}>
            <Text style={styles.globalWarningText}>
              ⚠️ Account balance is overdrawn: {formatMoney(remainingBalance)}. Missed autopays will still register but might fail at your bank.
            </Text>
          </View>
        )}

        {/* Cycle Summary Header Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeaderRow}>
            <Text style={styles.summaryLabel}>Total Recurring Bills</Text>
            <Text style={styles.summaryTotalValue}>{formatMoney(totalAmount)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <View style={styles.summaryCol}>
              <Text style={styles.summarySubLabel}>Paid This Cycle</Text>
              <Text style={[styles.summarySubValue, { color: colors.primaryDark }]}>
                {formatMoney(paidAmount)}
              </Text>
            </View>
            <View style={styles.summaryColRight}>
              <Text style={styles.summarySubLabel}>Remaining Due</Text>
              <Text style={[styles.summarySubValue, { color: remainingAmount > 0 ? '#D97706' : colors.textMuted }]}>
                {formatMoney(remainingAmount)}
              </Text>
            </View>
          </View>
        </View>

        {/* Section Header */}
        <SectionHeader
          title="Recurring Expenses List"
          actionLabel="+ Add Recurring"
          onActionPress={handleAddPress}
          actionStyle={styles.headerAddBtn}
          actionTextStyle={styles.headerAddBtnText}
          titleStyle={styles.headerTitleText}
        />

        {/* List of Recurring Expenses */}
        {recurringExpenses.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🔁</Text>
            <Text style={styles.emptyTitle}>No recurring expenses yet</Text>
            <Text style={styles.emptySubtitle}>
              Track subscriptions, bills, rent, and regular payments in one place to avoid missed due dates.
            </Text>
            <TouchableOpacity onPress={handleAddPress} style={styles.emptyCtaBtn} activeOpacity={0.8}>
              <Text style={styles.emptyCtaText}>+ Add First Recurring Expense</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={recurringExpenses}
            keyExtractor={(item) => item.id}
            renderItem={renderExpenseItem}
            extraData={selectedIds}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <RecurringExpenseModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        expense={editingExpense}
        categories={categories}
        accounts={accounts}
        onSaveExpense={onSaveRecurringExpense}
        onUpdateExpense={onUpdateRecurringExpense}
      />
    </View>
  );
});

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    gap: spacing.lg,
  },
  globalWarningBanner: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    ...shadows.card,
  },
  globalWarningText: {
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
    textAlign: 'center',
  },
  summaryCard: {
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: '#CBEADF',
    ...shadows.card,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.xs,
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryTotalValue: {
    color: colors.primaryDark,
    fontSize: 24,
    fontWeight: '900',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#CBEADF',
    marginBottom: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryCol: {
    flex: 1,
  },
  summaryColRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  summarySubLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  summarySubValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerTitleText: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerAddBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.sm,
  },
  headerAddBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  listContent: {
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  card: {
    flexDirection: 'row',
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.card,
  },
  cardPaid: {
    opacity: 0.78,
    borderColor: colors.border,
    backgroundColor: isDark ? colors.surfaceMuted : '#FAFDFB',
  },
  categoryIndicator: {
    width: 5,
    height: '100%',
  },
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 2,
    gap: spacing.sm,
  },
  infoSection: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nameBadgeContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginRight: spacing.sm,
  },
  itemName: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  itemAmount: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  categoryName: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  bullet: {
    color: colors.textMuted,
    fontSize: 11,
  },
  accountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dueRow: {
    marginTop: 1,
  },
  dueText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  warningBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 2,
  },
  warningInsufficient: {
    backgroundColor: isDark ? colors.amberSoft : '#FFFBEB',
    borderColor: isDark ? colors.amberBorder : '#FEF3C7',
    borderWidth: 0.5,
  },
  warningOverdrawn: {
    backgroundColor: isDark ? colors.redSoft : '#FEF2F2',
    borderColor: isDark ? colors.redBorder : '#FEE2E2',
    borderWidth: 0.5,
  },
  warningBadgeText: {
    color: isDark ? colors.amber : '#B45309',
    fontSize: 9,
    fontWeight: '800',
  },
  paymentToggleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  paymentToggleUnpaid: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  paymentTogglePaid: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  paymentToggleCheck: {
    color: 'transparent',
    fontSize: 14,
    fontWeight: '900',
  },
  paymentToggleCheckPaid: {
    color: '#FFFFFF',
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: isDark ? colors.mintBorder : '#CBEADF',
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    ...shadows.card,
  },
  emptyEmoji: {
    fontSize: 42,
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: spacing.lg,
  },
  emptyCtaBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    width: '100%',
  },
  emptyCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  cardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: isDark ? colors.surfaceMuted : '#FAFDFB',
  },
  checkboxContainer: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    ...shadows.card,
  },
  selectionTitle: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
  },
  selectionActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  selectionCancelButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectionCancelText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '800',
  },
  selectionDeleteButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: isDark ? colors.redSoft : '#FFE7EB',
    borderWidth: 1,
    borderColor: isDark ? colors.redBorder : '#FDBCC5',
  },
  selectionDeleteText: {
    color: isDark ? colors.red : '#D62F4C',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.5,
  },
});
};

export default RecurringExpensesScreen;
