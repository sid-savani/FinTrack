import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import { formatMoney } from '../data/dashboardData';
import { colors, radii, shadows, spacing } from '../theme/theme';

const formatIncomeInputValue = (amount) => {
  if (!Number.isFinite(amount)) {
    return '';
  }

  return amount.toFixed(2);
};

export default function BudgetCenterScreen({
  monthlyIncome,
  categoryBudgets,
  onUpdateMonthlyIncome,
  onUpdateCategoryBudgets,
  onOpenProfile,
  onOpenSettings,
}) {
  // Income Modal State
  const [isIncomeModalVisible, setIsIncomeModalVisible] = useState(false);
  const [incomeInput, setIncomeInput] = useState(formatIncomeInputValue(monthlyIncome));
  const [incomeErrorMessage, setIncomeErrorMessage] = useState('');

  // Budgets Modal State
  const [isBudgetsModalVisible, setIsBudgetsModalVisible] = useState(false);
  const [budgetsInput, setBudgetsInput] = useState({
    rent: '',
    bills: '',
    groceries: '',
    transport: '',
  });
  const [budgetsErrorMessage, setBudgetsErrorMessage] = useState('');

  useEffect(() => {
    if (!isIncomeModalVisible) {
      setIncomeInput(formatIncomeInputValue(monthlyIncome));
      setIncomeErrorMessage('');
    }
  }, [isIncomeModalVisible, monthlyIncome]);

  useEffect(() => {
    if (!isBudgetsModalVisible && categoryBudgets) {
      setBudgetsInput({
        rent: (categoryBudgets.rent ?? 0).toFixed(2),
        bills: (categoryBudgets.bills ?? 0).toFixed(2),
        groceries: (categoryBudgets.groceries ?? 0).toFixed(2),
        transport: (categoryBudgets.transport ?? 0).toFixed(2),
      });
      setBudgetsErrorMessage('');
    }
  }, [isBudgetsModalVisible, categoryBudgets]);

  const openIncomeEditor = () => {
    setIncomeInput(formatIncomeInputValue(monthlyIncome));
    setIncomeErrorMessage('');
    setIsIncomeModalVisible(true);
  };

  const closeIncomeEditor = () => {
    setIsIncomeModalVisible(false);
    setIncomeErrorMessage('');
  };

  const handleSaveIncome = () => {
    const trimmedValue = incomeInput.trim();

    if (!trimmedValue) {
      setIncomeErrorMessage('Enter a monthly income.');
      return;
    }

    const parsedValue = Number(trimmedValue);

    if (!Number.isFinite(parsedValue)) {
      setIncomeErrorMessage('Enter a valid number.');
      return;
    }

    if (parsedValue < 0) {
      setIncomeErrorMessage('Income cannot be negative.');
      return;
    }

    const wasSaved = onUpdateMonthlyIncome(parsedValue);

    if (wasSaved) {
      closeIncomeEditor();
      return;
    }

    setIncomeErrorMessage('Unable to save income. Check the value and try again.');
  };

  const handleSaveBudgets = () => {
    const updated = {};
    const categories = ['rent', 'bills', 'groceries', 'transport'];

    for (const key of categories) {
      const val = budgetsInput[key].trim();
      if (!val) {
        setBudgetsErrorMessage('All category budget limits must be filled.');
        return;
      }

      const parsed = Number(val);
      if (!Number.isFinite(parsed)) {
        setBudgetsErrorMessage('All budget limits must be valid numbers.');
        return;
      }

      if (parsed < 0) {
        setBudgetsErrorMessage('Budget limits cannot be negative.');
        return;
      }
      updated[key] = parsed;
    }

    const wasSaved = onUpdateCategoryBudgets(updated);
    if (wasSaved) {
      setIsBudgetsModalVisible(false);
      setBudgetsErrorMessage('');
    } else {
      setBudgetsErrorMessage('Unable to save budgets. Please try again.');
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Budget Center"
        subtitle="Manage income & limits"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Income Card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Income Management</Text>
          <Text style={styles.title}>Monthly income</Text>
          <Text style={styles.body}>Update the amount used across the dashboard, transactions, and remaining balance.</Text>

          <View style={styles.amountPanel}>
            <Text style={styles.amountLabel}>Current monthly income</Text>
            <Text style={styles.amountValue}>{formatMoney(monthlyIncome)}</Text>
          </View>

          <Pressable onPress={openIncomeEditor} style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Text style={styles.editButtonText}>Edit Income</Text>
          </Pressable>
        </View>

        {/* Budgets Card */}
        <View style={[styles.card, styles.budgetsCard]}>
          <Text style={styles.sectionLabel}>Category Budgets</Text>
          <Text style={styles.title}>Budget Limits</Text>
          <Text style={styles.body}>Define the monthly spending limit for each individual expense category.</Text>

          <View style={styles.budgetsList}>
            {[
              { id: 'rent', label: 'Rent', color: colors.blue },
              { id: 'bills', label: 'Bills', color: colors.red },
              { id: 'groceries', label: 'Groceries', color: colors.amber },
              { id: 'transport', label: 'Transport', color: colors.primary },
            ].map((item) => (
              <View key={item.id} style={styles.budgetItemRow}>
                <View style={styles.budgetItemLeft}>
                  <View style={[styles.bulletPoint, { backgroundColor: item.color }]} />
                  <Text style={styles.budgetItemLabel}>{item.label}</Text>
                </View>
                <Text style={styles.budgetItemValue}>
                  {formatMoney(categoryBudgets?.[item.id] ?? 0)}
                </Text>
              </View>
            ))}
          </View>

          <Pressable onPress={() => setIsBudgetsModalVisible(true)} style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Text style={styles.editButtonText}>Edit Budgets</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Income Editor Modal */}
      <Modal animationType="fade" transparent visible={isIncomeModalVisible} onRequestClose={closeIncomeEditor}>
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={closeIncomeEditor} />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.modalTitle}>Edit Monthly Income</Text>
            <Text style={styles.modalSubtitle}>Set the amount used for budget calculations across FinTrack.</Text>

            <View style={styles.previewRow}>
              <View style={styles.previewCopy}>
                <Text style={styles.previewLabel}>Current value</Text>
                <Text style={styles.previewAmount}>{formatMoney(monthlyIncome)}</Text>
              </View>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Monthly Income</Text>
              <TextInput
                value={incomeInput}
                onChangeText={(value) => {
                  setIncomeInput(value);
                  if (incomeErrorMessage) {
                    setIncomeErrorMessage('');
                  }
                }}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={styles.input}
              />

              {incomeErrorMessage ? <Text style={styles.errorText}>{incomeErrorMessage}</Text> : null}

              <View style={styles.footer}>
                <Pressable onPress={closeIncomeEditor} style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
                <Pressable onPress={handleSaveIncome} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
                  <Text style={styles.saveButtonText}>Save Income</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Budgets Editor Modal */}
      <Modal animationType="fade" transparent visible={isBudgetsModalVisible} onRequestClose={() => setIsBudgetsModalVisible(false)}>
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={() => setIsBudgetsModalVisible(false)} />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.modalTitle}>Edit Category Budgets</Text>
            <Text style={styles.modalSubtitle}>Set the monthly limit for each category.</Text>

            <ScrollView contentContainerStyle={styles.formScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.form}>
                {[
                  { id: 'rent', label: 'Rent' },
                  { id: 'bills', label: 'Bills' },
                  { id: 'groceries', label: 'Groceries' },
                  { id: 'transport', label: 'Transport' },
                ].map((item) => (
                  <View key={item.id} style={styles.formGroup}>
                    <Text style={styles.label}>{item.label} Budget</Text>
                    <TextInput
                      value={budgetsInput[item.id]}
                      onChangeText={(value) => {
                        setBudgetsInput((curr) => ({ ...curr, [item.id]: value }));
                        if (budgetsErrorMessage) {
                          setBudgetsErrorMessage('');
                        }
                      }}
                      placeholder="0.00"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                      style={styles.input}
                    />
                  </View>
                ))}

                {budgetsErrorMessage ? <Text style={styles.errorText}>{budgetsErrorMessage}</Text> : null}

                <View style={styles.footer}>
                  <Pressable onPress={() => setIsBudgetsModalVisible(false)} style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable onPress={handleSaveBudgets} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
                    <Text style={styles.saveButtonText}>Save Budgets</Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </View>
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
    padding: spacing.xl,
    gap: spacing.xl,
  },
  card: {
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  budgetsCard: {
    marginTop: spacing.sm,
  },
  sectionLabel: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    marginTop: spacing.xs,
    color: colors.navy,
    fontSize: 24,
    fontWeight: '900',
  },
  body: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  amountPanel: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  amountLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  amountValue: {
    marginTop: spacing.xs,
    color: colors.primaryDark,
    fontSize: 28,
    fontWeight: '900',
  },
  editButton: {
    marginTop: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
  },
  editButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: 'rgba(16, 42, 67, 0.42)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...shadows.card,
    maxHeight: '90%',
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.border,
    marginBottom: spacing.xs,
  },
  modalTitle: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
  },
  modalSubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  previewRow: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewCopy: {
    gap: 2,
  },
  previewLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  previewAmount: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  form: {
    gap: spacing.sm,
  },
  formScroll: {
    paddingBottom: spacing.sm,
  },
  formGroup: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  label: {
    marginTop: spacing.xs,
    color: colors.navy,
    fontSize: 14,
    fontWeight: '800',
  },
  input: {
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  errorText: {
    color: '#C2415A',
    fontSize: 13,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  cancelButton: {
    minWidth: 92,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: '#EAF0F4',
  },
  cancelButtonText: {
    color: colors.primaryDark,
    fontSize: 15,
    fontWeight: '900',
  },
  saveButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
  },
  saveButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  pressed: {
    opacity: 0.78,
  },
  budgetsList: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  budgetItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  budgetItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  bulletPoint: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  budgetItemLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  budgetItemValue: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '800',
  },
});
