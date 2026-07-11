import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View, Switch, Pressable, Modal, TextInput, Alert, ScrollView } from 'react-native';

import AppHeader from '../components/AppHeader';
import { colors, radii, shadows, spacing } from '../theme/theme';
import { formatMoney } from '../data/dashboardData';

const formatIncomeInputValue = (amount) => {
  if (!Number.isFinite(amount)) {
    return '';
  }
  return amount.toFixed(2);
};

export default function SettingsScreen({
  onOpenProfile,
  onOpenSettings,
  allowTimeTravel = false,
  onToggleTimeTravel,
  currency = 'USD',
  onChangeCurrency,
  monthlyIncome,
  incomeSchedule = { frequency: 'Monthly', incomeDay: 1 },
  onUpdateIncomeAndSchedule,
}) {
  const [modalVisible, setModalVisible] = useState(false);
  const [pendingCurrency, setPendingCurrency] = useState(null);
  const [conversionRateInput, setConversionRateInput] = useState('');

  // Income Modal State
  const [isIncomeModalVisible, setIsIncomeModalVisible] = useState(false);
  const [incomeInput, setIncomeInput] = useState(formatIncomeInputValue(monthlyIncome));
  const [frequency, setFrequency] = useState(incomeSchedule.frequency || 'Monthly');
  const [incomeDayInput, setIncomeDayInput] = useState(String(incomeSchedule.incomeDay || 1));
  const [dayOfWeekInput, setDayOfWeekInput] = useState(incomeSchedule.dayOfWeek || 'Monday');
  const [nextPaydayInput, setNextPaydayInput] = useState(incomeSchedule.nextPayday || '');
  const [incomeErrorMessage, setIncomeErrorMessage] = useState('');

  useEffect(() => {
    if (!isIncomeModalVisible) {
      setIncomeInput(formatIncomeInputValue(monthlyIncome));
      setFrequency(incomeSchedule.frequency || 'Monthly');
      setIncomeDayInput(String(incomeSchedule.incomeDay || 1));
      setDayOfWeekInput(incomeSchedule.dayOfWeek || 'Monday');
      setNextPaydayInput(incomeSchedule.nextPayday || '');
      setIncomeErrorMessage('');
    }
  }, [isIncomeModalVisible, monthlyIncome, incomeSchedule]);

  const openIncomeEditor = () => {
    setIncomeInput(formatIncomeInputValue(monthlyIncome));
    setFrequency(incomeSchedule.frequency || 'Monthly');
    setIncomeDayInput(String(incomeSchedule.incomeDay || 1));
    setDayOfWeekInput(incomeSchedule.dayOfWeek || 'Monday');
    setNextPaydayInput(incomeSchedule.nextPayday || '');
    setIncomeErrorMessage('');
    setIsIncomeModalVisible(true);
  };

  const closeIncomeEditor = () => {
    setIsIncomeModalVisible(false);
    setIncomeErrorMessage('');
  };

  const handleSaveIncome = () => {
    const trimmedAmount = incomeInput.trim();

    if (!trimmedAmount) {
      setIncomeErrorMessage('Enter an income amount.');
      return;
    }

    const parsedAmount = Number(trimmedAmount);

    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setIncomeErrorMessage('Enter a valid amount.');
      return;
    }

    const nextSchedule = {
      frequency,
      incomeDay: 1,
      dayOfWeek: 'Monday',
      nextPayday: '',
    };

    if (frequency === 'Monthly') {
      const dayNum = Number(incomeDayInput);
      if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 31) {
        setIncomeErrorMessage('Enter a valid day of the month (1-31).');
        return;
      }
      nextSchedule.incomeDay = dayNum;
    } else if (frequency === 'Weekly') {
      nextSchedule.dayOfWeek = dayOfWeekInput;
    } else if (frequency === 'Bi-Weekly' || frequency === 'Custom') {
      const trimmedDate = nextPaydayInput.trim();
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(trimmedDate)) {
        setIncomeErrorMessage('Enter date in YYYY-MM-DD format.');
        return;
      }
      const parsedDate = Date.parse(trimmedDate);
      if (isNaN(parsedDate)) {
        setIncomeErrorMessage('Enter a valid calendar date.');
        return;
      }
      nextSchedule.nextPayday = trimmedDate;
    }

    const wasSaved = onUpdateIncomeAndSchedule(parsedAmount, nextSchedule);

    if (wasSaved) {
      closeIncomeEditor();
    } else {
      setIncomeErrorMessage('Unable to save income. Try again.');
    }
  };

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
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Income & Schedule Card */}
        <View style={styles.incomeCard}>
          <Text style={styles.sectionLabel}>Income Management</Text>
          <Text style={styles.incomeTitle}>Income & Schedule</Text>
          <Text style={styles.incomeBody}>Set starting base income and configure payday schedule to compute safe daily spend.</Text>

          <View style={styles.amountPanel}>
            <Text style={styles.amountLabel}>Current base income</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.amountValue}>{formatMoney(monthlyIncome)}</Text>
          </View>

          <View style={styles.amountPanel}>
            <Text style={styles.amountLabel}>Payday Schedule</Text>
            <Text numberOfLines={1} style={styles.scheduleValue}>
              {incomeSchedule.frequency === 'Monthly' && `Monthly (Day ${incomeSchedule.incomeDay})`}
              {incomeSchedule.frequency === 'Weekly' && `Weekly (on ${incomeSchedule.dayOfWeek}s)`}
              {incomeSchedule.frequency === 'Bi-Weekly' && `Bi-Weekly (next: ${incomeSchedule.nextPayday || 'not set'})`}
              {incomeSchedule.frequency === 'Daily' && 'Daily'}
              {incomeSchedule.frequency === 'Custom' && `Custom (next: ${incomeSchedule.nextPayday || 'not set'})`}
            </Text>
          </View>

          <Pressable onPress={openIncomeEditor} style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Text style={styles.editButtonText}>Edit Income & Schedule</Text>
          </Pressable>
        </View>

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

        {/* Experimental Features */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Experimental Features</Text>
          <Text style={styles.settingSubtitle}>
            Configure custom dashboard metrics and cycle breakdown charts.
          </Text>
          <View style={styles.experimentalActionsRow}>
            <Pressable
              style={({ pressed }) => [styles.dropdownBtn, pressed && styles.pressed]}
              onPress={() => Alert.alert('Experiment Active', 'This Month filter options will be fully customizable here in a future update.')}
            >
              <Text style={styles.dropdownBtnText}>This Month</Text>
              <Text style={styles.dropdownBtnArrow}>▼</Text>
            </Pressable>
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
      </ScrollView>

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

      {/* Income & Schedule Editor Modal */}
      <Modal animationType="fade" transparent visible={isIncomeModalVisible} onRequestClose={closeIncomeEditor}>
        <View style={styles.incomeOverlay}>
          <Pressable style={styles.incomeBackdrop} onPress={closeIncomeEditor} />
          <View style={styles.incomeSheet}>
            <View style={styles.incomeHandle} />
            <Text style={styles.incomeModalTitle}>Edit Income & Schedule</Text>
            <Text style={styles.incomeModalSubtitle}>Configure amount and paycheck recurrence frequency.</Text>

            <ScrollView
              style={styles.incomeFormScroll}
              contentContainerStyle={styles.incomeFormScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.incomeForm}>
                <Text style={styles.incomeLabel}>Base Starting Income</Text>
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
                  style={styles.incomeInputStyle}
                />

                <Text style={styles.incomeLabel}>Payday Frequency</Text>
                <View style={styles.incomeFrequencyRow}>
                  {['Monthly', 'Bi-Weekly', 'Weekly', 'Daily', 'Custom'].map((freq) => {
                    const isSelected = frequency === freq;
                    return (
                      <Pressable
                        key={freq}
                        onPress={() => {
                          setFrequency(freq);
                          setIncomeErrorMessage('');
                        }}
                        style={[styles.incomeFreqChip, isSelected && styles.incomeFreqChipActive]}
                      >
                        <Text style={[styles.incomeFreqChipText, isSelected && styles.incomeFreqChipTextActive]}>
                          {freq}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {frequency === 'Monthly' && (
                  <>
                    <Text style={styles.incomeLabel}>Income Day of Month (1-31)</Text>
                    <TextInput
                      value={incomeDayInput}
                      onChangeText={(value) => {
                        setIncomeDayInput(value);
                        setIncomeErrorMessage('');
                      }}
                      placeholder="e.g. 1"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      style={styles.incomeInputStyle}
                    />
                  </>
                )}

                {frequency === 'Weekly' && (
                  <>
                    <Text style={styles.incomeLabel}>Select Weekday</Text>
                    <View style={styles.incomeDaysRow}>
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                        const isSelected = dayOfWeekInput === day;
                        return (
                          <Pressable
                            key={day}
                            onPress={() => setDayOfWeekInput(day)}
                            style={[styles.incomeDayChip, isSelected && styles.incomeDayChipActive]}
                          >
                            <Text style={[styles.incomeDayChipText, isSelected && styles.incomeDayChipTextActive]}>
                              {day.substring(0, 3)}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                )}

                {(frequency === 'Bi-Weekly' || frequency === 'Custom') && (
                  <>
                    <Text style={styles.incomeLabel}>Next Payday (YYYY-MM-DD)</Text>
                    <TextInput
                      value={nextPaydayInput}
                      onChangeText={(value) => {
                        setNextPaydayInput(value);
                        setIncomeErrorMessage('');
                      }}
                      placeholder="e.g. 2026-06-30"
                      placeholderTextColor={colors.textMuted}
                      style={styles.incomeInputStyle}
                    />
                  </>
                )}

                {frequency === 'Daily' && (
                  <Text style={styles.incomeNoteText}>Safe spend resets daily. No payday settings needed.</Text>
                )}

                {incomeErrorMessage ? <Text style={styles.incomeErrorText}>{incomeErrorMessage}</Text> : null}
              </View>
            </ScrollView>

            <View style={styles.incomeFooter}>
              <Pressable onPress={closeIncomeEditor} style={({ pressed }) => [styles.incomeCancelButton, pressed && styles.pressed]}>
                <Text style={styles.incomeCancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSaveIncome} style={({ pressed }) => [styles.incomeSaveButton, pressed && styles.pressed]}>
                <Text style={styles.incomeSaveButtonText}>Save</Text>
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
  incomeCard: {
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
    letterSpacing: 1,
  },
  incomeTitle: {
    marginTop: spacing.xs,
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
  },
  incomeBody: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  amountPanel: {
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  amountLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  amountValue: {
    marginTop: spacing.xs,
    color: colors.navy,
    fontSize: 28,
    fontWeight: '900',
  },
  scheduleValue: {
    marginTop: spacing.xs,
    color: colors.primaryDark,
    fontSize: 16,
    fontWeight: '800',
  },
  editButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: '#CBEADF',
    marginTop: spacing.sm,
  },
  editButtonText: {
    color: colors.primaryDark,
    fontSize: 15,
    fontWeight: '800',
  },
  incomeOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  incomeBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  incomeSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    maxHeight: '85%',
    paddingBottom: spacing.xxl,
  },
  incomeHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  incomeModalTitle: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
    paddingHorizontal: spacing.xl,
  },
  incomeModalSubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  incomeFormScroll: {
    flexShrink: 1,
    width: '100%',
  },
  incomeFormScrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  incomeForm: {
    gap: spacing.md,
  },
  incomeLabel: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '800',
    marginTop: spacing.xs,
  },
  incomeInputStyle: {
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
  incomeFrequencyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  incomeFreqChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  incomeFreqChipActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFEAD8',
  },
  incomeFreqChipText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  incomeFreqChipTextActive: {
    color: colors.primaryDark,
  },
  incomeDaysRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  incomeDayChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 44,
    alignItems: 'center',
  },
  incomeDayChipActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFEAD8',
  },
  incomeDayChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  incomeDayChipTextActive: {
    color: colors.primaryDark,
  },
  incomeNoteText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    fontStyle: 'italic',
    paddingVertical: spacing.xs,
  },
  incomeErrorText: {
    color: '#EC4899',
    fontSize: 13,
    fontWeight: '700',
  },
  incomeFooter: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  incomeSaveButton: {
    flex: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
  },
  incomeSaveButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  incomeCancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  incomeCancelButtonText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '800',
  },
  experimentalActionsRow: {
    marginTop: spacing.sm,
    alignItems: 'flex-start',
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingVertical: 6,
    paddingHorizontal: 14,
    gap: 6,
  },
  dropdownBtnText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  dropdownBtnArrow: {
    color: colors.primaryDark,
    fontSize: 8,
    lineHeight: 12,
  },
});
