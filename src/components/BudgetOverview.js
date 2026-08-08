import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';

const SCREEN_HEIGHT = Dimensions.get('window').height;
import Svg, { Circle } from 'react-native-svg';

import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import SectionHeader from './SectionHeader';
import {
  calculateGoalSavingsRequired,
  calculateGoalStatus,
  formatMoney,
  formatDailyRate,
  parseLocalDate,
  getLocalDateString,
  formatTransactionAmount,
  getCurrencySymbol,
} from '../data/dashboardData';

const BudgetOverview = forwardRef(function BudgetOverview({
  budgetSummary,
  categorySummaries,
  transactions = [],
  goals = [],
  incomeSchedule = {},
  onPressGoalCard,
  onPressQuickSave,
  onScrollActiveChange,
  isGoalSelectionMode = false,
  selectedGoalIds = new Set(),
  onGoalLongPress,
  onGoalPress,
  onInitiateGoalAction,
  onDeleteGoal,
  onNavigateToTab,
}, ref) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [isChartModalVisible, setIsChartModalVisible] = useState(false);
  const [carouselWidth, setCarouselWidth] = useState(320); // Fallback layout width
  const scrollX = useRef(new Animated.Value(0)).current;

  // Track dynamic heights for carousel pages to adjust height smoothly on swipe
  const [pageHeights, setPageHeights] = useState([350, 300, 350]); // initial fallback heights
  const animatedHeight = useRef(new Animated.Value(350)).current;

  const handlePageLayout = (index, height) => {
    if (height > 0 && height !== pageHeights[index]) {
      setPageHeights((prev) => {
        const next = [...prev];
        next[index] = height;
        return next;
      });
    }
  };

  useEffect(() => {
    const currentHeight = pageHeights[activePageIndex];
    if (currentHeight > 0) {
      Animated.timing(animatedHeight, {
        toValue: currentHeight,
        duration: 220,
        useNativeDriver: false,
      }).start();
    }
  }, [activePageIndex, pageHeights]);

  const scrollViewRef = useRef(null);
  const momentumRef = useRef(false);

  const scrollbarOpacity = useRef(new Animated.Value(0)).current;
  const fadeOutTimeout = useRef(null);

  const showScrollbar = () => {
    if (fadeOutTimeout.current) {
      clearTimeout(fadeOutTimeout.current);
    }
    Animated.timing(scrollbarOpacity, {
      toValue: 1,
      duration: 150,
      useNativeDriver: true,
    }).start();

    fadeOutTimeout.current = setTimeout(() => {
      Animated.timing(scrollbarOpacity, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 800);
  };

  useEffect(() => {
    return () => {
      if (fadeOutTimeout.current) {
        clearTimeout(fadeOutTimeout.current);
      }
    };
  }, []);

  useImperativeHandle(ref, () => ({
    scrollToPage(pageIndex) {
      setActivePageIndex(pageIndex);
      scrollViewRef.current?.scrollTo({ x: pageIndex * carouselWidth, animated: true });
    }
  }));

  // Page 1 breakdown popup logic
  const [isExpanded, setIsExpanded] = useState(false);
  const [activePopupCategory, setActivePopupCategory] = useState(null);

  const activeCategoryRef = useRef(null);
  const startYRef = useRef(0);
  const holdTimer = useRef(null);
  const scrollInterval = useRef(null);
  const scrollOffset = useRef(0);
  const scrollVelocity = useRef(0);
  const popupScrollRef = useRef(null);

  const activePopupCategoryRef = useRef(null);
  useEffect(() => {
    activePopupCategoryRef.current = activePopupCategory;
  }, [activePopupCategory]);

  const startScrollLoop = () => {
    if (scrollInterval.current) return;
    scrollInterval.current = setInterval(() => {
      if (scrollVelocity.current !== 0) {
        scrollOffset.current = Math.max(0, scrollOffset.current + scrollVelocity.current);
        popupScrollRef.current?.scrollTo({ y: scrollOffset.current, animated: false });
      }
    }, 16);
  };

  const stopScrollLoop = () => {
    if (scrollInterval.current) {
      clearInterval(scrollInterval.current);
      scrollInterval.current = null;
    }
    scrollVelocity.current = 0;
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => {
        return !activePopupCategoryRef.current;
      },
      onPanResponderGrant: (evt, gestureState) => {
        startYRef.current = gestureState.y0;
        holdTimer.current = setTimeout(() => {
          if (activeCategoryRef.current) {
            setActivePopupCategory(activeCategoryRef.current);
            Vibration.vibrate(10);
            scrollOffset.current = 0;
            scrollVelocity.current = 0;
            startScrollLoop();
          }
        }, 300);
      },
      onPanResponderMove: (evt, gestureState) => {
        if (!activePopupCategoryRef.current) {
          const moveDist = Math.sqrt(gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy);
          if (moveDist > 10) {
            clearTimeout(holdTimer.current);
          }
          return;
        }

        const diffY = gestureState.moveY - startYRef.current;
        const threshold = 30;
        if (diffY > threshold) {
          scrollVelocity.current = Math.min((diffY - threshold) * 0.12, 10);
        } else if (diffY < -threshold) {
          scrollVelocity.current = Math.max((diffY + threshold) * 0.12, -10);
        } else {
          scrollVelocity.current = 0;
        }
      },
      onPanResponderRelease: () => {
        clearTimeout(holdTimer.current);
        stopScrollLoop();
        setActivePopupCategory(null);
        activeCategoryRef.current = null;
      },
      onPanResponderTerminate: () => {
        clearTimeout(holdTimer.current);
        stopScrollLoop();
        setActivePopupCategory(null);
        activeCategoryRef.current = null;
      },
    })
  ).current;

  useEffect(() => {
    return () => {
      clearTimeout(holdTimer.current);
      if (scrollInterval.current) {
        clearInterval(scrollInterval.current);
      }
    };
  }, []);

  const popupTransactions = useMemo(() => {
    if (!activePopupCategory) return [];
    return transactions.filter((t) => t.category === activePopupCategory.id);
  }, [activePopupCategory, transactions]);

  // Page 1 Chart variables
  const activeCategories = categorySummaries.filter(cat => cat.spent > 0);
  const totalSpent = activeCategories.reduce((sum, cat) => sum + cat.spent, 0);

  // Category prioritization and summary selection logic
  const prioritizedCategories = useMemo(() => {
    const list = categorySummaries.map((cat) => {
      const spentRound = Math.round(cat.spent * 100) / 100;
      const limitRound = Math.round(cat.limit * 100) / 100;

      const isOverspent = limitRound > 0 ? spentRound > limitRound : spentRound > 0;
      const isWarningOrReached = limitRound > 0 && spentRound >= limitRound * 0.8;

      let group = 4;
      if (isOverspent) {
        group = 1;
      } else if (isWarningOrReached) {
        group = 2;
      } else if (spentRound > 0) {
        group = 3;
      }

      return {
        category: cat,
        group,
        spentRound,
      };
    });

    list.sort((a, b) => {
      if (a.group !== b.group) {
        return a.group - b.group;
      }
      return b.spentRound - a.spentRound;
    });

    return list.map(item => item.category);
  }, [categorySummaries]);

  const displayCategories = useMemo(() => {
    return prioritizedCategories.slice(0, 4);
  }, [prioritizedCategories]);


  const size = 140;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;
  const segments = activeCategories.map((category) => {
    const percentage = category.spent / totalSpent;
    const strokeLength = percentage * circumference;
    const angle = accumulatedPercent * 360 - 90;
    accumulatedPercent += percentage;

    return {
      key: category.id,
      stroke: category.color,
      strokeLength,
      angle,
    };
  });

  // Page 2: Savings Allocation Chart calculations (Committed Budget focused)
  const totalIncome = budgetSummary.income ?? 0;
  const expensesValAlloc = budgetSummary.committedExpenses ?? 0;
  const totalGoalSavingsCycle = budgetSummary.totalGoalSavingsCycle ?? 0;
  const goalsValAlloc = Math.max(0, Math.min(totalGoalSavingsCycle, totalIncome - expensesValAlloc));
  const availableValAlloc = Math.max(0, totalIncome - expensesValAlloc - totalGoalSavingsCycle);

  const allocSum = expensesValAlloc + goalsValAlloc + availableValAlloc;

  let allocPercentAccum = 0;
  const allocSegments = [];
  if (allocSum > 0) {
    const allocConfig = [
      { id: 'expenses', color: colors.red, val: expensesValAlloc },
      { id: 'goals', color: colors.blue, val: goalsValAlloc },
      { id: 'available', color: colors.primary, val: availableValAlloc },
    ];

    allocConfig.forEach((seg) => {
      if (seg.val > 0) {
        const percentage = seg.val / allocSum;
        const strokeLength = percentage * circumference;
        const angle = allocPercentAccum * 360 - 90;
        allocPercentAccum += percentage;
        allocSegments.push({
          key: seg.id,
          stroke: seg.color,
          strokeLength,
          angle,
        });
      }
    });
  }

  // Handle Scroll to update active dots (driven entirely by Animated)
  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    { useNativeDriver: false }
  );

  const handleScrollEnd = (event) => {
    const offset = event.nativeEvent.contentOffset.x;
    const index = Math.round(offset / carouselWidth);
    if (index !== activePageIndex && index >= 0 && index < 3) {
      setActivePageIndex(index);
    }
  };

  const onContainerLayout = (event) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0) {
      setCarouselWidth(width);
    }
  };

  const renderDots = () => {
    return (
      <View style={styles.dotsContainer}>
        {[0, 1, 2].map((i) => {
          const inputValues = [
            (i - 1) * carouselWidth,
            i * carouselWidth,
            (i + 1) * carouselWidth,
          ];

          const opacity = scrollX.interpolate({
            inputRange: inputValues,
            outputRange: [0.35, 1, 0.35],
            extrapolate: 'clamp',
          });

          const width = scrollX.interpolate({
            inputRange: inputValues,
            outputRange: [8, 16, 8],
            extrapolate: 'clamp',
          });

          const backgroundColor = scrollX.interpolate({
            inputRange: inputValues,
            outputRange: [colors.textMuted, colors.primary, colors.textMuted],
            extrapolate: 'clamp',
          });

          return (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                {
                  opacity,
                  width,
                  backgroundColor,
                },
              ]}
            />
          );
        })}
      </View>
    );
  };

  const renderHeaderTabs = () => {
    const tabs = [
      { id: 0, title: 'Budget' },
      { id: 1, title: 'Savings' },
      { id: 2, title: 'Timeline' },
    ];

    const containerWidth = carouselWidth - 48;
    const tabWidth = containerWidth / 3;
    const indicatorWidth = 45;

    const left0 = (tabWidth / 2) - (indicatorWidth / 2);
    const left1 = tabWidth * 1 + (tabWidth / 2) - (indicatorWidth / 2);
    const left2 = tabWidth * 2 + (tabWidth / 2) - (indicatorWidth / 2);

    const translateX = scrollX.interpolate({
      inputRange: [0, carouselWidth, 2 * carouselWidth],
      outputRange: [left0, left1, left2],
      extrapolate: 'clamp',
    });

    return (
      <View style={[styles.tabBarContainer, { width: containerWidth }]}>
        {tabs.map((tab, idx) => {
          const inputValues = [
            (idx - 1) * carouselWidth,
            idx * carouselWidth,
            (idx + 1) * carouselWidth,
          ];

          const textColor = scrollX.interpolate({
            inputRange: inputValues,
            outputRange: [colors.textMuted, colors.primary, colors.textMuted],
            extrapolate: 'clamp',
          });

          const scale = scrollX.interpolate({
            inputRange: inputValues,
            outputRange: [1, 1.1, 1],
            extrapolate: 'clamp',
          });

          const isActive = activePageIndex === tab.id;

          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => {
                scrollViewRef.current?.scrollTo({ x: tab.id * carouselWidth, animated: true });
                setActivePageIndex(tab.id);
              }}
              activeOpacity={0.7}
              style={styles.tabItem}
            >
              <Animated.View style={[styles.tabTextWrapper, { transform: [{ scale }] }]}>
                <Animated.Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[
                    styles.tabText,
                    isActive ? styles.tabTextActive : styles.tabTextInactive,
                    { color: textColor },
                  ]}
                >
                  {tab.title}
                </Animated.Text>
              </Animated.View>
            </TouchableOpacity>
          );
        })}
        {carouselWidth > 0 && (
          <Animated.View
            style={[
              styles.activeIndicator,
              {
                width: indicatorWidth,
                transform: [{ translateX }],
              },
            ]}
          />
        )}
      </View>
    );
  };

  return (
    <View onLayout={onContainerLayout} style={styles.container}>
      {renderHeaderTabs()}
      <Animated.ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled={true}
        disableIntervalMomentum={true}
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        style={{ height: animatedHeight }}
        contentContainerStyle={{ alignItems: 'flex-start' }}
      >
        {/* PAGE 1: Budget Overview */}
        <View 
          onLayout={(e) => handlePageLayout(0, e.nativeEvent.layout.height)}
          style={[styles.pageContainer, { width: carouselWidth }]}
        >
          <View style={styles.categories}>
            {categorySummaries.length > 0 && (
              <View style={styles.categoriesBoxOuter}>
                <View style={styles.categoriesBoxInner}>
                  <View style={styles.categoriesList}>
                    {displayCategories.map((category, index) => {
                      const spent = category.spent;
                      const limit = category.limit;
                      const percentVal = category.percentVal;

                      const spentRound = Math.round(spent * 100) / 100;
                      const limitRound = Math.round(limit * 100) / 100;

                      const isOverspent = limitRound > 0 ? spentRound > limitRound : spentRound > 0;
                      const isReached = limitRound > 0 && spentRound === limitRound;
                      const isWarning = limitRound > 0 && !isOverspent && !isReached && spentRound >= limitRound * 0.8;

                      const progressPercent = limitRound > 0 ? Math.min((spentRound / limitRound) * 100, 100) : 0;

                      let remainingText = '';
                      let remainingTextColor = colors.primaryDark;
                      let progressBarColor = category.color;
                      let rowStyle = null;

                      if (isOverspent) {
                        const overAmount = spentRound - limitRound;
                        const formattedOverAmount = formatMoney(overAmount);
                        remainingText = `Over by ${formattedOverAmount}`;
                        remainingTextColor = isDark ? colors.red : '#C2415A';
                        progressBarColor = colors.red;
                        rowStyle = styles.rowOverspent;
                      } else if (isReached) {
                        remainingText = 'Budget Reached';
                        remainingTextColor = isDark ? colors.red : '#C2415A';
                        progressBarColor = colors.red;
                        rowStyle = styles.rowReached;
                      } else if (isWarning) {
                        remainingText = `${category.formattedRemaining} left`;
                        remainingTextColor = isDark ? colors.amber : '#D97706';
                        progressBarColor = colors.amber;
                        rowStyle = styles.rowWarning;
                      } else {
                        remainingText = `${category.formattedRemaining} left`;
                        remainingTextColor = colors.primaryDark;
                        progressBarColor = category.color;
                      }

                      const displayPercent = (spentRound < limitRound && percentVal >= 100) ? '99%' : category.percent;
                      const isLast = index === displayCategories.length - 1;

                      return (
                        <View key={category.id} style={[styles.categoryRow, rowStyle, !isLast && styles.categoryRowBorder]}>
                          <View style={styles.categoryHeader}>
                            <View style={styles.categoryTitleContainer}>
                              <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
                              <Text numberOfLines={1} style={styles.categoryTitle}>{category.title}</Text>
                            </View>
                            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.remainingText, { color: remainingTextColor }]}>
                              {remainingText}
                            </Text>
                          </View>

                          <View style={styles.progressBarTrack}>
                            <View
                              style={[
                                styles.progressBarFill,
                                {
                                  width: `${progressPercent}%`,
                                  backgroundColor: progressBarColor,
                                },
                              ]}
                            />
                          </View>

                          <View style={styles.categoryDetailsRow}>
                            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.detailsTextSpent}>
                              Spent: <Text style={styles.boldText}>{category.formattedSpent}</Text>
                            </Text>
                            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.detailsTextLimit}>
                              Limit: <Text style={styles.boldTextNavy}>{category.formattedLimit}</Text> ({displayPercent})
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>
            )}
          </View>
          {categorySummaries.length > 4 && (
            <View style={styles.centeredViewAllContainer}>
              <TouchableOpacity 
                onPress={() => onNavigateToTab && onNavigateToTab('budgets', { scrollToBudgetsList: true })} 
                activeOpacity={0.7}
              >
                <Text style={styles.viewAllText}>View All →</Text>
              </TouchableOpacity>
            </View>
          )}
          {renderDots()}
        </View>

        {/* PAGE 2: Savings Allocation */}
        <View 
          onLayout={(e) => handlePageLayout(1, e.nativeEvent.layout.height)}
          style={[styles.pageContainer, { width: carouselWidth }]}
        >
          <View style={styles.chartPlaceholder}>
            <View style={styles.chartContainer}>
              <Svg width={size} height={size}>
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={colors.border}
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                {allocSum > 0 &&
                  allocSegments.map((seg) => (
                    <Circle
                      key={seg.key}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      stroke={seg.stroke}
                      strokeWidth={strokeWidth}
                      strokeDasharray={[seg.strokeLength, circumference]}
                      strokeDashoffset={0}
                      transform={`rotate(${seg.angle} ${size / 2} ${size / 2})`}
                      fill="none"
                    />
                  ))}
              </Svg>
              <View style={styles.chartCenterTextContainer}>
                <Text numberOfLines={1} adjustsFontSizeToFit style={styles.chartAmount}>
                  {formatMoney(totalIncome)}
                </Text>
                <Text style={styles.chartText}>Total Income</Text>
              </View>
            </View>
          </View>

          <View style={styles.allocDetailContainer}>
            {/* Recommended Goal Savings Row */}
            <View style={styles.allocDetailRow}>
              <View style={styles.allocDetailLeft}>
                <View style={[styles.allocDot, { backgroundColor: colors.blue }]} />
                <View style={styles.allocTextWrapper}>
                  <Text style={styles.allocDetailText}>Recommended Goal Savings</Text>
                  <Text style={styles.allocDetailSubtitle}>This Pay Cycle</Text>
                </View>
              </View>
              <Text
                style={[
                  styles.allocDetailValue,
                  totalGoalSavingsCycle < 0.5 && goals.length > 0 && { color: colors.primary },
                ]}
              >
                {totalGoalSavingsCycle < 0.5 && goals.length > 0
                  ? (goals.every(g => g.completed)
                      ? (goals.length === 1 ? 'Goal Reached!' : 'All Goals Reached!')
                      : 'Cycle Goal Reached!')
                  : formatMoney(totalGoalSavingsCycle)}
              </Text>
            </View>

            {/* Safe Remaining Spend Row */}
            <View style={styles.allocDetailRow}>
              <View style={styles.allocDetailLeft}>
                <View style={[styles.allocDot, { backgroundColor: colors.primary }]} />
                <View style={styles.allocTextWrapper}>
                  <Text style={styles.allocDetailText}>Safe Spend</Text>
                  <Text style={styles.allocDetailSubtitle}>Until Next Paycheck</Text>
                </View>
              </View>
              <Text
                style={[
                  styles.allocDetailValue,
                  (totalIncome - expensesValAlloc - totalGoalSavingsCycle) < 0 && { color: colors.red },
                ]}
              >
                {formatMoney(totalIncome - expensesValAlloc - totalGoalSavingsCycle)}
              </Text>
            </View>

            {/* Money Committed Row */}
            <View style={styles.allocDetailRow}>
              <View style={styles.allocDetailLeft}>
                <View style={[styles.allocDot, { backgroundColor: colors.red }]} />
                <View style={styles.allocTextWrapper}>
                  <Text style={styles.allocDetailText}>Money Committed</Text>
                  <Text style={styles.allocDetailSubtitle}>Category Budgets & Saved Goals</Text>
                </View>
              </View>
              <Text style={styles.allocDetailValue}>{formatMoney(expensesValAlloc)}</Text>
            </View>
          </View>
          {renderDots()}
        </View>

        {/* PAGE 3: Goal Timeline */}
        <View 
          onLayout={(e) => handlePageLayout(2, e.nativeEvent.layout.height)}
          style={[styles.pageContainer, { width: carouselWidth }]}
        >
          {goals.length === 0 ? (
            <View style={styles.emptyGoalsList}>
              <Text style={styles.emptyGoalsText}>No active goals</Text>
              <Text style={styles.emptyGoalsSubtext}>Tap the "Goal Progress" card above to create one.</Text>
            </View>
          ) : (
            <View style={styles.goalsListContainer}>
              {goals.map((g) => {
                const status = calculateGoalStatus(g);
                const req = calculateGoalSavingsRequired(g, incomeSchedule, transactions);
                const isFinished = g.unlocked || g.purchased;
                const effectiveSaved = isFinished ? g.targetAmount : g.savedAmount;
                const progressPercent = g.targetAmount > 0 ? Math.round((effectiveSaved / g.targetAmount) * 100) : 0;
                const displayProgress = Math.min(100, progressPercent);

                return (
                  <TouchableOpacity
                    key={g.id}
                    activeOpacity={0.7}
                    onPress={() => onGoalPress ? onGoalPress(g) : (onPressGoalCard && onPressGoalCard(g))}
                    onLongPress={() => onGoalLongPress && onGoalLongPress(g)}
                    style={[styles.goalItemCard, selectedGoalIds.has(g.id) && styles.goalCardSelected]}
                  >
                    <View style={styles.goalItemHeader}>
                      {isGoalSelectionMode && (
                        <View style={[styles.checkboxContainer, selectedGoalIds.has(g.id) && styles.checkboxSelected]}>
                          {selectedGoalIds.has(g.id) && <View style={styles.checkboxInner} />}
                        </View>
                      )}
                      <View style={styles.goalItemTitleGroup}>
                        <View style={styles.goalPlaceholderIconContainer}>
                          <Text style={styles.goalPlaceholderIcon}>{g.type === 'savings' ? '💰' : '🛍️'}</Text>
                        </View>
                        <View style={styles.goalTextWrapper}>
                          <Text numberOfLines={1} style={styles.goalItemName}>
                            {g.name}
                          </Text>
                          <Text style={styles.goalItemPriority}>
                            {g.priority} • {g.type === 'savings' ? 'Savings Goal' : 'Purchase Goal'}
                          </Text>
                        </View>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: status.color + '20' }]}>
                        <Text style={[styles.statusBadgeText, { color: status.color }]}>{status.label}</Text>
                      </View>
                    </View>

                    <View style={styles.goalItemProgressContainer}>
                      <View style={styles.goalItemProgressTrack}>
                        <View
                          style={[
                            styles.goalItemProgressFill,
                            { width: `${displayProgress}%`, backgroundColor: status.color },
                          ]}
                        />
                      </View>
                      <View style={styles.goalItemProgressRow}>
                        <Text style={styles.goalItemAmount}>
                          {formatMoney(effectiveSaved)} / {formatMoney(g.targetAmount)}
                        </Text>
                        <Text style={styles.goalItemProgressPct}>{progressPercent}%</Text>
                      </View>
                    </View>

                    <View style={styles.goalItemFooter}>
                      <Text style={styles.goalItemDaysLeft}>{req.daysRemaining} days left</Text>
                      <View style={styles.goalFooterRight}>
                        {g.completed || g.savedAmount >= g.targetAmount ? (
                          <View style={styles.completedActionRow}>
                            <Text style={styles.goalCompletedText}>
                              {g.savedAmount > g.targetAmount
                                ? `Completed (+${formatMoney(g.savedAmount - g.targetAmount)} extra)`
                                : 'Completed'}
                            </Text>
                            {!isGoalSelectionMode && (
                              (() => {
                                const isFinished = g.type === 'savings' ? g.unlocked : g.purchased;
                                return isFinished ? (
                                  <TouchableOpacity
                                    onPress={(e) => {
                                      e.stopPropagation();
                                      Alert.alert(
                                        'Discard Completed Goal?',
                                        `Are you sure you want to discard "${g.name}"? This deletes the goal but keeps your transaction history.`,
                                        [
                                          { text: 'Cancel', style: 'cancel' },
                                          {
                                            text: 'Discard',
                                            style: 'destructive',
                                            onPress: () => onDeleteGoal && onDeleteGoal(g.id),
                                          },
                                        ]
                                      );
                                    }}
                                    activeOpacity={0.7}
                                    style={styles.actionBtnDiscard}
                                  >
                                    <Text style={styles.actionBtnDiscardText}>Discard</Text>
                                  </TouchableOpacity>
                                ) : (
                                  <TouchableOpacity
                                    onPress={(e) => {
                                      e.stopPropagation();
                                      if (g.type === 'savings') {
                                        if (!g.unlocked) {
                                          onInitiateGoalAction && onInitiateGoalAction(g);
                                        }
                                      } else {
                                        if (!g.purchased) {
                                          onInitiateGoalAction && onInitiateGoalAction(g);
                                        }
                                      }
                                    }}
                                    activeOpacity={0.7}
                                    style={styles.actionBtnCompleted}
                                  >
                                    <Text style={styles.actionBtnCompletedText}>
                                      {g.type === 'savings' ? 'Unlock 🔓' : 'Make Purchase'}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })()
                            )}
                          </View>
                        ) : (
                          <>
                            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.goalItemDailySave}>
                              {`Save ${formatDailyRate(req.recommendedDailySaving)}/day • ${
                                req.cycleSavingsRemaining < 0.5
                                  ? 'Cycle Reached!'
                                  : `Cycle: ${formatMoney(req.cycleSavingsRemaining)} left`
                              }`}
                            </Text>
                            {!isGoalSelectionMode && (
                              <TouchableOpacity
                                onPress={(e) => {
                                  e.stopPropagation();
                                  onPressQuickSave && onPressQuickSave(g);
                                }}
                                activeOpacity={0.7}
                                style={styles.inlineAddBtn}
                              >
                                <Text style={styles.inlineAddBtnText}>+{getCurrencySymbol()}</Text>
                              </TouchableOpacity>
                            )}
                          </>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          <View style={styles.centeredViewAllContainer}>
            <TouchableOpacity 
              onPress={() => onPressGoalCard && onPressGoalCard(null)} 
              activeOpacity={0.7}
            >
              <Text style={styles.addActionText}>+ Add Goal</Text>
            </TouchableOpacity>
          </View>
          {renderDots()}
        </View>
      </Animated.ScrollView>

      {/* Dynamic Animated Dots moved inside pages */}

      {/* Budget Overview Modal */}
      <Modal
        transparent
        visible={isChartModalVisible}
        onRequestClose={() => setIsChartModalVisible(false)}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setIsChartModalVisible(false)}
          >
            <View style={styles.modalBackdrop} />
          </Pressable>

          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Budget Overview</Text>
              <TouchableOpacity
                onPress={() => setIsChartModalVisible(false)}
                style={styles.modalCloseButton}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCloseButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScrollContent}
              style={styles.modalScroll}
            >
              <View style={styles.modalChartPlaceholder}>
                <View style={styles.chartContainer}>
                  <Svg width={size} height={size}>
                    <Circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      stroke={colors.border}
                      strokeWidth={strokeWidth}
                      fill="none"
                    />
                    {totalSpent > 0 &&
                      segments.map((seg) => (
                        <Circle
                          key={seg.key}
                          cx={size / 2}
                          cy={size / 2}
                          r={radius}
                          stroke={seg.stroke}
                          strokeWidth={strokeWidth}
                          strokeDasharray={[seg.strokeLength, circumference]}
                          strokeDashoffset={0}
                          transform={`rotate(${seg.angle} ${size / 2} ${size / 2})`}
                          fill="none"
                        />
                      ))}
                  </Svg>
                  <View style={styles.chartCenterTextContainer}>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={styles.chartAmount}>
                      {budgetSummary.formattedPeriodTotalSpent ?? budgetSummary.formattedTotalExpenses ?? '$0'}
                    </Text>
                    <Text style={styles.chartText}>Spent</Text>
                  </View>
                </View>

                {activeCategories.length > 0 && (
                  <View style={styles.breakdownWrapper}>
                    <TouchableOpacity
                      style={styles.collapseHeader}
                      onPress={() => setIsExpanded(!isExpanded)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.collapseHeaderText}>
                        Category Breakdown {isExpanded ? '▲' : '▼'}
                      </Text>
                      {isExpanded && (
                        <Text style={styles.collapseSubText}>
                          Hold category to preview transactions
                        </Text>
                      )}
                    </TouchableOpacity>
                    {isExpanded && (
                      <View style={styles.breakdownGrid}>
                        {activeCategories.map((cat) => (
                          <View
                            key={cat.id}
                            {...panResponder.panHandlers}
                            onTouchStart={() => {
                              activeCategoryRef.current = cat;
                            }}
                            style={styles.breakdownItem}
                          >
                            <View style={styles.breakdownLeft}>
                              <View style={[styles.breakdownDot, { backgroundColor: cat.color }]} />
                              <Text numberOfLines={1} style={styles.breakdownCategoryName}>
                                {cat.title}
                              </Text>
                            </View>
                            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.breakdownAmount}>
                              {cat.formattedSpent}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}
              </View>
            </ScrollView>
          </View>

          {/* Page 1 hold-to-preview category transactions overlay (inside the Modal structure) */}
          {activePopupCategory && (
            <View style={styles.modalOverlayContainer} pointerEvents="none">
              <View style={styles.modalPopupCard}>
                <View style={styles.popupTitleContainer}>
                  <View style={[styles.popupDot, { backgroundColor: activePopupCategory.color }]} />
                  <Text numberOfLines={1} style={styles.popupTitle}>
                    {activePopupCategory.title} Transactions
                  </Text>
                </View>
                <Text style={styles.popupInstruction}>
                  Drag finger up/down while holding to scroll
                </Text>
                <ScrollView
                  ref={popupScrollRef}
                  style={[
                    styles.popupScroll,
                    {
                      height:
                        popupTransactions.length === 0
                          ? 60
                          : popupTransactions.length <= 6
                          ? popupTransactions.length * 40
                          : 6 * 40,
                    },
                  ]}
                  showsVerticalScrollIndicator={true}
                >
                  {popupTransactions.length > 0 ? (
                    popupTransactions.map((t) => (
                      <View key={t.id} style={styles.transactionRow}>
                        <Text numberOfLines={1} style={styles.transactionTitle}>
                          {t.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.transactionAmount}>
                          {formatTransactionAmount(t.amountValue, t.category, t.type)}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.popupEmptyText}>No transactions in this category</Text>
                  )}
                </ScrollView>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
});

export default BudgetOverview;

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
  container: {
    marginHorizontal: -24,
    gap: spacing.sm,
  },
  pageContainer: {
    gap: spacing.sm,
    paddingHorizontal: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  chartPlaceholder: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  chartContainer: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  chartCenterTextContainer: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
  },
  chartAmount: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '900',
  },
  chartText: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  categories: {
    gap: spacing.sm,
  },
  categoriesBoxOuter: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    alignSelf: 'stretch',
    marginBottom: spacing.xs,
  },
  categoriesBoxInner: {
    borderRadius: radii.lg,
    padding: 0,
    overflow: 'hidden',
    width: '100%',
  },
  categoryRow: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  categoryRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  categoryRowWithScroll: {
    paddingRight: 28,
  },
  rowWarning: {
    backgroundColor: isDark ? colors.amberSoft : '#FFFBEB',
  },
  rowReached: {
    backgroundColor: isDark ? colors.redSoft : '#FEF2F2',
  },
  rowOverspent: {
    backgroundColor: isDark ? colors.redSoft : '#FEF2F2',
  },
  customScrollbarTrack: {
    width: 4,
    backgroundColor: '#E8F5E9',
    borderRadius: 2,
    position: 'absolute',
    right: 8,
    top: 0,
    overflow: 'hidden',
  },
  customScrollbarKnob: {
    width: 4,
    backgroundColor: colors.primary,
    borderRadius: 2,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  categoryCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
    marginRight: spacing.sm,
  },
  categoryDot: {
    width: 24,
    height: 24,
    borderRadius: 8,
  },
  categoryTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    flexShrink: 1,
  },
  remainingText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
    flexShrink: 1,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: isDark ? colors.border : colors.surfaceMuted,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  categoryDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  detailsTextSpent: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
    marginRight: spacing.sm,
  },
  boldText: {
    fontWeight: '800',
    color: colors.navy,
  },
  detailsTextLimit: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  boldTextNavy: {
    fontWeight: '800',
    color: colors.navy,
  },
  breakdownWrapper: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  collapseHeader: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.md,
  },
  collapseHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  collapseSubText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 2,
    letterSpacing: 0.3,
  },
  breakdownGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    rowGap: spacing.sm,
    columnGap: spacing.sm,
    alignSelf: 'stretch',
  },
  breakdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    width: '48%',
  },
  breakdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    marginRight: spacing.xs,
  },
  breakdownDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  breakdownCategoryName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    flexShrink: 1,
  },
  breakdownAmount: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.navy,
  },

  popupTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
    marginBottom: spacing.sm,
  },
  popupDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  popupTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.navy,
  },
  popupScroll: {
    flexGrow: 0,
  },
  transactionRow: {
    height: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
  },
  transactionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
    marginRight: spacing.sm,
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.navy,
  },
  popupEmptyText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  popupInstruction: {
    fontSize: 10,
    fontStyle: 'italic',
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  cardWarning: {
    backgroundColor: isDark ? colors.amberSoft : '#FFFBEB',
    borderColor: isDark ? colors.amberBorder : '#FCD34D',
  },
  cardReached: {
    backgroundColor: isDark ? colors.redSoft : '#FEF2F2',
    borderColor: isDark ? colors.redBorder : '#FCA5A5',
  },
  cardOverspent: {
    backgroundColor: isDark ? colors.redSoft : '#FEF2F2',
    borderColor: isDark ? colors.redBorder : '#FCA5A5',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isDark ? colors.redSoft : '#FEF2F2',
    borderColor: isDark ? colors.redBorder : '#FCA5A5',
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  warningBannerText: {
    color: isDark ? colors.red : '#991B1B',
    fontSize: 13,
    fontWeight: '700',
  },
  // Savings Allocation Page styling
  allocDetailContainer: {
    gap: spacing.sm,
  },
  allocDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  allocDetailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  allocDot: {
    width: 12,
    height: 12,
    borderRadius: 4,
  },
  allocDetailText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  allocTextWrapper: {
    flex: 1,
  },
  allocDetailSubtitle: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  allocDetailValue: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.navy,
  },
  // Goal Timeline Page styling
  goalsListContainer: {
    gap: spacing.md,
  },
  goalItemCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.card,
  },
  goalItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  goalItemTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  goalTextWrapper: {
    flex: 1,
  },
  goalPlaceholderIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  goalPlaceholderIcon: {
    fontSize: 18,
  },
  goalItemName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.navy,
  },
  goalItemPriority: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  goalItemProgressContainer: {
    gap: 4,
  },
  goalItemProgressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: isDark ? colors.border : colors.surfaceMuted,
    overflow: 'hidden',
  },
  goalItemProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  goalItemProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalItemAmount: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  goalItemProgressPct: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.navy,
  },
  goalItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  goalItemDaysLeft: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  goalItemDailySave: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
    flexShrink: 1,
  },
  emptyGoalsList: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
    ...shadows.card,
  },
  emptyGoalsText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.navy,
  },
  emptyGoalsSubtext: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
    textAlign: 'center',
  },
  goalFooterRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    justifyContent: 'flex-end',
  },
  inlineAddBtn: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.primary,
    borderWidth: 1,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineAddBtnText: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  completedActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
    gap: 8,
  },
  goalCompletedText: {
    color: colors.success || '#10B981',
    fontSize: 12,
    fontWeight: '700',
  },
  actionBtnCompleted: {
    backgroundColor: '#3B82F6',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnCompletedDisabled: {
    backgroundColor: '#10B981',
  },
  actionBtnCompletedText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  actionBtnDiscard: {
    backgroundColor: '#FFE7EB',
    borderColor: '#FDBCC5',
    borderWidth: 1,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnDiscardText: {
    color: '#D62F4C',
    fontSize: 11,
    fontWeight: '700',
  },
  headerContainer: {
    marginBottom: spacing.md,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  viewAllRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 6,
    paddingRight: 10,
  },
  viewAllText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  headerTitle: {
    color: colors.navy,
    fontSize: 19,
    fontWeight: '800',
  },
  tabBarContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginHorizontal: 24,
    marginBottom: spacing.md,
    position: 'relative',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  tabTextWrapper: {
    position: 'relative',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabText: {
    fontSize: 14.5,
    color: colors.textMuted,
    textAlign: 'center',
  },
  tabTextInactive: {
    fontWeight: '600',
  },
  tabTextActive: {
    fontWeight: '800',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -1,
    height: 3,
    backgroundColor: colors.primary,
    borderRadius: 1.5,
  },
  pageActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: spacing.xs,
    height: 20,
  },
  centeredViewAllContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  addActionText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingVertical: 4,
    paddingHorizontal: 14,
    gap: 6,
    marginRight: 10,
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
  modalCard: {
    width: '95%',
    maxWidth: 400,
    maxHeight: '80%',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '800',
  },
  modalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCloseButtonText: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  modalScroll: {
    width: '100%',
  },
  modalScrollContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  modalChartPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlayContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 31, 51, 0.85)',
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPopupCard: {
    width: '90%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    elevation: 5,
  },
  goalCardSelected: {
    borderColor: colors.primary,
    backgroundColor: isDark ? colors.surfaceMuted : '#FAFDFB',
  },
  checkboxContainer: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    alignSelf: 'center',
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
});
};
