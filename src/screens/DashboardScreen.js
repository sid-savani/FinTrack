import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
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

import AppHeader from '../components/AppHeader';
import BalanceCard from '../components/BalanceCard';
import BudgetSummary from '../components/BudgetSummary';
import BudgetOverview from '../components/BudgetOverview';
import RecentTransactions from '../components/RecentTransactions';
import GoalModal from '../components/GoalModal';
import FinScoreCard from '../components/FinScoreCard';
import FinScoreDetailsModal from '../components/FinScoreDetailsModal';
import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { formatMoney, getCurrencySymbol, calculateGoalSavingsRequired } from '../data/dashboardData';


function CustomSlider({ value, min, max, onChange }) {
  const { colors } = useTheme();
  const sliderStyles = useMemo(() => getSliderStyles(colors), [colors]);
  const [sliderWidth, setSliderWidth] = useState(0);

  const handleTouch = (evt) => {
    if (sliderWidth <= 0 || max <= min) return;
    const locationX = evt.nativeEvent.locationX;
    const percentage = Math.max(0, Math.min(1, locationX / sliderWidth));
    const newValue = min + percentage * (max - min);
    onChange(Math.round(newValue));
  };

  const clampedValue = Math.max(min, Math.min(max, value));
  const percentage = max > min ? (clampedValue - min) / (max - min) : 0;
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

const getSliderStyles = (colors) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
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
};

const getQuickAddIncrements = (goal, incomeSchedule, transactions) => {
  if (!goal) return [1, 5, 10];
  
  const target = Number(goal.targetAmount || 0);
  const saved = Number(goal.savedAmount || 0);
  const remaining = Math.max(0, target - saved);
  if (remaining <= 0) return [];

  const req = calculateGoalSavingsRequired(goal, incomeSchedule, transactions);
  const daily = Math.max(1, Math.round(req.recommendedDailySaving || 0));
  const cycle = Math.max(1, Math.round(req.cycleSavingsRemaining || 0));

  const candidates = new Set();
  if (daily > 0 && daily <= remaining) candidates.add(daily);
  if (cycle > 0 && cycle <= remaining) candidates.add(cycle);

  const standardDefaults = [5, 10, 20, 50, 100];
  for (const def of standardDefaults) {
    if (candidates.size >= 3) break;
    if (def > 0 && def <= remaining) {
      candidates.add(def);
    }
  }

  if (candidates.size < 3 && remaining >= 1) {
    candidates.add(1);
  }

  const sorted = Array.from(candidates).sort((a, b) => a - b);
  return sorted.slice(0, 3);
};

