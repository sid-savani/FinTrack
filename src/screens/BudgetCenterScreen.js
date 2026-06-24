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
  '#10B981', '#059669', '#047857', // Greens
  '#3B82F6', '#2563EB', '#1D4ED8', // Blues
  '#EF7185', '#E11D48', '#B91C1C', // Reds
  '#FBBF24', '#D97706', '#B45309', // Ambers/Browns
  '#8B5CF6', '#7C3AED', '#6D28D9', // Purples
  '#6366F1', '#4F46E5', '#4338CA', // Indigos
  '#14B8A6', '#0D9488', '#0F766E', // Teals
  '#F97316', '#EA580C', '#C2410C', // Oranges
  '#EC4899', '#DB2777', '#BE185D', // Pinks
  '#64748B', '#475569', '#334155', // Slate/Grays
];

export default function BudgetCenterScreen({
  monthlyIncome,
  categories = [],
  onUpdateMonthlyIncome,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onOpenProfile,
  onOpenSettings,
}) {
  // Income Modal State
  const [isIncomeModalVisible, setIsIncomeModalVisible] = useState(false);
  const [incomeInput, setIncomeInput] = useState(formatIncomeInputValue(monthlyIncome));
  const [incomeErrorMessage, setIncomeErrorMessage] = useState('');

  // Category Modal State
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryNameInput, setCategoryNameInput] = useState('');
  const [categoryBudgetInput, setCategoryBudgetInput] = useState('');
  const [categoryColorInput, setCategoryColorInput] = useState(colorPalette[0]);
  const [categoryErrorMessage, setCategoryErrorMessage] = useState('');

  // Extended Color Picker State
  const [isExtendedColorModalVisible, setIsExtendedColorModalVisible] = useState(false);

  useEffect(() => {
    if (!isIncomeModalVisible) {
      setIncomeInput(formatIncomeInputValue(monthlyIncome));
      setIncomeErrorMessage('');
    }
  }, [isIncomeModalVisible, monthlyIncome]);

  const openIncomeEditor = () => {
    setIncomeInput(formatIncomeInputValue(monthlyIncome));
    setIncomeErrorMessage('');
    setIsIncomeModalVisible(true);
  };

  const closeIncomeEditor = () => {
    setIsIncomeModalVisible(false);
    setIncomeErrorMessage('');
  };

  const handleSaveIncome = () => {
    const trimmedValue = incomeInput.trim();

    if (!trimmedValue) {
      setIncomeErrorMessage('Enter a monthly income.');
      return;
    }

    const parsedValue = Number(trimmedValue);

    if (!Number.isFinite(parsedValue)) {
      setIncomeErrorMessage('Enter a valid number.');
      return;
    }

    if (parsedValue < 0) {
      setIncomeErrorMessage('Income cannot be negative.');
      return;
    }

    const wasSaved = onUpdateMonthlyIncome(parsedValue);

    if (wasSaved) {
      closeIncomeEditor();
      return;
    }

    setIncomeErrorMessage('Unable to save income. Check the value and try again.');
  };

  const openAddCategory = () => {
    setEditingCategoryId(null);
    setCategoryNameInput('');
    setCategoryBudgetInput('');
    setCategoryColorInput(colorPalette[0]);
    setCategoryErrorMessage('');
    setIsCategoryModalVisible(true);
  };

  const openEditCategory = (category) => {
    setEditingCategoryId(category.id);
    setCategoryNameInput(category.title);
    setCategoryBudgetInput((category.budget ?? 0).toFixed(2));
    setCategoryColorInput(category.color ?? colorPalette[0]);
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
      wasSaved = onUpdateCategory(editingCategoryId, { title, budget, color: categoryColorInput });
    } else {
      wasSaved = onAddCategory({ title, budget, color: categoryColorInput });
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
        {/* Income Card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Income Management</Text>
          <Text style={styles.title}>Monthly income</Text>
          <Text style={styles.body}>Update the amount used across the dashboard, transactions, and remaining balance.</Text>

          <View style={styles.amountPanel}>
            <Text style={styles.amountLabel}>Current monthly income</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.amountValue}>{formatMoney(monthlyIncome)}</Text>
          </View>

          <Pressable onPress={openIncomeEditor} style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Text style={styles.editButtonText}>Edit Income</Text>
          </Pressable>
        </View>

        {/* Categories Card */}
        <View style={[styles.card, styles.budgetsCard]}>
          <Text style={styles.sectionLabel}>Category Budgets</Text>
          <Text style={styles.title}>Budget Limits</Text>
          <Text style={styles.body}>Define the monthly spending limit for each individual category. Tap a category to edit it.</Text>

          <View style={styles.budgetsList}>
            {categories.length === 0 ? (
              <Text style={styles.emptyCategoriesTextList}>No categories configured. Tap below to create your first category!</Text>
            ) : (
              categories.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => openEditCategory(item)}
                  style={({ pressed }) => [styles.budgetItemRow, pressed && styles.pressed]}
                >
                  <View style={styles.budgetItemLeft}>
                    <View style={[styles.bulletPoint, { backgroundColor: item.color }]} />
                    <Text numberOfLines={1} style={styles.budgetItemLabel}>{item.title}</Text>
                  </View>
                  <View style={styles.budgetItemRight}>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={styles.budgetItemValue}>{formatMoney(item.budget ?? 0)}</Text>
                    <Text style={styles.editIndicatorText}>Edit</Text>
                  </View>
                </Pressable>
              ))
            )}
          </View>

          <Pressable onPress={openAddCategory} style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Text style={styles.editButtonText}>+ Add Category</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Income Editor Modal */}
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
                <Text numberOfLines={1} adjustsFontSizeToFit style={styles.previewAmount}>{formatMoney(monthlyIncome)}</Text>
              </View>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Monthly Income</Text>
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

              {incomeErrorMessage ? <Text style={styles.errorText}>{incomeErrorMessage}</Text> : null}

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

            <ScrollView contentContainerStyle={styles.formScroll} showsVerticalScrollIndicator={false}>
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
            </ScrollView>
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
    maxHeight: '90%',
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.border,
    marginBottom: spacing.xs,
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
    flexShrink: 1,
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
    flexShrink: 1,
  },
  form: {
    gap: spacing.sm,
  },
  formScroll: {
    paddingBottom: spacing.sm,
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
    marginTop: spacing.xs,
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
  budgetsList: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  budgetItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  budgetItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexShrink: 1,
    marginRight: spacing.sm,
  },
  bulletPoint: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  budgetItemLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  budgetItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  budgetItemValue: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '800',
    flexShrink: 1,
  },
  editIndicatorText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  emptyCategoriesTextList: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: spacing.md,
    lineHeight: 20,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  colorCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  colorCircleSelected: {
    borderWidth: 3.5,
    borderColor: colors.navy,
  },
  moreColorsCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.textMuted,
    backgroundColor: 'transparent',
  },
  moreColorsText: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '900',
  },
  extendedColorGridScroll: {
    paddingVertical: spacing.sm,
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
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
});
