import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Alert,
  Dimensions,
  Image,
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
import { getLocalDateString, parseLocalDate, getCurrencySymbol } from '../data/dashboardData';

const SCREEN_HEIGHT = Dimensions.get('window').height;

const priorityOptions = ['High', 'Medium', 'Low'];

export default function GoalModal({
  visible,
  onClose,
  goal = null, // If passed, we are in Edit mode
  onSaveGoal,
  onUpdateGoal,
  onDeleteGoal,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const [shouldRender, setShouldRender] = useState(visible);
  const anim = useRef(new Animated.Value(0)).current;

  // Form State
  const [selectedType, setSelectedType] = useState(null); // 'savings' | 'spend' | null
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [completed, setCompleted] = useState(false);

  // Error State
  const [error, setError] = useState('');
  const [quickAddAmount, setQuickAddAmount] = useState('');

  // Calendar Picker State
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [pickerMode, setPickerMode] = useState('date'); // 'date' | 'month' | 'year'
  const [currentCalendarDate, setCurrentCalendarDate] = useState(() => new Date());

  // Slide-up Animation Handlers
  useEffect(() => {
    if (visible) {
      setShouldRender(true);
    } else if (shouldRender) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setShouldRender(false);
        }
      });
    }
  }, [visible, shouldRender, anim]);

  useEffect(() => {
    if (shouldRender && visible) {
      Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [shouldRender, visible, anim]);

  // Populate form on Edit Mode
  useEffect(() => {
    if (visible) {
      setError('');
      if (goal) {
        setName(goal.name || '');
        setTargetAmount(String(goal.targetAmount || ''));
        setSavedAmount(String(goal.savedAmount || ''));
        setTargetDate(goal.targetDate || getLocalDateString(new Date()));
        setNotes(goal.notes || '');
        setPriority(goal.priority || 'Medium');
        setCompleted(!!goal.completed);
        setSelectedType(goal.type || 'spend');
      } else {
        // Reset to default for Create Mode
        setName('');
        setTargetAmount('');
        setSavedAmount('0');
        // Default target date to 3 months from now
        const defaultDate = new Date();
        defaultDate.setMonth(defaultDate.getMonth() + 3);
        setTargetDate(getLocalDateString(defaultDate));
        setNotes('');
        setPriority('Medium');
        setCompleted(false);
        setSelectedType(null);
      }
    }
  }, [visible, goal]);

  const backdropOpacity = anim;
  const sheetTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT, 0],
  });

  // Calendar Logic
  const openCalendar = () => {
    const parsed = parseLocalDate(targetDate);
    const initialDate = !isNaN(parsed.getTime()) ? parsed : new Date();
    setCurrentCalendarDate(initialDate);
    setPickerMode('date');
    setIsCalendarVisible(true);
  };

  const handlePrevMonth = () => {
    setCurrentCalendarDate((current) => {
      const prev = new Date(current);
      prev.setMonth(prev.getMonth() - 1);
      return prev;
    });
  };

  const handleNextMonth = () => {
    setCurrentCalendarDate((current) => {
      const next = new Date(current);
      next.setMonth(next.getMonth() + 1);
      return next;
    });
  };

  const handleSelectMonth = (monthIndex) => {
    setCurrentCalendarDate((current) => {
      const next = new Date(current);
      next.setMonth(monthIndex);
      return next;
    });
    setPickerMode('year');
  };

  const handleSelectYear = (year) => {
    setCurrentCalendarDate((current) => {
      const next = new Date(current);
      next.setFullYear(year);
      return next;
    });
    setPickerMode('date');
  };

  const handleSelectDate = (dayDate) => {
    setTargetDate(getLocalDateString(dayDate));
    setIsCalendarVisible(false);
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const renderMonthPicker = () => {
    const today = new Date();
    const isCurrentYear = currentCalendarDate.getFullYear() === today.getFullYear();
    return (
      <View style={styles.gridContainer}>
        {months.map((m, index) => {
          const isSelected = currentCalendarDate.getMonth() === index;
          // Disable past months only if it is the current year
          const isPastMonth = isCurrentYear && index < today.getMonth();
          return (
            <Pressable
              key={m}
              onPress={() => !isPastMonth && handleSelectMonth(index)}
              disabled={isPastMonth}
              style={({ pressed }) => [
                styles.gridItem,
                isSelected && styles.gridItemSelected,
                isPastMonth && styles.gridItemDisabled,
                pressed && !isPastMonth && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.gridItemText,
                  isSelected && styles.gridItemTextSelected,
                  isPastMonth && styles.disabledText,
                ]}
              >
                {m.slice(0, 3)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  };

  const renderYearPicker = () => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const years = Array.from({ length: 11 }, (_, i) => currentYear + i);
    return (
      <ScrollView contentContainerStyle={styles.gridContainerScroll} style={styles.yearScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.gridContainer}>
          {years.map((y) => {
            const isSelected = currentCalendarDate.getFullYear() === y;
            return (
              <Pressable
                key={y}
                onPress={() => handleSelectYear(y)}
                style={({ pressed }) => [
                  styles.gridItem,
                  isSelected && styles.gridItemSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.gridItemText,
                    isSelected && styles.gridItemTextSelected,
                  ]}
                >
                  {y}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    );
  };

  const renderCalendarDays = () => {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const dayElements = [];

    // Empty spaces for previous month's alignment
    for (let i = 0; i < firstDay; i++) {
      dayElements.push(<View key={`empty-${i}`} style={styles.calendarDayEmpty} />);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parsedSel = parseLocalDate(targetDate);
    const selectedDate = !isNaN(parsedSel.getTime()) ? parsedSel : null;

    const isSameDay = (d1, d2) =>
      d1 &&
      d2 &&
      d1.getDate() === d2.getDate() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getFullYear() === d2.getFullYear();

    for (let day = 1; day <= totalDays; day++) {
      const dayDate = new Date(year, month, day);
      const isSelected = selectedDate && isSameDay(dayDate, selectedDate);
      const isPastDay = dayDate.getTime() < today.getTime();

      dayElements.push(
        <Pressable
          key={`day-${day}`}
          onPress={() => !isPastDay && handleSelectDate(dayDate)}
          disabled={isPastDay}
          style={({ pressed }) => [
            styles.calendarDayCell,
            isSelected && styles.calendarDayCellSelected,
            isPastDay && styles.calendarDayDisabled,
            pressed && !isPastDay && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.calendarDayText,
              isSelected && styles.calendarDayTextSelected,
              isPastDay && styles.disabledText,
            ]}
          >
            {day}
          </Text>
        </Pressable>
      );
    }

    return dayElements;
  };

  const handleApplyQuickSave = () => {
    const addVal = Number(quickAddAmount);
    if (isNaN(addVal) || addVal <= 0) {
      setError('Please enter a valid amount to add');
      return;
    }

    const currentSaved = Number(savedAmount || 0);
    const target = Number(targetAmount || 0);
    const nextSaved = currentSaved + addVal;

    if (target > 0 && nextSaved > target) {
      setError('Saved amount cannot exceed target amount');
      return;
    }

    setSavedAmount(String(nextSaved));
    setQuickAddAmount('');
    setError('');
  };

  // Submit Handler
  const handleSubmit = () => {
    const target = Number(targetAmount);
    const saved = Number(savedAmount);

    if (!name.trim()) {
      setError('Please enter a goal name');
      return;
    }

    if (isNaN(target) || target <= 0) {
      setError(`Please enter a valid target amount greater than ${getCurrencySymbol()}0`);
      return;
    }

    if (isNaN(saved) || saved < 0) {
      setError('Please enter a valid saved amount');
      return;
    }

    if (saved > target) {
      setError('Saved amount cannot exceed target amount');
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetD = parseLocalDate(targetDate);
    if (isNaN(targetD.getTime())) {
      setError('Please enter or select a valid target date');
      return;
    }

    // Save Goal
    const goalData = {
      name: name.trim(),
      targetAmount: target,
      savedAmount: saved,
      targetDate: targetDate,
      notes: notes.trim(),
      priority,
      completed: completed || saved >= target,
      type: selectedType || 'spend',
    };

    let success = false;
    if (goal) {
      success = onUpdateGoal(goal.id, goalData);
    } else {
      success = onSaveGoal(goalData);
    }

    if (success) {
      onClose();
    } else {
      setError('An error occurred while saving the goal');
    }
  };

  const handleDelete = () => {
    if (!goal) return;
    Alert.alert(
      'Delete Goal',
      `Are you sure you want to delete the goal "${goal.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDeleteGoal(goal.id);
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal transparent visible={shouldRender} onRequestClose={onClose} animationType="none">
      {shouldRender && (
        <View style={styles.overlay}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
            <Pressable style={styles.backdropPressable} onPress={onClose} />
          </Animated.View>

          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboardAvoiding}>
            <Animated.View style={[styles.sheet, { transform: [{ translateY: sheetTranslateY }] }]}>
              <View style={styles.handle} />
              
              <View style={styles.header}>
                <View style={styles.titleGroup}>
                  {goal === null && selectedType !== null && (
                    <TouchableOpacity
                      onPress={() => setSelectedType(null)}
                      style={styles.backButton}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.backButtonText}>←</Text>
                    </TouchableOpacity>
                  )}
                  <Image source={require('../../assets/applogo.png')} style={styles.logo} resizeMode="contain" />
                  <View style={styles.textContainer}>
                    <Text style={styles.title}>
                      {goal 
                        ? (selectedType === 'savings' ? 'Edit Savings Goal' : 'Edit Purchase Goal')
                        : selectedType === null
                          ? 'Create Goal'
                          : (selectedType === 'savings' ? 'Create Savings Goal' : 'Create Purchase Goal')}
                    </Text>
                    <Text style={styles.subtitle}>
                      {goal 
                        ? 'Modify goal details' 
                        : selectedType === null
                          ? "Choose what you're saving for"
                          : `Define a new ${selectedType === 'savings' ? 'savings' : 'purchase'} goal`}
                    </Text>
                  </View>
                </View>
                <Pressable onPress={onClose} style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
                  <Text style={styles.closeButtonText}>✕</Text>
                </Pressable>
              </View>

              {selectedType === null ? (
                <View style={styles.selectionContainer}>
                  <Text style={styles.selectionInstruction}>
                    Choose the goal that best matches your plan.
                  </Text>
                  
                  <View style={styles.selectionCards}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => setSelectedType('savings')}
                      style={[styles.selectionCard, styles.savingsSelectionCard]}
                    >
                      <View style={[styles.selectionIconContainer, styles.savingsIconBg]}>
                        <Text style={styles.selectionIcon}>💰</Text>
                      </View>
                      <View style={styles.selectionTextContainer}>
                        <Text style={styles.selectionCardTitle}>Savings Goal</Text>
                        <Text style={styles.selectionCardDesc}>
                          Save money for emergencies, vacations, investments, or other long-term financial goals.
                        </Text>
                        <View style={styles.examplesRow}>
                          <Text style={styles.examplesLabel}>Examples:</Text>
                          <Text style={styles.examplesText}>• Emergency Fund  • Vacation  • House Deposit</Text>
                        </View>
                      </View>
                      <Text style={styles.chevron}>→</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => setSelectedType('spend')}
                      style={[styles.selectionCard, styles.spendSelectionCard]}
                    >
                      <View style={[styles.selectionIconContainer, styles.spendIconBg]}>
                        <Text style={styles.selectionIcon}>🛍️</Text>
                      </View>
                      <View style={styles.selectionTextContainer}>
                        <Text style={styles.selectionCardTitle}>Purchase Goal</Text>
                        <Text style={styles.selectionCardDesc}>
                          Save toward a specific purchase or upcoming expense like a phone, laptop, vehicle, shopping, or other planned purchases.
                        </Text>
                        <View style={styles.examplesRow}>
                          <Text style={styles.examplesLabel}>Examples:</Text>
                          <Text style={styles.examplesText}>• New Phone  • Laptop  • Festival Shopping</Text>
                        </View>
                      </View>
                      <Text style={styles.chevron}>→</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <ScrollView
                    style={styles.formContainer}
                    contentContainerStyle={styles.formContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    {/* Error Banner */}
                    {!!error && (
                      <View style={styles.errorBanner}>
                        <Text style={styles.errorBannerText}>{error}</Text>
                      </View>
                    )}

                    {goal && (
                      <View style={styles.typeBadgeContainer}>
                        <Text style={styles.typeBadgeLabel}>Goal Type:</Text>
                        <View style={[styles.typeBadge, { backgroundColor: selectedType === 'savings' ? colors.blue + '15' : colors.amber + '15' }]}>
                          <Text style={[styles.typeBadgeText, { color: selectedType === 'savings' ? colors.blue : colors.amber }]}>
                            {selectedType === 'savings' ? '💰 Savings Goal' : '🛍️ Purchase Goal'}
                          </Text>
                        </View>
                      </View>
                    )}

                    <Text style={styles.label}>Goal Name</Text>
                    <TextInput
                      value={name}
                      onChangeText={(val) => {
                        setName(val);
                        setError('');
                      }}
                      placeholder="e.g. New Gaming Laptop, Emergency Fund"
                      placeholderTextColor={colors.textMuted}
                      style={styles.input}
                    />

                    <View style={styles.row}>
                      <View style={styles.flexItem}>
                        <Text style={styles.label}>Target Amount</Text>
                        <TextInput
                          value={targetAmount}
                          onChangeText={(val) => {
                            setTargetAmount(val);
                            setError('');
                          }}
                          placeholder={`${getCurrencySymbol()}0.00`}
                          placeholderTextColor={colors.textMuted}
                          keyboardType="decimal-pad"
                          style={styles.input}
                        />
                      </View>
                      <View style={styles.flexItem}>
                        <Text style={styles.label}>Already Saved</Text>
                        <TextInput
                          value={savedAmount}
                          onChangeText={(val) => {
                            setSavedAmount(val);
                            setError('');
                          }}
                          placeholder={`${getCurrencySymbol()}0.00`}
                          placeholderTextColor={colors.textMuted}
                          keyboardType="decimal-pad"
                          style={styles.input}
                        />
                      </View>
                    </View>

                    {goal && (
                      <View style={styles.quickSaveContainer}>
                        <Text style={styles.label}>Quick Add Savings</Text>
                        <View style={styles.quickSaveRow}>
                          <TextInput
                            value={quickAddAmount}
                            onChangeText={(val) => {
                              setQuickAddAmount(val);
                              setError('');
                            }}
                            placeholder={`+${getCurrencySymbol()}0.00`}
                            placeholderTextColor={colors.textMuted}
                            keyboardType="decimal-pad"
                            style={[styles.input, styles.quickSaveInput]}
                          />
                          <Pressable
                            onPress={handleApplyQuickSave}
                            style={({ pressed }) => [
                              styles.quickSaveBtn,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Text style={styles.quickSaveBtnText}>Add</Text>
                          </Pressable>
                        </View>
                      </View>
                    )}

                    <Text style={styles.label}>Target Date</Text>
                    <View style={styles.dateInputWrapper}>
                      <TextInput
                        value={targetDate}
                        onChangeText={(val) => {
                          setTargetDate(val);
                          setError('');
                        }}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={colors.textMuted}
                        style={[styles.input, styles.dateInput]}
                      />
                      <Pressable onPress={openCalendar} style={({ pressed }) => [styles.calendarBtn, pressed && styles.pressed]}>
                        <Image source={require('../../assets/calendarlogo.png')} style={styles.calendarIcon} resizeMode="contain" />
                      </Pressable>
                    </View>

                    <Text style={styles.label}>Priority</Text>
                    <View style={styles.priorityContainer}>
                      {priorityOptions.map((opt) => {
                        const isSelected = priority === opt;
                        let activeBtnStyle = styles.priorityBtnActive;
                        let activeTextStyle = styles.priorityBtnTextActive;

                        if (isSelected) {
                          if (opt === 'High') activeBtnStyle = styles.priorityHigh;
                          else if (opt === 'Low') activeBtnStyle = styles.priorityLow;
                          else activeBtnStyle = styles.priorityMedium;
                        }

                        return (
                          <Pressable
                            key={opt}
                            onPress={() => setPriority(opt)}
                            style={[styles.priorityBtn, isSelected && activeBtnStyle]}
                          >
                            <Text style={[styles.priorityBtnText, isSelected && activeTextStyle]}>{opt}</Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <Text style={styles.label}>Optional Notes</Text>
                    <TextInput
                      value={notes}
                      onChangeText={setNotes}
                      placeholder={`e.g. Best price on Amazon is ${getCurrencySymbol()}950`}
                      placeholderTextColor={colors.textMuted}
                      multiline
                      numberOfLines={2}
                      style={[styles.input, styles.textArea]}
                    />

                    {goal && (
                      <View style={styles.completedCheckboxContainer}>
                        <Pressable
                          style={[styles.checkbox, completed && styles.checkboxChecked]}
                          onPress={() => setCompleted(!completed)}
                        >
                          {completed && <Text style={styles.checkboxCheckmark}>✓</Text>}
                        </Pressable>
                        <Text style={styles.checkboxLabel} onPress={() => setCompleted(!completed)}>
                          Mark goal as completed
                        </Text>
                      </View>
                    )}
                  </ScrollView>

                  <View style={styles.footer}>
                    {goal && (
                      <Pressable onPress={handleDelete} style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}>
                        <Text style={styles.deleteBtnText}>Delete Goal</Text>
                      </Pressable>
                    )}
                    <Pressable onPress={handleSubmit} style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}>
                      <Text style={styles.saveBtnText}>{goal ? 'Save Changes' : 'Create Goal'}</Text>
                    </Pressable>
                  </View>
                </>
              )}
            </Animated.View>
          </KeyboardAvoidingView>
        </View>
      )}

      {/* Future-oriented Calendar Date Picker Modal */}
      <Modal animationType="fade" transparent visible={isCalendarVisible} onRequestClose={() => setIsCalendarVisible(false)}>
        <View style={styles.calendarOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsCalendarVisible(false)} />
          <View style={styles.calendarSheet}>
            {pickerMode === 'date' && (
              <>
                <View style={styles.calendarHeader}>
                  <Pressable onPress={handlePrevMonth} style={styles.navButton}>
                    <Text style={styles.navButtonText}>◀</Text>
                  </Pressable>
                  <Pressable onPress={() => setPickerMode('month')}>
                    <Text style={styles.calendarMonthTitle}>
                      {currentCalendarDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })} ▾
                    </Text>
                  </Pressable>
                  <Pressable onPress={handleNextMonth} style={styles.navButton}>
                    <Text style={styles.navButtonText}>▶</Text>
                  </Pressable>
                </View>

                <View style={styles.calendarDaysGrid}>
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                    <Text key={d} style={styles.calendarDayHeader}>
                      {d}
                    </Text>
                  ))}
                  {renderCalendarDays()}
                </View>
              </>
            )}

            {pickerMode === 'month' && (
              <>
                <View style={styles.calendarHeader}>
                  <Text style={styles.calendarMonthTitle}>Select Month</Text>
                </View>
                {renderMonthPicker()}
              </>
            )}

            {pickerMode === 'year' && (
              <>
                <View style={styles.calendarHeader}>
                  <Text style={styles.calendarMonthTitle}>Select Year</Text>
                </View>
                {renderYearPicker()}
              </>
            )}

            <Pressable onPress={() => setIsCalendarVisible(false)} style={styles.calendarCloseButton}>
              <Text style={styles.calendarCloseButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  titleGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 14,
  },
  title: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 13,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  closeButtonText: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '700',
  },
  formContainer: {
    width: '100%',
    flexShrink: 1,
  },
  formContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flexItem: {
    flex: 1,
  },
  label: {
    marginTop: spacing.sm,
    color: colors.navy,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  input: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  textArea: {
    height: 60,
    textAlignVertical: 'top',
  },
  dateInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: '100%',
  },
  dateInput: {
    flex: 1,
  },
  calendarBtn: {
    height: 48,
    width: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarIcon: {
    width: 24,
    height: 24,
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  priorityBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityBtnActive: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.primary,
  },
  priorityHigh: {
    backgroundColor: '#FEF2F2',
    borderColor: colors.red,
  },
  priorityMedium: {
    backgroundColor: '#FFFBEB',
    borderColor: colors.amber,
  },
  priorityLow: {
    backgroundColor: '#EBF5FF',
    borderColor: colors.blue,
  },
  priorityBtnText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  priorityBtnTextActive: {
    color: colors.navy,
    fontWeight: '800',
  },
  completedCheckboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxCheckmark: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  saveBtn: {
    flex: 1.5,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
  },
  saveBtnText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  deleteBtn: {
    flex: 1,
    backgroundColor: isDark ? colors.redSoft : '#FEF2F2',
    borderWidth: 1,
    borderColor: isDark ? colors.redBorder : colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
  },
  deleteBtnText: {
    color: colors.red,
    fontSize: 15,
    fontWeight: '800',
  },
  errorBanner: {
    backgroundColor: isDark ? colors.redSoft : '#FEF2F2',
    borderWidth: 1,
    borderColor: isDark ? colors.redBorder : colors.red,
    borderRadius: radii.sm,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  errorBannerText: {
    color: isDark ? colors.red : '#B91C1C',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  // Calendar Overlay & Sheets
  calendarOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  calendarSheet: {
    width: '90%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    ...shadows.card,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  navButton: {
    padding: spacing.sm,
  },
  navButtonText: {
    fontSize: 16,
    color: colors.navy,
    fontWeight: '700',
  },
  calendarMonthTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.navy,
  },
  calendarDaysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
  },
  calendarDayHeader: {
    width: '14.28%',
    textAlign: 'center',
    fontWeight: '800',
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  calendarDayCell: {
    width: '14.28%',
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
    borderRadius: radii.sm,
  },
  calendarDayCellSelected: {
    backgroundColor: colors.primary,
  },
  calendarDayText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
  },
  calendarDayTextSelected: {
    color: colors.surface,
  },
  calendarDayEmpty: {
    width: '14.28%',
    height: 40,
  },
  calendarDayDisabled: {
    opacity: 0.28,
  },
  disabledText: {
    color: colors.textMuted,
  },
  calendarCloseButton: {
    marginTop: spacing.md,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  calendarCloseButtonText: {
    color: colors.textMuted,
    fontWeight: '800',
    fontSize: 14,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  gridContainerScroll: {
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  gridItem: {
    width: '30%',
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gridItemSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  gridItemText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  gridItemTextSelected: {
    color: colors.surface,
  },
  gridItemDisabled: {
    opacity: 0.35,
  },
  yearScroll: {
    maxHeight: 200,
  },
  quickSaveContainer: {
    marginTop: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickSaveRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  quickSaveInput: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  quickSaveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickSaveBtnText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '800',
  },
  backButton: {
    paddingRight: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.navy,
  },
  selectionContainer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
    gap: spacing.md,
    width: '100%',
  },
  selectionInstruction: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
    marginBottom: 2,
  },
  selectionCards: {
    width: '100%',
    gap: spacing.md,
  },
  selectionCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.card,
  },
  savingsSelectionCard: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.mintBorder,
  },
  spendSelectionCard: {
    backgroundColor: colors.blueSoft,
    borderColor: colors.blueBorder,
  },
  selectionIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savingsIconBg: {
    backgroundColor: isDark ? colors.mintBorder : '#DDF7EA',
  },
  spendIconBg: {
    backgroundColor: isDark ? colors.blueBorder : '#DBEAFE',
  },
  selectionIcon: {
    fontSize: 26,
  },
  selectionTextContainer: {
    flex: 1,
    gap: 3,
  },
  selectionCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.navy,
  },
  selectionCardDesc: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 16,
    fontWeight: '500',
  },
  examplesRow: {
    marginTop: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
  },
  examplesLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  examplesText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
  },
  chevron: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMuted,
    paddingLeft: 2,
  },
  typeBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  typeBadgeLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  typeBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
};
