import { useEffect, useState, useRef, forwardRef, useImperativeHandle } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Animated, Dimensions, SafeAreaView } from 'react-native';

import AppHeader from '../components/AppHeader';
import { formatMoney, getCategoryPeriodStart, formatDailyRate } from '../data/dashboardData';
import { colors, radii, shadows, spacing } from '../theme/theme';

const windowWidth = Dimensions.get('window').width;
const cardWidth = windowWidth - 48; // Centers the card matching the 24px layout margin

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

// Animated Progress Bar Component
const BudgetProgressBar = ({ percentVal, color }) => {
  const animatedWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: Math.min(100, Math.max(0, percentVal)),
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [percentVal]);

  const widthInterpolation = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={progressBarStyles.container}>
      <Animated.View style={[progressBarStyles.bar, { width: widthInterpolation, backgroundColor: color }]} />
    </View>
  );
};

const progressBarStyles = StyleSheet.create({
  container: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    width: '100%',
    marginVertical: spacing.xs,
  },
  bar: {
    height: '100%',
    borderRadius: 4,
  },
});

const BudgetCenterScreen = forwardRef(function BudgetCenterScreen({
  categories = [],
  categorySummaries = [],
  budgetSummary = {},
  incomeSchedule = {},
  transactions = [],
  accounts = [],
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onDeleteTransaction,
  onOpenProfile,
  onOpenSettings,
  onAddExpensePress,
  pendingNavigation,
  onClearPendingNavigation,
  onShowToast,
}, ref) {
  // Navigation & Interactive Filters State
  const [activeFilter, setActiveFilter] = useState('All');
  const [expandedCategoryId, setExpandedCategoryId] = useState(null);
  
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

  // Selection Mode State (Configuration List)
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState(new Set());

  // Carousel Animation State
  const scrollX = useRef(new Animated.Value(0)).current;

  // Future-Proof Accordion State
  const [isFutureExpanded, setIsFutureExpanded] = useState(false);

  // Budget Details View Modal State
  const [selectedDetailsCategoryId, setSelectedDetailsCategoryId] = useState(null);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const [isDetailsFutureExpanded, setIsDetailsFutureExpanded] = useState(false);

  // Scrollview scroll ref to scroll elements into view
  const scrollViewRef = useRef(null);

  // Reference mapping of vertical card layouts
  const cardLayouts = useRef({});
  const cardRefs = useRef({});
  const containerY = useRef(0);

  // Attention animation values
  const [highlightedCategoryId, setHighlightedCategoryId] = useState(null);
  const highlightAnim = useRef(new Animated.Value(0)).current;

  // Adjust Limit Popup state
  const [isAdjustLimitModalVisible, setIsAdjustLimitModalVisible] = useState(false);
  const [adjustLimitCategoryId, setAdjustLimitCategoryId] = useState(null);
  const [adjustLimitAmount, setAdjustLimitAmount] = useState('0');
  const [adjustLimitError, setAdjustLimitError] = useState('');

  // Map accounts to labels for fast lookups
  const accountLabels = accounts.reduce((acc, a) => ({ ...acc, [a.id]: a.title }), {});

  // Expose the openAddCategory and scrollToTop methods via imperative handle
  useImperativeHandle(ref, () => ({
    openAddCategory,
    scrollToTop() {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }
  }));

  // Reusable Navigate, Auto-expand, Centered Scroll and Pulse Highlight Helper
  const handleViewBudgetPress = (targetIdOrName) => {
    if (!targetIdOrName) return;

    // 1. Identify the target budget category
    let summary = categorySummaries.find(
      c => c.id === targetIdOrName || (c.title && c.title.trim().toLowerCase() === String(targetIdOrName).trim().toLowerCase())
    );

    // If not found in summaries, lookup in configuration category list
    if (!summary) {
      const category = categories.find(
        cat => cat.id === targetIdOrName || (cat.title && cat.title.trim().toLowerCase() === String(targetIdOrName).trim().toLowerCase())
      );
      if (category) {
        summary = categorySummaries.find(c => c.id === category.id);
      }
    }

    // Edge Case: target no longer exists
    if (!summary) {
      if (onShowToast) {
        onShowToast('Budget not found.');
      } else {
        Alert.alert('Error', 'Budget not found.');
      }
      return;
    }

    const categoryId = summary.id;
    const isAlreadyVisibleAndExpanded = expandedCategoryId === categoryId;

    console.log(`[FinTrack] --- View Budget Navigation Triggered ---`);
    console.log(`[FinTrack] Requested budget name: "${summary.title}" (ID: ${categoryId})`);

    // Log every stored layout position
    console.log('[FinTrack] Stored layout positions before scroll:');
    Object.keys(cardLayouts.current).forEach(id => {
      const cat = categories.find(c => c.id === id);
      const name = cat ? cat.title : id;
      const relY = cardLayouts.current[id];
      const absY = relY + containerY.current;
      console.log(`  - Category: "${name}", Relative Y: ${relY}, Absolute Y: ${absY}`);
    });

    // 2. Dynamically resolve active filter chip fallback visibility
    const status = getBudgetStatus(summary.spent, summary.limit);
    let isVisible = activeFilter === 'All';
    if (activeFilter === 'Healthy' && (status.label === 'Healthy' || status.label === 'Unused')) {
      isVisible = true;
    }
    if (activeFilter === 'Near Limit' && (status.label === 'Near Limit' || status.label === 'Warning')) {
      isVisible = true;
    }
    if (activeFilter === 'Overspent' && status.label === 'Overspent') {
      isVisible = true;
    }
    if (activeFilter === 'Unused' && status.label === 'Unused') {
      isVisible = true;
    }

    if (!isVisible) {
      console.log(`[FinTrack] Target card is hidden under active filter "${activeFilter}". Switching to "${status.label}" status.`);
      if (status.label === 'Healthy') {
        setActiveFilter('Healthy');
      } else if (status.label === 'Near Limit' || status.label === 'Warning') {
        setActiveFilter('Near Limit');
      } else if (status.label === 'Overspent') {
        setActiveFilter('Overspent');
      } else if (status.label === 'Unused') {
        setActiveFilter('Unused');
      }
    }

    // 3. Exclusively expand target card and collapse others
    setExpandedCategoryId(categoryId);

    // Reusable Pulse Highlight triggers
    const triggerHighlightPulse = () => {
      setHighlightedCategoryId(categoryId);
      highlightAnim.setValue(0);
      Animated.sequence([
        Animated.timing(highlightAnim, {
          toValue: 1,
          duration: 350,
          useNativeDriver: false,
        }),
        Animated.timing(highlightAnim, {
          toValue: 0,
          duration: 650,
          useNativeDriver: false,
        })
      ]).start(() => {
        setHighlightedCategoryId(null);
      });
    };

    // 4. Wait for state update and layout pass, then measure & scroll
    requestAnimationFrame(() => {
      setTimeout(() => {
        const targetCardRef = cardRefs.current[categoryId];
        if (targetCardRef && scrollViewRef.current) {
          // Native measureLayout call to get precise Y relative to grandparent ScrollView
          targetCardRef.measureLayout(
            scrollViewRef.current,
            (x, y, width, height) => {
              const windowHeight = Dimensions.get('window').height;
              const targetY = Math.max(0, y - (windowHeight / 2) + (height / 2));
              
              console.log(`[FinTrack] Resolved Layout Y: ${y} (relative to ScrollView), height: ${height}`);
              console.log(`[FinTrack] Final scrollTo Y: ${targetY}`);

              if (isAlreadyVisibleAndExpanded) {
                console.log(`[FinTrack] Card already visible and expanded. Triggering highlight without scrolling.`);
                triggerHighlightPulse();
              } else {
                scrollViewRef.current.scrollTo({ y: targetY, animated: true });
                triggerHighlightPulse();
              }
            },
            (error) => {
              console.warn('[FinTrack] measureLayout failed, using fallback:', error);
              // Fallback calculation using relative coordinate + container offset
              const localY = cardLayouts.current[categoryId];
              if (localY !== undefined && scrollViewRef.current) {
                const absY = localY + containerY.current;
                const windowHeight = Dimensions.get('window').height;
                const targetY = Math.max(0, absY - (windowHeight / 2) + 120);
                
                console.log(`[FinTrack] Fallback Resolved Layout Y: ${absY}`);
                console.log(`[FinTrack] Fallback scrollTo Y: ${targetY}`);

                if (isAlreadyVisibleAndExpanded) {
                  triggerHighlightPulse();
                } else {
                  scrollViewRef.current.scrollTo({ y: targetY, animated: true });
                  triggerHighlightPulse();
                }
              } else {
                triggerHighlightPulse();
              }
            }
          );
        } else {
          console.warn('[FinTrack] targetCardRef or scrollViewRef is missing.');
          triggerHighlightPulse();
        }
      }, 120);
    });
  };

  // Handle cross-screen navigation triggers (e.g. from Dashboard Focus chips)
  useEffect(() => {
    if (pendingNavigation) {
      const { categoryId, categoryName, scrollToBudgetsList } = pendingNavigation;
      
      const timer = setTimeout(() => {
        if (categoryId) {
          handleViewBudgetPress(categoryId);
        } else if (categoryName) {
          handleViewBudgetPress(categoryName);
        } else if (scrollToBudgetsList) {
          if (scrollViewRef.current && containerY.current > 0) {
            scrollViewRef.current.scrollTo({ y: containerY.current - 10, animated: true });
          }
        }
        if (onClearPendingNavigation) {
          onClearPendingNavigation();
        }
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [pendingNavigation]);

  // Prediction Helper calculation
  const calculateCategoryPrediction = (summary, category) => {
    if (!summary || !category || summary.limit <= 0) return null;

    const frequency = category.frequency || 'Monthly';
    const periodStart = getCategoryPeriodStart(frequency);
    const today = new Date();
    
    const msInDay = 24 * 60 * 60 * 1000;
    const startMs = periodStart.getTime();
    const todayMs = today.getTime();
    const daysElapsed = Math.max(1, Math.ceil((todayMs - startMs) / msInDay));

    let totalDays = 30;
    if (frequency === 'Weekly') {
      totalDays = 7;
    } else if (frequency === 'Bi-Weekly') {
      totalDays = 14;
    } else if (frequency === 'Yearly') {
      totalDays = 365;
    } else {
      totalDays = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 0).getDate();
    }

    const daysRemaining = Math.max(0, totalDays - daysElapsed);
    const spent = summary.spent || 0;
    const limit = summary.limit || 0;

    const dailySpendRate = spent / daysElapsed;
    const predictedMonthEnd = dailySpendRate * totalDays;
    const likelyOverspend = Math.max(0, predictedMonthEnd - limit);
    const recommendedDailySpend = daysRemaining > 0 ? Math.max(0, (limit - spent) / daysRemaining) : 0;

    return {
      predictedMonthEnd: Math.round(predictedMonthEnd),
      likelyOverspend: Math.round(likelyOverspend),
      recommendedDailySpend,
      daysRemaining,
      daysElapsed,
      totalDays,
    };
  };

  // Status mapping logic
  const getBudgetStatus = (spent, limit) => {
    if (limit <= 0) {
      return {
        label: 'Unused',
        color: colors.textMuted,
        bg: '#F1F5F9',
        textCol: '#475569',
      };
    }
    if (spent === 0) {
      return {
        label: 'Unused',
        color: colors.textMuted,
        bg: '#F1F5F9',
        textCol: '#475569',
      };
    }
    if (spent > limit) {
      return {
        label: 'Overspent',
        color: colors.red,
        bg: '#FFE7EB',
        textCol: '#D62F4C',
      };
    }
    if (spent >= limit * 0.9) {
      return {
        label: 'Warning',
        color: '#F97316', // Orange
        bg: '#FFEDD5',
        textCol: '#C2410C',
      };
    }
    if (spent >= limit * 0.8) {
      return {
        label: 'Near Limit',
        color: colors.amber, // Yellow
        bg: '#FEF3C7',
        textCol: '#B45309',
      };
    }
    return {
      label: 'Healthy',
      color: colors.primary, // Green
      bg: '#DDF7EA',
      textCol: '#0F766E',
    };
  };

  // Metric aggregates for active budgets (limit > 0)
  const activeBudgets = categorySummaries.filter(c => c.limit > 0);
  
  let healthyCount = 0;
  let nearLimitCount = 0;
  let overspentCount = 0;
  let totalOverspent = 0;

  activeBudgets.forEach(c => {
    const status = getBudgetStatus(c.spent, c.limit);
    if (status.label === 'Healthy' || status.label === 'Unused') {
      healthyCount++;
    } else if (status.label === 'Near Limit' || status.label === 'Warning') {
      nearLimitCount++;
    } else if (status.label === 'Overspent') {
      overspentCount++;
      totalOverspent += Math.max(0, c.spent - c.limit);
    }
  });

  const totalBudget = activeBudgets.reduce((sum, c) => sum + c.limit, 0);
  const totalSpent = activeBudgets.reduce((sum, c) => sum + c.spent, 0);
  const totalRemaining = totalBudget - totalSpent;

  // Calculate Overall Health Percentage
  const healthPercentage = totalBudget > 0 
    ? Math.max(0, 100 - Math.round((totalOverspent / totalBudget) * 100))
    : 100;

  // Determine all active alerts
  const getBudgetAlerts = () => {
    if (activeBudgets.length === 0) {
      return [{
        type: 'healthy',
        title: 'All budgets are currently healthy.',
      }];
    }

    const alertsList = [];

    activeBudgets.forEach(c => {
      const status = getBudgetStatus(c.spent, c.limit);
      if (status.label === 'Overspent') {
        const category = categories.find(cat => cat.id === c.id);
        const prediction = calculateCategoryPrediction(c, category);
        alertsList.push({
          type: 'overspent',
          id: c.id,
          title: `${c.title} budget is overspent!`,
          categoryTitle: c.title,
          message: `${c.title} budget is overspent`,
          likelyOverspend: c.spent - c.limit,
          recommendedDaily: 0,
          prediction,
          severity: 3,
          sortValue: c.spent - c.limit,
        });
      } else if (status.label === 'Warning') {
        const category = categories.find(cat => cat.id === c.id);
        const prediction = calculateCategoryPrediction(c, category);
        alertsList.push({
          type: 'warning',
          id: c.id,
          title: `${c.title} budget is near limit!`,
          categoryTitle: c.title,
          message: `${c.title} budget is ${c.percentVal}% used`,
          likelyOverspend: prediction?.likelyOverspend || 0,
          recommendedDaily: prediction?.recommendedDailySpend || 0,
          prediction,
          severity: 2,
          sortValue: c.percentVal,
        });
      } else if (status.label === 'Near Limit') {
        const category = categories.find(cat => cat.id === c.id);
        const prediction = calculateCategoryPrediction(c, category);
        alertsList.push({
          type: 'near_limit',
          id: c.id,
          title: `${c.title} budget is nearing limit.`,
          categoryTitle: c.title,
          message: `${c.title} budget is ${c.percentVal}% used`,
          likelyOverspend: prediction?.likelyOverspend || 0,
          recommendedDaily: prediction?.recommendedDailySpend || 0,
          prediction,
          severity: 1,
          sortValue: c.percentVal,
        });
      }
    });

    if (alertsList.length === 0) {
      return [{
        type: 'healthy',
        title: 'All budgets are currently healthy.',
      }];
    }

    // Sort alerts: severity descending (overspent > warning > near_limit), then sortValue descending
    alertsList.sort((a, b) => {
      if (b.severity !== a.severity) {
        return b.severity - a.severity;
      }
      return b.sortValue - a.sortValue;
    });

    return alertsList;
  };

  const alerts = getBudgetAlerts();

  // Generate dynamic insights for carousel
  const generateDynamicInsights = () => {
    const list = [];
    if (activeBudgets.length === 0) return [];

    // 1. Healthiest budget
    const healthyBudgets = activeBudgets.filter(c => c.spent > 0 && c.spent < c.limit * 0.8);
    if (healthyBudgets.length > 0) {
      healthyBudgets.sort((a, b) => (a.spent / a.limit) - (b.spent / b.limit));
      const best = healthyBudgets[0];
      list.push({
        id: 'healthiest',
        icon: '🟢',
        title: 'Healthiest Budget',
        description: `"${best.title}" is currently your healthiest budget, utilized at only ${best.percentVal}%.`,
        benefit: `Remaining: ${formatMoney(best.limit - best.spent)} available.`,
        actionLabel: `View ${best.title}`,
        action: () => {
          setSelectedDetailsCategoryId(best.id);
          setShowAllTransactions(false);
          setIsDetailsFutureExpanded(false);
        },
      });
    }

    // 2. Warning / Closest to overspending
    const warningList = activeBudgets.filter(c => c.spent >= c.limit * 0.8 && c.spent <= c.limit);
    if (warningList.length > 0) {
      warningList.sort((a, b) => b.percentVal - a.percentVal);
      const worst = warningList[0];
      const category = categories.find(cat => cat.id === worst.id);
      const prediction = calculateCategoryPrediction(worst, category);
      list.push({
        id: 'closest_overspend',
        icon: '🟡',
        title: 'Budget Alert',
        description: `"${worst.title}" will likely exceed limit. Est. Month End: ${formatMoney(prediction?.predictedMonthEnd || 0)}.`,
        benefit: `Recommended Daily: Stay below ${formatMoney(prediction?.recommendedDailySpend || 0)}/day.`,
        actionLabel: `Adjust ${worst.title}`,
        action: () => openEditCategory(category),
      });
    }

    // 3. Largest remaining budget
    const remainingBudgets = activeBudgets.filter(c => c.limit - c.spent > 0);
    if (remainingBudgets.length > 0) {
      remainingBudgets.sort((a, b) => (b.limit - b.spent) - (a.limit - a.spent));
      const largest = remainingBudgets[0];
      list.push({
        id: 'largest_remaining',
        icon: '💰',
        title: 'Available Funds',
        description: `You still have a significant amount of money left in your "${largest.title}" budget.`,
        benefit: `Available: ${formatMoney(largest.limit - largest.spent)} ready for use.`,
        actionLabel: `View ${largest.title}`,
        action: () => {
          handleViewBudgetPress(largest.id);
        },
      });
    }

    // 4. Highest spending category
    const spentBudgets = [...categorySummaries].filter(c => c.spent > 0);
    if (spentBudgets.length > 0) {
      spentBudgets.sort((a, b) => b.spent - a.spent);
      const highest = spentBudgets[0];
      const totalS = categorySummaries.reduce((sum, c) => sum + c.spent, 0);
      const percentage = totalS > 0 ? Math.round((highest.spent / totalS) * 100) : 0;
      list.push({
        id: 'highest_spending',
        icon: '📊',
        title: 'Highest Spending',
        description: `"${highest.title}" accounts for the largest share of your expenses this period.`,
        benefit: `Spent: ${formatMoney(highest.spent)} (${percentage}% of total).`,
        actionLabel: `View ${highest.title}`,
        action: () => {
          handleViewBudgetPress(highest.id);
        },
      });
    }

    return list;
  };

  const insightsList = generateDynamicInsights();

  // Category Configuration Functions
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
      setExpandedCategoryId((prev) => (prev === item.id ? null : item.id));
    }
  };

  const handleCancelSelection = () => {
    setIsSelectionMode(false);
    setSelectedCategoryIds(new Set());
  };

  const handleBulkDelete = () => {
    if (selectedCategoryIds.size === 0) return;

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
    if (!editingCategoryId) return;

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
              setSelectedDetailsCategoryId(null);
            }
          },
        },
      ]
    );
  };

  // Render Detailed Bottom Sheet view inside a Modal
  const renderBudgetDetailsModal = () => {
    if (!selectedDetailsCategoryId) return null;

    const summary = categorySummaries.find(c => c.id === selectedDetailsCategoryId);
    if (!summary) return null;

    const category = categories.find(c => c.id === selectedDetailsCategoryId) || {};
    const spent = summary.spent || 0;
    const limit = summary.limit || 0;
    const remaining = summary.remaining || 0;
    const percentVal = summary.percentVal || 0;
    const status = getBudgetStatus(spent, limit);
    const prediction = calculateCategoryPrediction(summary, category);

    // Calculate days left in cycle
    const frequency = category.frequency || 'Monthly';
    const periodStart = getCategoryPeriodStart(frequency);
    const today = new Date();
    const msInDay = 24 * 60 * 60 * 1000;
    const startMs = periodStart.getTime();
    const todayMs = today.getTime();
    const daysElapsed = Math.max(1, Math.ceil((todayMs - startMs) / msInDay));

    let totalDays = 30;
    if (frequency === 'Weekly') totalDays = 7;
    else if (frequency === 'Bi-Weekly') totalDays = 14;
    else if (frequency === 'Yearly') totalDays = 365;
    else totalDays = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 0).getDate();

    const daysRemaining = Math.max(0, totalDays - daysElapsed);

    // Transaction filters
    const catTransactions = transactions.filter(t => t.category === category.id);
    
    // Quick stats values
    const largestTransaction = catTransactions.length > 0
      ? catTransactions.reduce((max, t) => t.amountValue > max.amountValue ? t : max, catTransactions[0])
      : null;

    const averageSpendPerDay = daysElapsed > 0 ? spent / daysElapsed : 0;
    const recommendedDailySpend = prediction?.recommendedDailySpend || 0;

    return (
      <Modal
        animationType="slide"
        transparent={false}
        visible={!!selectedDetailsCategoryId}
        onRequestClose={() => setSelectedDetailsCategoryId(null)}
      >
        <SafeAreaView style={styles.detailsSafeArea}>
          {/* Header Row */}
          <View style={styles.detailsHeader}>
            <View style={styles.detailsHeaderLeft}>
              <View style={[styles.categoryIconCircle, { backgroundColor: summary.color, width: 44, height: 44, borderRadius: 22 }]}>
                <Text style={[styles.categoryIconLetter, { fontSize: 18 }]}>
                  {(category.title || 'C').substring(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} ellipsizeMode="tail" style={styles.detailsCategoryTitle}>
                  {summary.title}
                </Text>
                <Text style={styles.detailsCategorySub}>
                  {frequency} reset cycle
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                <Text style={[styles.statusBadgeText, { color: status.textCol }]}>
                  {status.label}
                </Text>
              </View>
              <Pressable
                onPress={() => setSelectedDetailsCategoryId(null)}
                style={styles.detailsCloseButton}
              >
                <Text style={styles.detailsCloseText}>✕</Text>
              </Pressable>
            </View>
          </View>

          {/* Details Body Container */}
          <ScrollView 
            style={styles.detailsScroll}
            contentContainerStyle={styles.detailsContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Unused budget notification */}
            {spent === 0 && (
              <View style={styles.unusedBudgetBadge}>
                <Text style={styles.unusedBudgetText}>
                  ℹ️ This budget hasn't been used during the current cycle.
                </Text>
              </View>
            )}

            {/* Progress Card */}
            <View style={styles.detailsProgressCard}>
              <View style={styles.detailsProgressHeader}>
                <Text style={styles.detailsProgressText}>Category Budget Progress</Text>
                <Text style={styles.detailsProgressPercentage}>{percentVal}% Used</Text>
              </View>

              <BudgetProgressBar percentVal={percentVal} color={summary.color} />

              <View style={styles.detailsProgressFinancials}>
                <View style={styles.detailsFinancialCol}>
                  <Text style={styles.detailsFinancialLabel}>Budget Limit</Text>
                  <Text style={styles.detailsFinancialValue}>{formatMoney(limit)}</Text>
                </View>
                <View style={styles.detailsFinancialCol}>
                  <Text style={styles.detailsFinancialLabel}>Spent</Text>
                  <Text style={styles.detailsFinancialValue}>{formatMoney(spent)}</Text>
                </View>
                <View style={styles.detailsFinancialCol}>
                  <Text style={styles.detailsFinancialLabel}>Remaining</Text>
                  <Text style={[styles.detailsFinancialValue, { color: remaining >= 0 ? colors.primaryDark : colors.red }]}>
                    {formatMoney(remaining)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Three Quick Actionable Stats Row */}
            <View style={styles.quickStatsRow}>
              <View style={styles.quickStatCard}>
                <Text style={styles.quickStatIcon}>📅</Text>
                <Text style={styles.quickStatLabel}>Days Left</Text>
                <Text style={styles.quickStatValue}>{daysRemaining} days</Text>
              </View>
              <View style={styles.quickStatCard}>
                <Text style={styles.quickStatIcon}>💸</Text>
                <Text style={styles.quickStatLabel}>Safe / Day</Text>
                <Text style={styles.quickStatValue}>
                  {daysRemaining > 0 ? `${formatMoney(recommendedDailySpend)}/day` : '$0/day'}
                </Text>
              </View>
              <View style={styles.quickStatCard}>
                <Text style={styles.quickStatIcon}>🔥</Text>
                <Text style={styles.quickStatLabel}>Largest Expense</Text>
                <Text numberOfLines={1} ellipsizeMode="tail" style={styles.quickStatValue}>
                  {largestTransaction 
                    ? `${largestTransaction.title} · ${formatMoney(largestTransaction.amountValue)}` 
                    : 'None'}
                </Text>
              </View>
            </View>

            {/* Budget Analytics Section */}
            <View style={styles.detailsSectionCard}>
              <Text style={styles.detailsSectionTitle}>📊 Budget Analytics</Text>
              
              <View style={styles.analyticsGrid}>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Budget Limit</Text>
                  <Text style={styles.analyticsValue}>{formatMoney(limit)}</Text>
                </View>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Total Spent</Text>
                  <Text style={styles.analyticsValue}>{formatMoney(spent)}</Text>
                </View>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Remaining Budget</Text>
                  <Text style={[styles.analyticsValue, { color: remaining >= 0 ? colors.primaryDark : colors.red }]}>
                    {formatMoney(remaining)}
                  </Text>
                </View>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Days in Cycle</Text>
                  <Text style={styles.analyticsValue}>{daysRemaining} left ({daysElapsed} elapsed)</Text>
                </View>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Average / Day</Text>
                  <Text style={styles.analyticsValue}>{formatMoney(averageSpendPerDay)}/day</Text>
                </View>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Safe spend per day</Text>
                  <Text style={[styles.analyticsValue, { color: colors.primaryDark }]}>
                    {daysRemaining > 0 ? `${formatMoney(recommendedDailySpend)}/day` : 'Stop spending'}
                  </Text>
                </View>
              </View>

              <View style={styles.forecastBox}>
                <Text style={styles.forecastTitle}>🔮 Spending Forecast</Text>
                {spent > 0 && prediction ? (
                  <View style={{ gap: spacing.xs }}>
                    <View style={styles.forecastRow}>
                      <Text style={styles.forecastLabel}>Forecasted Month-End</Text>
                      <Text style={styles.forecastValue}>{formatMoney(prediction.predictedMonthEnd)}</Text>
                    </View>
                    {prediction.likelyOverspend > 0 && (
                      <View style={styles.forecastRow}>
                        <Text style={styles.forecastLabel}>Projected Overspend</Text>
                        <Text style={[styles.forecastValue, { color: colors.red }]}>
                          {formatMoney(prediction.likelyOverspend)}
                        </Text>
                      </View>
                    )}
                  </View>
                ) : (
                  <Text style={styles.forecastEmptyText}>
                    Forecast will become available after spending activity.
                  </Text>
                )}
              </View>
            </View>

            {/* Spending Trend Placeholder */}
            <View style={styles.detailsSectionCard}>
              <Text style={styles.detailsSectionTitle}>📈 Spending Trend</Text>
              <View style={styles.comingSoonBox}>
                <Text style={styles.comingSoonText}>Spending Trend</Text>
                <Text style={styles.comingSoonSub}>(Coming Soon)</Text>
              </View>
            </View>

            {/* AI Budget Coach Collapsible Accordion */}
            <View style={styles.detailsSectionCard}>
              <Pressable 
                onPress={() => setIsDetailsFutureExpanded(!isDetailsFutureExpanded)}
                style={styles.detailsAccordionHeader}
              >
                <Text style={[styles.detailsSectionTitle, { marginBottom: 0 }]}>🤖 AI Budget Coach</Text>
                <View style={styles.soonBadge}>
                  <Text style={styles.soonBadgeText}>Soon</Text>
                </View>
                <Text style={styles.accordionArrow}>
                  {isDetailsFutureExpanded ? '−' : '+'}
                </Text>
              </Pressable>
              {isDetailsFutureExpanded && (
                <View style={styles.detailsAccordionBody}>
                  <Text style={styles.accordionBodyText}>
                    AI Coach insights and personalized tips will appear here once spending starts.
                  </Text>
                </View>
              )}
            </View>

            {/* Recent Category Transactions List */}
            <View style={styles.detailsSectionCard}>
              <View style={styles.transactionsHeaderRow}>
                <Text style={[styles.detailsSectionTitle, { marginBottom: 0 }]}>📜 Recent Transactions</Text>
                {catTransactions.length > 5 && (
                  <Pressable onPress={() => setShowAllTransactions(!showAllTransactions)}>
                    <Text style={styles.viewAllText}>
                      {showAllTransactions ? 'Show Less' : 'View All'}
                    </Text>
                  </Pressable>
                )}
              </View>

              <View style={{ marginTop: spacing.xs }}>
                {catTransactions.length === 0 ? (
                  <Text style={styles.noTransactionsText}>
                    No transactions have been recorded for this budget.
                  </Text>
                ) : (
                  (showAllTransactions ? catTransactions : catTransactions.slice(0, 5)).map((t) => {
                    const label = accountLabels[t.accountId] ?? 'Bank';
                    return (
                      <View key={t.id} style={styles.transactionRow}>
                        <View style={{ flex: 1, marginRight: spacing.md }}>
                          <Text numberOfLines={1} ellipsizeMode="tail" style={styles.transactionTitle}>
                            {t.title}
                          </Text>
                          <Text style={styles.transactionMeta}>
                            {t.date} · Account: {label}
                          </Text>
                        </View>
                        <Text style={styles.transactionAmount}>
                          {formatMoney(t.amountValue)}
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>
            </View>

            {/* Quick Actions Panel */}
            <View style={styles.detailsSectionCard}>
              <Text style={styles.detailsSectionTitle}>⚡ Quick Actions</Text>
              
              <View style={styles.actionsGrid}>
                <Pressable 
                  onPress={() => {
                    setSelectedDetailsCategoryId(null);
                    openEditCategory(category);
                  }}
                  style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
                >
                  <Text style={styles.actionBtnIcon}>✏️</Text>
                  <Text style={styles.actionBtnLabel}>Edit Budget</Text>
                </Pressable>
                
                <Pressable 
                  onPress={() => {
                    setSelectedDetailsCategoryId(null);
                    setAdjustLimitCategoryId(category.id);
                    setAdjustLimitAmount(String(category.budget || 0));
                    setAdjustLimitError('');
                    setIsAdjustLimitModalVisible(true);
                  }}
                  style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
                >
                  <Text style={styles.actionBtnIcon}>⚙️</Text>
                  <Text style={styles.actionBtnLabel}>Adjust Limit</Text>
                </Pressable>
                
                <Pressable 
                  onPress={() => {
                    if (onAddExpensePress) {
                      onAddExpensePress();
                    }
                  }}
                  style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
                >
                  <Text style={styles.actionBtnIcon}>➕</Text>
                  <Text style={styles.actionBtnLabel}>Add Expense</Text>
                </Pressable>
                
                <Pressable 
                  onPress={() => {
                    Alert.alert(
                      'Reset Budget Progress?',
                      `Are you sure you want to reset the spent progress for "${category.title}"? This will delete all transactions logged under this category for the current cycle.`,
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Reset Progress',
                          style: 'destructive',
                          onPress: () => {
                            const currentCycleStartMs = getCategoryPeriodStart(category.frequency || 'Monthly').getTime();
                            const txIdsToDelete = catTransactions
                              .filter(t => t.createdAt >= currentCycleStartMs)
                              .map(t => t.id);

                            if (txIdsToDelete.length > 0) {
                              if (onDeleteTransaction) {
                                onDeleteTransaction(txIdsToDelete);
                                onShowToast?.('Spending progress reset successfully.');
                              } else {
                                Alert.alert('Error', 'Transaction deletion handler not passed.');
                              }
                            } else {
                              onShowToast?.('No spending recorded to reset.');
                            }
                          },
                        },
                      ]
                    );
                  }}
                  style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
                >
                  <Text style={styles.actionBtnIcon}>🔄</Text>
                  <Text style={styles.actionBtnLabel}>Reset Budget</Text>
                </Pressable>
                
                <Pressable 
                  onPress={() => {
                    Alert.alert(
                      'Delete Category?',
                      'All budget limits for this category will be removed. Existing transactions will remain intact.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: () => {
                            const wasDeleted = onDeleteCategory(category.id);
                            if (wasDeleted) {
                              setSelectedDetailsCategoryId(null);
                            }
                          },
                        },
                      ]
                    );
                  }}
                  style={({ pressed }) => [styles.actionButton, styles.deleteActionButton, pressed && styles.pressed]}
                >
                  <Text style={styles.actionBtnIcon}>🗑️</Text>
                  <Text style={[styles.actionBtnLabel, { color: '#D62F4C' }]}>Delete Category</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  };

  const renderAdjustLimitPopup = () => {
    if (!isAdjustLimitModalVisible || !adjustLimitCategoryId) return null;

    const category = categories.find(c => c.id === adjustLimitCategoryId);
    if (!category) return null;

    const handleApplyAdjustLimit = () => {
      const budgetVal = adjustLimitAmount.trim();
      if (!budgetVal) {
        setAdjustLimitError('Enter a budget limit.');
        return;
      }

      const budget = Number(budgetVal);
      if (!Number.isFinite(budget) || budget < 0) {
        setAdjustLimitError('Enter a valid budget limit.');
        return;
      }

      const wasSaved = onUpdateCategory(category.id, {
        ...category,
        budget,
      });

      if (wasSaved) {
        setIsAdjustLimitModalVisible(false);
        setAdjustLimitError('');
        onShowToast?.(`Limit for "${category.title}" updated successfully.`);
      } else {
        setAdjustLimitError('Unable to update limit. Please try again.');
      }
    };

    return (
      <Modal
        animationType="fade"
        transparent
        visible={isAdjustLimitModalVisible}
        onRequestClose={() => setIsAdjustLimitModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsAdjustLimitModalVisible(false)} />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitleCentered}>Adjust Budget Limit</Text>
            <Text style={styles.modalSubtitleCentered}>
              Set new limit for <Text style={{ color: colors.primaryDark, fontWeight: '800' }}>{category.title}</Text>
            </Text>

            <TextInput
              value={adjustLimitAmount}
              onChangeText={(val) => {
                setAdjustLimitAmount(val);
                setAdjustLimitError('');
              }}
              keyboardType="decimal-pad"
              style={styles.modalInputCentered}
              autoFocus
            />

            {adjustLimitError ? (
              <Text style={styles.modalErrorTextCentered}>{adjustLimitError}</Text>
            ) : null}

            <View style={styles.quickAmountRow}>
              {['10', '50', '100', '500'].map((amt) => (
                <Pressable
                  key={amt}
                  onPress={() => {
                    const current = Number(adjustLimitAmount) || 0;
                    setAdjustLimitAmount(String(current + Number(amt)));
                    setAdjustLimitError('');
                  }}
                  style={({ pressed }) => [styles.quickAmountBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.quickAmountText}>+{formatMoney(Number(amt))}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.modalActionsCentered}>
              <Pressable
                onPress={() => {
                  setIsAdjustLimitModalVisible(false);
                  setAdjustLimitAmount('0');
                  setAdjustLimitError('');
                }}
                style={({ pressed }) => [
                  styles.modalBtnCentered,
                  styles.modalCancelBtnCentered,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.modalCancelBtnTextCentered}>Cancel</Text>
              </Pressable>

              <Pressable
                onPress={handleApplyAdjustLimit}
                style={({ pressed }) => [
                  styles.modalBtnCentered,
                  styles.modalSaveBtnCentered,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.modalSaveBtnTextCentered}>Apply</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    );
  };



  // Filter category summaries based on active selection
  const filteredCategorySummaries = categorySummaries.filter(c => {
    const status = getBudgetStatus(c.spent, c.limit);
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Healthy') return status.label === 'Healthy';
    if (activeFilter === 'Near Limit') return status.label === 'Near Limit' || status.label === 'Warning';
    if (activeFilter === 'Overspent') return status.label === 'Overspent';
    if (activeFilter === 'Unused') return status.label === 'Unused';
    return true;
  });

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Budget Center"
        subtitle="Command dashboard & health"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      
      {categories.length === 0 ? (
        <ScrollView contentContainerStyle={styles.emptyStateContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.emptyIllustrationCard}>
            <Text style={styles.emptyEmoji}>🎯</Text>
            <Text style={styles.emptyTitle}>No budgets created yet</Text>
            <Text style={styles.emptyDescription}>
              Creating a budget helps you understand where your money goes, stay on track, and achieve your financial goals without overspending.
            </Text>
            <Pressable onPress={openAddCategory} style={({ pressed }) => [styles.emptyCtaButton, pressed && styles.pressed]}>
              <Text style={styles.emptyCtaText}>Create First Budget</Text>
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <ScrollView 
          ref={scrollViewRef}
          contentContainerStyle={styles.content} 
          showsVerticalScrollIndicator={false}
        >
          {/* 2. Budget Overview Hero Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroHeader}>
              <Text style={styles.heroTitle}>Budget Overview</Text>
              <View style={styles.healthBadge}>
                <Text style={styles.healthLabel}>Overall Health</Text>
                <Text style={styles.healthValue}>{healthPercentage}%</Text>
              </View>
            </View>

            <View style={styles.statusCountsRow}>
              <Text style={styles.statusCountText}>🟢 Healthy: <Text style={styles.boldText}>{healthyCount}</Text></Text>
              <Text style={styles.statusCountText}>🟡 Near Limit: <Text style={styles.boldText}>{nearLimitCount}</Text></Text>
              <Text style={styles.statusCountText}>🔴 Overspent: <Text style={styles.boldText}>{overspentCount}</Text></Text>
            </View>

            <View style={styles.heroDivider} />

            <View style={styles.heroFinancialsRow}>
              <View style={styles.financialCol}>
                <Text style={styles.financialLabel}>Total Budget</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={styles.financialValue}>{formatMoney(totalBudget)}</Text>
              </View>
              <View style={styles.financialCol}>
                <Text style={styles.financialLabel}>Spent</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={styles.financialValue}>{formatMoney(totalSpent)}</Text>
              </View>
              <View style={styles.financialCol}>
                <Text style={styles.financialLabel}>Remaining</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.financialValue, { color: totalRemaining >= 0 ? colors.primaryDark : colors.red }]}>
                  {formatMoney(totalRemaining)}
                </Text>
              </View>
            </View>
          </View>

          {/* 3. Budget Alerts Card */}
          {alerts && alerts.length > 0 && (
            <View style={[
              styles.alertCard, 
              alerts[0].type === 'healthy' && styles.alertHealthyCard,
              alerts[0].type === 'near_limit' && { borderColor: '#FDE68A', backgroundColor: '#FFFDF5' },
              alerts[0].type === 'warning' && { borderColor: '#FDE68A', backgroundColor: '#FFFDF5' },
              alerts[0].type === 'overspent' && { borderColor: '#FCA5A5', backgroundColor: '#FFF1F2' },
            ]}>
              {alerts[0].type === 'healthy' ? (
                <Text style={styles.alertHealthyText}>✅ All budgets are currently healthy.</Text>
              ) : (
                <View>
                  <View style={styles.alertHeader}>
                    <Text style={styles.alertTitle}>
                      ⚠️ Budget Alerts ({alerts.length})
                    </Text>
                  </View>
                  
                  {(showAllAlerts ? alerts : alerts.slice(0, 2)).map((alert, index) => {
                    const isLast = index === (showAllAlerts ? alerts.length : Math.min(alerts.length, 2)) - 1;
                    const emoji = alert.type === 'overspent' ? '🔴' : alert.type === 'warning' ? '🟠' : '🟡';
                    return (
                      <View key={alert.id} style={[styles.alertItem, !isLast && styles.alertItemDivider]}>
                        <View style={styles.alertItemRow}>
                          <View style={styles.alertTextContainer}>
                            <Text style={styles.alertItemMessage}>
                              {emoji} {alert.message}
                            </Text>
                            <Text style={styles.alertItemSubtitle}>
                              {alert.type === 'overspent' 
                                ? `Overspent by ${formatMoney(alert.likelyOverspend)}. Recommended: Stop spending.`
                                : `Est. Overspend: ${formatMoney(alert.prediction?.likelyOverspend || 0)}. Recommended: Stay below ${formatMoney(alert.prediction?.recommendedDailySpend || 0)}/day.`
                              }
                            </Text>
                          </View>
                          <Pressable 
                            onPress={() => handleViewBudgetPress(alert.id)} 
                            style={({ pressed }) => [styles.alertRowBtn, pressed && styles.pressed]}
                          >
                            <Text style={styles.alertRowBtnText}>View</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}

                  {alerts.length > 2 && (
                    <Pressable 
                      onPress={() => setShowAllAlerts(!showAllAlerts)}
                      style={({ pressed }) => [styles.toggleAlertsBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.toggleAlertsText}>
                        {showAllAlerts ? 'Show Less ▲' : `Show ${alerts.length - 2} More Alert(s) ▼`}
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          )}

          {/* 6. Budget Insights Carousel */}
          {insightsList.length > 0 && (
            <View style={styles.carouselWrapper}>
              <Text style={styles.carouselTitle}>Budget Insights</Text>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={Animated.event(
                  [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                  { useNativeDriver: false }
                )}
                scrollEventThrottle={16}
                style={styles.carouselScrollView}
                contentContainerStyle={styles.carouselContentContainer}
              >
                {insightsList.map((item) => (
                  <View key={item.id} style={styles.carouselPageWrapper}>
                    <View style={styles.carouselCard}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.carouselCardHeader}>
                          <Text style={styles.carouselCardIcon}>{item.icon}</Text>
                          <Text style={styles.carouselCardTitle}>{item.title}</Text>
                        </View>
                        <Text style={styles.carouselCardDesc}>{item.description}</Text>
                        <Text style={styles.carouselCardBenefit}>{item.benefit}</Text>
                      </View>
                      <Pressable onPress={item.action} style={({ pressed }) => [styles.carouselCardBtn, pressed && styles.pressed]}>
                        <Text style={styles.carouselCardBtnText}>{item.actionLabel}</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </ScrollView>
              <View style={styles.carouselIndicatorRow}>
                {insightsList.map((_, index) => {
                  const opacity = scrollX.interpolate({
                    inputRange: [
                      (index - 1) * windowWidth,
                      index * windowWidth,
                      (index + 1) * windowWidth,
                    ],
                    outputRange: [0.3, 1, 0.3],
                    extrapolate: 'clamp',
                  });
                  const width = scrollX.interpolate({
                    inputRange: [
                      (index - 1) * windowWidth,
                      index * windowWidth,
                      (index + 1) * windowWidth,
                    ],
                    outputRange: [6, 12, 6],
                    extrapolate: 'clamp',
                  });
                  return (
                    <Animated.View
                      key={index}
                      style={[styles.carouselDot, { opacity, width }]}
                    />
                  );
                })}
              </View>
            </View>
          )}

          {/* 5. Interactive Filters */}
          <View style={{ marginTop: spacing.sm }}>
            <Text style={styles.carouselTitle}>Budgets</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              style={styles.filtersScrollView}
              contentContainerStyle={styles.filtersContainer}
            >
              {['All', 'Healthy', 'Near Limit', 'Overspent', 'Unused'].map((chip) => {
                const isActive = activeFilter === chip;
                return (
                  <Pressable
                    key={chip}
                    onPress={() => setActiveFilter(chip)}
                    style={[styles.filterChip, isActive && styles.filterChipActive]}
                  >
                    <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                      {chip}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* 4. Expandable Budget Cards List */}
          <View 
            style={styles.budgetCardsContainer}
            onLayout={(event) => {
              const { y } = event.nativeEvent.layout;
              containerY.current = y;
              console.log(`[FinTrack] budgetCardsContainer layout y updated: ${y}`);
            }}
          >
            {filteredCategorySummaries.length === 0 ? (
              <View style={[styles.budgetCard, { alignItems: 'center', padding: spacing.xl }]}>
                <Text style={[styles.progressInfoText, { fontSize: 14 }]}>
                  No {activeFilter !== 'All' ? activeFilter.toLowerCase() : ''} budgets match the filter.
                </Text>
              </View>
            ) : (
              filteredCategorySummaries.map((summary) => {
                const isExpanded = expandedCategoryId === summary.id;
                const category = categories.find(cat => cat.id === summary.id) || {};
                const spent = summary.spent;
                const limit = summary.limit;
                const remaining = summary.remaining;
                const percentVal = summary.percentVal;
                
                const status = getBudgetStatus(spent, limit);
                const prediction = calculateCategoryPrediction(summary, category);

                // Define Dynamic Pulse Animation styling
                const isHighlighted = highlightedCategoryId === summary.id;
                const animatedCardStyle = isHighlighted ? {
                  transform: [{
                    scale: highlightAnim.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [1, 1.03, 1.03],
                    })
                  }],
                  borderColor: highlightAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [colors.border, colors.primary],
                  }),
                  borderWidth: highlightAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 2],
                  }),
                  shadowColor: colors.primary,
                  shadowOpacity: highlightAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.05, 0.35],
                  }),
                  shadowRadius: highlightAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [2, 10],
                  }),
                  elevation: highlightAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 4],
                  }),
                } : {};

                return (
                  <Animated.View
                    key={summary.id}
                    ref={(node) => {
                      if (node) {
                        cardRefs.current[summary.id] = node;
                      } else {
                        delete cardRefs.current[summary.id];
                      }
                    }}
                    style={[styles.budgetCard, animatedCardStyle]}
                    onLayout={(event) => {
                      const { y } = event.nativeEvent.layout;
                      cardLayouts.current[summary.id] = y;
                      console.log(`[FinTrack] Card onLayout tracked: name="${summary.title}", relative y=${y}`);
                    }}
                  >
                    <Pressable
                      onPress={() => {
                        handleCategoryPress(summary);
                      }}
                    >
                      <View style={styles.budgetCardHeader}>
                        <View style={styles.budgetCardHeaderLeft}>
                          <View style={[styles.categoryIconCircle, { backgroundColor: summary.color }]}>
                            <Text style={styles.categoryIconLetter}>
                              {(category.title || 'C').substring(0, 1).toUpperCase()}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text numberOfLines={1} ellipsizeMode="tail" style={styles.categoryTitle}>
                              {summary.title}
                            </Text>
                            <Text style={styles.categorySub}>
                              {category.frequency || 'Monthly'} limit
                            </Text>
                          </View>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                          <Text style={[styles.statusBadgeText, { color: status.textCol }]}>
                            {status.label}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.progressBarRow}>
                        <BudgetProgressBar percentVal={percentVal} color={summary.color} />
                        <View style={styles.progressInfoRow}>
                          <Text style={styles.progressInfoText}>
                            Spent: <Text style={{ color: colors.navy }}>{formatMoney(spent)}</Text> of {formatMoney(limit)}
                          </Text>
                          <Text style={styles.progressPercentageText}>
                            {percentVal}%
                          </Text>
                        </View>
                        <View style={[styles.progressInfoRow, { marginTop: 2 }]}>
                          <Text style={styles.progressInfoText}>
                            Remaining: 
                          </Text>
                          <Text style={[
                            styles.boldText, 
                            { color: remaining >= 0 ? colors.primaryDark : colors.red, fontSize: 12 }
                          ]}>
                            {formatMoney(remaining)}
                          </Text>
                        </View>
                      </View>

                      {/* Expandable predictions content (preserved for scroll-to CTA expansion) */}
                      {isExpanded && (
                        <View style={styles.expandedMetrics}>
                          <Text style={styles.predictionTitle}>Forecast & Guidance</Text>
                          
                          {prediction ? (
                            <View style={{ gap: spacing.xs }}>
                              <View style={styles.predictionRow}>
                                <Text style={styles.predictionLabel}>Predicted Month End</Text>
                                <Text style={styles.predictionValue}>{formatMoney(prediction.predictedMonthEnd)}</Text>
                              </View>
                              
                              {prediction.likelyOverspend > 0 && (
                                <View style={styles.predictionRow}>
                                  <Text style={styles.predictionLabel}>Likely Overspend</Text>
                                  <Text style={[styles.predictionValue, { color: colors.red }]}>
                                    {formatMoney(prediction.likelyOverspend)}
                                  </Text>
                                </View>
                              )}

                              <View style={styles.predictionRow}>
                                <Text style={styles.predictionLabel}>Safe spend</Text>
                                <Text style={[styles.predictionValue, { color: colors.primaryDark }]}>
                                  {prediction.daysRemaining > 0 ? `${formatDailyRate(prediction.recommendedDailySpend)}/day` : 'Stop spending'}
                                </Text>
                              </View>
                            </View>
                          ) : (
                            <Text style={styles.progressInfoText}>
                              Add a transaction to generate AI predictions.
                            </Text>
                          )}

                          <View style={styles.cardActionRow}>
                            <Pressable 
                              onPress={() => {
                                setExpandedCategoryId(null);
                                setSelectedDetailsCategoryId(summary.id);
                                setShowAllTransactions(false);
                                setIsDetailsFutureExpanded(false);
                              }} 
                              style={({ pressed }) => [styles.cardActionBtn, pressed && styles.pressed]}
                            >
                              <Text style={styles.cardActionText}>View Full Analytics</Text>
                            </Pressable>
                          </View>
                        </View>
                      )}
                    </Pressable>
                  </Animated.View>
                );
              })
            )}
          </View>

          {/* 10. Future-Proof Accordion Section */}
          <View style={styles.futureAccordion}>
            <Pressable 
              onPress={() => setIsFutureExpanded(!isFutureExpanded)}
              style={styles.futureHeader}
            >
              <View style={styles.futureTitleRow}>
                <Text style={styles.futureTitle}>Future Analysis & Comparison</Text>
                <View style={styles.soonBadge}>
                  <Text style={styles.soonBadgeText}>Soon</Text>
                </View>
              </View>
              <Text style={{ fontSize: 18, color: colors.navy, fontWeight: '700' }}>
                {isFutureExpanded ? '−' : '+'}
              </Text>
            </Pressable>

            {isFutureExpanded && (
              <View style={styles.futureBody}>
                <View style={styles.futureFeatureItem}>
                  <Text style={styles.futureFeatureIcon}>📈</Text>
                  <Text style={styles.futureFeatureText}>Monthly comparison & historical budget stats</Text>
                </View>
                <View style={styles.futureFeatureItem}>
                  <Text style={styles.futureFeatureIcon}>🤖</Text>
                  <Text style={styles.futureFeatureText}>AI-based spending path forecasting</Text>
                </View>
                <View style={styles.futureFeatureItem}>
                  <Text style={styles.futureFeatureIcon}>⚡</Text>
                  <Text style={styles.futureFeatureText}>Streak counters for staying within category budgets</Text>
                </View>
              </View>
            )}
          </View>

          {/* 7. Budget Setup Section (Manage Categories) */}
          <View style={[styles.configCard]}>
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
                <Text style={styles.configLabel}>Configuration Center</Text>
                <Text style={styles.configTitle}>Manage Categories</Text>
                <Text style={styles.configBody}>Add new budget categories or tap to edit limits, colors, and cycles.</Text>
              </>
            )}

            <View style={styles.budgetsList}>
              {categories.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    if (isSelectionMode) {
                      handleCategoryPress(item);
                    } else {
                      openEditCategory(item);
                    }
                  }}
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
                    <Text numberOfLines={1} ellipsizeMode="tail" style={styles.budgetItemLabel}>{item.title}</Text>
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
              ))}
            </View>

            {!isSelectionMode && (
              <Pressable onPress={openAddCategory} style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
                <Text style={styles.editButtonText}>+ Add Category</Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      )}

      {/* Reusable Category Creator / Editor Modal */}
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

      {/* Budget Details Bottom Sheet View Modal */}
      {renderBudgetDetailsModal()}

      {/* Adjust Limit Quick Popup */}
      {renderAdjustLimitPopup()}
    </View>
  );
});

