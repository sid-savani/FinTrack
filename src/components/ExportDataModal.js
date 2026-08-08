import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { filterTransactionsByDateRange } from '../data/exportService';
import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function ExportDataModal({
  visible,
  onClose,
  onExportPDF,
  transactions = [],
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  // Date Range State
  const [dateRangePreset, setDateRangePreset] = useState('all'); // 'all', 'thisMonth', 'lastMonth', 'last3Months', 'thisYear', 'custom'

  // Custom Date Range State
  const todayStr = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const date = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${date}`;
  }, []);

  const firstOfMonthStr = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}-01`;
  }, []);

  const [customStartDate, setCustomStartDate] = useState(firstOfMonthStr);
  const [customEndDate, setCustomEndDate] = useState(todayStr);

  // Export Loading State
  const [isExporting, setIsExporting] = useState(false);

  // Reset modal state on open/close
  useEffect(() => {
    if (visible) {
      setDateRangePreset('all');
      setCustomStartDate(firstOfMonthStr);
      setCustomEndDate(todayStr);
      setIsExporting(false);
    }
  }, [visible, firstOfMonthStr, todayStr]);

  // Calculate matching transactions dynamically
  const filteredTransactions = useMemo(() => {
    return filterTransactionsByDateRange(transactions, {
      dateRangePreset,
      startDate: customStartDate,
      endDate: customEndDate,
    });
  }, [transactions, dateRangePreset, customStartDate, customEndDate]);

  const matchingCount = filteredTransactions.length;

  // Custom Date Range Validation
  const isValidCustomRange = useMemo(() => {
    if (dateRangePreset !== 'custom') return true;
    if (!customStartDate || !customEndDate) return false;
    return customStartDate <= customEndDate;
  }, [dateRangePreset, customStartDate, customEndDate]);

  const canExport = matchingCount > 0 && isValidCustomRange && !isExporting;

  const handleRunExport = async () => {
    if (!canExport || isExporting) return;

    setIsExporting(true);
    const exportOptions = {
      dateRangePreset,
      startDate: dateRangePreset === 'custom' ? customStartDate : null,
      endDate: dateRangePreset === 'custom' ? customEndDate : null,
    };

    try {
      if (onExportPDF) {
        await onExportPDF(exportOptions);
      }
      onClose();
    } catch (error) {
      console.error('[FinTrack] Export Error:', error);
      const isCancel =
        error?.message?.toLowerCase().includes('cancel') ||
        error?.message?.toLowerCase().includes('cancelled') ||
        error?.message?.toLowerCase().includes('dismissed') ||
        error?.message?.toLowerCase().includes('user cancelled');
      if (!isCancel && error?.message !== 'No transactions found for this date range.') {
        Alert.alert('Export Failed', 'Unable to create the export file. Please try again.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const presetOptions = [
    { id: 'all', label: 'All Transactions', subtitle: 'Include entire transaction history' },
    { id: 'thisMonth', label: 'This Month', subtitle: 'From 1st of current month to today' },
    { id: 'lastMonth', label: 'Last Month', subtitle: 'Entire previous calendar month' },
    { id: 'last3Months', label: 'Last 3 Months', subtitle: 'Past 3 calendar months + current month' },
    { id: 'thisYear', label: 'This Year', subtitle: 'Jan 1 through current date' },
    { id: 'custom', label: 'Custom Range', subtitle: 'Select specific Start & End dates' },
  ];

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={() => {
        if (!isExporting) onClose();
      }}
    >
      <View style={styles.modalOverlay}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => {
            if (!isExporting) onClose();
          }}
        />
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />

          <Text style={styles.modalTitle}>Export PDF Report</Text>
          <Text style={styles.modalSubtitle}>Select date range for your financial report</Text>

          <ScrollView style={styles.rangeScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.presetsGrid}>
              {presetOptions.map((opt) => {
                const isSelected = dateRangePreset === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    disabled={isExporting}
                    style={({ pressed }) => [
                      styles.presetCard,
                      isSelected && styles.presetCardSelected,
                      pressed && !isExporting && styles.pressed,
                    ]}
                    onPress={() => setDateRangePreset(opt.id)}
                  >
                    <View style={styles.presetRadio}>
                      {isSelected && <View style={styles.presetRadioInner} />}
                    </View>
                    <View style={styles.textContainer}>
                      <Text style={[styles.presetTitle, isSelected && styles.presetTitleSelected]}>
                        {opt.label}
                      </Text>
                      <Text style={styles.presetSubtitle}>{opt.subtitle}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* CUSTOM RANGE INPUTS */}
            {dateRangePreset === 'custom' && (
              <View style={styles.customRangeBox}>
                <View style={styles.dateInputRow}>
                  <View style={styles.dateInputCol}>
                    <Text style={styles.dateLabel}>From (YYYY-MM-DD)</Text>
                    <TextInput
                      value={customStartDate}
                      onChangeText={setCustomStartDate}
                      placeholder="2026-08-01"
                      placeholderTextColor={colors.textMuted}
                      style={styles.dateInput}
                      keyboardType="numbers-and-punctuation"
                    />
                  </View>
                  <View style={styles.dateInputCol}>
                    <Text style={styles.dateLabel}>To (YYYY-MM-DD)</Text>
                    <TextInput
                      value={customEndDate}
                      onChangeText={setCustomEndDate}
                      placeholder="2026-08-08"
                      placeholderTextColor={colors.textMuted}
                      style={styles.dateInput}
                      keyboardType="numbers-and-punctuation"
                    />
                  </View>
                </View>
                {!isValidCustomRange && (
                  <Text style={styles.errorText}>
                    Start date must be before or equal to the end date.
                  </Text>
                )}
              </View>
            )}

            {/* MATCHING TRANSACTION COUNTER / ZERO STATE */}
            <View style={styles.counterBox}>
              {matchingCount > 0 && isValidCustomRange ? (
                <Text style={styles.counterText}>
                  ✓ <Text style={styles.counterBold}>{matchingCount}</Text> transaction
                  {matchingCount === 1 ? '' : 's'} found
                </Text>
              ) : dateRangePreset === 'custom' && !isValidCustomRange ? null : (
                <Text style={styles.zeroCounterText}>
                  ⚠️ No transactions found for this date range. Please choose a different date range.
                </Text>
              )}
            </View>
          </ScrollView>

          {/* FOOTER ACTIONS */}
          <View style={styles.footerRow}>
            <Pressable
              disabled={isExporting}
              onPress={onClose}
              style={({ pressed }) => [
                styles.cancelBtn,
                pressed && !isExporting && styles.pressed,
                isExporting && styles.disabledBtn,
              ]}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>

            <Pressable
              disabled={!canExport}
              onPress={handleRunExport}
              style={({ pressed }) => [
                styles.exportBtn,
                !canExport && styles.disabledBtn,
                pressed && canExport && styles.pressed,
              ]}
            >
              {isExporting ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.exportBtnText}>Preparing...</Text>
                </View>
              ) : (
                <Text style={styles.exportBtnText}>Export PDF</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: isDark ? 'rgba(0, 0, 0, 0.75)' : 'rgba(11, 31, 51, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.lg,
    },
    modalBackdrop: {
      ...StyleSheet.absoluteFillObject,
    },
    modalSheet: {
      width: '100%',
      maxWidth: 400,
      maxHeight: '85%',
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
      fontSize: 20,
      fontWeight: '900',
      color: colors.navy,
      textAlign: 'center',
    },
    modalSubtitle: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 4,
      marginBottom: spacing.lg,
    },
    pressed: {
      opacity: 0.75,
    },
    textContainer: {
      flex: 1,
    },
    rangeScroll: {
      maxHeight: 340,
      marginBottom: spacing.md,
    },
    presetsGrid: {
      gap: spacing.sm,
    },
    presetCard: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: spacing.md,
      borderRadius: radii.sm,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
      gap: spacing.md,
    },
    presetCardSelected: {
      borderColor: colors.primary,
      backgroundColor: isDark ? '#142E28' : '#ECFDF5',
    },
    presetRadio: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 2,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    presetRadioInner: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.primary,
    },
    presetTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.navy,
    },
    presetTitleSelected: {
      color: colors.primaryDark,
    },
    presetSubtitle: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.textMuted,
      marginTop: 2,
    },
    customRangeBox: {
      marginTop: spacing.md,
      padding: spacing.md,
      borderRadius: radii.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    dateInputRow: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    dateInputCol: {
      flex: 1,
    },
    dateLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textMuted,
      marginBottom: 4,
    },
    dateInput: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs + 2,
      borderRadius: radii.sm,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
      fontSize: 13,
      fontWeight: '700',
      color: colors.navy,
    },
    errorText: {
      marginTop: spacing.xs,
      fontSize: 11,
      fontWeight: '700',
      color: colors.red,
    },
    counterBox: {
      marginVertical: spacing.md,
      padding: spacing.sm,
      borderRadius: radii.sm,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
    },
    counterText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.primaryDark,
    },
    counterBold: {
      fontWeight: '900',
    },
    zeroCounterText: {
      fontSize: 12,
      fontWeight: '700',
      color: isDark ? colors.amber : '#92400E',
      textAlign: 'center',
    },
    footerRow: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.xs,
    },
    cancelBtn: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: radii.md,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelBtnText: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.textMuted,
    },
    exportBtn: {
      flex: 2,
      paddingVertical: spacing.md,
      borderRadius: radii.md,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    exportBtnText: {
      fontSize: 15,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    disabledBtn: {
      opacity: 0.5,
    },
  });
};
