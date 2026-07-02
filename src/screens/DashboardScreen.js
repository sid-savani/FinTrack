import { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import AppHeader from '../components/AppHeader';
import BalanceCard from '../components/BalanceCard';
import BudgetSummary from '../components/BudgetSummary';
import BudgetOverview from '../components/BudgetOverview';
import RecentTransactions from '../components/RecentTransactions';
import TipCard from '../components/TipCard';
import GoalModal from '../components/GoalModal';
import { colors, radii, shadows, spacing } from '../theme/theme';
import { formatMoney } from '../data/dashboardData';

function CustomSlider({ value, min, max, onChange }) {
  const [sliderWidth, setSliderWidth] = useState(0);

  const handleTouch = (evt) => {
    if (sliderWidth <= 0 || max <= min) return;
    const locationX = evt.nativeEvent.locationX;
    const percentage = Math.max(0, Math.min(1, locationX / sliderWidth));
    const newValue = min + percentage * (max - min);
    onChange(Math.round(newValue));
  };

  const percentage = max > min ? (value - min) / (max - min) : 0;
  const knobLeft = percentage * sliderWidth;

  return (
    <View style={sliderStyles.sliderContainer}>
      <View 
        style={sliderStyles.sliderTrackContainer} 
        onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
        onTouchStart={handleTouch}
        onTouchMove={handleTouch}
      >
        <View style={sliderStyles.sliderTrack} />
        <View style={[sliderStyles.sliderTrackFill, { width: `${percentage * 100}%` }]} />
        <View style={[sliderStyles.sliderKnob, { left: Math.max(0, Math.min(sliderWidth - 20, knobLeft - 10)) }]} />
      </View>
      <View style={sliderStyles.sliderLabels}>
        <Text style={sliderStyles.sliderLabelText}>{formatMoney(min)}</Text>
        <Text style={sliderStyles.sliderLabelText}>{formatMoney(max)}</Text>
      </View>
    </View>
  );
}

const sliderStyles = StyleSheet.create({
  sliderContainer: {
    alignSelf: 'stretch',
    marginVertical: spacing.xs,
  },
  sliderTrackContainer: {
    height: 30,
    justifyContent: 'center',
    alignSelf: 'stretch',
    position: 'relative',
  },
  sliderTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  sliderTrackFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    position: 'absolute',
    left: 0,
  },
  sliderKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primaryDark,
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...shadows.card,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sliderLabelText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
});

