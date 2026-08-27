import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import CameraModal from './CameraModal';
import ImageViewerModal from './ImageViewerModal';
import CalculatorModal from './CalculatorModal';
import { savePhotoPermanently } from '../data/photoStorage';
import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { getCurrentDateLabel, formatMoney } from '../data/dashboardData';

const incomeCategories = [
  { id: 'income', title: 'Income' },
  { id: 'salary', title: 'Salary' },
  { id: 'bonus', title: 'Bonus' },
  { id: 'freelance', title: 'Freelance' },
  { id: 'gift', title: 'Gift' },
  { id: 'other', title: 'Other' },
];

const colorPalette = [
  '#10B981', // green
  '#3B82F6', // blue
  '#EF7185', // rose
  '#FBBF24', // amber
  '#8B5CF6', // purple
  '#6366F1', // indigo
  '#14B8A6', // teal
  '#F97316', // orange
  '#EC4899', // pink
  '#64748B', // gray/slate
];

const extendedColorPalette = [
  '#10B981', '#3B82F6', '#EF4444', '#F59E0B', '#8B5CF6',
  '#F97316', '#14B8A6', '#EC4899', '#06B6D4', '#6366F1',
  '#047857', '#1D4ED8', '#B91C1C', '#B45309', '#6D28D9',
  '#C2410C', '#0F766E', '#BE185D', '#0E7490', '#4338CA',
  '#34D399', '#60A5FA', '#F87171', '#FBBF24', '#A78BFA',
  '#FB923C', '#2DD4BF', '#F472B6', '#22D3EE', '#818CF8',
  '#065F46', '#1E40AF', '#991B1B', '#92400E', '#5B21B6',
  '#9A3412', '#115E59', '#9D174D', '#155E75', '#3730A3',
  '#A7F3D0', '#BFDBFE', '#FCA5A5', '#FEF3C7', '#DDD6FE',
  '#FFEDD5', '#99F6E4', '#FBCFE8', '#A5F3FC', '#C7D2FE',
  '#059669', '#2563EB', '#FE2E62', '#D97706', '#7C3AED',
  '#EA580C', '#0D9488', '#F43F5E', '#0891B2', '#4F46E5',
  '#6EE7B7', '#93C5FD', '#DC2626', '#FCD34D', '#C4B5FD',
  '#FDBA74', '#5EEAD4', '#DB2777', '#67E8F9', '#A5B4FC',
  '#D1FAE5', '#DBEAFE', '#FECACA', '#78350F', '#EDE9FE',
  '#FFEFD5', '#CCFBF1', '#FDF2F8', '#CFFAFE', '#E0E7FF'
];

