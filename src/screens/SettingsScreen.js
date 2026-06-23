import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import { formatMoney } from '../data/dashboardData';
import { colors, radii, shadows, spacing } from '../theme/theme';

const formatIncomeInputValue = (amount) => {
  if (!Number.isFinite(amount)) {
    return '';
  }

  return amount.toFixed(2);
};

export default function SettingsScreen({ monthlyIncome, onUpdateMonthlyIncome, onOpenProfile, onOpenSettings }) {
  const [isIncomeModalVisible, setIsIncomeModalVisible] = useState(false);
  const [incomeInput, setIncomeInput] = useState(formatIncomeInputValue(monthlyIncome));
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isIncomeModalVisible) {
      setIncomeInput(formatIncomeInputValue(monthlyIncome));
      setErrorMessage('');
    }
  }, [isIncomeModalVisible, monthlyIncome]);

  const openIncomeEditor = () => {
    setIncomeInput(formatIncomeInputValue(monthlyIncome));
    setErrorMessage('');
    setIsIncomeModalVisible(true);
  };

  const closeIncomeEditor = () => {
    setIsIncomeModalVisible(false);
    setErrorMessage('');
  };

  const handleSaveIncome = () => {
    const trimmedValue = incomeInput.trim();

    if (!trimmedValue) {
      setErrorMessage('Enter a monthly income.');
      return;
    }

    const parsedValue = Number(trimmedValue);

    if (!Number.isFinite(parsedValue)) {
      setErrorMessage('Enter a valid number.');
      return;
    }

    if (parsedValue < 0) {
      setErrorMessage('Income cannot be negative.');
      return;
    }

    const wasSaved = onUpdateMonthlyIncome(parsedValue);

    if (wasSaved) {
      closeIncomeEditor();
      return;
    }

    setErrorMessage('Unable to save income. Check the value and try again.');
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Settings"
        subtitle="App preferences"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <View style={styles.content}>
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
      </View>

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
                  if (errorMessage) {
                    setErrorMessage('');
                  }
                }}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={styles.input}
              />

              {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
  },
  card: {
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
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
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.border,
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
});
