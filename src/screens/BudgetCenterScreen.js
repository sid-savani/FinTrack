import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import { formatMoney } from '../data/dashboardData';
import { colors, radii, shadows, spacing } from '../theme/theme';

const formatIncomeInputValue = (amount) => {
  if (!Number.isFinite(amount)) {
    return '';
  }
  return amount.toFixed(2);
};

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

const truncateCategoryTitle = (title) => {
  if (title && title.length > 9) {
    return title.substring(0, 9) + '...';
  }
  return title;
};

export default function BudgetCenterScreen({
  monthlyIncome,
  incomeSchedule = { frequency: 'Monthly', incomeDay: 1 },
  categories = [],
  onUpdateIncomeAndSchedule,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onOpenProfile,
  onOpenSettings,
}) {
  // Income Modal State
  const [isIncomeModalVisible, setIsIncomeModalVisible] = useState(false);
  const [incomeInput, setIncomeInput] = useState(formatIncomeInputValue(monthlyIncome));
  const [frequency, setFrequency] = useState(incomeSchedule.frequency || 'Monthly');
  const [incomeDayInput, setIncomeDayInput] = useState(String(incomeSchedule.incomeDay || 1));
  const [dayOfWeekInput, setDayOfWeekInput] = useState(incomeSchedule.dayOfWeek || 'Monday');
  const [nextPaydayInput, setNextPaydayInput] = useState(incomeSchedule.nextPayday || '');
  const [incomeErrorMessage, setIncomeErrorMessage] = useState('');

  // Category Modal State
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryNameInput, setCategoryNameInput] = useState('');
  const [categoryBudgetInput, setCategoryBudgetInput] = useState('');
  const [categoryColorInput, setCategoryColorInput] = useState(colorPalette[0]);
  const [categoryFrequencyInput, setCategoryFrequencyInput] = useState('Monthly');
  const [categoryErrorMessage, setCategoryErrorMessage] = useState('');

  // Extended Color Picker State
  const [isExtendedColorModalVisible, setIsExtendedColorModalVisible] = useState(false);

  // Selection Mode State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState(new Set());

  const handleCategoryLongPress = (item) => {
    setIsSelectionMode(true);
    setSelectedCategoryIds(new Set([item.id]));
  };

  const handleCategoryPress = (item) => {
    if (isSelectionMode) {
      setSelectedCategoryIds((prev) => {
        const next = new Set(prev);
        if (next.has(item.id)) {
          next.delete(item.id);
        } else {
          next.add(item.id);
        }
        return next;
      });
    } else {
      openEditCategory(item);
    }
  };

  const handleCancelSelection = () => {
    setIsSelectionMode(false);
    setSelectedCategoryIds(new Set());
  };

  const handleBulkDelete = () => {
    if (selectedCategoryIds.size === 0) {
      return;
    }

    Alert.alert(
      'Delete Selected?',
      `Are you sure you want to delete the ${selectedCategoryIds.size} selected categories? Existing transactions will remain intact.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: () => {
            const idsToDelete = Array.from(selectedCategoryIds);
            const wasDeleted = onDeleteCategory(idsToDelete);
            if (wasDeleted) {
              handleCancelSelection();
            }
          },
        },
      ]
    );
  };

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

  const openAddCategory = () => {
    setEditingCategoryId(null);
    setCategoryNameInput('');
    setCategoryBudgetInput('');
    setCategoryColorInput(colorPalette[0]);
    setCategoryFrequencyInput('Monthly');
    setCategoryErrorMessage('');
    setIsCategoryModalVisible(true);
  };

  const openEditCategory = (category) => {
    setEditingCategoryId(category.id);
    setCategoryNameInput(category.title);
    setCategoryBudgetInput((category.budget ?? 0).toFixed(2));
    setCategoryColorInput(category.color ?? colorPalette[0]);
    setCategoryFrequencyInput(category.frequency || 'Monthly');
    setCategoryErrorMessage('');
    setIsCategoryModalVisible(true);
  };

  const handleSaveCategory = () => {
    const title = categoryNameInput.trim();
    const budgetVal = categoryBudgetInput.trim();

    if (!title) {
      setCategoryErrorMessage('Category name is required.');
      return;
    }

    if (title.length > 20) {
      setCategoryErrorMessage('Category name must be 20 characters or fewer.');
      return;
    }

    const isDuplicate = categories.some(
      (cat) => cat.title.trim().toLowerCase() === title.toLowerCase() && cat.id !== editingCategoryId
    );

    if (isDuplicate) {
      setCategoryErrorMessage('Category already exists.');
      return;
    }

    if (!budgetVal) {
      setCategoryErrorMessage('Enter a budget limit.');
      return;
    }

    const budget = Number(budgetVal);
    if (!Number.isFinite(budget) || budget < 0) {
      setCategoryErrorMessage('Enter a valid budget limit.');
      return;
    }

    if (!categoryColorInput) {
      setCategoryErrorMessage('Select a category color.');
      return;
    }

    let wasSaved = false;
    if (editingCategoryId) {
      wasSaved = onUpdateCategory(editingCategoryId, { title, budget, color: categoryColorInput, frequency: categoryFrequencyInput });
    } else {
      wasSaved = onAddCategory({ title, budget, color: categoryColorInput, frequency: categoryFrequencyInput });
    }

    if (wasSaved) {
      setIsCategoryModalVisible(false);
      setCategoryErrorMessage('');
    } else {
      setCategoryErrorMessage('Unable to save category. Please try again.');
    }
  };

  const handleDeleteCategoryPress = () => {
    if (!editingCategoryId) {
      return;
    }

    Alert.alert(
      'Delete Category?',
      'All budget limits for this category will be removed. Existing transactions will remain intact.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const wasDeleted = onDeleteCategory(editingCategoryId);
            if (wasDeleted) {
              setIsCategoryModalVisible(false);
              setCategoryErrorMessage('');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Budget Center"
        subtitle="Manage income & limits"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Income & Schedule Card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Income Management</Text>
          <Text style={styles.title}>Income & Schedule</Text>
          <Text style={styles.body}>Set starting base income and configure payday schedule to compute safe daily spend.</Text>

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

        {/* Categories Card */}
        <View style={[styles.card, styles.budgetsCard]}>
          {isSelectionMode ? (
            <View style={styles.selectionHeaderContainer}>
              <Text style={styles.selectionTitle}>{selectedCategoryIds.size} Selected</Text>
              <View style={styles.selectionActions}>
                <Pressable
                  onPress={handleCancelSelection}
                  style={({ pressed }) => [styles.selectionCancelButton, pressed && styles.pressed]}
                >
                  <Text style={styles.selectionCancelText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleBulkDelete}
                  disabled={selectedCategoryIds.size === 0}
                  style={({ pressed }) => [
                    styles.selectionDeleteButton,
                    selectedCategoryIds.size === 0 && styles.disabledButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.selectionDeleteText}>Delete ({selectedCategoryIds.size})</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              <Text style={styles.sectionLabel}>Category Budgets</Text>
              <Text style={styles.title}>Budget Limits</Text>
              <Text style={styles.body}>Define the spending limit and refresh period for each individual category. Tap a category to edit it.</Text>
            </>
          )}

          <View style={styles.budgetsList}>
            {categories.length === 0 ? (
              <Text style={styles.emptyCategoriesTextList}>No categories configured. Tap below to create your first category!</Text>
            ) : (
              categories.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => handleCategoryPress(item)}
                  onLongPress={() => handleCategoryLongPress(item)}
                  style={({ pressed }) => [styles.budgetItemRow, pressed && styles.pressed]}
                >
                  <View style={styles.budgetItemLeft}>
                    {isSelectionMode && (
                      <View style={[styles.checkboxContainer, selectedCategoryIds.has(item.id) && styles.checkboxSelected]}>
                        {selectedCategoryIds.has(item.id) && <View style={styles.checkboxInner} />}
                      </View>
                    )}
                    <View style={[styles.bulletPoint, { backgroundColor: item.color }]} />
                    <Text numberOfLines={1} style={styles.budgetItemLabel}>{truncateCategoryTitle(item.title)}</Text>
                  </View>
                  <View style={[styles.budgetItemRight, isSelectionMode && styles.budgetItemRightSelection]}>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.budgetItemValue, isSelectionMode && styles.budgetItemValueSelection]}>{formatMoney(item.budget ?? 0)}</Text>
                    {!isSelectionMode && (
                      <Text style={styles.budgetItemFrequency}>
                        {(item.frequency || 'Monthly') === 'Monthly' ? 'Resets monthly'
                          : (item.frequency) === 'Weekly' ? 'Resets weekly'
                          : (item.frequency) === 'Bi-Weekly' ? 'Resets bi-weekly'
                          : 'Resets yearly'}
                      </Text>
                    )}
                  </View>
                </Pressable>
              ))
            )}
          </View>

          {!isSelectionMode && (
            <Pressable onPress={openAddCategory} style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
              <Text style={styles.editButtonText}>+ Add Category</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Income & Schedule Editor Modal */}
      <Modal animationType="fade" transparent visible={isIncomeModalVisible} onRequestClose={closeIncomeEditor}>
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={closeIncomeEditor} />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.modalTitle}>Edit Income & Schedule</Text>
            <Text style={styles.modalSubtitle}>Configure amount and paycheck recurrence frequency.</Text>

            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={styles.formScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.form}>
                <Text style={styles.label}>Base Starting Income</Text>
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
                  style={styles.input}
                />

                <Text style={styles.label}>Payday Frequency</Text>
                <View style={styles.frequencyRow}>
                  {['Monthly', 'Bi-Weekly', 'Weekly', 'Daily', 'Custom'].map((freq) => {
                    const isSelected = frequency === freq;
                    return (
                      <Pressable
                        key={freq}
                        onPress={() => {
                          setFrequency(freq);
                          setIncomeErrorMessage('');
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

                {frequency === 'Monthly' && (
                  <>
                    <Text style={styles.label}>Income Day of Month (1-31)</Text>
                    <TextInput
                      value={incomeDayInput}
                      onChangeText={(value) => {
                        setIncomeDayInput(value);
                        setIncomeErrorMessage('');
                      }}
                      placeholder="e.g. 1"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                  </>
                )}

                {frequency === 'Weekly' && (
                  <>
                    <Text style={styles.label}>Select Weekday</Text>
                    <View style={styles.daysRow}>
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                        const isSelected = dayOfWeekInput === day;
                        return (
                          <Pressable
                            key={day}
                            onPress={() => setDayOfWeekInput(day)}
                            style={[styles.dayChip, isSelected && styles.dayChipActive]}
                          >
                            <Text style={[styles.dayChipText, isSelected && styles.dayChipTextActive]}>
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
                    <Text style={styles.label}>Next Payday (YYYY-MM-DD)</Text>
                    <TextInput
                      value={nextPaydayInput}
                      onChangeText={(value) => {
                        setNextPaydayInput(value);
                        setIncomeErrorMessage('');
                      }}
                      placeholder="e.g. 2026-06-30"
                      placeholderTextColor={colors.textMuted}
                      style={styles.input}
                    />
                  </>
                )}

                {frequency === 'Daily' && (
                  <Text style={styles.noteText}>Safe spend resets daily. No payday settings needed.</Text>
                )}

                {incomeErrorMessage ? <Text style={styles.errorText}>{incomeErrorMessage}</Text> : null}
              </View>
            </ScrollView>

            <View style={styles.footer}>
              <Pressable onPress={closeIncomeEditor} style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSaveIncome} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
                <Text style={styles.saveButtonText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Category Creator / Editor Modal */}
      <Modal animationType="fade" transparent visible={isCategoryModalVisible} onRequestClose={() => setIsCategoryModalVisible(false)}>
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={() => setIsCategoryModalVisible(false)} />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.modalTitle}>
              {editingCategoryId ? 'Edit Category' : 'Create Category'}
            </Text>
            <Text style={styles.modalSubtitle}>
              Configure the label, color, and budget limits for this category.
            </Text>

            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={styles.formScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.form}>
                <Text style={styles.label}>Category Name</Text>
                <TextInput
                  value={categoryNameInput}
                  onChangeText={(value) => {
                    setCategoryNameInput(value);
                    if (categoryErrorMessage) {
                      setCategoryErrorMessage('');
                    }
                  }}
                  placeholder="e.g. Rent, Bills, Coffee"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Budget Limit</Text>
                <TextInput
                  value={categoryBudgetInput}
                  onChangeText={(value) => {
                    setCategoryBudgetInput(value);
                    if (categoryErrorMessage) {
                      setCategoryErrorMessage('');
                    }
                  }}
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />

                <Text style={styles.label}>Budget Period</Text>
                <Text style={styles.fieldHint}>How often should this budget reset?</Text>
                <View style={styles.frequencyRow}>
                  {['Monthly', 'Weekly', 'Bi-Weekly', 'Yearly'].map((freq) => {
                    const isSelected = categoryFrequencyInput === freq;
                    return (
                      <Pressable
                        key={freq}
                        onPress={() => {
                          setCategoryFrequencyInput(freq);
                          setCategoryErrorMessage('');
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

                <Text style={styles.label}>Select Color</Text>
                <View style={styles.colorGrid}>
                  {colorPalette.map((color) => {
                    const isSelected = categoryColorInput === color;
                    return (
                      <Pressable
                        key={color}
                        onPress={() => setCategoryColorInput(color)}
                        style={[
                          styles.colorCircle,
                          { backgroundColor: color },
                          isSelected && styles.colorCircleSelected,
                        ]}
                      />
                    );
                  })}
                  {categoryColorInput && !colorPalette.includes(categoryColorInput) ? (
                    <Pressable
                      key={categoryColorInput}
                      onPress={() => setCategoryColorInput(categoryColorInput)}
                      style={[
                        styles.colorCircle,
                        { backgroundColor: categoryColorInput },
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

                {categoryErrorMessage ? <Text style={styles.errorText}>{categoryErrorMessage}</Text> : null}
              </View>
            </ScrollView>

            <View style={styles.footer}>
              {editingCategoryId ? (
                <Pressable onPress={handleDeleteCategoryPress} style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </Pressable>
              ) : (
                <Pressable onPress={() => setIsCategoryModalVisible(false)} style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
              )}
              <Pressable onPress={handleSaveCategory} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
                <Text style={styles.saveButtonText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Extended Custom Color Picker Modal */}
      <Modal
        animationType="fade"
        transparent
        visible={isExtendedColorModalVisible}
        onRequestClose={() => setIsExtendedColorModalVisible(false)}
      >
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={() => setIsExtendedColorModalVisible(false)} />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.modalTitle}>Choose Custom Color</Text>
            <Text style={styles.modalSubtitle}>
              Select from a larger selection of curated financial category colors.
            </Text>

            <ScrollView contentContainerStyle={styles.extendedColorGridScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.extendedColorGrid}>
                {extendedColorPalette.map((color) => {
                  const isSelected = categoryColorInput === color;
                  return (
                    <Pressable
                      key={color}
                      onPress={() => {
                        setCategoryColorInput(color);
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

            <View style={styles.footer}>
              <Pressable
                onPress={() => setIsExtendedColorModalVisible(false)}
                style={({ pressed }) => [styles.cancelButton, { flex: 1 }, pressed && styles.pressed]}
              >
                <Text style={styles.cancelButtonText}>Close</Text>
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
  },
  content: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  card: {
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  budgetsCard: {
    marginTop: spacing.sm,
  },
  sectionLabel: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    marginTop: spacing.xs,
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
  },
  body: {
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
  budgetsList: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  budgetItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  budgetItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  bulletPoint: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  budgetItemLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  budgetItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    maxWidth: 150,
  },
  budgetItemValue: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '900',
    flex: 1,
  },
  budgetItemFrequency: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  fieldHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: -2,
    marginBottom: spacing.xs,
  },
  emptyCategoriesTextList: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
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
    maxHeight: '85%',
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
  modalTitle: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
    paddingHorizontal: spacing.xl,
  },
  modalSubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  formScroll: {
    flexShrink: 1,
    width: '100%',
  },
  formScrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  form: {
    gap: spacing.md,
  },
  label: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '800',
    marginTop: spacing.xs,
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
  frequencyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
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
  daysRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  dayChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 44,
    alignItems: 'center',
  },
  dayChipActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFEAD8',
  },
  dayChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  dayChipTextActive: {
    color: colors.primaryDark,
  },
  noteText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    fontStyle: 'italic',
    paddingVertical: spacing.xs,
  },
  errorText: {
    color: '#EC4899',
    fontSize: 13,
    fontWeight: '700',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  colorCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorCircleSelected: {
    borderColor: colors.navy,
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
    fontSize: 20,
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
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2.5,
    borderColor: 'transparent',
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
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
  cancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelButtonText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '800',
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
  checkboxContainer: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  selectionHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  selectionTitle: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
  },
  selectionActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  selectionCancelButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectionCancelText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '800',
  },
  selectionDeleteButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: '#FFE7EB',
    borderWidth: 1,
    borderColor: '#FDBCC5',
  },
  selectionDeleteText: {
    color: '#D62F4C',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.5,
  },
  budgetItemRightSelection: {
    justifyContent: 'flex-end',
  },
  budgetItemValueSelection: {
    textAlign: 'right',
  },
});