const DashboardScreen = forwardRef(function DashboardScreen({
  budgetSummary,
  categorySummaries,
  recentTransactions,
  goals = [],
  incomeSchedule = {},
  finScoreData,
  previousCycleScore,
  insights = [],
  onToggleRecurringPaid,
  onNavigateToTab,
  lastFocusIndex = 0,
  onFocusIndexChange,
  onSaveGoal,
  onUpdateGoal,
  onDeleteGoal,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccounts,
  onViewAllTransactions,
  onDeleteTransaction,
  onManageAccounts,
  onOpenProfile,
  onOpenSettings,
  onInitiateGoalAction,
}, ref) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const mainScrollViewRef = useRef(null);

  useImperativeHandle(ref, () => ({
    scrollToTopAndResetCarousel() {
      mainScrollViewRef.current?.scrollTo({ y: 0, animated: true });
      overviewRef.current?.scrollToPage(0);
    }
  }));
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [accountsModalVisible, setAccountsModalVisible] = useState(false);
  const [finScoreModalVisible, setFinScoreModalVisible] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);

  const [isGoalSelectionMode, setIsGoalSelectionMode] = useState(false);
  const [selectedGoalIds, setSelectedGoalIds] = useState(new Set());

  const [quickSaveGoal, setQuickSaveGoal] = useState(null);
  const [quickSaveAmount, setQuickSaveAmount] = useState('0');
  const [quickSaveError, setQuickSaveError] = useState('');

  const [focusCardWidth, setFocusCardWidth] = useState(0);
  const focusScrollViewRef = useRef(null);
  const [insightHeights, setInsightHeights] = useState({});
  const [heightInitialized, setHeightInitialized] = useState(false);
  const focusCardHeightAnim = useRef(new Animated.Value(0)).current;

  const activeInsight = insights[lastFocusIndex] || insights[0] || {};
  const activeHeight = insightHeights[activeInsight.id];

  useEffect(() => {
    if (activeHeight && activeHeight > 0) {
      if (!heightInitialized) {
        focusCardHeightAnim.setValue(activeHeight);
        setHeightInitialized(true);
      } else {
        Animated.spring(focusCardHeightAnim, {
          toValue: activeHeight,
          tension: 50,
          friction: 9,
          useNativeDriver: false,
        }).start();
      }
    }
  }, [activeInsight.id, activeHeight]);

  useEffect(() => {
    if (focusScrollViewRef.current && lastFocusIndex > 0 && focusCardWidth > 0) {
      setTimeout(() => {
        focusScrollViewRef.current?.scrollTo({ x: lastFocusIndex * focusCardWidth, animated: false });
      }, 50);
    }
  }, [focusCardWidth]);

  const handleFocusScroll = (event) => {
    if (focusCardWidth <= 0) return;
    const offset = event.nativeEvent.contentOffset.x;
    const index = Math.max(0, Math.min(insights.length - 1, Math.round(offset / focusCardWidth)));
    if (index !== lastFocusIndex && onFocusIndexChange) {
      onFocusIndexChange(index);
    }
  };

  const handlePressQuickSave = (goal, defaultAmount = 0) => {
    if (!goal) return;
    const latestGoal = (goals || []).find((g) => g.id === goal.id) || goal;
    setQuickSaveGoal(latestGoal);
    setQuickSaveAmount(String(defaultAmount));
  };

  const handleFocusCtaPress = (insight) => {
    if (!insight.ctaAction) return;
    const { type } = insight.ctaAction;
    if (type === 'QUICK_SAVE') {
      handlePressQuickSave(insight.ctaAction.goal, insight.ctaAction.amount);
    } else if (type === 'PAY_BILL' && onToggleRecurringPaid) {
      onToggleRecurringPaid(insight.ctaAction.billId);
    } else if (type === 'NAVIGATE' && onNavigateToTab) {
      onNavigateToTab(insight.ctaAction.target, { categoryId: insight.ctaAction.categoryId });
    }
  };

  // Balances modal scrolling states
  const [dashboardScrollEnabled, setDashboardScrollEnabled] = useState(true);
  const [balancesScrollY, setBalancesScrollY] = useState(0);
  const [balancesVisibleHeight, setBalancesVisibleHeight] = useState(180);
  const [balancesContentHeight, setBalancesContentHeight] = useState(1);

  const closeAccountsModal = () => {
    setAccountsModalVisible(false);
    setBalancesScrollY(0);
  };

  const overviewRef = useRef(null);

  const handlePressGoalProgress = (goal) => {
    if (goals && goals.length > 0) {
      overviewRef.current?.scrollToPage(2);
    } else {
      setSelectedGoal(null);
      setGoalModalVisible(true);
    }
  };

  const handlePressGoalTimelineCard = (goal) => {
    setSelectedGoal(goal);
    setGoalModalVisible(true);
  };

  const handleGoalLongPress = (goal) => {
    setIsGoalSelectionMode(true);
    setSelectedGoalIds(new Set([goal.id]));
  };

  const handleGoalPress = (goal) => {
    if (isGoalSelectionMode) {
      setSelectedGoalIds((prev) => {
        const next = new Set(prev);
        if (next.has(goal.id)) {
          next.delete(goal.id);
        } else {
          next.add(goal.id);
        }
        return next;
      });
    } else {
      handlePressGoalTimelineCard(goal);
    }
  };

  const handleCancelGoalSelection = () => {
    setIsGoalSelectionMode(false);
    setSelectedGoalIds(new Set());
  };

  const handleBulkDeleteGoals = () => {
    if (selectedGoalIds.size === 0) return;

    Alert.alert(
      'Delete Selected Goals?',
      `Are you sure you want to delete the ${selectedGoalIds.size} selected goals?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: () => {
            const idsToDelete = Array.from(selectedGoalIds);
            onDeleteGoal(idsToDelete);
            handleCancelGoalSelection();
          },
        },
      ]
    );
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
      setQuickSaveError(`Please enter a valid amount greater than ${getCurrencySymbol()}0`);
      return;
    }
    const currentSaved = Number(quickSaveGoal.savedAmount || 0);
    const target = Number(quickSaveGoal.targetAmount || 0);
    const nextSaved = Math.round(currentSaved + addVal);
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
      {isGoalSelectionMode && (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionTitle}>{selectedGoalIds.size} Selected</Text>
          <View style={styles.selectionActions}>
            <TouchableOpacity
              onPress={handleCancelGoalSelection}
              style={styles.selectionCancelButton}
            >
              <Text style={styles.selectionCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleBulkDeleteGoals}
              disabled={selectedGoalIds.size === 0}
              style={[
                styles.selectionDeleteButton,
                selectedGoalIds.size === 0 && styles.disabledButton,
              ]}
            >
              <Text style={styles.selectionDeleteText}>Delete ({selectedGoalIds.size})</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      <ScrollView 
        ref={mainScrollViewRef}
        contentContainerStyle={styles.content} 
        showsVerticalScrollIndicator={false}
        scrollEnabled={dashboardScrollEnabled}
      >
        <BalanceCard summary={budgetSummary} incomeSchedule={incomeSchedule} />
        <Pressable
          style={({ pressed }) => [styles.accountsQuickCard, pressed && styles.accountsQuickCardPressed]}
          onPress={() => onManageAccounts && onManageAccounts()}
        >
          <View style={styles.accountsQuickLeft}>
            <View style={styles.accountsIconBadge}>
              <Image source={require('../../assets/bank.png')} style={styles.accountsQuickIcon} resizeMode="contain" />
            </View>
            <View style={styles.accountsQuickTexts}>
              <Text style={styles.accountsQuickTitle}>Accounts & Income</Text>
              <Text style={styles.accountsQuickSubtitle}>
                {(budgetSummary?.accounts || []).filter((a) => !a.isVirtual).length} Active Accounts • Income {formatMoney(budgetSummary?.income || 0)}
              </Text>
            </View>
          </View>
          <View style={styles.accountsQuickActionBtn}>
            <Text style={styles.accountsQuickActionText}>Manage ›</Text>
          </View>
        </Pressable>
        <FinScoreCard
          finScoreData={finScoreData}
          previousCycleScore={previousCycleScore}
          insights={insights}
          onPress={() => setFinScoreModalVisible(true)}
        />
        {/* Today's Focus Card */}
        {(() => {
          if (!insights || insights.length === 0) return null;

          const activeInsight = insights[lastFocusIndex] || insights[0] || {};
          let badgeStyle = styles.focusBadgeLow;
          let badgeText = '💰 LOW';

          if (activeInsight.priority === 'HIGH') {
            badgeStyle = styles.focusBadgeHigh;
            badgeText = '🔥 HIGH PRIORITY';
          } else if (activeInsight.priority === 'MEDIUM') {
            badgeStyle = styles.focusBadgeMedium;
            badgeText = '⚠️ MEDIUM';
          } else {
            if (activeInsight.icon === '🏁') badgeText = '🏁 LOW';
            else if (activeInsight.icon === '📊') badgeText = '📊 LOW';
            else if (activeInsight.icon === '📈') badgeText = '📈 LOW';
            else if (activeInsight.icon === '🎉') badgeText = '🎉 MOTIVATIONAL';
          }

          return (
            <View 
              style={styles.focusSectionCard}
              onLayout={(e) => setFocusCardWidth(e.nativeEvent.layout.width)}
            >
              {/* Card Header: Title + Dynamic Priority Tag */}
              <View style={styles.focusHeaderRow}>
                <Text style={styles.focusSectionTitle}>💡 Today's Focus</Text>
                <View style={[styles.focusPriorityBadge, badgeStyle]}>
                  <Text style={styles.focusPriorityText}>{badgeText}</Text>
                </View>
              </View>
              
              {/* Horizontal Scroll Content */}
              {focusCardWidth > 0 && (
                <Animated.View style={heightInitialized ? { height: focusCardHeightAnim, overflow: 'hidden' } : null}>
                  <ScrollView
                    ref={focusScrollViewRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={handleFocusScroll}
                    style={styles.focusScrollView}
                  >
                    {insights.map((insight) => (
                      <View key={insight.id} style={{ width: focusCardWidth }}>
                        <View 
                          style={styles.focusPageContent}
                          onLayout={(e) => {
                            const { height } = e.nativeEvent.layout;
                            setInsightHeights((prev) => {
                              if (prev[insight.id] === height) return prev;
                              return { ...prev, [insight.id]: height };
                            });
                          }}
                        >
                          <View style={styles.focusMainRow}>
                            <Text style={styles.focusIcon}>{insight.icon}</Text>
                            <View style={styles.focusTexts}>
                              <Text style={styles.focusTitle}>
                                {insight.title}
                              </Text>
                              <Text style={styles.focusDescription}>
                                {insight.description}
                              </Text>
                              {insight.estimatedScoreGain > 0 && (
                                <Text style={styles.focusImpactText}>
                                  Estimated impact: +{insight.estimatedScoreGain} FinScore
                                </Text>
                              )}
                            </View>
                          </View>
                          {insight.cta && (
                            <TouchableOpacity
                              activeOpacity={0.8}
                              onPress={() => handleFocusCtaPress(insight)}
                              style={styles.focusCtaButton}
                            >
                              <Text style={styles.focusCtaText}>{insight.cta}</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                </Animated.View>
              )}

              {/* Pagination Footer */}
              {insights.length > 1 && (
                <View style={styles.focusPaginationRow}>
                  <View style={styles.focusDotsContainer}>
                    {insights.map((_, i) => (
                      <View
                        key={i}
                        style={[
                          styles.focusDot,
                          i === lastFocusIndex ? styles.focusActiveDot : styles.focusInactiveDot,
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={styles.focusPaginationText}>
                    {lastFocusIndex + 1} / {insights.length}
                  </Text>
                </View>
              )}
            </View>
          );
        })()}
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
          onPressQuickSave={handlePressQuickSave}
          onScrollActiveChange={setDashboardScrollEnabled}
          isGoalSelectionMode={isGoalSelectionMode}
          selectedGoalIds={selectedGoalIds}
          onGoalLongPress={handleGoalLongPress}
          onGoalPress={handleGoalPress}
          onInitiateGoalAction={onInitiateGoalAction}
          onDeleteGoal={onDeleteGoal}
          onNavigateToTab={onNavigateToTab}
        />
        <RecentTransactions
          recentTransactions={recentTransactions}
          accounts={budgetSummary.accounts}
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

      <FinScoreDetailsModal
        visible={finScoreModalVisible}
        onClose={() => setFinScoreModalVisible(false)}
        finScoreData={finScoreData}
        insights={insights}
        onToggleRecurringPaid={onToggleRecurringPaid}
        onNavigateToTab={onNavigateToTab}
        onPressQuickSave={handlePressQuickSave}
      />

      {/* Accounts Balance Modal */}
      <Modal
        transparent
        visible={accountsModalVisible}
        onRequestClose={closeAccountsModal}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={closeAccountsModal} 
          />
          <View style={styles.accountsModalCard}>
            <Text style={styles.modalTitle}>Account Balances</Text>
            <Text style={styles.modalSubtitle}>Your money distribution across active assets</Text>

            {/* Allocation Bar */}
            {(() => {
              const accounts = budgetSummary.accounts || [];
              const balances = budgetSummary.accountBalances || {};
              const positiveBalancesSum = accounts.reduce((sum, acc) => sum + Math.max(0, balances[acc.id] ?? 0), 0);

              return (
                <>
                  <View style={styles.allocationBarContainer}>
                    {accounts.map((acc, index) => {
                      const balance = Math.max(0, balances[acc.id] ?? 0);
                      const percent = positiveBalancesSum > 0 ? (balance / positiveBalancesSum) * 100 : 0;
                      if (percent === 0) return null;

                      const isFirst = index === 0 || accounts.slice(0, index).every(a => (balances[a.id] ?? 0) <= 0);
                      const isLast = index === accounts.length - 1 || accounts.slice(index + 1).every(a => (balances[a.id] ?? 0) <= 0);

                      return (
                        <View
                          key={acc.id}
                          style={{
                            width: `${percent}%`,
                            backgroundColor: acc.color,
                            height: 12,
                            borderTopLeftRadius: isFirst ? 6 : 0,
                            borderBottomLeftRadius: isFirst ? 6 : 0,
                            borderTopRightRadius: isLast ? 6 : 0,
                            borderBottomRightRadius: isLast ? 6 : 0,
                          }}
                        />
                      );
                    })}
                    {positiveBalancesSum <= 0 && (
                      <View style={{ width: '100%', height: 12, backgroundColor: colors.border, borderRadius: 6 }} />
                    )}
                  </View>

                  {/* Accounts List */}
                  {(() => {
                    const hasScroll = accounts.length > 4;
                    const kbHeight = hasScroll 
                      ? Math.max(25, (balancesVisibleHeight / balancesContentHeight) * balancesVisibleHeight) 
                      : 0;
                    const kbOffset = hasScroll 
                      ? (balancesScrollY / Math.max(1, balancesContentHeight - balancesVisibleHeight)) * (balancesVisibleHeight - kbHeight) 
                      : 0;

                    return (
                      <>
                        {hasScroll && <View style={styles.scrollBorderLine} />}
                        <View style={{ flexDirection: 'row', width: '100%', alignItems: 'center' }}>
                          <ScrollView
                            style={hasScroll ? { flex: 1, maxHeight: 180 } : null}
                            showsVerticalScrollIndicator={false}
                            scrollEventThrottle={16}
                            onScroll={hasScroll ? (e) => setBalancesScrollY(e.nativeEvent.contentOffset.y) : null}
                            onContentSizeChange={hasScroll ? (w, h) => setBalancesContentHeight(h) : null}
                            onLayout={hasScroll ? (e) => setBalancesVisibleHeight(e.nativeEvent.layout.height) : null}
                          >
                            <View style={styles.accountsList}>
                              {accounts.map((acc) => {
                                const balance = balances[acc.id] ?? 0;
                                const percent = positiveBalancesSum > 0 ? Math.round((Math.max(0, balance) / positiveBalancesSum) * 100) : 0;
                                return (
                                  <View key={acc.id} style={styles.accountItem}>
                                    <View style={styles.accountLeft}>
                                      <View style={[styles.accountDot, { backgroundColor: acc.color }]} />
                                      <Text style={styles.accountTitle}>
                                        {acc.title}{acc.id === 'goal_vault' ? ' 🔒' : ''}
                                      </Text>
                                    </View>
                                    <View style={styles.accountRight}>
                                      <Text style={styles.accountBalance}>{formatMoney(balance)}</Text>
                                      {positiveBalancesSum > 0 && balance > 0 && (
                                        <Text style={styles.accountPercent}>{percent}%</Text>
                                      )}
                                    </View>
                                  </View>
                                );
                              })}
                            </View>
                          </ScrollView>
                          {hasScroll && (
                            <View style={styles.customScrollbarTrack}>
                              <View style={[
                                styles.customScrollbarKnob,
                                {
                                  height: kbHeight,
                                  transform: [{ translateY: kbOffset }],
                                }
                              ]} />
                            </View>
                          )}
                        </View>
                      </>
                    );
                  })()}
                </>
              );
            })()}

            <View style={styles.modalTotalDivider} />
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Balance</Text>
              <Text style={styles.totalValue}>{formatMoney(budgetSummary.remainingBalance || 0)}</Text>
            </View>

            <View style={styles.actionButtonsContainer}>
              <Pressable 
                onPress={() => {
                  closeAccountsModal();
                  onManageAccounts();
                }}
                style={({ pressed }) => [
                  styles.accountsManageBtnCentered,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.accountsManageBtnText}>Manage Accounts</Text>
              </Pressable>
              <Pressable 
                onPress={closeAccountsModal}
                style={({ pressed }) => [
                  styles.accountsCloseBtnTextLink,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.accountsCloseBtnLinkText}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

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
                placeholder={`+${getCurrencySymbol()}0.00`}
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
                {(() => {
                  const increments = getQuickAddIncrements(quickSaveGoal, incomeSchedule, recentTransactions);
                  return increments.map((amt) => (
                    <TouchableOpacity
                      key={amt}
                      onPress={() => handleQuickAddIncrement(amt)}
                      style={styles.quickAmountBtn}
                    >
                      <Text style={styles.quickAmountText}>+{getCurrencySymbol()}{amt}</Text>
                    </TouchableOpacity>
                  ));
                })()}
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
});

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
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
  accountsModalCard: {
    width: '90%',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: 24,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: '#CBEADF',
    ...shadows.card,
    gap: spacing.md,
  },
  allocationBarContainer: {
    flexDirection: 'row',
    height: 12,
    backgroundColor: colors.border,
    borderRadius: 6,
    overflow: 'hidden',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  accountsList: {
    gap: spacing.md,
    marginVertical: spacing.sm,
  },
  accountItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  accountDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  accountTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  accountRight: {
    alignItems: 'flex-end',
  },
  accountBalance: {
    color: colors.primaryDark,
    fontSize: 16,
    fontWeight: '800',
  },
  accountPercent: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  modalTotalDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  totalLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  totalValue: {
    color: colors.primaryDark,
    fontSize: 20,
    fontWeight: '900',
  },
  accountsCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  actionButtonsContainer: {
    marginTop: spacing.md,
    gap: spacing.md,
    alignItems: 'center',
    width: '100%',
  },
  accountsManageBtnCentered: {
    width: '100%',
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: '#BFEAD8',
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountsManageBtnText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '800',
  },
  accountsCloseBtnTextLink: {
    paddingVertical: spacing.xs,
  },
  accountsCloseBtnLinkText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  selectionBarInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  selectionTitleInline: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '800',
  },
  selectionActionsInline: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  selectionCancelBtnInline: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectionCancelTextInline: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  selectionDeleteBtnInline: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: isDark ? colors.redSoft : '#FFE7EB',
    borderWidth: 1,
    borderColor: isDark ? colors.redBorder : '#FDBCC5',
  },
  selectionDeleteTextInline: {
    color: isDark ? colors.red : '#D62F4C',
    fontSize: 12,
    fontWeight: '800',
  },
  managerList: {
    maxHeight: 250,
    marginVertical: spacing.sm,
  },
  managerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  managerItemSelected: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}05`,
  },
  arrowIcon: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: 'bold',
  },
  protectedText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: 'normal',
    fontStyle: 'italic',
  },
  addAccountBtnInline: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  addAccountBtnTextInline: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '800',
  },
  backBtnInline: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnTextInline: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  creationForm: {
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  formLabel: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: '800',
    marginTop: spacing.xs,
  },
  formInput: {
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.text,
    backgroundColor: '#FFFFFF',
  },
  errorText: {
    color: '#D62F4C',
    fontSize: 12,
    fontWeight: '700',
  },
  colorPaletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  colorCircleSelected: {
    borderWidth: 3,
    borderColor: colors.navy,
    transform: [{ scale: 1.1 }],
  },
  formActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  formSaveBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  formCancelBtn: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCancelBtnText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '800',
  },
  editAccountSheet: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl + 10 : spacing.xl,
    ...shadows.card,
    gap: spacing.md,
  },
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  checkboxContainerInline: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  checkboxSelectedInline: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxDisabledInline: {
    backgroundColor: colors.border,
    borderColor: colors.border,
    opacity: 0.5,
  },
  checkboxInnerInline: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  disabledButton: {
    opacity: 0.5,
  },
  editForm: {
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  scrollBorderLine: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  customScrollbarTrack: {
    width: 6,
    height: 180,
    backgroundColor: '#E8F5E9',
    borderRadius: 3,
    marginLeft: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  customScrollbarKnob: {
    width: 6,
    backgroundColor: colors.primary,
    borderRadius: 3,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  focusSectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    gap: spacing.sm,
  },
  focusHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    marginBottom: 4,
  },
  focusSectionTitle: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  focusPriorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  focusBadgeHigh: {
    backgroundColor: isDark ? colors.redSoft : '#FEE2E2',
  },
  focusBadgeMedium: {
    backgroundColor: isDark ? colors.amberSoft : '#FEF3C7',
  },
  focusBadgeLow: {
    backgroundColor: isDark ? colors.surfaceMuted : '#E6F4F1',
  },
  focusPriorityText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
    color: colors.navy,
  },
  focusScrollView: {
    alignSelf: 'stretch',
  },
  focusPageContent: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
  },
  focusMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    alignSelf: 'stretch',
  },
  focusIcon: {
    fontSize: 28,
  },
  focusTexts: {
    flex: 1,
    gap: 1,
  },
  focusTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.navy,
  },
  focusDescription: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    lineHeight: 15,
  },
  focusImpactText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 1,
  },
  focusCtaButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusCtaText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  focusPaginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: 4,
  },
  focusDotsContainer: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  focusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  focusActiveDot: {
    backgroundColor: colors.primary,
    width: 12,
  },
  focusInactiveDot: {
    backgroundColor: colors.border,
  },
  focusPaginationText: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    ...shadows.card,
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
    backgroundColor: isDark ? colors.redSoft : '#FFE7EB',
    borderWidth: 1,
    borderColor: isDark ? colors.redBorder : '#FDBCC5',
  },
  selectionDeleteText: {
    color: isDark ? colors.red : '#D62F4C',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.5,
  },
  accountsQuickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  accountsQuickCardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  accountsQuickLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  accountsIconBadge: {
    width: 46,
    height: 46,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountsQuickIcon: {
    width: 48,
    height: 48,
    resizeMode: 'contain',
  },
  accountsQuickTexts: {
    flex: 1,
  },
  accountsQuickTitle: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  accountsQuickSubtitle: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  accountsQuickActionBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  accountsQuickActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
};

export default DashboardScreen;
