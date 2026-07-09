import { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import AppHeader from '../components/AppHeader';
import { colors, radii, shadows, spacing } from '../theme/theme';
import { formatMoney } from '../data/dashboardData';

const extendedColorPalette = [
  '#10B981', '#3B82F6', '#EF4444', '#F59E0B', '#8B5CF6',
  '#F97316', '#14B8A6', '#EC4899', '#06B6D4', '#6366F1',
  '#047857', '#1D4ED8', '#B91C1C', '#B45309', '#6D28D9',
  '#C2410C', '#0F766E', '#BE185D', '#0E7490', '#4338CA',
  '#34D399', '#60A5FA', '#F87171', '#FBBF24', '#A78BFA',
  '#FB923C', '#2DD4BF', '#F472B6', '#22D3EE', '#818CF8',
  '#065F46', '#1E40AF', '#991B1B', '#92400E', '#5B21B6',
  '#9A3412', '#115E59', '#9D174D', '#155E75', '#3730A3',
  '#A7F3D0', '#BFDBFE', '#FCA5A5', '#FEF3C7', '#DDD6FE',
  '#FFEDD5', '#99F6E4', '#FBCFE8', '#A5F3FC', '#C7D2FE',
  '#059669', '#2563EB', '#FE2E62', '#D97706', '#7C3AED',
  '#EA580C', '#0D9488', '#F43F5E', '#0891B2', '#4F46E5',
  '#6EE7B7', '#93C5FD', '#DC2626', '#FCD34D', '#C4B5FD',
  '#FDBA74', '#5EEAD4', '#DB2777', '#67E8F9', '#A5B4FC',
  '#D1FAE5', '#DBEAFE', '#FECACA', '#78350F', '#EDE9FE',
  '#FFEFD5', '#CCFBF1', '#FDF2F8', '#CFFAFE', '#E0E7FF'
];

export default function ManageAccountsScreen({
  budgetSummary,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccounts,
  onBack,
  onOpenProfile,
  onOpenSettings,
}) {
  const accounts = budgetSummary?.accounts || [];
  const balances = budgetSummary?.accountBalances || {};

  const [isAccountEditModalVisible, setIsAccountEditModalVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);

  // Custom account creation inline state
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [accountNameInput, setAccountNameInput] = useState('');
  const [accountColorInput, setAccountColorInput] = useState('#10B981');
  const [accountStartingBalanceInput, setAccountStartingBalanceInput] = useState('');
  const [accountErrorMessage, setAccountErrorMessage] = useState('');

  // Extended color modal state
  const [isExtendedColorModalVisible, setIsExtendedColorModalVisible] = useState(false);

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
    const isDuplicate = accounts.some(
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
    const isDuplicate = accounts.some(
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

    const remaining = accounts.filter(a => !selectedAccountIds.has(a.id));
    if (remaining.length === 0) {
      Alert.alert('Cannot delete', 'You must keep at least one active account.');
      return;
    }

    const fallbackAccount = remaining[0];

    Alert.alert(
      'Delete Accounts',
      `Are you sure you want to delete the selected ${selectedAccountIds.size} accounts? All associated transactions will be re-routed to your "${fallbackAccount.title}" account.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const success = onDeleteAccounts(Array.from(selectedAccountIds));
            if (success) {
              setIsAccountSelectionMode(false);
              setSelectedAccountIds(new Set());
            }
          },
        },
      ]
    );
  };

  const totalStartingBalance = accounts.reduce((sum, a) => sum + (a.startingBalance || 0), 0);
  const totalRemainingBalance = budgetSummary?.remainingBalance || 0;

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Manage Accounts"
        subtitle="Configure active cash resources"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />

      {isAccountSelectionMode && (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionTitle}>{selectedAccountIds.size} Selected</Text>
          <View style={styles.selectionActions}>
            <Pressable
              onPress={() => {
                setIsAccountSelectionMode(false);
                setSelectedAccountIds(new Set());
              }}
              style={({ pressed }) => [styles.selectionCancelBtn, pressed && styles.pressed]}
            >
              <Text style={styles.selectionCancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleBulkDeleteAccounts}
              disabled={selectedAccountIds.size === 0}
              style={({ pressed }) => [
                styles.selectionDeleteBtn,
                selectedAccountIds.size === 0 && styles.disabledButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.selectionDeleteText}>Delete ({selectedAccountIds.size})</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.navigationRow}>
        <Pressable onPress={onBack} style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}>
          <Text style={styles.backBtnText}>← Dashboard</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!isAccountSelectionMode && (
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Accounts Starting Balance</Text>
              <Text style={styles.summaryValue}>{formatMoney(totalStartingBalance)}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Current Money Balance</Text>
              <Text style={styles.summaryValueHighlighted}>{formatMoney(totalRemainingBalance)}</Text>
            </View>
          </View>
        )}

        {/* Creation section inline */}
        {isCreatingAccount ? (
          <View style={styles.creationForm}>
            <Text style={styles.formTitle}>New Account</Text>
            
            <Text style={styles.formLabel}>Account Name</Text>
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
            {accountErrorMessage ? <Text style={styles.errorText}>{accountErrorMessage}</Text> : null}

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
              {accountColorInput && !accountColorPalette.includes(accountColorInput) && (
                <Pressable
                  key={accountColorInput}
                  onPress={() => setAccountColorInput(accountColorInput)}
                  style={[
                    styles.colorCircle,
                    { backgroundColor: accountColorInput },
                    styles.colorCircleSelected,
                  ]}
                />
              )}
              <Pressable
                onPress={() => setIsExtendedColorModalVisible(true)}
                style={({ pressed }) => [
                  styles.colorCircle,
                  styles.moreColorsCircle,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.moreColorsText}>+</Text>
              </Pressable>
            </View>

            <View style={styles.formActionsRow}>
              <Pressable
                onPress={handleCreateAccount}
                style={({ pressed }) => [styles.formSaveBtn, pressed && styles.pressed]}
              >
                <Text style={styles.formSaveBtnText}>Add Account</Text>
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
          <Pressable
            onPress={() => setIsCreatingAccount(true)}
            style={({ pressed }) => [styles.addNewBtn, pressed && styles.pressed]}
          >
            <Text style={styles.addNewBtnText}>+ Add New Account</Text>
          </Pressable>
        )}

        {/* List of Accounts */}
        <Text style={styles.listHeader}>Active Accounts ({accounts.length})</Text>
        <Text style={styles.listSubheader}>Tap an account to edit details. Press & hold to select multiple for deletion.</Text>

        <View style={styles.listContainer}>
          {accounts.map((acc) => {
            const isSelected = selectedAccountIds.has(acc.id);
            const isProtected = acc.id === 'bank' || acc.id === 'goal_vault' || accounts.length <= 1;
            const balance = balances[acc.id] ?? 0;

            return (
              <Pressable
                key={acc.id}
                onPress={() => {
                  if (isAccountSelectionMode) {
                    if (isProtected) {
                      Alert.alert(
                        'Protected Account',
                        acc.id === 'goal_vault'
                          ? 'The Savings Vault account is managed automatically by your savings goals and cannot be deleted.'
                          : 'The Bank account (or the only remaining account) cannot be deleted.'
                      );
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
                    if (acc.id === 'goal_vault') {
                      Alert.alert(
                        'Savings Vault',
                        'This account is managed automatically by your savings goals. You cannot edit it directly.'
                      );
                      return;
                    }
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
                      Alert.alert(
                        'Protected Account',
                        acc.id === 'goal_vault'
                          ? 'The Savings Vault account is managed automatically by your savings goals and cannot be deleted.'
                          : 'The Bank account (or the only remaining account) cannot be deleted.'
                      );
                      return;
                    }
                    setIsAccountSelectionMode(true);
                    setSelectedAccountIds(new Set([acc.id]));
                  }
                }}
                style={({ pressed }) => [
                  styles.accountCard,
                  isSelected && styles.accountCardSelected,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.accountCardLeft}>
                  {isAccountSelectionMode && (
                    <View style={[
                      styles.checkboxContainer,
                      isSelected && styles.checkboxSelected,
                      isProtected && styles.checkboxDisabled,
                    ]}>
                      {isSelected && <View style={styles.checkboxInner} />}
                    </View>
                  )}
                  <View style={[styles.cardDot, { backgroundColor: acc.color }]} />
                  <View>
                    <Text style={styles.cardTitle}>
                      {acc.title} {isProtected && <Text style={styles.protectedText}>(Locked)</Text>}
                    </Text>
                    <Text style={styles.cardStartingBalance}>
                      {acc.isVirtual ? 'System Managed' : `Start: ${formatMoney(acc.startingBalance || 0)}`}
                    </Text>
                  </View>
                </View>
                <View style={styles.accountCardRight}>
                  <Text style={styles.cardBalance}>{formatMoney(balance)}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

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
              {accountErrorMessage ? <Text style={styles.errorText}>{accountErrorMessage}</Text> : null}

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
                {accountColorInput && !accountColorPalette.includes(accountColorInput) && (
                  <Pressable
                    key={accountColorInput}
                    onPress={() => setAccountColorInput(accountColorInput)}
                    style={[
                      styles.colorCircle,
                      { backgroundColor: accountColorInput },
                      styles.colorCircleSelected,
                    ]}
                  />
                )}
                <Pressable
                  onPress={() => setIsExtendedColorModalVisible(true)}
                  style={({ pressed }) => [
                    styles.colorCircle,
                    styles.moreColorsCircle,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.moreColorsText}>+</Text>
                </Pressable>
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

      {/* Extended Custom Color Picker Modal */}
      <Modal
        animationType="fade"
        transparent
        visible={isExtendedColorModalVisible}
        onRequestClose={() => setIsExtendedColorModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsExtendedColorModalVisible(false)} />
          <View style={styles.editAccountSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Choose Custom Color</Text>
            <Text style={styles.modalSubtitle}>
              Select from a larger selection of curated financial category colors.
            </Text>

            <ScrollView contentContainerStyle={styles.extendedColorGridScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.extendedColorGrid}>
                {extendedColorPalette.map((col) => {
                  const isSelected = accountColorInput === col;
                  return (
                    <Pressable
                      key={col}
                      onPress={() => {
                        setAccountColorInput(col);
                        setIsExtendedColorModalVisible(false);
                      }}
                      style={[
                        styles.extendedColorCircle,
                        { backgroundColor: col },
                        isSelected && styles.colorCircleSelected,
                      ]}
                    />
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.formActionsRow}>
              <Pressable
                onPress={() => setIsExtendedColorModalVisible(false)}
                style={({ pressed }) => [styles.formCancelBtn, pressed && styles.pressed]}
              >
                <Text style={styles.formCancelBtnText}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  navigationRow: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backBtnText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    gap: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  summaryValue: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  summaryValueHighlighted: {
    color: colors.primaryDark,
    fontSize: 18,
    fontWeight: '900',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  addNewBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.button,
  },
  addNewBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  listHeader: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
    marginTop: spacing.sm,
  },
  listSubheader: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: -spacing.md,
    lineHeight: 16,
  },
  listContainer: {
    gap: spacing.md,
  },
  accountCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  accountCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#F0FDF4',
  },
  accountCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  cardTitle: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  protectedText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  cardStartingBalance: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  accountCardRight: {
    alignItems: 'flex-end',
  },
  cardBalance: {
    color: colors.primaryDark,
    fontSize: 16,
    fontWeight: '900',
  },
  creationForm: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    gap: spacing.md,
  },
  formTitle: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  formLabel: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: '800',
  },
  formInput: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  errorText: {
    color: '#EC4899',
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
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorCircleSelected: {
    borderColor: colors.navy,
  },
  formActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  formSaveBtn: {
    flex: 1.5,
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
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  checkboxContainer: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxDisabled: {
    opacity: 0.35,
  },
  checkboxInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  disabledButton: {
    opacity: 0.5,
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
  selectionCancelBtn: {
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
  selectionDeleteBtn: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  editAccountSheet: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl + 10 : spacing.xl,
    ...shadows.card,
    gap: spacing.md,
  },
  extendedColorCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: 'transparent',
  },
  extendedColorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'center',
  },
  extendedColorGridScroll: {
    paddingBottom: spacing.lg,
  },
  moreColorsCircle: {
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreColorsText: {
    color: colors.textMuted,
    fontSize: 20,
    fontWeight: '800',
  },
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  modalTitle: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '900',
  },
  modalSubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    marginTop: -spacing.xs,
  },
  editForm: {
    gap: spacing.md,
  },
});