const AddExpenseForm = forwardRef(function AddExpenseForm({
  categories = [],
  accounts = [],
  defaultAccount,
  onSaveExpense,
  autoFocus = false,
  onAddCategory,
  onStateChange,
  hideSubmitButton = false,
  prefilledTx = null,
  expenseOnly = false,
}, ref) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const activeAccounts = accounts.length > 0 ? accounts : [
    { id: 'bank', title: 'Bank', color: '#3B82F6', icon: 'bank' },
    { id: 'cash', title: 'Cash', color: '#10B981', icon: 'cash' },
    { id: 'ewallet', title: 'E-Wallet', color: '#8B5CF6', icon: 'wallet' },
  ];

  const getInitialAccountId = () => {
    if (prefilledTx?.accountId) return prefilledTx.accountId;
    if (defaultAccount && activeAccounts.some((a) => a.id === defaultAccount)) {
      return defaultAccount;
    }
    return activeAccounts[0]?.id || 'bank';
  };

  const [transactionType, setTransactionType] = useState(() => prefilledTx?.type || 'expense');
  const [form, setForm] = useState(() => ({
    title: prefilledTx?.title || '',
    amount: prefilledTx?.amount || '',
    category: prefilledTx?.category || (categories.length > 0 ? categories[0].id : ''),
    accountId: getInitialAccountId(),
    type: prefilledTx?.type || 'expense',
    date: prefilledTx?.date || getCurrentDateLabel(),
    goalId: prefilledTx?.goalId || null,
    photoUri: prefilledTx?.photoUri || null,
  }));

  const filteredAccounts = useMemo(() => {
    const isGoalPurchase = transactionType === 'expense' && form.goalId;
    const isExistingVault = form.accountId === 'goal_vault';
    
    if (isGoalPurchase || isExistingVault) {
      return activeAccounts;
    } else {
      return activeAccounts.filter(acc => acc.id !== 'goal_vault');
    }
  }, [activeAccounts, transactionType, form.goalId, form.accountId]);

  // If the currently selected account ID is not in the filtered accounts list, reset it
  useEffect(() => {
    const isAvailable = filteredAccounts.some(acc => acc.id === form.accountId);
    if (!isAvailable && filteredAccounts.length > 0) {
      const fallbackAccount = defaultAccount && filteredAccounts.some(a => a.id === defaultAccount)
        ? defaultAccount
        : filteredAccounts[0].id;
      setForm(current => ({
        ...current,
        accountId: fallbackAccount
      }));
    }
  }, [filteredAccounts, form.accountId, defaultAccount]);

  useEffect(() => {
    if (prefilledTx) {
      setTransactionType(prefilledTx.type || 'expense');
      setForm({
        title: prefilledTx.title || '',
        amount: prefilledTx.amount || '',
        category: prefilledTx.category || (categories.length > 0 ? categories[0].id : ''),
        accountId: prefilledTx.accountId || (activeAccounts.find(a => a.id === prefilledTx.accountId)?.id || getInitialAccountId()),
        type: prefilledTx.type || 'expense',
        date: prefilledTx.date || getCurrentDateLabel(),
        goalId: prefilledTx.goalId || null,
        photoUri: prefilledTx.photoUri || null,
      });
    } else {
      // Sync default account when defaultAccount prop changes and form is not prefilled
      setForm(current => {
        const targetAcc = getInitialAccountId();
        if (current.accountId === targetAcc) return current;
        return {
          ...current,
          accountId: targetAcc,
        };
      });
    }
  }, [prefilledTx, defaultAccount, accounts]);

  // Photo & Camera State
  const [isPhotoOptionsVisible, setIsPhotoOptionsVisible] = useState(false);
  const [isCameraModalVisible, setIsCameraModalVisible] = useState(false);
  const [cameraMode, setCameraMode] = useState('photo');
  const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);

  const handleScanCompleted = ({ photoUri, parsed, categoryMatch, accountMatch, ocrError }) => {
    if (ocrError) {
      Alert.alert(
        'Receipt Scanner Notice',
        `${ocrError}\n\nThe receipt photo has been attached. You can fill in the transaction details manually.`
      );
    }

    setForm((current) => {
      const nextForm = { ...current };

      if (photoUri) {
        nextForm.photoUri = photoUri;
      }

      // Prefill merchant / title if detected with confidence
      if (parsed?.merchant?.value) {
        nextForm.title = parsed.merchant.value;
      }

      // Prefill amount if detected
      if (parsed?.amount?.value !== null && parsed?.amount?.value !== undefined && parsed?.amount?.value > 0) {
        nextForm.amount = String(parsed.amount.value);
      }

      // Prefill date if detected with high confidence
      if (parsed?.date?.value && parsed?.date?.confidence >= 0.7) {
        nextForm.date = parsed.date.value;
      }

      // Prefill category if matching score is confident and present in categories
      if (categoryMatch?.categoryId && categories.some((c) => c.id === categoryMatch.categoryId)) {
        nextForm.category = categoryMatch.categoryId;
      }

      // Prefill account if matching score is confident and present in filteredAccounts
      if (accountMatch?.accountId && filteredAccounts.some((a) => a.id === accountMatch.accountId)) {
        nextForm.accountId = accountMatch.accountId;
      }

      return nextForm;
    });
  };

  const handlePickFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'FinTrack needs gallery access to select photo receipts.'
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const permUri = await savePhotoPermanently(result.assets[0].uri);
        setForm((current) => ({ ...current, photoUri: permUri }));
      }
    } catch (error) {
      console.error('[FinTrack Gallery Pick] Error:', error);
    }
  };

  // Modals state
  const [isCalculatorVisible, setIsCalculatorVisible] = useState(false);
  const [isMoreModalVisible, setIsMoreModalVisible] = useState(false);
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [isExtendedColorModalVisible, setIsExtendedColorModalVisible] = useState(false);

  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [pickerMode, setPickerMode] = useState('date'); // 'date' | 'month' | 'year'
  const [currentCalendarDate, setCurrentCalendarDate] = useState(() => new Date());

  const openCalendar = () => {
    const parsed = Date.parse(form.date);
    const initialDate = Number.isFinite(parsed) ? new Date(parsed) : new Date();
    setCurrentCalendarDate(initialDate);
    setPickerMode('date');
    setIsCalendarVisible(true);
  };

  const handleSelectDate = (dayDate) => {
    const parsed = Date.parse(form.date);
    const existingDate = Number.isFinite(parsed) ? new Date(parsed) : new Date();
    
    const newDate = new Date(dayDate);
    newDate.setHours(existingDate.getHours(), existingDate.getMinutes(), 0, 0);

    const formatted = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(newDate);

    setForm((current) => ({
      ...current,
      date: formatted,
    }));
    
    setIsCalendarVisible(false);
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
      
      const today = new Date();
      if (next.getFullYear() > today.getFullYear() || 
         (next.getFullYear() === today.getFullYear() && next.getMonth() > today.getMonth())) {
        return current;
      }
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
          const isFutureMonth = isCurrentYear && index > today.getMonth();
          return (
            <Pressable
              key={m}
              onPress={() => !isFutureMonth && handleSelectMonth(index)}
              disabled={isFutureMonth}
              style={({ pressed }) => [
                styles.gridItem,
                isSelected && styles.gridItemSelected,
                isFutureMonth && styles.gridItemDisabled,
                pressed && !isFutureMonth && styles.pressed,
              ]}
            >
              <Text style={[
                styles.gridItemText,
                isSelected && styles.gridItemTextSelected,
                isFutureMonth && styles.disabledText
              ]}>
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
    const years = Array.from({ length: 21 }, (_, i) => currentYear - 20 + i);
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
                <Text style={[
                  styles.gridItemText,
                  isSelected && styles.gridItemTextSelected
                ]}>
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
    
    for (let i = 0; i < firstDay; i++) {
      dayElements.push(
        <View key={`empty-${i}`} style={styles.calendarDayEmpty} />
      );
    }
    
    const parsed = Date.parse(form.date);
    const selectedDate = Number.isFinite(parsed) ? new Date(parsed) : null;
    const isSameDay = (d1, d2) => 
      d1 && d2 && 
      d1.getDate() === d2.getDate() && 
      d1.getMonth() === d2.getMonth() && 
      d1.getFullYear() === d2.getFullYear();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let day = 1; day <= totalDays; day++) {
      const dayDate = new Date(year, month, day);
      const isSelected = selectedDate && isSameDay(dayDate, selectedDate);
      const isFutureDay = dayDate.getTime() > today.getTime();
      
      dayElements.push(
        <Pressable
          key={`day-${day}`}
          onPress={() => !isFutureDay && handleSelectDate(dayDate)}
          disabled={isFutureDay}
          style={({ pressed }) => [
            styles.calendarDayCell,
            isSelected && styles.calendarDayCellSelected,
            isFutureDay && styles.calendarDayDisabled,
            pressed && !isFutureDay && styles.pressed,
          ]}
        >
          <Text style={[
            styles.calendarDayText,
            isSelected && styles.calendarDayTextSelected,
            isFutureDay && styles.disabledText
          ]}>
            {day}
          </Text>
        </Pressable>
      );
    }
    
    return dayElements;
  };

  // New category creation form state
  const [newCatName, setNewCatName] = useState('');
  const [newCatBudget, setNewCatBudget] = useState('');
  const [newCatColor, setNewCatColor] = useState(colorPalette[0]);
  const [newCatFrequency, setNewCatFrequency] = useState('Monthly');
  const [createError, setCreateError] = useState('');

  const handleCreateCategory = () => {
    const title = newCatName.trim();
    const budgetVal = Number(newCatBudget);

    if (!title) {
      setCreateError('Enter a category name.');
      return;
    }
    if (title.length > 20) {
      setCreateError('Category name must be 20 characters or less.');
      return;
    }
    if (!newCatBudget.trim() || !Number.isFinite(budgetVal) || budgetVal < 0) {
      setCreateError('Enter a valid budget limit.');
      return;
    }
    if (!newCatColor) {
      setCreateError('Select a category color.');
      return;
    }

    if (onAddCategory) {
      const addedCategoryId = onAddCategory({ title, budget: budgetVal, color: newCatColor, frequency: newCatFrequency });
      if (addedCategoryId) {
        // Automatically select the newly created category
        setForm((current) => ({
          ...current,
          category: addedCategoryId,
        }));
        // Reset states
        setNewCatName('');
        setNewCatBudget('');
        setNewCatColor(colorPalette[0]);
        setNewCatFrequency('Monthly');
        setCreateError('');
        setIsCreateModalVisible(false);
      } else {
        setCreateError('Category name already exists.');
      }
    }
  };

  // Reset category selection when changing type
  useEffect(() => {
    if (transactionType === 'expense') {
      setForm((current) => {
        // If we already have a valid category selected, keep it!
        const isValidCategory = categories.some((c) => c.id === current.category);
        if (current.type === 'expense' && current.category && isValidCategory) {
          return current;
        }
        return {
          ...current,
          type: 'expense',
          category: categories.length > 0 ? categories[0].id : '',
        };
      });
    } else {
      setForm((current) => {
        // If this is a goal action, preserve the 'savings' category
        if (current.goalId || current.category === 'savings') {
          return {
            ...current,
            type: 'income',
          };
        }
        return {
          ...current,
          type: 'income',
          category: 'income',
        };
      });
    }
  }, [transactionType, categories]);

  useEffect(() => {
    if (expenseOnly) {
      setTransactionType('expense');
    }
  }, [expenseOnly]);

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

    const wasSaved = onSaveExpense({
      ...form,
      type: transactionType,
    });

    if (wasSaved) {
      setForm({
        title: '',
        amount: '',
        category: transactionType === 'expense' && categories.length > 0 ? categories[0].id : 'income',
        accountId: getInitialAccountId(),
        type: transactionType,
        date: getCurrentDateLabel(),
        photoUri: null,
      });
    }
  };

  const isSaveDisabled = transactionType === 'expense' && categories.length === 0;

  useImperativeHandle(ref, () => ({
    submit() {
      handleSubmit();
    }
  }));

  useEffect(() => {
    onStateChange && onStateChange({
      isSaveDisabled,
      transactionType,
    });
  }, [isSaveDisabled, transactionType, onStateChange]);

  return (
    <View style={styles.card}>
      {/* Toggle Type */}
      {!expenseOnly && (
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
      )}

      <Text style={styles.label}>
        {transactionType === 'expense' ? 'Expense Title' : 'Income Title'}
      </Text>
      <TextInput
        value={form.title}
        onChangeText={(value) => setForm((current) => ({ ...current, title: value }))}
        placeholder={transactionType === 'expense' ? 'e.g. Groceries' : 'e.g. Freelance Web Design'}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        autoFocus={autoFocus}
      />

      <Text style={styles.label}>Amount</Text>
      <View style={styles.amountInputWrapper}>
        <TextInput
          value={form.amount}
          onChangeText={(value) => setForm((current) => ({ ...current, amount: value }))}
          placeholder="0.00"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          style={[styles.input, styles.amountInput]}
        />
        <Pressable
          onPress={() => setIsCalculatorVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Open calculator"
          style={({ pressed }) => [
            styles.calculatorBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.calculatorIconText}>🧮</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Date</Text>
      <View style={styles.dateInputWrapper}>
        <TextInput
          value={form.date}
          onChangeText={(value) => setForm((current) => ({ ...current, date: value }))}
          placeholder="e.g. May 24, 9:30 AM"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.dateInput]}
        />
        <Pressable
          onPress={openCalendar}
          style={({ pressed }) => [
            styles.calendarBtn,
            pressed && styles.pressed,
          ]}
        >
          <Image
            source={require('../../assets/calendarlogo.png')}
            style={styles.calendarIcon}
            resizeMode="contain"
          />
        </Pressable>
      </View>

      <Text style={styles.label}>Receipt / Photo (Optional)</Text>
      {form.photoUri ? (
        <View style={styles.photoContainer}>
          <Pressable onPress={() => setIsImageViewerVisible(true)} style={({ pressed }) => [pressed && styles.pressed]}>
            <Image source={{ uri: form.photoUri }} style={styles.photoThumbnail} resizeMode="cover" />
          </Pressable>
          <View style={styles.photoActions}>
            <Pressable
              onPress={() => setIsPhotoOptionsVisible(true)}
              style={({ pressed }) => [styles.photoBtn, pressed && styles.pressed]}
            >
              <Text style={styles.photoBtnText}>Replace</Text>
            </Pressable>
            <Pressable
              onPress={() => setForm((current) => ({ ...current, photoUri: null }))}
              style={({ pressed }) => [styles.photoBtn, styles.photoRemoveBtn, pressed && styles.pressed]}
            >
              <Text style={[styles.photoBtnText, styles.photoRemoveText]}>Remove</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={() => setIsPhotoOptionsVisible(true)}
          style={({ pressed }) => [styles.addPhotoBtn, pressed && styles.pressed]}
        >
          <Text style={styles.addPhotoBtnText}>📷 Add Photo / Receipt</Text>
        </Pressable>
      )}

      <Text style={styles.label}>Asset / Account</Text>
      <View style={styles.categories}>
        {filteredAccounts.map((account) => {
          const isSelected = form.accountId === account.id;
          const accColor = account.color || colors.primary;

          return (
            <Pressable
              key={account.id}
              onPress={() => setForm((current) => ({ ...current, accountId: account.id }))}
              style={({ pressed }) => [
                styles.categoryChip,
                { borderColor: accColor },
                isSelected && { backgroundColor: accColor },
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.categoryDot,
                  { backgroundColor: isSelected ? '#FFFFFF' : accColor },
                ]}
              />
              <Text
                style={[
                  styles.categoryChipText,
                  isSelected ? { color: '#FFFFFF', fontWeight: '800' } : { color: colors.navy },
                ]}
              >
                {account.title}{account.id === 'goal_vault' ? ' 🔒' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Category</Text>
      {transactionType === 'expense' ? (
        categories.length === 0 ? (
          <View style={styles.emptyCategories}>
            <Text style={styles.emptyCategoriesText}>
              No categories found. Tap '+ New' to create one!
            </Text>
            {onAddCategory && (
              <View style={styles.categories}>
                <Pressable
                  onPress={() => setIsCreateModalVisible(true)}
                  style={({ pressed }) => [
                    styles.categoryChip,
                    styles.addCategoryChip,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.categoryChipText, styles.addCategoryChipText]}>
                    + Create Category
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.categories}>
            {categories.slice(0, 5).map((category) => {
              const isSelected = form.category === category.id;
              const catColor = category.color || colors.primary;

              return (
                <Pressable
                  key={category.id}
                  onPress={() => setForm((current) => ({ ...current, category: category.id }))}
                  style={({ pressed }) => [
                    styles.categoryChip,
                    { borderColor: catColor },
                    isSelected && { backgroundColor: catColor },
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.categoryDot,
                      { backgroundColor: isSelected ? '#FFFFFF' : catColor },
                    ]}
                  />
                  <Text
                    style={[
                      styles.categoryChipText,
                      isSelected ? { color: '#FFFFFF', fontWeight: '800' } : { color: colors.navy },
                    ]}
                  >
                    {category.title}
                  </Text>
                </Pressable>
              );
            })}

            {/* Render selected category chip if it is not in the first 5 */}
            {(() => {
              const firstFive = categories.slice(0, 5);
              const isSelectedInFirstFive = firstFive.some((cat) => cat.id === form.category);
              const selectedCategoryObj = categories.find((cat) => cat.id === form.category);

              if (form.category && !isSelectedInFirstFive && selectedCategoryObj) {
                const catColor = selectedCategoryObj.color || colors.primary;
                return (
                  <Pressable
                    key={selectedCategoryObj.id}
                    onPress={() => setForm((current) => ({ ...current, category: selectedCategoryObj.id }))}
                    style={({ pressed }) => [
                      styles.categoryChip,
                      { borderColor: catColor, backgroundColor: catColor },
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={[styles.categoryDot, { backgroundColor: '#FFFFFF' }]} />
                    <Text style={[styles.categoryChipText, { color: '#FFFFFF', fontWeight: '800' }]}>
                      {selectedCategoryObj.title}
                    </Text>
                  </Pressable>
                );
              }
              return null;
            })()}

            {/* More chip for accessing all other categories */}
            {categories.length > 5 && (
              <Pressable
                onPress={() => setIsMoreModalVisible(true)}
                style={({ pressed }) => [
                  styles.categoryChip,
                  styles.moreCategoriesChip,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.categoryChipText, styles.moreCategoriesChipText]}>
                  More... ▼
                </Text>
              </Pressable>
            )}

            {/* Plus sign chip to create a category inline */}
            {onAddCategory && (
              <Pressable
                onPress={() => setIsCreateModalVisible(true)}
                style={({ pressed }) => [
                  styles.categoryChip,
                  styles.addCategoryChip,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.categoryChipText, styles.addCategoryChipText]}>
                  + New
                </Text>
              </Pressable>
            )}
          </View>
        )
      ) : (
        <View style={styles.categories}>
          {incomeCategories.map((category) => {
            const isSelected = form.category === category.id;
            const incomeColors = {
              income: '#10B981',
              salary: '#3B82F6',
              bonus: '#F59E0B',
              freelance: '#8B5CF6',
              gift: '#EC4899',
              other: '#64748B',
            };
            const catColor = incomeColors[category.id] || colors.primary;

            return (
              <Pressable
                key={category.id}
                onPress={() => setForm((current) => ({ ...current, category: category.id }))}
                style={({ pressed }) => [
                  styles.categoryChip,
                  { borderColor: catColor },
                  isSelected && { backgroundColor: catColor },
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.categoryDot,
                    { backgroundColor: isSelected ? '#FFFFFF' : catColor },
                  ]}
                />
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected ? { color: '#FFFFFF', fontWeight: '800' } : { color: colors.navy },
                  ]}
                >
                  {category.title}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {!hideSubmitButton && (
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
      )}

      {/* More Categories Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isMoreModalVisible}
        onRequestClose={() => setIsMoreModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsMoreModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Select Category</Text>
            <Text style={styles.modalSubtitle}>
              Choose from all available budget categories.
            </Text>
            
            <ScrollView
              contentContainerStyle={styles.modalList}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {categories.map((category) => {
                const isSelected = form.category === category.id;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => {
                      setForm((current) => ({ ...current, category: category.id }));
                      setIsMoreModalVisible(false);
                    }}
                    style={({ pressed }) => [
                      styles.modalCategoryRow,
                      isSelected && styles.modalCategoryRowSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={[styles.modalColorDot, { backgroundColor: category.color || colors.primary }]} />
                    <View style={styles.modalCategoryInfo}>
                      <Text style={[styles.modalCategoryText, isSelected && styles.modalCategoryTextSelected]}>
                        {category.title}
                      </Text>
                      <Text style={styles.modalCategoryBudget}>
                        Budget: {formatMoney(category.budget ?? 0)}
                      </Text>
                    </View>
                    {isSelected && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Create Category Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isCreateModalVisible}
        onRequestClose={() => setIsCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsCreateModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Create Category</Text>
            <Text style={styles.modalSubtitle}>
              Create a new category and budget limit inline.
            </Text>
            
            <ScrollView
              contentContainerStyle={styles.modalFormScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalForm}>
                <Text style={styles.modalLabel}>Category Name</Text>
                <TextInput
                  value={newCatName}
                  onChangeText={(value) => {
                    setNewCatName(value);
                    if (createError) setCreateError('');
                  }}
                  placeholder="e.g. Subscriptions, Coffee, Rent"
                  placeholderTextColor={colors.textMuted}
                  style={styles.modalInput}
                  maxLength={20}
                />

                <Text style={styles.modalLabel}>Budget Limit</Text>
                <TextInput
                  value={newCatBudget}
                  onChangeText={(value) => {
                    setNewCatBudget(value);
                    if (createError) setCreateError('');
                  }}
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  style={styles.modalInput}
                />

                <Text style={styles.modalLabel}>Budget Period</Text>
                <Text style={styles.fieldHint}>How often should this budget reset?</Text>
                <View style={styles.frequencyRow}>
                  {['Monthly', 'Weekly', 'Bi-Weekly', 'Yearly'].map((freq) => {
                    const isSelected = newCatFrequency === freq;
                    return (
                      <Pressable
                        key={freq}
                        onPress={() => {
                          setNewCatFrequency(freq);
                          if (createError) setCreateError('');
                        }}
                        style={[styles.freqChip, isSelected && styles.freqChipActive]}
                      >
                        <Text style={[styles.freqChipText, isSelected && styles.freqChipTextActive]}>
                          {freq}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.modalLabel}>Select Color</Text>
                <View style={styles.colorGrid}>
                  {colorPalette.map((color) => {
                    const isSelected = newCatColor === color;
                    return (
                      <Pressable
                        key={color}
                        onPress={() => setNewCatColor(color)}
                        style={[
                          styles.colorCircle,
                          { backgroundColor: color },
                          isSelected && styles.colorCircleSelected,
                        ]}
                      />
                    );
                  })}
                  {newCatColor && !colorPalette.includes(newCatColor) ? (
                    <Pressable
                      key={newCatColor}
                      onPress={() => setNewCatColor(newCatColor)}
                      style={[
                        styles.colorCircle,
                        { backgroundColor: newCatColor },
                        styles.colorCircleSelected,
                      ]}
                    />
                  ) : null}
                  <Pressable
                    onPress={() => setIsExtendedColorModalVisible(true)}
                    style={({ pressed }) => [
                      styles.colorCircle,
                      styles.moreColorsCircle,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.moreColorsText}>+</Text>
                  </Pressable>
                </View>

                {createError ? (
                  <Text style={styles.errorText}>{createError}</Text>
                ) : null}

                <View style={styles.modalFooter}>
                  <Pressable
                    onPress={() => setIsCreateModalVisible(false)}
                    style={({ pressed }) => [
                      styles.modalCancelButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.modalCancelButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleCreateCategory}
                    style={({ pressed }) => [
                      styles.modalSaveButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.modalSaveButtonText}>Create</Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Extended Custom Color Picker Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isExtendedColorModalVisible}
        onRequestClose={() => setIsExtendedColorModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsExtendedColorModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Choose Custom Color</Text>
            <Text style={styles.modalSubtitle}>
              Select from a larger selection of curated financial category colors.
            </Text>

            <ScrollView
              contentContainerStyle={styles.extendedColorGridScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.extendedColorGrid}>
                {extendedColorPalette.map((color) => {
                  const isSelected = newCatColor === color;
                  return (
                    <Pressable
                      key={color}
                      onPress={() => {
                        setNewCatColor(color);
                        setIsExtendedColorModalVisible(false);
                      }}
                      style={[
                        styles.extendedColorCircle,
                        { backgroundColor: color },
                        isSelected && styles.colorCircleSelected,
                      ]}
                    />
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Calendar Date Picker Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isCalendarVisible}
        onRequestClose={() => setIsCalendarVisible(false)}
      >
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
                  {(() => {
                    const today = new Date();
                    const isNextDisabled = currentCalendarDate.getFullYear() > today.getFullYear() ||
                      (currentCalendarDate.getFullYear() === today.getFullYear() && currentCalendarDate.getMonth() >= today.getMonth());
                    return (
                      <Pressable 
                        onPress={handleNextMonth} 
                        disabled={isNextDisabled}
                        style={({ pressed }) => [
                          styles.navButton,
                          isNextDisabled && styles.disabledButton,
                          pressed && !isNextDisabled && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.navButtonText, isNextDisabled && styles.disabledText]}>▶</Text>
                      </Pressable>
                    );
                  })()}
                </View>

                <View style={styles.calendarDaysGrid}>
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                    <Text key={d} style={styles.calendarDayHeader}>{d}</Text>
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

            <Pressable
              onPress={() => setIsCalendarVisible(false)}
              style={styles.calendarCloseButton}
            >
              <Text style={styles.calendarCloseButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Photo Options Modern Bottom Sheet Modal */}
      <Modal
        visible={isPhotoOptionsVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsPhotoOptionsVisible(false)}
      >
        <View style={styles.photoOverlay}>
          <Pressable style={styles.photoBackdrop} onPress={() => setIsPhotoOptionsVisible(false)} />
          <View style={styles.photoBottomSheet}>
            {/* Top Center Drag Handle */}
            <View style={styles.photoHandle} />

            {/* Header Title & Subtitle */}
            <View style={styles.photoHeader}>
              <Text style={styles.photoTitle}>Attach receipt or photo</Text>
              <Text style={styles.photoSubtitle}>Add a photo of your receipt or any proof.</Text>
            </View>

            {/* Card 1: Scan Receipt */}
            <Pressable
              style={({ pressed }) => [styles.photoCard, pressed && styles.pressed]}
              onPress={() => {
                setCameraMode('scan');
                setIsPhotoOptionsVisible(false);
                setIsCameraModalVisible(true);
              }}
            >
              <View style={[styles.photoIconSquare, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#EFF6FF' }]}>
                <Text style={{ fontSize: 26 }}>🧾</Text>
              </View>
              <View style={styles.photoCardTextContainer}>
                <Text style={styles.photoCardTitle}>Scan Receipt</Text>
                <Text style={styles.photoCardSubtitle}>Auto-read details & attach receipt</Text>
              </View>
              <Text style={styles.photoCardChevron}>›</Text>
            </Pressable>

            {/* Card 2: Take Photo */}
            <Pressable
              style={({ pressed }) => [styles.photoCard, pressed && styles.pressed]}
              onPress={() => {
                setCameraMode('photo');
                setIsPhotoOptionsVisible(false);
                setIsCameraModalVisible(true);
              }}
            >
              <View style={styles.photoIconSquare}>
                <Image source={require('../../assets/camera.png')} style={styles.photoCardPngIcon} resizeMode="contain" />
              </View>
              <View style={styles.photoCardTextContainer}>
                <Text style={styles.photoCardTitle}>Take Photo</Text>
                <Text style={styles.photoCardSubtitle}>Use your camera to take a photo</Text>
              </View>
              <Text style={styles.photoCardChevron}>›</Text>
            </Pressable>

            {/* Card 3: Choose from Gallery */}
            <Pressable
              style={({ pressed }) => [styles.photoCard, pressed && styles.pressed]}
              onPress={() => {
                setIsPhotoOptionsVisible(false);
                handlePickFromGallery();
              }}
            >
              <View style={styles.photoIconSquare}>
                <Image source={require('../../assets/gallery.png')} style={styles.photoCardPngIcon} resizeMode="contain" />
              </View>
              <View style={styles.photoCardTextContainer}>
                <Text style={styles.photoCardTitle}>Choose from Gallery</Text>
                <Text style={styles.photoCardSubtitle}>Pick an image from your gallery</Text>
              </View>
              <Text style={styles.photoCardChevron}>›</Text>
            </Pressable>

            {/* Divider */}
            <View style={styles.photoDivider} />

            {/* Cancel Action */}
            <Pressable
              style={({ pressed }) => [styles.photoCancelBtn, pressed && styles.pressed]}
              onPress={() => setIsPhotoOptionsVisible(false)}
            >
              <Text style={styles.photoCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* In-App Camera Modal */}
      <CameraModal
        visible={isCameraModalVisible}
        mode={cameraMode}
        onClose={() => setIsCameraModalVisible(false)}
        onPhotoCaptured={(uri) => {
          setForm((current) => ({ ...current, photoUri: uri }));
        }}
        onScanCompleted={handleScanCompleted}
        categories={categories}
        accounts={filteredAccounts}
        defaultAccount={defaultAccount}
      />

      {/* Calculator Modal */}
      <CalculatorModal
        visible={isCalculatorVisible}
        onClose={() => setIsCalculatorVisible(false)}
        initialValue={form.amount}
        onUseResult={(result) => {
          setForm((current) => ({ ...current, amount: result }));
        }}
      />

      {/* Full-Screen Image Viewer Modal */}
      <ImageViewerModal
        visible={isImageViewerVisible}
        imageUri={form.photoUri}
        title={form.title || 'Transaction Photo'}
        onClose={() => setIsImageViewerVisible(false)}
      />
    </View>
  );
});

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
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
    backgroundColor: isDark ? colors.redSoft : '#FFE7EB',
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
  amountInputWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  amountInput: {
    paddingRight: 48,
  },
  calculatorBtn: {
    position: 'absolute',
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calculatorIconText: {
    fontSize: 18,
  },
  dateInputWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  dateInput: {
    paddingRight: 48,
  },
  calendarBtn: {
    position: 'absolute',
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarIcon: {
    width: 20,
    height: 20,
    tintColor: isDark ? colors.text : undefined,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: 6,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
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
  addCategoryChip: {
    backgroundColor: '#EAF5EF', // colors.surfaceMuted
    borderColor: '#10B981', // colors.primary
    borderStyle: 'dashed',
  },
  addCategoryChipText: {
    color: '#0F766E', // colors.primaryDark
  },
  moreCategoriesChip: {
    backgroundColor: colors.background,
    borderColor: colors.border,
  },
  moreCategoriesChipText: {
    color: colors.textMuted,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    maxHeight: '85%',
    paddingBottom: spacing.xl,
  },
  modalHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  modalTitle: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '900',
    paddingHorizontal: spacing.xl,
  },
  modalSubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  modalList: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  modalCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  modalCategoryRowSelected: {
    borderColor: '#BFEAD8',
    backgroundColor: colors.successSoft,
  },
  modalColorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: spacing.md,
  },
  modalCategoryInfo: {
    flex: 1,
  },
  modalCategoryText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  modalCategoryTextSelected: {
    color: colors.primaryDark,
  },
  modalCategoryBudget: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  checkmark: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: spacing.sm,
  },
  modalFormScroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  modalForm: {
    gap: spacing.md,
  },
  modalLabel: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '800',
    marginTop: spacing.xs,
  },
  modalInput: {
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
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  colorCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorCircleSelected: {
    borderColor: colors.navy,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  modalSaveButton: {
    flex: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
  },
  modalSaveButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  modalCancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelButtonText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '800',
  },
  errorText: {
    color: '#EC4899',
    fontSize: 13,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  moreColorsCircle: {
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreColorsText: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '800',
  },
  extendedColorGridScroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  extendedColorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'center',
  },
  extendedColorCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: 'transparent',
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
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
  },
  gridItemSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  gridItemText: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  gridItemTextSelected: {
    color: '#FFFFFF',
  },
  yearScroll: {
    maxHeight: 280,
  },
  gridItemDisabled: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    opacity: 0.35,
  },
  calendarDayDisabled: {
    opacity: 0.3,
  },
  disabledText: {
    color: colors.textMuted,
  },
  disabledButton: {
    opacity: 0.5,
  },
  frequencyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  freqChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  freqChipActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFEAD8',
  },
  freqChipText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  freqChipTextActive: {
    color: colors.primaryDark,
  },
  fieldHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: -2,
    marginBottom: spacing.xs,
  },
  photoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoThumbnail: {
    width: 52,
    height: 52,
    borderRadius: radii.sm,
    backgroundColor: colors.border,
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  photoBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoRemoveBtn: {
    backgroundColor: '#FFE7EB',
    borderColor: '#FCA5A5',
  },
  photoBtnText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  photoRemoveText: {
    color: colors.red,
  },
  addPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  addPhotoBtnText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  photoOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  photoBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  photoBottomSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.xl,
    gap: spacing.md,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 10,
  },
  photoHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  photoHeader: {
    marginBottom: spacing.xs,
  },
  photoTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.navy,
  },
  photoSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 3,
  },
  photoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  photoIconSquare: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCardPngIcon: {
    width: 48,
    height: 48,
  },
  photoCardTextContainer: {
    flex: 1,
  },
  photoCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navy,
  },
  photoCardSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 2,
  },
  photoCardChevron: {
    fontSize: 22,
    fontWeight: '400',
    color: colors.textMuted,
  },
  photoDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  photoCancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  photoCancelText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
});
};

export default AddExpenseForm;
