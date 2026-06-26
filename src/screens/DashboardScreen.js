import { useRef, useState } from 'react';
import {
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

import AppHeader from '../components/AppHeader';
import BalanceCard from '../components/BalanceCard';
import BudgetSummary from '../components/BudgetSummary';
import BudgetOverview from '../components/BudgetOverview';
import RecentTransactions from '../components/RecentTransactions';
import TipCard from '../components/TipCard';
import GoalModal from '../components/GoalModal';
import { colors, radii, shadows, spacing } from '../theme/theme';
import { formatMoney } from '../data/dashboardData';

function CustomSlider({ value, min, max, onChange }) {
  const [sliderWidth, setSliderWidth] = useState(0);

  const handleTouch = (evt) => {
    if (sliderWidth <= 0 || max <= min) return;
    const locationX = evt.nativeEvent.locationX;
    const percentage = Math.max(0, Math.min(1, locationX / sliderWidth));
    const newValue = min + percentage * (max - min);
    onChange(Math.round(newValue));
  };

  const percentage = max > min ? (value - min) / (max - min) : 0;
  const knobLeft = percentage * sliderWidth;

  return (
    <View style={sliderStyles.sliderContainer}>
      <View 
        style={sliderStyles.sliderTrackContainer} 
        onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
        onTouchStart={handleTouch}
        onTouchMove={handleTouch}
      >
        <View style={sliderStyles.sliderTrack} />
        <View style={[sliderStyles.sliderTrackFill, { width: `${percentage * 100}%` }]} />
        <View style={[sliderStyles.sliderKnob, { left: Math.max(0, Math.min(sliderWidth - 20, knobLeft - 10)) }]} />
      </View>
      <View style={sliderStyles.sliderLabels}>
        <Text style={sliderStyles.sliderLabelText}>{formatMoney(min)}</Text>
        <Text style={sliderStyles.sliderLabelText}>{formatMoney(max)}</Text>
      </View>
    </View>
  );
}

const sliderStyles = StyleSheet.create({
  sliderContainer: {
    alignSelf: 'stretch',
    marginVertical: spacing.xs,
  },
  sliderTrackContainer: {
    height: 30,
    justifyContent: 'center',
    alignSelf: 'stretch',
    position: 'relative',
  },
  sliderTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  sliderTrackFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    position: 'absolute',
    left: 0,
  },
  sliderKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primaryDark,
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...shadows.card,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sliderLabelText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
});

