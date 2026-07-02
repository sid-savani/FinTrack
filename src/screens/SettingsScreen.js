import { useState } from 'react';
import { Image, StyleSheet, Text, View, Switch, Pressable, Modal, TextInput, Alert } from 'react-native';

import AppHeader from '../components/AppHeader';
import { colors, radii, shadows, spacing } from '../theme/theme';

export default function SettingsScreen({
  onOpenProfile,
  onOpenSettings,
  allowTimeTravel = false,
  onToggleTimeTravel,
  currency = 'USD',
  onChangeCurrency,
}) {
  const [modalVisible, setModalVisible] = useState(false);
  const [pendingCurrency, setPendingCurrency] = useState(null);
  const [conversionRateInput, setConversionRateInput] = useState('');

  const handleCurrencySelect = (selectedCode) => {
    if (selectedCode === currency) return;
    setPendingCurrency(selectedCode);
    setConversionRateInput('');
    setModalVisible(true);
  };

  const handleConfirmConvert = () => {
    const rateVal = Number(conversionRateInput);
    if (conversionRateInput.trim() !== '' && (isNaN(rateVal) || rateVal <= 0)) {
      Alert.alert('Invalid Rate', 'Please enter a valid positive number, or leave it blank to switch the symbol only.');
      return;
    }
    onChangeCurrency(pendingCurrency, conversionRateInput.trim());
    setModalVisible(false);
    setPendingCurrency(null);
  };

  const handleChangeSymbolOnly = () => {
    onChangeCurrency(pendingCurrency, '');
    setModalVisible(false);
    setPendingCurrency(null);
  };

  const handleCancel = () => {
    setModalVisible(false);
    setPendingCurrency(null);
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
        {/* Sandbox Settings */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Sandbox Settings</Text>
          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingTitle}>Clock Testing Mode</Text>
              <Text style={styles.settingSubtitle}>
                Allow date shifts in device settings for cycle testing. If disabled, FinTrack locks if device clock is inaccurate.
              </Text>
            </View>
            <Switch
              value={allowTimeTravel}
              onValueChange={onToggleTimeTravel}
              trackColor={{ false: colors.border, true: colors.primary + '80' }}
              thumbColor={allowTimeTravel ? colors.primary : '#F4F3F4'}
            />
          </View>
        </View>

        {/* Currency Preference */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Base Currency</Text>
          <Text style={styles.settingSubtitle}>
            Select the primary currency for your budgets, balances, and transaction tracking.
          </Text>
          <View style={styles.currencySelectorRow}>
            <Pressable
              onPress={() => handleCurrencySelect('USD')}
              style={[styles.currencyOption, currency === 'USD' && styles.currencyOptionActive]}
            >
              <Text style={[styles.currencyOptionText, currency === 'USD' && styles.currencyOptionTextActive]}>
                USD ($)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleCurrencySelect('INR')}
              style={[styles.currencyOption, currency === 'INR' && styles.currencyOptionActive]}
            >
              <Text style={[styles.currencyOptionText, currency === 'INR' && styles.currencyOptionTextActive]}>
                INR (₹)
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Future Settings Placeholder */}
        <View style={[styles.card, styles.placeholderCard]}>
          <Image
            source={require('../../assets/settings.png')}
            style={styles.placeholderIcon}
            resizeMode="contain"
          />
          <Text style={styles.placeholderTitle}>System Preferences</Text>
          <Text style={styles.placeholderBody}>
            Configurations for notifications, dark mode, and backup recovery will be available in a future update.
          </Text>
        </View>
      </View>

      {/* Currency Conversion Rate Modal */}
      <Modal animationType="fade" transparent visible={modalVisible} onRequestClose={handleCancel}>
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={handleCancel} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Convert Balances?</Text>
            <Text style={styles.modalSubtitle}>
              You are changing your base currency from {currency} to {pendingCurrency}.
            </Text>

            <View style={styles.modalBody}>
              <Text style={styles.modalLabel}>Conversion Rate (Optional)</Text>
              <TextInput
                value={conversionRateInput}
                onChangeText={setConversionRateInput}
                placeholder="e.g. 83.5 for USD to INR"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={styles.modalInput}
              />
              <Text style={styles.modalHelpText}>
                Enter a conversion rate multiplier to automatically scale all your existing transactions, budgets, income, and account starting balances. Leave empty to change the currency symbol only.
              </Text>
            </View>

            <View style={styles.modalFooter}>
              <Pressable onPress={handleCancel} style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleChangeSymbolOnly} style={({ pressed }) => [styles.symbolOnlyBtn, pressed && styles.pressed]}>
                <Text style={styles.symbolOnlyBtnText}>Symbol Only</Text>
              </Pressable>
              <Pressable onPress={handleConfirmConvert} style={({ pressed }) => [styles.convertBtn, pressed && styles.pressed]}>
                <Text style={styles.convertBtnText}>Convert & Update</Text>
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
  content: {
    flex: 1,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.navy,
    marginBottom: spacing.xs,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    lineHeight: 15,
    marginBottom: spacing.md,
  },
  currencySelectorRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  currencyOption: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '15',
  },
  currencyOptionText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textMuted,
  },
  currencyOptionTextActive: {
    color: colors.primaryDark,
  },
  placeholderCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  placeholderIcon: {
    width: 48,
    height: 48,
  },
  placeholderTitle: {
    marginTop: spacing.md,
    fontSize: 16,
    fontWeight: '900',
    color: colors.navy,
  },
  placeholderBody: {
    marginTop: spacing.xs,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  modalHandle: {
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.navy,
    textAlign: 'center',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  modalBody: {
    marginBottom: spacing.lg,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  modalInput: {
    height: 48,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.text,
    fontWeight: '700',
  },
  modalHelpText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    lineHeight: 14,
    marginTop: spacing.xs,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cancelBtn: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textMuted,
  },
  symbolOnlyBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolOnlyBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.navy,
  },
  convertBtn: {
    flex: 1.3,
    paddingVertical: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  convertBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.8,
  },
});
