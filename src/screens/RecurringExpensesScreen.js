import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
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
import { colors, radii, shadows, spacing } from '../theme/theme';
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

    let badgeBg = '#F3F4F6';
    let badgeTextColor = colors.textMuted;
    
    if (dueStatus.status === 'paid') {
      badgeBg = colors.successSoft;
      badgeTextColor = colors.primaryDark;
    } else if (dueStatus.status === 'overdue') {
      badgeBg = '#FEE2E2';
      badgeTextColor = '#B91C1C';
    } else if (dueStatus.status === 'due_today' || dueStatus.status === 'due_tomorrow') {
      badgeBg = '#FEF3C7';
      badgeTextColor = '#B45309';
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
            <View style={styles.titleRow}>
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

            <View style={styles.metaRow}>
              <View style={[styles.categoryDot, { backgroundColor: catInfo.color }]} />
              <Text style={styles.categoryName}>{catInfo.title}</Text>
              {accountInfo && (
                <>
                  <Text style={styles.bullet}>•</Text>
                  <View style={[styles.accountBadge, { backgroundColor: `${accountInfo.color}22` }]}>
                    <Text style={[styles.accountBadgeText, { color: accountInfo.color }]}>
                      {accountInfo.title}
                    </Text>
                  </View>
                </>
              )}
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.metaText}>{dueStatus.subLabel}</Text>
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

          <View style={styles.actionSection}>
            <Text style={styles.itemAmount}>{formatMoney(item.amountValue)}</Text>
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
              styles.checkbox,
              isPaid ? styles.checkboxPaid : styles.checkboxUnpaid,
            ]}
            accessibilityRole="checkbox"
            accessibilityLabel={`Mark ${item.name} as ${isPaid ? 'unpaid' : 'paid'}`}
          >
            {isPaid ? <Text style={styles.checkboxCheck}>✓</Text> : null}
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
          <View style={styles.summaryTitleContainer}>
            <Text style={styles.summaryLabel}>Total Recurring Bills</Text>
            <Text style={styles.summaryTotalValue}>{formatMoney(totalAmount)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <View style={styles.summaryCol}>
              <Text style={styles.summarySubLabel}>Paid This Cycle</Text>
              <Text style={[styles.summarySubValue, { color: colors.primaryDark }]}>
                {formatMoney(paidAmount)}
              </Text>
            </View>
            <View style={styles.summaryCol}>
              <Text style={styles.summarySubLabel}>Remaining Due</Text>
              <Text style={[styles.summarySubValue, { color: remainingAmount > 0 ? colors.amber : colors.textMuted }]}>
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
        />

        {/* List of Recurring Expenses */}
        {recurringExpenses.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No recurring expenses</Text>
            <Text style={styles.emptySubtitle}>
              Tap "+ Add Recurring" above to add Netflix, Rent, Wifi, or other subscriptions.
            </Text>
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

const styles = StyleSheet.create({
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
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: '#CBEADF',
    ...shadows.card,
    gap: spacing.md,
  },
  summaryTitleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
  summaryTotalValue: {
    color: colors.primaryDark,
    fontSize: 24,
    fontWeight: '900',
  },
  divider: {
    height: 1,
    backgroundColor: '#CBEADF',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryCol: {
    flex: 1,
    gap: 4,
  },
  summarySubLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  summarySubValue: {
    fontSize: 18,
    fontWeight: '800',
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
    backgroundColor: '#FAFDFB',
  },
  categoryIndicator: {
    width: 6,
    height: '100%',
  },
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  infoSection: {
    flex: 1,
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  itemName: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '800',
    flexShrink: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryName: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  bullet: {
    color: colors.textMuted,
    fontSize: 11,
  },
  metaText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  warningBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 2,
  },
  warningInsufficient: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FEF3C7',
    borderWidth: 0.5,
  },
  warningOverdrawn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FEE2E2',
    borderWidth: 0.5,
  },
  warningBadgeText: {
    color: '#B45309',
    fontSize: 9,
    fontWeight: '800',
  },
  actionSection: {
    alignItems: 'flex-end',
    alignSelf: 'flex-start',
    paddingTop: 2,
  },
  itemAmount: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  checkbox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxUnpaid: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  checkboxPaid: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  checkboxCheck: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    marginTop: -2,
  },
  emptyState: {
    padding: spacing.xl,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  emptyTitle: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '800',
  },
  emptySubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 16,
  },
  accountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 90,
  },
  accountBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FAFDFB',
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
    backgroundColor: '#FFE7EB',
    borderWidth: 1,
    borderColor: '#FDBCC5',
  },
  selectionDeleteText: {
    color: '#D62F4C',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.5,
  },
});

export default RecurringExpensesScreen;