export default function DashboardScreen({
  budgetSummary,
  categorySummaries,
  recentTransactions,
  goals = [],
  incomeSchedule = {},
  onSaveGoal,
  onUpdateGoal,
  onDeleteGoal,
  onOpenProfile,
  onOpenSettings,
  onViewAllTransactions,
  onDeleteTransaction,
}) {
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);

  const [quickSaveGoal, setQuickSaveGoal] = useState(null);
  const [quickSaveAmount, setQuickSaveAmount] = useState('0');
  const [quickSaveError, setQuickSaveError] = useState('');

  const overviewRef = useRef(null);

  const handlePressGoalProgress = (goal) => {
    const activeGoals = (goals || []).filter((g) => !g.completed);
    if (activeGoals.length > 1) {
      overviewRef.current?.scrollToPage(2);
    } else {
      setSelectedGoal(goal || null);
      setGoalModalVisible(true);
    }
  };

  const handlePressGoalTimelineCard = (goal) => {
    setSelectedGoal(goal);
    setGoalModalVisible(true);
  };

  const handleQuickAddIncrement = (increment) => {
    if (!quickSaveGoal) return;
    const current = Number(quickSaveAmount) || 0;
    const remaining = Math.max(0, quickSaveGoal.targetAmount - quickSaveGoal.savedAmount);
    const nextVal = Math.min(remaining, current + increment);
    setQuickSaveAmount(String(nextVal));
    setQuickSaveError('');
  };

  const handleApplyQuickSave = () => {
    if (!quickSaveGoal) return;
    const addVal = Number(quickSaveAmount);
    if (isNaN(addVal) || addVal <= 0) {
      setQuickSaveError('Please enter a valid amount greater than $0');
      return;
    }
    const currentSaved = Number(quickSaveGoal.savedAmount || 0);
    const target = Number(quickSaveGoal.targetAmount || 0);
    const nextSaved = currentSaved + addVal;
    if (nextSaved > target) {
      setQuickSaveError(`Saved amount cannot exceed target of ${formatMoney(target)}`);
      return;
    }

    const success = onUpdateGoal(quickSaveGoal.id, {
      ...quickSaveGoal,
      savedAmount: nextSaved,
      completed: nextSaved >= target,
    });

    if (success) {
      setQuickSaveGoal(null);
      setQuickSaveAmount('0');
      setQuickSaveError('');
    } else {
      setQuickSaveError('Failed to update goal');
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="FinTrack"
        subtitle="Simple budgeting, offline"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BalanceCard summary={budgetSummary} />
        <BudgetSummary
          summary={budgetSummary}
          goals={goals}
          onPressGoal={handlePressGoalProgress}
        />
        <BudgetOverview
          ref={overviewRef}
          budgetSummary={budgetSummary}
          categorySummaries={categorySummaries}
          transactions={recentTransactions}
          goals={goals}
          incomeSchedule={incomeSchedule}
          onPressGoalCard={handlePressGoalTimelineCard}
          onPressQuickSave={setQuickSaveGoal}
        />
        <TipCard />
        <RecentTransactions
          recentTransactions={recentTransactions}
          onViewAll={onViewAllTransactions}
          onDeleteTransaction={onDeleteTransaction}
        />
      </ScrollView>

      <GoalModal
        visible={goalModalVisible}
        onClose={() => setGoalModalVisible(false)}
        goal={selectedGoal}
        onSaveGoal={onSaveGoal}
        onUpdateGoal={onUpdateGoal}
        onDeleteGoal={onDeleteGoal}
      />

      <Modal
        transparent
        visible={quickSaveGoal !== null}
        onRequestClose={() => {
          setQuickSaveGoal(null);
          setQuickSaveAmount('0');
          setQuickSaveError('');
        }}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={() => {
              setQuickSaveGoal(null);
              setQuickSaveAmount('0');
              setQuickSaveError('');
            }} 
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboardAvoiding}
          >
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Quick Add Savings</Text>
              {quickSaveGoal && (
                <>
                  <Text style={styles.modalSubtitle}>
                    Deposit directly to: <Text style={styles.modalGoalName}>{quickSaveGoal.name}</Text>
                  </Text>
                  <Text style={styles.modalProgressText}>
                    Current Progress: {formatMoney(quickSaveGoal.savedAmount)} / {formatMoney(quickSaveGoal.targetAmount)}
                  </Text>
                </>
              )}
              {!!quickSaveError && (
                <View style={styles.modalErrorBanner}>
                  <Text style={styles.modalErrorText}>{quickSaveError}</Text>
                </View>
              )}
              <TextInput
                value={quickSaveAmount}
                onChangeText={(val) => {
                  setQuickSaveAmount(val);
                  setQuickSaveError('');
                }}
                placeholder="+$0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={styles.modalInput}
              />
              
              {quickSaveGoal && (
                <CustomSlider
                  value={Number(quickSaveAmount) || 0}
                  min={0}
                  max={Math.max(0, quickSaveGoal.targetAmount - quickSaveGoal.savedAmount)}
                  onChange={(val) => {
                    setQuickSaveAmount(String(val));
                    setQuickSaveError('');
                  }}
                />
              )}

              <View style={styles.quickAmountRow}>
                {[1, 5, 10].map((amt) => (
                  <TouchableOpacity
                    key={amt}
                    onPress={() => handleQuickAddIncrement(amt)}
                    style={styles.quickAmountBtn}
                  >
                    <Text style={styles.quickAmountText}>+${amt}</Text>
                  </TouchableOpacity>
                ))}
                {quickSaveGoal && (
                  <TouchableOpacity
                    onPress={() => {
                      const needed = Math.max(0, quickSaveGoal.targetAmount - quickSaveGoal.savedAmount);
                      setQuickSaveAmount(String(needed));
                      setQuickSaveError('');
                    }}
                    style={styles.quickAmountBtn}
                  >
                    <Text style={styles.quickAmountText}>Fill</Text>
                  </TouchableOpacity>
                )}
              </View>
              
              <View style={styles.modalActions}>
                <TouchableOpacity
                  onPress={() => {
                    setQuickSaveGoal(null);
                    setQuickSaveAmount('0');
                    setQuickSaveError('');
                  }}
                  style={[styles.modalBtn, styles.modalCancelBtn]}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleApplyQuickSave}
                  style={[styles.modalBtn, styles.modalSaveBtn]}
                >
                  <Text style={styles.modalSaveBtnText}>Add Savings</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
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
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalKeyboardAvoiding: {
    width: '100%',
    alignItems: 'center',
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    gap: spacing.md,
  },
  modalTitle: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  modalSubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: -spacing.xs,
  },
  modalGoalName: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  modalProgressText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: colors.background,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
  },
  modalErrorBanner: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.sm,
  },
  modalErrorText: {
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalInput: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    marginVertical: spacing.xs,
  },
  quickAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quickAmountBtn: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.primary,
    borderWidth: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAmountText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '800',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtn: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelBtnText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  modalSaveBtn: {
    backgroundColor: colors.primary,
  },
  modalSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
