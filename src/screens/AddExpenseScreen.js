import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import { colors, radii, shadows, spacing } from '../theme/theme';
import { getCurrentDateLabel } from '../data/dashboardData';

const incomeCategories = [
  { id: 'income', title: 'Income' },
  { id: 'salary', title: 'Salary' },
  { id: 'bonus', title: 'Bonus' },
  { id: 'freelance', title: 'Freelance' },
  { id: 'gift', title: 'Gift' },
  { id: 'other', title: 'Other' },
];

export default function AddExpenseScreen({
  title,
  categories = [],
  onSaveExpense, // generalized to save transaction
  onOpenProfile,
  onOpenSettings,
}) {
  const [transactionType, setTransactionType] = useState('expense'); // 'expense' or 'income'
  const [form, setForm] = useState(() => ({
    title: '',
    amount: '',
    category: categories.length > 0 ? categories[0].id : '',
    type: 'expense',
    date: getCurrentDateLabel(),
  }));

  // Reset category selection when changing type
  useEffect(() => {
    if (transactionType === 'expense') {
      setForm((current) => ({
        ...current,
        type: 'expense',
        category: categories.length > 0 ? categories[0].id : '',
      }));
    } else {
      setForm((current) => ({
        ...current,
        type: 'income',
        category: 'income',
      }));
    }
  }, [transactionType, categories]);

  // Update date on mount to be fresh
  useEffect(() => {
    setForm((current) => ({
      ...current,
      date: getCurrentDateLabel(),
    }));
  }, []);

  const handleSubmit = () => {
    const amountVal = Number(form.amount);
    if (!form.title.trim() || !Number.isFinite(amountVal) || amountVal <= 0) {
      return;
    }

    if (transactionType === 'expense' && (categories.length === 0 || !form.category)) {
      return;
    }

    const wasSaved = onSaveExpense(form);

    if (wasSaved) {
      setForm({
        title: '',
        amount: '',
        category: transactionType === 'expense' && categories.length > 0 ? categories[0].id : 'income',
        type: transactionType,
        date: getCurrentDateLabel(),
      });
    }
  };

  const isSaveDisabled = transactionType === 'expense' && categories.length === 0;

  return (
    <View style={styles.screen}>
      <AppHeader
        title={title}
        subtitle="Add a transaction locally"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <View style={styles.content}>
        <View style={styles.card}>
          {/* Toggle Type */}
          <View style={styles.toggleRow}>
            <Pressable
              onPress={() => setTransactionType('expense')}
              style={[
                styles.toggleBtn,
                transactionType === 'expense' && styles.toggleBtnActiveExpense,
              ]}
            >
              <Text
                style={[
                  styles.toggleBtnText,
                  transactionType === 'expense' && styles.toggleBtnTextActive,
                ]}
              >
                Expense
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTransactionType('income')}
              style={[
                styles.toggleBtn,
                transactionType === 'income' && styles.toggleBtnActiveIncome,
              ]}
            >
              <Text
                style={[
                  styles.toggleBtnText,
                  transactionType === 'income' && styles.toggleBtnTextActive,
                ]}
              >
                Income
              </Text>
            </Pressable>
          </View>

          <Text style={styles.label}>
            {transactionType === 'expense' ? 'Expense Title' : 'Income Title'}
          </Text>
          <TextInput
            value={form.title}
            onChangeText={(value) => setForm((current) => ({ ...current, title: value }))}
            placeholder={transactionType === 'expense' ? 'e.g. Groceries' : 'e.g. Freelance Web Design'}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Amount</Text>
          <TextInput
            value={form.amount}
            onChangeText={(value) => setForm((current) => ({ ...current, amount: value }))}
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            style={styles.input}
          />

          <Text style={styles.label}>Date</Text>
          <TextInput
            value={form.date}
            onChangeText={(value) => setForm((current) => ({ ...current, date: value }))}
            placeholder="e.g. May 24, 9:30 AM"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Category</Text>
          {transactionType === 'expense' ? (
            categories.length === 0 ? (
              <View style={styles.emptyCategories}>
                <Text style={styles.emptyCategoriesText}>
                  No categories found. Please create a budget category in the Budgets tab first!
                </Text>
              </View>
            ) : (
              <View style={styles.categories}>
                {categories.map((category) => {
                  const isSelected = form.category === category.id;

                  return (
                    <Pressable
                      key={category.id}
                      onPress={() => setForm((current) => ({ ...current, category: category.id }))}
                      style={({ pressed }) => [
                        styles.categoryChip,
                        isSelected && styles.categoryChipSelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextSelected]}>
                        {category.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )
          ) : (
            <View style={styles.categories}>
              {incomeCategories.map((category) => {
                const isSelected = form.category === category.id;

                return (
                  <Pressable
                    key={category.id}
                    onPress={() => setForm((current) => ({ ...current, category: category.id }))}
                    style={({ pressed }) => [
                      styles.categoryChip,
                      isSelected && styles.categoryChipSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextSelected]}>
                      {category.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Pressable
            onPress={handleSubmit}
            disabled={isSaveDisabled}
            style={({ pressed }) => [
              styles.saveButton,
              transactionType === 'income' && styles.saveButtonIncome,
              isSaveDisabled && styles.saveButtonDisabled,
              pressed && !isSaveDisabled && styles.pressed,
            ]}
          >
            <Text style={styles.saveButtonText}>
              {transactionType === 'expense' ? 'Save Expense' : 'Save Income'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: spacing.xl,
  },
  card: {
    gap: spacing.sm,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    padding: 4,
    marginBottom: spacing.sm,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  toggleBtnActiveExpense: {
    backgroundColor: '#FFE7EB',
  },
  toggleBtnActiveIncome: {
    backgroundColor: colors.successSoft,
  },
  toggleBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  toggleBtnTextActive: {
    color: colors.navy,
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
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryChipSelected: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFEAD8',
  },
  categoryChipText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  categoryChipTextSelected: {
    color: colors.primaryDark,
  },
  saveButton: {
    marginTop: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.red,
  },
  saveButtonIncome: {
    backgroundColor: colors.primary,
  },
  saveButtonDisabled: {
    backgroundColor: colors.border,
    opacity: 0.65,
  },
  saveButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  emptyCategories: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  emptyCategoriesText: {
    color: '#C2415A',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.78,
  },
});