export default function DashboardScreen({
  budgetSummary,
  categorySummaries,
  recentTransactions,
  goals = [],
  incomeSchedule = {},
  onSaveGoal,
  onUpdateGoal,
  onDeleteGoal,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccounts,
  onOpenProfile,
  onOpenSettings,
  onViewAllTransactions,
  onDeleteTransaction,
}) {
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [accountsModalVisible, setAccountsModalVisible] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);

  const [accountViewMode, setAccountViewMode] = useState('balances'); // 'balances' | 'manage'
  const [isAccountEditModalVisible, setIsAccountEditModalVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);

  // Custom account creation inline state
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [accountNameInput, setAccountNameInput] = useState('');
  const [accountColorInput, setAccountColorInput] = useState('#10B981');
  const [accountStartingBalanceInput, setAccountStartingBalanceInput] = useState('');
  const [accountErrorMessage, setAccountErrorMessage] = useState('');

  // Bulk accounts selection state
  const [isAccountSelectionMode, setIsAccountSelectionMode] = useState(false);
  const [selectedAccountIds, setSelectedAccountIds] = useState(new Set());

  const accountColorPalette = [
    '#3B82F6', // Blue
    '#10B981', // Emerald Green
    '#8B5CF6', // Purple
    '#F59E0B', // Amber
    '#EF4444', // Red
    '#EC4899', // Pink
    '#14B8A6', // Teal
    '#F97316', // Orange
    '#6366F1', // Indigo
    '#06B6D4', // Cyan
  ];

  const closeAccountsModal = () => {
    setAccountsModalVisible(false);
    setAccountViewMode('balances');
    setIsCreatingAccount(false);
    setAccountNameInput('');
    setAccountColorInput('#10B981');
    setAccountStartingBalanceInput('');
    setAccountErrorMessage('');
    setIsAccountSelectionMode(false);
    setSelectedAccountIds(new Set());
  };

  const handleCreateAccount = () => {
    const title = accountNameInput.trim();
    if (!title) {
      setAccountErrorMessage('Please enter an account name');
      return;
    }
    if (title.length > 20) {
      setAccountErrorMessage('Name cannot exceed 20 characters');
      return;
    }
    const startingBalance = Number(accountStartingBalanceInput) || 0;
    if (accountStartingBalanceInput.trim() !== '' && !Number.isFinite(startingBalance)) {
      setAccountErrorMessage('Please enter a valid starting balance');
      return;
    }
    const isDuplicate = (budgetSummary.accounts || []).some(
      (acc) => acc.title.trim().toLowerCase() === title.toLowerCase()
    );
    if (isDuplicate) {
      setAccountErrorMessage('An account with this name already exists');
      return;
    }

    const created = onAddAccount({
      title,
      color: accountColorInput,
      icon: 'bank',
      startingBalance,
    });

    if (created) {
      setIsCreatingAccount(false);
      setAccountNameInput('');
      setAccountColorInput('#10B981');
      setAccountStartingBalanceInput('');
      setAccountErrorMessage('');
    }
  };

  const handleSaveEditAccount = () => {
    const title = accountNameInput.trim();
    if (!title) {
      setAccountErrorMessage('Please enter an account name');
      return;
    }
    if (title.length > 20) {
      setAccountErrorMessage('Name cannot exceed 20 characters');
      return;
    }
    const startingBalance = Number(accountStartingBalanceInput) || 0;
    if (accountStartingBalanceInput.trim() !== '' && !Number.isFinite(startingBalance)) {
      setAccountErrorMessage('Please enter a valid starting balance');
      return;
    }
    const isDuplicate = (budgetSummary.accounts || []).some(
      (acc) => acc.title.trim().toLowerCase() === title.toLowerCase() && acc.id !== editingAccount.id
    );
    if (isDuplicate) {
      setAccountErrorMessage('An account with this name already exists');
      return;
    }

    const updated = onUpdateAccount(editingAccount.id, {
      title,
      color: accountColorInput,
      icon: editingAccount.icon || 'bank',
      startingBalance,
    });

    if (updated) {
      setIsAccountEditModalVisible(false);
      setEditingAccount(null);
      setAccountNameInput('');
      setAccountColorInput('#10B981');
      setAccountStartingBalanceInput('');
      setAccountErrorMessage('');
    }
  };

  const handleBulkDeleteAccounts = () => {
    if (selectedAccountIds.size === 0) return;

    const remaining = (budgetSummary.accounts || []).filter(a => !selectedAccountIds.has(a.id));
    if (remaining.length === 0) {
      Alert.alert('Cannot delete', 'You must keep at least one active account.');
      return;
    }

    const fallbackAccount = remaining[0];

    Alert.alert(
      'Delete Selected Accounts?',
      `Are you sure you want to delete the ${selectedAccountIds.size} selected accounts? All their historical transactions will be reassigned to "${fallbackAccount.title}".`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All & Reassign',
          style: 'destructive',
          onPress: () => {
            const wasDeleted = onDeleteAccounts(Array.from(selectedAccountIds));
            if (wasDeleted) {
              setIsAccountSelectionMode(false);
              setSelectedAccountIds(new Set());
            }
          },
        },
      ]
    );
  };

  const [quickSaveGoal, setQuickSaveGoal] = useState(null);
  const [quickSaveAmount, setQuickSaveAmount] = useState('0');
  const [quickSaveError, setQuickSaveError] = useState('');

  const overviewRef = useRef(null);

  const handlePressGoalProgress = (goal) => {
    if (goals && goals.length > 0) {
      overviewRef.current?.scrollToPage(2);
    } else {
      setSelectedGoal(null);
      setGoalModalVisible(true);
    }
  };

  const handlePressGoalTimelineCard = (goal) => {
    setSelectedGoal(goal);
    setGoalModalVisible(true);
  };

  const handleQuickAddIncrement = (increment) => {
    if (!quickSaveGoal) return;
    const current = Number(quickSaveAmount) || 0;
    const remaining = Math.max(0, quickSaveGoal.targetAmount - quickSaveGoal.savedAmount);
    const nextVal = Math.min(remaining, current + increment);
    setQuickSaveAmount(String(nextVal));
    setQuickSaveError('');
  };

  const handleApplyQuickSave = () => {
    if (!quickSaveGoal) return;
    const addVal = Number(quickSaveAmount);
    if (isNaN(addVal) || addVal <= 0) {
      setQuickSaveError('Please enter a valid amount greater than $0');
      return;
    }
    const currentSaved = Number(quickSaveGoal.savedAmount || 0);
    const target = Number(quickSaveGoal.targetAmount || 0);
    const nextSaved = currentSaved + addVal;
    if (nextSaved > target) {
      setQuickSaveError(`Saved amount cannot exceed target of ${formatMoney(target)}`);
      return;
    }

    const success = onUpdateGoal(quickSaveGoal.id, {
      ...quickSaveGoal,
      savedAmount: nextSaved,
      completed: nextSaved >= target,
    });

    if (success) {
      setQuickSaveGoal(null);
      setQuickSaveAmount('0');
      setQuickSaveError('');
    } else {
      setQuickSaveError('Failed to update goal');
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="FinTrack"
        subtitle="Simple budgeting, offline"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BalanceCard summary={budgetSummary} onPress={() => setAccountsModalVisible(true)} />
        <BudgetSummary
          summary={budgetSummary}
          goals={goals}
          onPressGoal={handlePressGoalProgress}
        />
        <BudgetOverview
          ref={overviewRef}
          budgetSummary={budgetSummary}
          categorySummaries={categorySummaries}
          transactions={recentTransactions}
          goals={goals}
          incomeSchedule={incomeSchedule}
          onPressGoalCard={handlePressGoalTimelineCard}
          onPressQuickSave={setQuickSaveGoal}
        />
        <TipCard />
        <RecentTransactions
          recentTransactions={recentTransactions}
          accounts={budgetSummary.accounts}
          onViewAll={onViewAllTransactions}
          onDeleteTransaction={onDeleteTransaction}
        />
      </ScrollView>

      <GoalModal
        visible={goalModalVisible}
        onClose={() => setGoalModalVisible(false)}
        goal={selectedGoal}
        onSaveGoal={onSaveGoal}
        onUpdateGoal={onUpdateGoal}
        onDeleteGoal={onDeleteGoal}
      />

      {/* Accounts Balance Modal */}
      <Modal
        transparent
        visible={accountsModalVisible}
        onRequestClose={closeAccountsModal}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={closeAccountsModal} 
          />
          <View style={styles.accountsModalCard}>
            {accountViewMode === 'balances' ? (
              <>
                <Text style={styles.modalTitle}>Account Balances</Text>
                <Text style={styles.modalSubtitle}>Your money distribution across active assets</Text>

                {/* Allocation Bar */}
                {(() => {
                  const accounts = budgetSummary.accounts || [];
                  const balances = budgetSummary.accountBalances || {};
                  const positiveBalancesSum = accounts.reduce((sum, acc) => sum + Math.max(0, balances[acc.id] ?? 0), 0);

                  return (
                    <>
                      <View style={styles.allocationBarContainer}>
                        {accounts.map((acc, index) => {
                          const balance = Math.max(0, balances[acc.id] ?? 0);
                          const percent = positiveBalancesSum > 0 ? (balance / positiveBalancesSum) * 100 : 0;
                          if (percent === 0) return null;

                          const isFirst = index === 0 || accounts.slice(0, index).every(a => (balances[a.id] ?? 0) <= 0);
                          const isLast = index === accounts.length - 1 || accounts.slice(index + 1).every(a => (balances[a.id] ?? 0) <= 0);

                          return (
                            <View
                              key={acc.id}
                              style={{
                                width: `${percent}%`,
                                backgroundColor: acc.color,
                                height: 12,
                                borderTopLeftRadius: isFirst ? 6 : 0,
                                borderBottomLeftRadius: isFirst ? 6 : 0,
                                borderTopRightRadius: isLast ? 6 : 0,
                                borderBottomRightRadius: isLast ? 6 : 0,
                              }}
                            />
                          );
                        })}
                        {positiveBalancesSum <= 0 && (
                          <View style={{ width: '100%', height: 12, backgroundColor: colors.border, borderRadius: 6 }} />
                        )}
                      </View>

                      {/* Accounts List */}
                      <View style={styles.accountsList}>
                        {accounts.map((acc) => {
                          const balance = balances[acc.id] ?? 0;
                          const percent = positiveBalancesSum > 0 ? Math.round((Math.max(0, balance) / positiveBalancesSum) * 100) : 0;
                          return (
                            <View key={acc.id} style={styles.accountItem}>
                              <View style={styles.accountLeft}>
                                <View style={[styles.accountDot, { backgroundColor: acc.color }]} />
                                <Text style={styles.accountTitle}>{acc.title}</Text>
                              </View>
                              <View style={styles.accountRight}>
                                <Text style={styles.accountBalance}>{formatMoney(balance)}</Text>
                                {positiveBalancesSum > 0 && balance > 0 && (
                                  <Text style={styles.accountPercent}>{percent}%</Text>
                                )}
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    </>
                  );
                })()}

                <View style={styles.modalTotalDivider} />
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total Balance</Text>
                  <Text style={styles.totalValue}>{formatMoney(budgetSummary.remainingBalance || 0)}</Text>
                </View>

                <View style={styles.actionButtonsRow}>
                  <Pressable 
                    onPress={() => setAccountViewMode('manage')}
                    style={({ pressed }) => [
                      styles.accountsManageBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.accountsManageBtnText}>Manage Accounts</Text>
                  </Pressable>
                  <Pressable 
                    onPress={closeAccountsModal}
                    style={({ pressed }) => [
                      styles.accountsCloseBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.accountsCloseBtnText}>Close</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                {isAccountSelectionMode ? (
                  <View style={styles.selectionBarInline}>
                    <Text style={styles.selectionTitleInline}>{selectedAccountIds.size} Selected</Text>
                    <View style={styles.selectionActionsInline}>
                      <Pressable
                        onPress={() => {
                          setIsAccountSelectionMode(false);
                          setSelectedAccountIds(new Set());
                        }}
                        style={({ pressed }) => [styles.selectionCancelBtnInline, pressed && styles.pressed]}
                      >
                        <Text style={styles.selectionCancelTextInline}>Cancel</Text>
                      </Pressable>
                      <Pressable
                        onPress={handleBulkDeleteAccounts}
                        disabled={selectedAccountIds.size === 0}
                        style={({ pressed }) => [
                          styles.selectionDeleteBtnInline,
                          selectedAccountIds.size === 0 && styles.disabledButton,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={styles.selectionDeleteTextInline}>Delete ({selectedAccountIds.size})</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <>
                    <Text style={styles.modalTitle}>Manage Accounts</Text>
                    <Text style={styles.modalSubtitle}>Tap to edit details • Hold to select for deletion</Text>
                  </>
                )}

                {isCreatingAccount ? (
                  <View style={styles.creationForm}>
                    <Text style={styles.formLabel}>New Account Name</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="e.g. Pocket Cash, Savings Bond"
                      value={accountNameInput}
                      onChangeText={(val) => {
                        setAccountNameInput(val);
                        setAccountErrorMessage('');
                      }}
                      maxLength={20}
                      autoFocus
                    />
                    {accountErrorMessage ? (
                      <Text style={styles.errorText}>{accountErrorMessage}</Text>
                    ) : null}

                    <Text style={styles.formLabel}>Starting Balance</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="e.g. 0.00"
                      value={accountStartingBalanceInput}
                      onChangeText={(val) => {
                        setAccountStartingBalanceInput(val);
                        setAccountErrorMessage('');
                      }}
                      keyboardType="decimal-pad"
                    />

                    <Text style={styles.formLabel}>Theme Color</Text>
                    <View style={styles.colorPaletteGrid}>
                      {accountColorPalette.map((col) => {
                        const isSelected = accountColorInput === col;
                        return (
                          <Pressable
                            key={col}
                            onPress={() => setAccountColorInput(col)}
                            style={[
                              styles.colorCircle,
                              { backgroundColor: col },
                              isSelected && styles.colorCircleSelected,
                            ]}
                          />
                        );
                      })}
                    </View>

                    <View style={styles.formActionsRow}>
                      <Pressable
                        onPress={handleCreateAccount}
                        style={({ pressed }) => [styles.formSaveBtn, pressed && styles.pressed]}
                      >
                        <Text style={styles.formSaveBtnText}>Add</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setIsCreatingAccount(false);
                          setAccountNameInput('');
                          setAccountColorInput('#10B981');
                          setAccountStartingBalanceInput('');
                          setAccountErrorMessage('');
                        }}
                        style={({ pressed }) => [styles.formCancelBtn, pressed && styles.pressed]}
                      >
                        <Text style={styles.formCancelBtnText}>Cancel</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <>
                    <ScrollView style={styles.managerList} showsVerticalScrollIndicator={false}>
                      {(budgetSummary.accounts || []).map((acc) => {
                        const isSelected = selectedAccountIds.has(acc.id);
                        const isProtected = acc.id === 'bank' || budgetSummary.accounts.length <= 1;

                        return (
                          <Pressable
                            key={acc.id}
                            onPress={() => {
                              if (isAccountSelectionMode) {
                                if (isProtected) {
                                  Alert.alert('Protected Account', 'The Bank account (or the only remaining account) cannot be deleted.');
                                  return;
                                }
                                setSelectedAccountIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(acc.id)) {
                                    next.delete(acc.id);
                                  } else {
                                    next.add(acc.id);
                                  }
                                  return next;
                                });
                              } else {
                                setEditingAccount(acc);
                                setAccountNameInput(acc.title);
                                setAccountColorInput(acc.color);
                                setAccountStartingBalanceInput(String(acc.startingBalance || 0));
                                setIsAccountEditModalVisible(true);
                              }
                            }}
                            onLongPress={() => {
                              if (!isAccountSelectionMode) {
                                if (isProtected) {
                                  Alert.alert('Protected Account', 'The Bank account (or the only remaining account) cannot be deleted.');
                                  return;
                                }
                                setIsAccountSelectionMode(true);
                                setSelectedAccountIds(new Set([acc.id]));
                              }
                            }}
                            style={({ pressed }) => [
                              styles.managerItem,
                              isSelected && styles.managerItemSelected,
                              pressed && styles.pressed,
                            ]}
                          >
                            <View style={styles.accountLeft}>
                              {isAccountSelectionMode && (
                                <View style={[
                                  styles.checkboxContainerInline,
                                  isSelected && styles.checkboxSelectedInline,
                                  isProtected && styles.checkboxDisabledInline,
                                ]}>
                                  {isSelected && <View style={styles.checkboxInnerInline} />}
                                </View>
                              )}
                              <View style={[styles.accountDot, { backgroundColor: acc.color }]} />
                              <Text style={styles.accountTitle}>
                                {acc.title} {isProtected && <Text style={styles.protectedText}>(Locked)</Text>}
                              </Text>
                            </View>
                            <View style={styles.accountRight}>
                              <Text style={styles.arrowIcon}>➔</Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </ScrollView>

                    <Pressable
                      onPress={() => setIsCreatingAccount(true)}
                      style={({ pressed }) => [styles.addAccountBtnInline, pressed && styles.pressed]}
                    >
                      <Text style={styles.addAccountBtnTextInline}>+ New Account</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setIsAccountSelectionMode(false);
                        setSelectedAccountIds(new Set());
                        setAccountViewMode('balances');
                      }}
                      style={({ pressed }) => [styles.backBtnInline, pressed && styles.pressed]}
                    >
                      <Text style={styles.backBtnTextInline}>Back</Text>
                    </Pressable>
                  </>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Edit Account Bottom Sheet Modal */}
      <Modal
        animationType="fade"
        transparent
        visible={isAccountEditModalVisible}
        onRequestClose={() => {
          setIsAccountEditModalVisible(false);
          setEditingAccount(null);
          setAccountNameInput('');
          setAccountColorInput('#10B981');
          setAccountStartingBalanceInput('');
          setAccountErrorMessage('');
        }}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => {
              setIsAccountEditModalVisible(false);
              setEditingAccount(null);
              setAccountNameInput('');
              setAccountColorInput('#10B981');
              setAccountStartingBalanceInput('');
              setAccountErrorMessage('');
            }}
          />
          <View style={styles.editAccountSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Edit Account</Text>
            <Text style={styles.modalSubtitle}>Change title, starting balance and theme color of the account</Text>

            <View style={styles.editForm}>
              <Text style={styles.formLabel}>Account Name</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Account Name"
                value={accountNameInput}
                onChangeText={(val) => {
                  setAccountNameInput(val);
                  setAccountErrorMessage('');
                }}
                maxLength={20}
              />
              {accountErrorMessage ? (
                <Text style={styles.errorText}>{accountErrorMessage}</Text>
              ) : null}

              <Text style={styles.formLabel}>Starting Balance</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Starting Balance"
                value={accountStartingBalanceInput}
                onChangeText={(val) => {
                  setAccountStartingBalanceInput(val);
                  setAccountErrorMessage('');
                }}
                keyboardType="decimal-pad"
              />

              <Text style={styles.formLabel}>Theme Color</Text>
              <View style={styles.colorPaletteGrid}>
                {accountColorPalette.map((col) => {
                  const isSelected = accountColorInput === col;
                  return (
                    <Pressable
                      key={col}
                      onPress={() => setAccountColorInput(col)}
                      style={[
                        styles.colorCircle,
                        { backgroundColor: col },
                        isSelected && styles.colorCircleSelected,
                      ]}
                    />
                  );
                })}
              </View>

              <View style={styles.formActionsRow}>
                <Pressable
                  onPress={handleSaveEditAccount}
                  style={({ pressed }) => [styles.formSaveBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.formSaveBtnText}>Save</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setIsAccountEditModalVisible(false);
                    setEditingAccount(null);
                    setAccountNameInput('');
                    setAccountColorInput('#10B981');
                    setAccountStartingBalanceInput('');
                    setAccountErrorMessage('');
                  }}
                  style={({ pressed }) => [styles.formCancelBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.formCancelBtnText}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        transparent
        visible={quickSaveGoal !== null}
        onRequestClose={() => {
          setQuickSaveGoal(null);
          setQuickSaveAmount('0');
          setQuickSaveError('');
        }}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={() => {
              setQuickSaveGoal(null);
              setQuickSaveAmount('0');
              setQuickSaveError('');
            }} 
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboardAvoiding}
          >
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Quick Add Savings</Text>
              {quickSaveGoal && (
                <>
                  <Text style={styles.modalSubtitle}>
                    Deposit directly to: <Text style={styles.modalGoalName}>{quickSaveGoal.name}</Text>
                  </Text>
                  <Text style={styles.modalProgressText}>
                    Current Progress: {formatMoney(quickSaveGoal.savedAmount)} / {formatMoney(quickSaveGoal.targetAmount)}
                  </Text>
                </>
              )}
              {!!quickSaveError && (
                <View style={styles.modalErrorBanner}>
                  <Text style={styles.modalErrorText}>{quickSaveError}</Text>
                </View>
              )}
              <TextInput
                value={quickSaveAmount}
                onChangeText={(val) => {
                  setQuickSaveAmount(val);
                  setQuickSaveError('');
                }}
                placeholder="+$0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={styles.modalInput}
              />
              
              {quickSaveGoal && (
                <CustomSlider
                  value={Number(quickSaveAmount) || 0}
                  min={0}
                  max={Math.max(0, quickSaveGoal.targetAmount - quickSaveGoal.savedAmount)}
                  onChange={(val) => {
                    setQuickSaveAmount(String(val));
                    setQuickSaveError('');
                  }}
                />
              )}

              <View style={styles.quickAmountRow}>
                {[1, 5, 10].map((amt) => (
                  <TouchableOpacity
                    key={amt}
                    onPress={() => handleQuickAddIncrement(amt)}
                    style={styles.quickAmountBtn}
                  >
                    <Text style={styles.quickAmountText}>+${amt}</Text>
                  </TouchableOpacity>
                ))}
                {quickSaveGoal && (
                  <TouchableOpacity
                    onPress={() => {
                      const needed = Math.max(0, quickSaveGoal.targetAmount - quickSaveGoal.savedAmount);
                      setQuickSaveAmount(String(needed));
                      setQuickSaveError('');
                    }}
                    style={styles.quickAmountBtn}
                  >
                    <Text style={styles.quickAmountText}>Fill</Text>
                  </TouchableOpacity>
                )}
              </View>
              
              <View style={styles.modalActions}>
                <TouchableOpacity
                  onPress={() => {
                    setQuickSaveGoal(null);
                    setQuickSaveAmount('0');
                    setQuickSaveError('');
                  }}
                  style={[styles.modalBtn, styles.modalCancelBtn]}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleApplyQuickSave}
                  style={[styles.modalBtn, styles.modalSaveBtn]}
                >
                  <Text style={styles.modalSaveBtnText}>Add Savings</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalKeyboardAvoiding: {
    width: '100%',
    alignItems: 'center',
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    gap: spacing.md,
  },
  modalTitle: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  modalSubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: -spacing.xs,
  },
  modalGoalName: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  modalProgressText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: colors.background,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
  },
  modalErrorBanner: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.sm,
  },
  modalErrorText: {
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalInput: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    marginVertical: spacing.xs,
  },
  quickAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quickAmountBtn: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.primary,
    borderWidth: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAmountText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '800',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtn: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelBtnText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  modalSaveBtn: {
    backgroundColor: colors.primary,
  },
  modalSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  accountsModalCard: {
    width: '90%',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: 24,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: '#CBEADF',
    ...shadows.card,
    gap: spacing.md,
  },
  allocationBarContainer: {
    flexDirection: 'row',
    height: 12,
    backgroundColor: colors.border,
    borderRadius: 6,
    overflow: 'hidden',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  accountsList: {
    gap: spacing.md,
    marginVertical: spacing.sm,
  },
  accountItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  accountDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  accountTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  accountRight: {
    alignItems: 'flex-end',
  },
  accountBalance: {
    color: colors.primaryDark,
    fontSize: 16,
    fontWeight: '800',
  },
  accountPercent: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  modalTotalDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  totalLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  totalValue: {
    color: colors.primaryDark,
    fontSize: 20,
    fontWeight: '900',
  },
  accountsCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  accountsManageBtn: {
    flex: 1,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: '#BFEAD8',
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountsManageBtnText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '800',
  },
  selectionBarInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  selectionTitleInline: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '800',
  },
  selectionActionsInline: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  selectionCancelBtnInline: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectionCancelTextInline: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  selectionDeleteBtnInline: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: '#FFE7EB',
    borderWidth: 1,
    borderColor: '#FDBCC5',
  },
  selectionDeleteTextInline: {
    color: '#D62F4C',
    fontSize: 12,
    fontWeight: '800',
  },
  managerList: {
    maxHeight: 250,
    marginVertical: spacing.sm,
  },
  managerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  managerItemSelected: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}05`,
  },
  arrowIcon: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: 'bold',
  },
  protectedText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: 'normal',
    fontStyle: 'italic',
  },
  addAccountBtnInline: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  addAccountBtnTextInline: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '800',
  },
  backBtnInline: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnTextInline: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  creationForm: {
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  formLabel: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: '800',
    marginTop: spacing.xs,
  },
  formInput: {
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.text,
    backgroundColor: '#FFFFFF',
  },
  errorText: {
    color: '#D62F4C',
    fontSize: 12,
    fontWeight: '700',
  },
  colorPaletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  colorCircleSelected: {
    borderWidth: 3,
    borderColor: colors.navy,
    transform: [{ scale: 1.1 }],
  },
  formActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  formSaveBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  formCancelBtn: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCancelBtnText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '800',
  },
  editAccountSheet: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl + 10 : spacing.xl,
    ...shadows.card,
    gap: spacing.md,
  },
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  checkboxContainerInline: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  checkboxSelectedInline: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxDisabledInline: {
    backgroundColor: colors.border,
    borderColor: colors.border,
    opacity: 0.5,
  },
  checkboxInnerInline: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  disabledButton: {
    opacity: 0.5,
  },
  editForm: {
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
});
