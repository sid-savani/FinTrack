import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radii, shadows, spacing } from '../theme/theme';

const getAmountInputValue = (transaction) => {
  if (!transaction) {
    return '';
  }

  const numericAmount = Number.isFinite(transaction.amountValue) ? transaction.amountValue : 0;
  return numericAmount ? numericAmount.toFixed(2) : '';
};

const incomeCategories = [
  { id: 'income', title: 'Income', color: '#10B981' },
  { id: 'salary', title: 'Salary', color: '#10B981' },
  { id: 'bonus', title: 'Bonus', color: '#8B5CF6' },
  { id: 'freelance', title: 'Freelance', color: '#3B82F6' },
  { id: 'gift', title: 'Gift', color: '#EC4899' },
  { id: 'other', title: 'Other', color: '#64748B' },
];

export default function TransactionDetailsModal({
  transaction,
  visible,
  categoryOptions = [],
  onClose,
  onSaveTransaction,
  onDeleteTransaction,
}) {
  const [form, setForm] = useState(() => ({
    title: '',
    amount: '',
    category: 'income',
    date: '',
  }));

  const isTransactionIncome = transaction
    ? (transaction.type === 'income' || transaction.category === 'income')
    : false;

  const activeCategoriesList = isTransactionIncome ? incomeCategories : categoryOptions;

  const selectedCategory = useMemo(
    () => activeCategoriesList.find((category) => category.id === form.category) ?? activeCategoriesList[0],
    [form.category, activeCategoriesList]
  );

  useEffect(() => {
    if (!transaction) {
      return;
    }

    const defaultCat = isTransactionIncome ? 'income' : (categoryOptions.length > 0 ? categoryOptions[0].id : '');

    setForm({
      title: transaction.title ?? '',
      amount: getAmountInputValue(transaction),
      category: transaction.category ?? defaultCat,
      date: transaction.date ?? '',
    });
  }, [transaction, categoryOptions, isTransactionIncome]);

  if (!transaction) {
    return null;
  }

  const handleSave = () => {
    const wasSaved = onSaveTransaction(transaction.id, form);

    if (wasSaved) {
      onClose();
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete transaction?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const wasDeleted = onDeleteTransaction(transaction.id);

          if (wasDeleted) {
            onClose();
          }
        },
      },
    ]);
  };

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Transaction Details</Text>
          <Text style={styles.subtitle}>Edit the transaction and keep your budget in sync.</Text>

          <View style={styles.previewRow}>
            <View style={[styles.previewAvatar, selectedCategory && { backgroundColor: `${selectedCategory.color}22` }]}>
              <Text style={styles.previewAvatarText}>{transaction.title.charAt(0)}</Text>
            </View>
            <View style={styles.previewCopy}>
              <Text style={styles.previewTitle}>{transaction.title}</Text>
              <Text style={styles.previewMeta}>{transaction.date}</Text>
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.previewAmount}>{transaction.amount}</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Title</Text>
            <TextInput
              value={form.title}
              onChangeText={(value) => setForm((current) => ({ ...current, title: value }))}
              placeholder="Transaction title"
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
            {transaction.isBaseIncome ? (
              <View style={styles.baseIncomeNote}>
                <Text style={styles.baseIncomeNoteText}>
                  Base Monthly Income category is locked to Income.
                </Text>
              </View>
            ) : (
              <View style={styles.categories}>
                {activeCategoriesList.map((category) => {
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

            <View style={styles.footer}>
              <Pressable onPress={handleDelete} style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                <Text style={styles.deleteButtonText}>Delete</Text>
              </Pressable>
              <Pressable onPress={handleSave} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
                <Text style={styles.saveButtonText}>Save Details</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    maxHeight: '90%',
    paddingBottom: spacing.xxl,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
    paddingHorizontal: spacing.xl,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.xl,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  previewAvatar: {
    width: 44,
    height: 44,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewAvatarText: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
  },
  previewCopy: {
    flex: 1,
  },
  previewTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  previewMeta: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  previewAmount: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
    maxWidth: 120,
  },
  form: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  label: {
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
  baseIncomeNote: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  baseIncomeNoteText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  saveButton: {
    flex: 1.5,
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
  deleteButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: '#FFE7EB',
    borderWidth: 1,
    borderColor: '#FDBCC5',
  },
  deleteButtonText: {
    color: '#D62F4C',
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.8,
  },
});