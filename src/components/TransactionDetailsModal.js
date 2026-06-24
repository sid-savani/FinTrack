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
    category: categoryOptions.length > 0 ? categoryOptions[0].id : 'income',
    date: '',
  }));

  const selectedCategory = useMemo(
    () => categoryOptions.find((category) => category.id === form.category) ?? categoryOptions[0],
    [form.category, categoryOptions]
  );

  useEffect(() => {
    if (!transaction) {
      return;
    }

    setForm({
      title: transaction.title ?? '',
      amount: getAmountInputValue(transaction),
      category: transaction.category ?? (categoryOptions.length > 0 ? categoryOptions[0].id : 'income'),
      date: transaction.date ?? '',
    });
  }, [transaction, categoryOptions]);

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
            <View style={styles.categories}>
              {categoryOptions.map((category) => {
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

            <View style={styles.footer}>
              <Pressable onPress={handleDelete} style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                <Text style={styles.deleteButtonText}>Delete</Text>
              </Pressable>
              <Pressable onPress={handleSave} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
                <Text style={styles.saveButtonText}>Save Changes</Text>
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
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.border,
  },
  title: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
  },
  previewAvatar: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  previewAvatarText: {
    color: colors.navy,
    fontSize: 16,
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
    fontSize: 12,
    fontWeight: '600',
  },
  previewAmount: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '900',
    flexShrink: 1,
  },
  form: {
    gap: spacing.sm,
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
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  deleteButton: {
    minWidth: 92,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: '#FFE7EB',
  },
  deleteButtonText: {
    color: '#C2415A',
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
});