export default BudgetCenterScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  
  // Hero Card Styles
  heroCard: {
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: '#CBEADF', // soft mint border
    ...shadows.card,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  heroTitle: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '950',
  },
  healthBadge: {
    alignItems: 'flex-end',
  },
  healthLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  healthValue: {
    color: colors.primaryDark,
    fontSize: 28,
    fontWeight: '900',
  },
  statusCountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingVertical: spacing.sm,
    paddingHorizontal: 6,
    borderRadius: radii.sm,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  statusCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
  },
  boldText: {
    fontWeight: '900',
  },
  heroDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  heroFinancialsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  financialCol: {
    flex: 1,
  },
  financialLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  financialValue: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  
  alertCard: {
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    ...shadows.card,
  },
  alertHealthyCard: {
    borderColor: '#BFEAD8',
    backgroundColor: '#F4FBF7',
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.navy,
  },
  alertDescription: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: spacing.sm,
    fontWeight: '600',
  },
  alertMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.6)',
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  alertMetricText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '600',
  },
  alertBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.navy,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    marginTop: spacing.md,
  },
  alertBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  alertHealthyText: {
    fontSize: 14,
    color: colors.primaryDark,
    fontWeight: '800',
    textAlign: 'center',
  },
  alertItem: {
    paddingVertical: spacing.md,
  },
  alertItemDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  alertItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  alertTextContainer: {
    flex: 1,
  },
  alertItemMessage: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.navy,
    marginBottom: 2,
  },
  alertItemSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  alertRowBtn: {
    backgroundColor: colors.navy,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  alertRowBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  toggleAlertsBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
  },
  toggleAlertsText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
  },

  // Carousel Styles
  carouselWrapper: {
    marginTop: spacing.xs,
  },
  carouselTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  carouselScrollView: {
    marginHorizontal: -spacing.lg,
  },
  carouselContentContainer: {
    paddingBottom: spacing.md,
    paddingTop: spacing.xs,
  },
  carouselPageWrapper: {
    width: windowWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    width: cardWidth,
    ...shadows.card,
    minHeight: 150,
    justifyContent: 'space-between',
  },
  carouselCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  carouselCardIcon: {
    fontSize: 16,
  },
  carouselCardTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.navy,
  },
  carouselCardDesc: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
    marginBottom: spacing.xs,
    fontWeight: '600',
  },
  carouselCardBenefit: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: spacing.xs,
  },
  carouselCardBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: '#CBEADF',
  },
  carouselCardBtnText: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  carouselIndicatorRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.xs,
  },
  carouselDot: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },

  // Filter Chips Styles
  filtersScrollView: {
    marginHorizontal: -spacing.lg,
  },
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    paddingTop: spacing.xs,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },

  // Budget List Cards
  budgetCardsContainer: {
    gap: spacing.md,
  },
  budgetCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  budgetCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  budgetCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    marginRight: spacing.sm,
  },
  categoryIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIconLetter: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  categoryTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.navy,
  },
  categorySub: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  progressBarRow: {
    width: '100%',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  progressInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  progressInfoText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '700',
  },
  progressPercentageText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.navy,
  },
  expandedMetrics: {
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: radii.sm,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  predictionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.primaryDark,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  predictionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  predictionLabel: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
  },
  predictionValue: {
    fontSize: 13,
    color: colors.navy,
    fontWeight: '800',
  },
  cardActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.sm,
  },
  cardActionBtn: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: '#CBEADF',
  },
  cardActionText: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },

  // Future Proof Accordion
  futureAccordion: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  futureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  futureTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  futureTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.navy,
  },
  soonBadge: {
    backgroundColor: colors.successSoft,
    borderColor: '#CBEADF',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  soonBadgeText: {
    color: colors.primaryDark,
    fontSize: 9,
    fontWeight: '900',
  },
  futureBody: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  futureFeatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  futureFeatureIcon: {
    fontSize: 16,
  },
  futureFeatureText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
  },

  // Empty State Styles
  emptyStateContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emptyIllustrationCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: '#CBEADF',
    padding: spacing.xxl,
    alignItems: 'center',
    ...shadows.card,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.navy,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: spacing.xl,
    fontWeight: '600',
  },
  emptyCtaButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 14,
    borderRadius: radii.md,
    width: '100%',
    alignItems: 'center',
  },
  emptyCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },

  // Config Card (Manage Categories)
  configCard: {
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.sm,
  },
  configLabel: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  configTitle: {
    marginTop: spacing.xs,
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
  },
  configBody: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    marginBottom: spacing.md,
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
    marginRight: spacing.md,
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

  // Details Modal styles
  detailsSafeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  detailsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  detailsCategoryTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.navy,
  },
  detailsCategorySub: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '700',
  },
  detailsCloseButton: {
    padding: spacing.xs,
  },
  detailsCloseText: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.navy,
  },
  detailsScroll: {
    flex: 1,
  },
  detailsContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  detailsProgressCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: '#CBEADF',
    ...shadows.card,
  },
  detailsProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  detailsProgressText: {
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: '700',
  },
  detailsProgressPercentage: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.navy,
  },
  detailsProgressFinancials: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  detailsFinancialCol: {
    alignItems: 'flex-start',
  },
  detailsFinancialLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  detailsFinancialValue: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.navy,
    marginTop: 2,
  },
  
  // Quick Stats Row Styles
  quickStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quickStatCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  quickStatIcon: {
    fontSize: 18,
    marginBottom: 4,
  },
  quickStatLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  quickStatValue: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.navy,
    textAlign: 'center',
  },

  // Details Section Card
  detailsSectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  detailsSectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.navy,
    marginBottom: spacing.md,
  },
  analyticsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  analyticsItem: {
    width: '47%',
    marginBottom: spacing.xs,
  },
  analyticsLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  analyticsValue: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.navy,
  },
  forecastBox: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  forecastTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.primaryDark,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  forecastRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  forecastLabel: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
  },
  forecastValue: {
    fontSize: 13,
    color: colors.navy,
    fontWeight: '900',
  },
  forecastEmptyText: {
    fontSize: 13,
    color: colors.textMuted,
    fontStyle: 'italic',
    fontWeight: '600',
  },

  // Coming Soon Box
  comingSoonBox: {
    height: 100,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  comingSoonText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  comingSoonSub: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '700',
    marginTop: 2,
  },

  // Details Accordion
  detailsAccordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accordionArrow: {
    fontSize: 18,
    color: colors.navy,
    fontWeight: '700',
    marginLeft: 'auto',
  },
  detailsAccordionBody: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  accordionBodyText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
    lineHeight: 18,
  },

  // Recent Transactions
  transactionsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.primaryDark,
  },
  noTransactionsText: {
    fontSize: 13,
    color: colors.textMuted,
    fontStyle: 'italic',
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  transactionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  transactionMeta: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.navy,
  },

  // Actions Grid
  actionsGrid: {
    gap: spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: '#CBEADF',
  },
  deleteActionButton: {
    backgroundColor: '#FFE7EB',
    borderColor: '#FDBCC5',
  },
  actionBtnIcon: {
    fontSize: 16,
  },
  actionBtnLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  unusedBudgetBadge: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  unusedBudgetText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    gap: spacing.md,
  },
  modalTitleCentered: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  modalSubtitleCentered: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: -spacing.xs,
  },
  modalInputCentered: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginVertical: spacing.xs,
  },
  quickAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginVertical: spacing.xs,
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
  modalActionsCentered: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  modalBtnCentered: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtnCentered: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelBtnTextCentered: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  modalSaveBtnCentered: {
    backgroundColor: colors.primary,
  },
  modalSaveBtnTextCentered: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalErrorTextCentered: {
    color: '#D62F4C',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
