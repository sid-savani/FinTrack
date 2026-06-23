import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import { colors, radii, shadows, spacing } from '../theme/theme';

export default function AddExpenseScreen({
  title,
  categories = [],
  onSaveExpense,
  onOpenProfile,
  onOpenSettings,
}) {
  const [form, setForm] = useState(() => ({
    title: '',
    amount: '',
    category: categories.length > 0 ? categories[0].id : '',
  }));

  useEffect(() => {
    if (categories.length > 0 && (!form.category || !categories.some((c) => c.id === form.category))) {
      setForm((current) => ({ ...current, category: categories[0].id }));
    }
  }, [categories, form.category]);

  const handleSubmit = () => {
    if (categories.length === 0 || !form.category) {
      return;
    }

    const wasSaved = onSaveExpense(form);

    if (wasSaved) {
      setForm({
        title: '',
        amount: '',
        category: categories.length > 0 ? categories[0].id : '',
      });
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title={title}
        subtitle="Add an expense locally"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.label}>Expense Title</Text>
          <TextInput
            value={form.title}
            onChangeText={(value) => setForm((current) => ({ ...current, title: value }))}
            placeholder="e.g. Groceries"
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

          <Text style={styles.label}>Category</Text>
          {categories.length === 0 ? (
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
          )}

          <Pressable
            onPress={handleSubmit}
            disabled={categories.length === 0}
            style={({ pressed }) => [
              styles.saveButton,
              categories.length === 0 && styles.saveButtonDisabled,
              pressed && categories.length > 0 && styles.pressed,
            ]}
          >
            <Text style={styles.saveButtonText}>Save Expense</Text>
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
    backgroundColor: colors.surfaceMuted,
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
    backgroundColor: colors.surfaceMuted,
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