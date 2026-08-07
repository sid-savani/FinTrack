import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { getCurrencySymbol } from '../data/dashboardData';

const SCREEN_HEIGHT = Dimensions.get('window').height;

export default function RecurringExpenseModal({
  visible,
  onClose,
  expense,
  categories = [],
  accounts = [],
  onSaveExpense,
  onUpdateExpense,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const isEditing = Boolean(expense);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('Monthly');
  const [dueDay, setDueDay] = useState('1');
  const [category, setCategory] = useState('');
  const [accountId, setAccountId] = useState('bank');
  const [error, setError] = useState('');

  const [shouldRender, setShouldRender] = useState(visible);
  const anim = useRef(new Animated.Value(0)).current;

  // Initialize form state when the modal opens or the expense changes
  useEffect(() => {
    if (visible) {
      if (expense) {
        setName(expense.name || '');
        setAmount(expense.amountValue ? String(expense.amountValue) : '');
        setFrequency(expense.frequency || 'Monthly');
        setDueDay(expense.dueDay ? String(expense.dueDay) : '1');
        setCategory(expense.category || (categories[0]?.id || ''));
        setAccountId(expense.accountId || 'bank');
      } else {
        setName('');
        setAmount('');
        setFrequency('Monthly');
        setDueDay('1');
        setCategory(categories[0]?.id || 'bills');
        setAccountId(accounts[0]?.id || 'bank');
      }
      setError('');
      setShouldRender(true);
    } else if (shouldRender) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setShouldRender(false);
        }
      });
    }
  }, [visible, expense, categories]);

  useEffect(() => {
    if (shouldRender && visible) {
      Animated.timing(anim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [shouldRender, visible]);

  const handleSave = () => {
    if (!name.trim()) {
      setError('Please enter a name for the expense');
      return;
    }

    const numericAmount = Number(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError(`Please enter a valid amount greater than ${getCurrencySymbol()}0`);
      return;
    }

    let numericDueDay = 1;
    if (frequency === 'Monthly') {
      numericDueDay = Number(dueDay);
      if (isNaN(numericDueDay) || numericDueDay < 1 || numericDueDay > 31) {
        setError('Please enter a valid due day of the month between 1 and 31');
        return;
      }
    } else if (frequency === 'Weekly') {
      numericDueDay = Number(dueDay);
      if (isNaN(numericDueDay) || numericDueDay < 1 || numericDueDay > 7) {
        setError('Please select a due day of the week');
        return;
      }
    }

    if (!category) {
      setError('Please select a category');
      return;
    }

    const data = {
      name: name.trim(),
      amountValue: numericAmount,
      frequency,
      dueDay: numericDueDay,
      category,
      accountId,
    };

    let success = false;
    if (expense) {
      success = onUpdateExpense(expense.id, data);
    } else {
      success = onSaveExpense(data);
    }

    if (success) {
      onClose();
    } else {
      setError('Failed to save recurring expense');
    }
  };

  const backdropOpacity = anim;
  const sheetTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT, 0],
  });

  return (
    <Modal
      transparent
      visible={shouldRender}
      onRequestClose={onClose}
      animationType="none"
    >
      {shouldRender && (
        <View style={styles.overlay}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
            <Pressable style={styles.backdropPressable} onPress={onClose} />
          </Animated.View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardAvoiding}
          >
            <Animated.View
              style={[
                styles.sheet,
                { transform: [{ translateY: sheetTranslateY }] },
              ]}
            >
              <View style={styles.handle} />
              
              <View style={styles.header}>
                <Text style={styles.title}>
                  {expense ? 'Edit Recurring Expense' : 'Add Recurring Expense'}
                </Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.form}
                contentContainerStyle={styles.formContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {!!error && (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                {/* Input: Name */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Name / Description</Text>
                  <TextInput
                    value={name}
                    onChangeText={(t) => { setName(t); setError(''); }}
                    placeholder="e.g. Netflix, Rent, Wifi"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />
                </View>

                {/* Input: Amount */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Amount ({getCurrencySymbol()})</Text>
                  <TextInput
                    value={amount}
                    onChangeText={(t) => { setAmount(t); setError(''); }}
                    placeholder="e.g. 15.00"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                </View>

                {/* Row: Frequency & Due Day */}
                <View style={styles.row}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Frequency</Text>
                    <View style={styles.selectorContainer}>
                      {['Monthly', 'Weekly', 'Bi-Weekly'].map((freq) => (
                        <TouchableOpacity
                          key={freq}
                          onPress={() => setFrequency(freq)}
                          style={[
                            styles.selectorBtn,
                            frequency === freq && styles.selectorBtnActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.selectorText,
                              frequency === freq && styles.selectorTextActive,
                            ]}
                          >
                            {freq}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>

                {frequency === 'Monthly' && (
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Due Day of Month (1 - 31)</Text>
                    <TextInput
                      value={dueDay}
                      onChangeText={(t) => { setDueDay(t); setError(''); }}
                      placeholder="e.g. 15"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                  </View>
                )}

                {frequency === 'Weekly' && (
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Due Day of Week</Text>
                    <View style={styles.weekdayRow}>
                      {[
                        { label: 'Mon', val: '1' },
                        { label: 'Tue', val: '2' },
                        { label: 'Wed', val: '3' },
                        { label: 'Thu', val: '4' },
                        { label: 'Fri', val: '5' },
                        { label: 'Sat', val: '6' },
                        { label: 'Sun', val: '7' },
                      ].map((day) => {
                        const isSelected = dueDay === day.val;
                        return (
                          <TouchableOpacity
                            key={day.val}
                            onPress={() => { setDueDay(day.val); setError(''); }}
                            style={[
                              styles.weekdayBtn,
                              isSelected && styles.weekdayBtnActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.weekdayText,
                                isSelected && styles.weekdayTextActive,
                              ]}
                            >
                              {day.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}

                {frequency === 'Bi-Weekly' && (
                  <View style={styles.infoTextWrapper}>
                    <Text style={styles.infoText}>
                      Bi-Weekly bills run automatically every 14 days starting from their creation date.
                    </Text>
                  </View>
                )}

                {/* Input: Asset / Account */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Pay From Account</Text>
                  <View style={styles.categoryGrid}>
                    {(accounts || []).map((acc) => {
                      const isSelected = accountId === acc.id;
                      return (
                        <TouchableOpacity
                          key={acc.id}
                          onPress={() => { setAccountId(acc.id); setError(''); }}
                          style={[
                            styles.categoryChip,
                            { borderColor: acc.color },
                            isSelected && { backgroundColor: acc.color },
                          ]}
                        >
                          <View
                            style={[
                              styles.categoryDot,
                              { backgroundColor: isSelected ? '#FFFFFF' : acc.color },
                            ]}
                          />
                          <Text
                            style={[
                              styles.categoryChipText,
                              isSelected ? { color: '#FFFFFF', fontWeight: '800' } : { color: colors.text },
                            ]}
                          >
                            {acc.title}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Input: Category */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Category</Text>
                  <View style={styles.categoryGrid}>
                    {categories.map((cat) => {
                      const isSelected = category === cat.id;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          onPress={() => { setCategory(cat.id); setError(''); }}
                          style={[
                            styles.categoryChip,
                            { borderColor: cat.color },
                            isSelected && { backgroundColor: cat.color },
                          ]}
                        >
                          <View
                            style={[
                              styles.categoryDot,
                              { backgroundColor: isSelected ? '#FFFFFF' : cat.color },
                            ]}
                          />
                          <Text
                            style={[
                              styles.categoryChipText,
                              isSelected ? { color: '#FFFFFF', fontWeight: '800' } : { color: colors.text },
                            ]}
                          >
                            {cat.title}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

              </ScrollView>

              {/* Save and Cancel Buttons */}
              <View style={styles.actions}>
                <TouchableOpacity
                  onPress={onClose}
                  style={[styles.btn, styles.cancelBtn]}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  style={[styles.btn, styles.saveBtn]}
                >
                  <Text style={styles.saveBtnText}>
                    {expense ? 'Save Changes' : 'Add Expense'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </KeyboardAvoidingView>
        </View>
      )}
    </Modal>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  backdropPressable: {
    flex: 1,
  },
  keyboardAvoiding: {
    width: '100%',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    maxHeight: SCREEN_HEIGHT * 0.9,
    paddingBottom: spacing.xl,
    ...shadows.card,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '800',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  closeBtnText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  form: {
    width: '100%',
    flexShrink: 1,
  },
  formContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.lg,
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  inputGroup: {
    gap: spacing.xs,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  selectorContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectorBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorBtnActive: {
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  selectorText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  selectorTextActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    gap: spacing.sm,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  btn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelBtnText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  saveBtn: {
    backgroundColor: colors.primary,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 2,
  },
  weekdayBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  weekdayText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  weekdayTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  infoTextWrapper: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
    textAlign: 'center',
  },
});
};
