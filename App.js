import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, SafeAreaView, StatusBar as NativeStatusBar, StyleSheet, View, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import BottomNavigation from './src/components/BottomNavigation';
import FloatingActionButton from './src/components/FloatingActionButton';
import AddExpenseModal from './src/components/AddExpenseModal';
import Toast from './src/components/Toast';
import ClockBlockScreen from './src/components/ClockBlockScreen';
import {
  buildDashboardData,
  formatTransactionAmount,
  getCurrentDateLabel,
  initialBudgetState,
  parseTransactionAmount,
  getScheduledPaydaysBetween,
  getNextPaydayDate,
  parseLocalDate,
  getLocalDateString,
  getVisibleSavedAmount,
  getCurrentCycleStart,
  getScheduledDueDatesBetween,
  setGlobalCurrency,
  formatMoney,
} from './src/data/dashboardData';
import { loadBudgetState, saveBudgetState } from './src/data/budgetStorage';
import { calculateFinScore, calculatePreviousCycleScore } from './src/data/finScoreService';
import { generateInsights } from './src/data/insightEngine';
import DashboardScreen from './src/screens/DashboardScreen';
import ManageAccountsScreen from './src/screens/ManageAccountsScreen';
import BudgetCenterScreen from './src/screens/BudgetCenterScreen';
import AddExpenseScreen from './src/screens/AddExpenseScreen';
import TransactionsScreen from './src/screens/TransactionsScreen';
import RecurringExpensesScreen from './src/screens/RecurringExpensesScreen';
import PlaceholderScreen from './src/screens/PlaceholderScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';

const rebuildExpensesByCategory = (transactions) => {
  const totals = {};
  for (const t of transactions) {
    const isIncome = t.type === 'income' || t.category === 'income';
    if (!isIncome) {
      totals[t.category] = (totals[t.category] ?? 0) + t.amountValue;
    }
  }
  return totals;
};

const parseDateString = (dateStr, fallbackTime = Date.now()) => {
  if (!dateStr) return fallbackTime;
  const hasYear = /\b\d{4}\b/.test(dateStr);
  let targetStr = dateStr.trim();
  if (!hasYear) {
    const year = new Date(fallbackTime).getFullYear();
    targetStr = targetStr + ', ' + year;
  }
  const parsed = Date.parse(targetStr);
  return Number.isFinite(parsed) ? parsed : fallbackTime;
};

const createTransactionRecord = ({ title, amount, category, type = 'expense', date, isScheduledIncome = false, paydayDate = null, accountId = 'bank', photoUri = null }) => {
  const numericAmount = Math.abs(Number(amount) || 0);
  const dateLabel = date ? date.trim() : getCurrentDateLabel();
  const parsedCreatedAt = parseDateString(dateLabel, Date.now());

  return {
    id: String(Date.now()),
    title: title.trim(),
    category,
    type,
    accountId,
    photoUri: photoUri || null,
    isScheduledIncome,
    paydayDate,
    date: dateLabel,
    createdAt: parsedCreatedAt,
    amountValue: numericAmount,
    amount: formatTransactionAmount(numericAmount, category, type),
  };
};

const processMissedPaydays = (currentState) => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;

  const schedule = currentState.incomeSchedule || { frequency: 'Monthly', incomeDay: 1 };
  let lastProcessed = currentState.lastProcessedPayday;

  // 1. Clock Rollback Detection
  if (lastProcessed && todayStr < lastProcessed) {
    console.log('[FinTrack] processMissedPaydays:rollback-detected', {
      lastProcessed,
      todayStr,
    });
    lastProcessed = todayStr;
  }

  if (!lastProcessed) {
    return {
      ...currentState,
      lastProcessedPayday: todayStr,
    };
  }

  // Get all paydays that fell between lastProcessed (exclusive) and today (inclusive)
  const missedPaydays = getScheduledPaydaysBetween(schedule, lastProcessed, todayStr);

  if (missedPaydays.length === 0) {
    return {
      ...currentState,
      lastProcessedPayday: lastProcessed,
    };
  }

  const paychecks = [];
  const amount = currentState.monthlyIncome;

  for (const payday of missedPaydays) {
    // 2. Duplicate Paycheck Protection Check
    const exists = currentState.transactions.some(
      t => t.isScheduledIncome && t.paydayDate === payday
    );

    if (exists) {
      console.log('[FinTrack] processMissedPaydays:duplicate-skipped', payday);
      continue;
    }

    const d = parseLocalDate(payday);
    const dateLabel = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(d);

    const paydayParts = payday.split('-');
    const localCreatedAt = new Date(
      parseInt(paydayParts[0], 10),
      parseInt(paydayParts[1], 10) - 1,
      parseInt(paydayParts[2], 10),
      9, 0, 0, 0
    ).getTime();

    const paycheckTx = {
      id: `scheduled-paycheck-${payday}-${Date.now()}-${Math.random()}`,
      title: schedule.frequency === 'Monthly' ? 'Monthly Salary' : 'Scheduled Income',
      category: 'income',
      type: 'income',
      accountId: 'bank',
      isScheduledIncome: true,
      paydayDate: payday,
      date: dateLabel,
      createdAt: localCreatedAt, // 9:00 AM local time on payday
      amountValue: amount,
      amount: formatTransactionAmount(amount, 'income', 'income'),
    };
    paychecks.push(paycheckTx);
  }

  const nextTransactions = [...paychecks, ...currentState.transactions];
  nextTransactions.sort((a, b) => b.createdAt - a.createdAt);

  let nextIncomeSchedule = { ...schedule };
  if (schedule.frequency === 'Bi-Weekly' || schedule.frequency === 'Custom') {
    const latestPayday = missedPaydays[missedPaydays.length - 1];
    const nextDate = getNextPaydayDate(schedule, latestPayday);
    nextIncomeSchedule.nextPayday = getLocalDateString(nextDate);
  }

  const latestPayday = missedPaydays[missedPaydays.length - 1];

  console.log('[FinTrack] processMissedPaydays:applied', {
    missedCount: paychecks.length,
    lastProcessedPayday: latestPayday,
  });

  return {
    ...currentState,
    lastProcessedPayday: latestPayday,
    incomeSchedule: nextIncomeSchedule,
    transactions: nextTransactions,
    expensesByCategory: rebuildExpensesByCategory(nextTransactions),
  };
};

const processMissedAutopays = (currentState) => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;

  let lastProcessed = currentState.lastProcessedAutopayDate;
  let updatedRecurringExpenses = [...(currentState.recurringExpenses || [])];
  let stateModified = false;

  // Clock Rollback Detection & Self-healing
  if (lastProcessed && todayStr < lastProcessed) {
    console.log('[FinTrack] processMissedAutopays:rollback-detected', {
      lastProcessed,
      todayStr,
    });
    lastProcessed = todayStr;

    // Scan and heal the lastPaidCycleStart and lastTransactionId for each recurring expense
    const todayMs = today.getTime();
    updatedRecurringExpenses = updatedRecurringExpenses.map((expense) => {
      // Find the latest valid payment transaction that is not in the future relative to today
      const pastTxList = (currentState.transactions || []).filter(
        (t) =>
          t.type === 'expense' &&
          t.category === expense.category &&
          t.title === `Paid ${expense.name}` &&
          t.createdAt <= todayMs
      );

      if (pastTxList.length > 0) {
        // Sort by createdAt descending to get the latest one
        pastTxList.sort((a, b) => b.createdAt - a.createdAt);
        const latestTx = pastTxList[0];
        const txDate = new Date(latestTx.createdAt);
        const cycleStart = getCurrentCycleStart(currentState.incomeSchedule, txDate);
        
        if (expense.lastPaidCycleStart !== cycleStart || expense.lastTransactionId !== latestTx.id) {
          stateModified = true;
          return {
            ...expense,
            lastPaidCycleStart: cycleStart,
            lastTransactionId: latestTx.id,
          };
        }
      } else {
        // No past transactions found - reset to null
        if (expense.lastPaidCycleStart !== null || expense.lastTransactionId !== null) {
          stateModified = true;
          return {
            ...expense,
            lastPaidCycleStart: null,
            lastTransactionId: null,
          };
        }
      }
      return expense;
    });
  }

  if (!lastProcessed) {
    return {
      ...currentState,
      lastProcessedAutopayDate: todayStr,
    };
  }

  let newTransactions = [];

  updatedRecurringExpenses = updatedRecurringExpenses.map((expense) => {
    const dueDates = getScheduledDueDatesBetween(expense, lastProcessed, todayStr);
    if (dueDates.length === 0) return expense;

    stateModified = true;
    let latestPaidCycleStart = expense.lastPaidCycleStart;
    let latestTransactionId = expense.lastTransactionId;

    dueDates.forEach((dueDate) => {
      const existingTx = currentState.transactions.find(
        (t) => t.category === expense.category && t.title === `Paid ${expense.name}` && t.paydayDate === dueDate
      );

      if (existingTx) {
        const d = parseLocalDate(dueDate);
        const cycleStart = getCurrentCycleStart(currentState.incomeSchedule, d);
        latestPaidCycleStart = cycleStart;
        latestTransactionId = existingTx.id;
        return;
      }

      const d = parseLocalDate(dueDate);
      const dateLabel = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(d);

      const parts = dueDate.split('-');
      const localCreatedAt = new Date(
        parseInt(parts[0], 10),
        parseInt(parts[1], 10) - 1,
        parseInt(parts[2], 10),
        10, 0, 0, 0
      ).getTime();

      const tx = {
        id: `autopay-${expense.id}-${dueDate}-${Date.now()}-${Math.random()}`,
        title: `Paid ${expense.name}`,
        category: expense.category,
        type: 'expense',
        isAutopay: true,
        paydayDate: dueDate,
        date: dateLabel,
        createdAt: localCreatedAt,
        amountValue: expense.amountValue,
        amount: formatTransactionAmount(expense.amountValue, expense.category, 'expense'),
      };
      newTransactions.push(tx);

      const cycleStart = getCurrentCycleStart(currentState.incomeSchedule, d);
      latestPaidCycleStart = cycleStart;
      latestTransactionId = tx.id;
    });

    return {
      ...expense,
      lastPaidCycleStart: latestPaidCycleStart,
      lastTransactionId: latestTransactionId,
    };
  });

  if (!stateModified && newTransactions.length === 0) {
    if (currentState.lastProcessedAutopayDate === todayStr) {
      return currentState;
    }
    return {
      ...currentState,
      lastProcessedAutopayDate: todayStr,
    };
  }

  const nextTransactions = [...newTransactions, ...currentState.transactions];
  nextTransactions.sort((a, b) => b.createdAt - a.createdAt);

  console.log('[FinTrack] processMissedAutopays:applied', {
    autopayCount: newTransactions.length,
    lastProcessedAutopayDate: todayStr,
  });

  return {
    ...currentState,
    lastProcessedAutopayDate: todayStr,
    recurringExpenses: updatedRecurringExpenses,
    transactions: nextTransactions,
    expensesByCategory: rebuildExpensesByCategory(nextTransactions),
  };
};

const screens = {
  dashboard: {
    label: 'Dashboard',
    icon: require('./assets/home.png'),
    component: DashboardScreen,
  },
  budgets: {
    label: 'Budgets',
    icon: require('./assets/applogo.png'),
    component: BudgetCenterScreen,
  },
  recurringExpenses: {
    label: 'Recurring',
    icon: require('./assets/reccuringexpenses.png'),
    component: RecurringExpensesScreen,
  },
  transactions: {
    label: 'Transactions',
    icon: require('./assets/wallet.png'),
    component: TransactionsScreen,
  },
  add: {
    label: 'Add',
    icon: require('./assets/addexpense.png'),
    component: AddExpenseScreen,
  },
  reports: {
    label: 'Reports',
    icon: require('./assets/cart.png'),
    component: PlaceholderScreen,
  },
  profile: {
    label: 'Profile',
    icon: require('./assets/profile.png'),
    component: ProfileScreen,
  },
  settings: {
    label: 'Settings',
    icon: require('./assets/settings.png'),
    component: SettingsScreen,
    hiddenFromTabs: true,
  },
  manageAccounts: {
    label: 'Manage Accounts',
    icon: require('./assets/applogo.png'),
    component: ManageAccountsScreen,
    hiddenFromTabs: true,
  },
};

const bottomTabs = ['dashboard', 'budgets', 'recurringExpenses', 'transactions'];

function AppContent() {
  const { colors, isDark } = useTheme();
  const budgetCenterRef = useRef(null);
  const dashboardRef = useRef(null);
  const recurringExpensesRef = useRef(null);
  const transactionsRef = useRef(null);
  const [budgetState, setBudgetState] = useState(initialBudgetState);
  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [isHydrated, setIsHydrated] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalExpenseOnly, setModalExpenseOnly] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '' });
  const [pendingBudgetNavigation, setPendingBudgetNavigation] = useState(null);
  const [prefilledTx, setPrefilledTx] = useState(null);

  useEffect(() => {
    if (activeScreen !== 'add') {
      setPrefilledTx(null);
    }
  }, [activeScreen]);

  const handleInitiateGoalAction = (goal) => {
    if (goal.type === 'savings') {
      setPrefilledTx({
        title: `Unlocked: ${goal.name}`,
        amount: String(goal.targetAmount),
        category: 'savings',
        type: 'income',
        accountId: 'bank',
        goalId: goal.id,
      });
    } else {
      setPrefilledTx({
        title: `Purchase: ${goal.name}`,
        amount: String(goal.targetAmount),
        category: 'shopping',
        type: 'expense',
        accountId: 'goal_vault',
        goalId: goal.id,
      });
    }
    setActiveScreen('add');
  };

  const showToast = (message) => {
    setToast({ visible: true, message });
  };

  const handleNavigateToTab = (tab, params) => {
    if (tab === 'budgets' && params) {
      setPendingBudgetNavigation(params);
    }
    setActiveScreen(tab);
  };

  const handleTabPress = (tab) => {
    if (tab === activeScreen) {
      if (tab === 'dashboard') {
        dashboardRef.current?.scrollToTopAndResetCarousel();
      } else if (tab === 'budgets') {
        budgetCenterRef.current?.scrollToTop();
      } else if (tab === 'recurringExpenses') {
        recurringExpensesRef.current?.scrollToTop();
      } else if (tab === 'transactions') {
        transactionsRef.current?.scrollToTop();
      }
    } else {
      setActiveScreen(tab);
    }
  };
  const [clockError, setClockError] = useState(null);
  const [recurringModalVisible, setRecurringModalVisible] = useState(false);
  const [editingRecurringExpense, setEditingRecurringExpense] = useState(null);
  const [lastFocusIndex, setLastFocusIndex] = useState(0);
  const latestBudgetStateRef = useRef(initialBudgetState);
  const dashboardData = useMemo(() => buildDashboardData(budgetState), [budgetState]);
  const finScoreData = useMemo(() => calculateFinScore(budgetState), [budgetState]);
  const previousCycleScore = useMemo(() => calculatePreviousCycleScore(budgetState), [budgetState]);
  const insights = useMemo(() => generateInsights(budgetState), [budgetState]);
  const ActiveScreen = screens[activeScreen].component;

  latestBudgetStateRef.current = budgetState;

  const handleFabPress = () => {
    setModalExpenseOnly(false);
    if (activeScreen === 'recurringExpenses') {
      setEditingRecurringExpense(null);
      setRecurringModalVisible(true);
    } else if (activeScreen === 'budgets') {
      budgetCenterRef.current?.openAddCategory();
    } else {
      setModalVisible(true);
    }
  };

  const checkClockValidity = async (currentState) => {
    if (currentState?.allowTimeTravel) {
      setClockError(null);
      return;
    }

    const now = Date.now();
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    // 1. Run Online Check first (ultimate source of truth)
    let onlineValidated = false;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch('https://clients3.google.com/generate_204', {
        method: 'HEAD',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const serverDateStr = response.headers.get('date');
      if (serverDateStr) {
        const serverTime = Date.parse(serverDateStr);
        if (Number.isFinite(serverTime)) {
          const diff = Math.abs(now - serverTime);
          if (diff > 3600000) { // 1 hour drift limit
            console.log('[FinTrack] Clock check failed: drift detected', diff);
            setClockError('drift');
            return;
          }
          // The device clock matches internet time perfectly!
          onlineValidated = true;
        }
      }
    } catch (err) {
      console.log('[FinTrack] Clock check online fetch skipped or failed (offline mode):', err.message);
    }

    // 2. Run Offline Rollback checks ONLY if we couldn't validate online (to prevent false-positives from future testing transactions)
    if (!onlineValidated) {
      const transactions = currentState?.transactions || [];
      const maxTxTime = transactions.reduce((max, t) => Math.max(max, t.createdAt || 0), 0);
      if (now < maxTxTime - 300000) {
        console.log('[FinTrack] Clock check failed: rollback detected (transaction time)');
        setClockError('rollback');
        return;
      }

      const lastPayday = currentState?.lastProcessedPayday;
      if (lastPayday && todayStr < lastPayday) {
        console.log('[FinTrack] Clock check failed: rollback detected (last processed payday)');
        setClockError('rollback');
        return;
      }
    }

    setClockError(null);
  };

  const handleToggleTimeTravel = (value) => {
    setBudgetState(currentState => {
      const nextState = {
        ...currentState,
        allowTimeTravel: value,
      };
      setTimeout(() => checkClockValidity(nextState), 0);
      return nextState;
    });
  };

  const handleChangeCurrency = (newCurrency, rawRate) => {
    const rate = Number(rawRate);
    const isValidRate = rawRate !== undefined && rawRate !== null && rawRate !== '' && Number.isFinite(rate) && rate > 0;

    setBudgetState((currentState) => {
      // 1. Sync global formatting variable
      setGlobalCurrency(newCurrency);

      // 2. Loop over and scale numeric fields if rate is valid
      let nextIncome = currentState.monthlyIncome;
      let nextCategories = currentState.categories || [];
      let nextAccounts = currentState.accounts || [];
      let nextRecurringExpenses = currentState.recurringExpenses || [];
      let nextGoals = currentState.goals || [];
      let nextTransactions = currentState.transactions || [];

      if (isValidRate) {
        // scale income
        nextIncome = Math.round(nextIncome * rate);

        // scale categories
        nextCategories = nextCategories.map(cat => ({
          ...cat,
          budget: Math.round((cat.budget || 0) * rate),
        }));

        // scale accounts starting balance
        nextAccounts = nextAccounts.map(acc => ({
          ...acc,
          startingBalance: Math.round((acc.startingBalance || 0) * rate),
        }));

        // scale recurring expenses
        nextRecurringExpenses = nextRecurringExpenses.map(rec => ({
          ...rec,
          amountValue: Math.round((rec.amountValue || 0) * rate),
        }));

        // scale goals target and saved amounts
        nextGoals = nextGoals.map(goal => ({
          ...goal,
          targetAmount: Math.round((goal.targetAmount || 0) * rate),
          savedAmount: Math.round((goal.savedAmount || 0) * rate),
        }));

        // scale transactions numeric amount values
        nextTransactions = nextTransactions.map(t => {
          const nextVal = Math.round((t.amountValue || 0) * rate * 100) / 100;
          return {
            ...t,
            amountValue: nextVal,
            amount: formatTransactionAmount(nextVal, t.category, t.type),
          };
        });
      } else {
        // Only format transaction amount label with the new currency formatting, leave values unchanged
        nextTransactions = nextTransactions.map(t => ({
          ...t,
          amount: formatTransactionAmount(t.amountValue, t.category, t.type),
        }));
      }

      return {
        ...currentState,
        currency: newCurrency,
        monthlyIncome: nextIncome,
        categories: nextCategories,
        accounts: nextAccounts,
        recurringExpenses: nextRecurringExpenses,
        goals: nextGoals,
        transactions: nextTransactions,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });
  };

  const handleUpdateWeekStartDay = (weekStartDay) => {
    setBudgetState((currentState) => ({
      ...currentState,
      weekStartDay,
    }));
  };

  const handleToggleNotifications = (notificationsEnabled) => {
    setBudgetState((currentState) => ({
      ...currentState,
      notificationsEnabled,
    }));
  };

  const handleUpdateDefaultAccount = (defaultAccount) => {
    setBudgetState((currentState) => ({
      ...currentState,
      defaultAccount,
    }));
  };

  const handleClearAppData = () => {
    setBudgetState(initialBudgetState);
    setGlobalCurrency(initialBudgetState.currency);
  };

  const persistBudgetState = async (nextBudgetState) => {
    if (!isHydrated) {
      return;
    }

    console.log('[FinTrack] persistBudgetState:requested', {
      monthlyIncome: nextBudgetState.monthlyIncome,
      totalTransactions: nextBudgetState.transactions.length,
      lastProcessedPayday: nextBudgetState.lastProcessedPayday,
    });

    try {
      await saveBudgetState(nextBudgetState);
    } catch (error) {
      console.log('[FinTrack] persistBudgetState:error', error);
    }
  };

  useEffect(() => {
    let isMounted = true;

    // Load the saved budget snapshot once when the app starts.
    const restoreSavedState = async () => {
      const savedBudgetState = await loadBudgetState();

      if (!isMounted) {
        return;
      }

      // Automatically check and process any missed paydays and autopays on startup
      const processedState = processMissedAutopays(processMissedPaydays(savedBudgetState));
      setBudgetState(processedState);
      setIsHydrated(true);
      checkClockValidity(processedState);
    };

    restoreSavedState().catch(() => {
      if (isMounted) {
        console.log('[FinTrack] restoreSavedState:hydrate-fallback');
        setIsHydrated(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    // After hydration, keep the local snapshot in sync with React state.
    persistBudgetState(budgetState);
  }, [budgetState, isHydrated]);

  useEffect(() => {
    if (!isHydrated) {
      return undefined;
    }

    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        console.log('[FinTrack] appState:background-save');
        persistBudgetState(latestBudgetStateRef.current);
      } else if (nextAppState === 'active') {
        console.log('[FinTrack] appState:active-check-paydays');
        setBudgetState((currentState) => {
          const nextState = processMissedAutopays(processMissedPaydays(currentState));
          setTimeout(() => checkClockValidity(nextState), 0);
          return nextState;
        });
      }
    });

    return () => subscription.remove();
  }, [budgetState, isHydrated]);

  const tabs = useMemo(
    () =>
      bottomTabs.map((screenKey) => ({
        key: screenKey,
        label: screens[screenKey].label,
        icon: screens[screenKey].icon,
      })),
    []
  );

  const handleSaveTransaction = (transactionData) => {
    const amount = Number(transactionData.amount);

    if (!transactionData.title.trim() || !Number.isFinite(amount) || amount <= 0) {
      return false;
    }

    // Validation: check if vault has sufficient funds for this direct expense
    if (transactionData.accountId === 'goal_vault' && transactionData.type !== 'income') {
      const currentVaultBalance = dashboardData.budgetSummary.accountBalances['goal_vault'] || 0;
      if (amount > currentVaultBalance) {
        Alert.alert(
          'Insufficient Funds',
          `You only have ${formatMoney(currentVaultBalance)} saved in your Savings Vault, but you are trying to spend ${formatMoney(amount)}.`
        );
        return false;
      }
    }

    const nextTransaction = {
      ...createTransactionRecord(transactionData),
      goalId: transactionData.goalId || null,
    };

    setBudgetState((currentState) => {
      const nextTransactions = [nextTransaction, ...currentState.transactions];
      nextTransactions.sort((a, b) => b.createdAt - a.createdAt);

      let nextGoals = currentState.goals || [];
      if (transactionData.goalId) {
        nextGoals = nextGoals.map((g) => {
          if (g.id === transactionData.goalId) {
            return {
              ...g,
              completed: true,
              unlocked: nextTransaction.type === 'income' ? true : g.unlocked,
              purchased: nextTransaction.type === 'expense' ? true : g.purchased,
              savedAmount: 0, // Reset savings amount to 0 since funds are moved/spent
            };
          }
          return g;
        });
      }

      return {
        ...currentState,
        transactions: nextTransactions,
        goals: nextGoals,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    // Success feedback Toast
    if (transactionData.goalId) {
      showToast(
        nextTransaction.type === 'income'
          ? 'Goal funds unlocked successfully!'
          : 'Goal purchase recorded successfully!'
      );
    } else {
      showToast(
        nextTransaction.type === 'income'
          ? 'Income added successfully'
          : 'Expense added successfully'
      );
    }

    // Automatic screen redirect if saved from the full-screen Add tab
    if (transactionData.goalId && activeScreen === 'add') {
      setActiveScreen('dashboard');
    }

    return true;
  };

  const handleSaveExpenseInModal = (form) => {
    const success = handleSaveTransaction(form);
    if (success) {
      setModalVisible(false);
    }
    return success;
  };

  const handleUpdateIncomeAndSchedule = (incomeAmount, schedule) => {
    const amount = Number(incomeAmount);

    if (!Number.isFinite(amount) || amount < 0) {
      return false;
    }

    const d = new Date();
    const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    setBudgetState((currentState) => {
      let foundBase = false;
      const nextTransactions = currentState.transactions.map((t) => {
        if (t.isBaseIncome) {
          foundBase = true;
          return {
            ...t,
            amountValue: amount,
            amount: formatTransactionAmount(amount, t.category, t.type),
          };
        }
        return t;
      });

      if (!foundBase) {
        const baseTx = {
          id: 'base-income-' + Date.now(),
          title: 'Monthly Income',
          category: 'income',
          type: 'income',
          accountId: 'bank',
          isBaseIncome: true,
          date: getCurrentDateLabel(),
          createdAt: Date.now(),
          amountValue: amount,
          amount: formatTransactionAmount(amount, 'income', 'income'),
        };
        nextTransactions.unshift(baseTx);
        nextTransactions.sort((a, b) => b.createdAt - a.createdAt);
      }

      // Reset lastProcessedPayday to today on settings change to prevent duplicate or retro paycheck spams
      return {
        ...currentState,
        monthlyIncome: amount,
        incomeSchedule: schedule,
        lastProcessedPayday: todayStr,
        transactions: nextTransactions,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    return true;
  };

  const handleAddCategory = (newCategory) => {
    const title = newCategory.title.trim();
    const budget = Number(newCategory.budget);
    const color = newCategory.color;
    const frequency = newCategory.frequency || 'Monthly';

    if (!title || title.length > 20 || !Number.isFinite(budget) || budget < 0 || !color) {
      return false;
    }

    const isDuplicate = budgetState.categories.some(
      (cat) => cat.title.trim().toLowerCase() === title.toLowerCase()
    );
    if (isDuplicate) {
      return false;
    }

    const categoryId = title.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Date.now();
    setBudgetState((currentState) => {
      const nextCategories = [
        ...currentState.categories,
        { id: categoryId, title, color, budget, frequency },
      ];
      return {
        ...currentState,
        categories: nextCategories,
      };
    });

    setToast({
      visible: true,
      message: `Category "${title}" added`,
    });

    return categoryId;
  };

  const handleUpdateCategory = (categoryId, updates) => {
    const title = updates.title.trim();
    const budget = Number(updates.budget);
    const color = updates.color;
    const frequency = updates.frequency || 'Monthly';

    if (!title || title.length > 20 || !Number.isFinite(budget) || budget < 0 || !color) {
      return false;
    }

    const isDuplicate = budgetState.categories.some(
      (cat) => cat.title.trim().toLowerCase() === title.toLowerCase() && cat.id !== categoryId
    );
    if (isDuplicate) {
      return false;
    }

    setBudgetState((currentState) => {
      const nextCategories = currentState.categories.map((cat) =>
        cat.id === categoryId ? { ...cat, title, color, budget, frequency } : cat
      );
      return {
        ...currentState,
        categories: nextCategories,
      };
    });

    return true;
  };

  const handleDeleteCategory = (categoryIdOrIds) => {
    const idsToDelete = Array.isArray(categoryIdOrIds)
      ? categoryIdOrIds
      : [categoryIdOrIds];

    const deletedCategories = budgetState.categories.filter((cat) => idsToDelete.includes(cat.id));
    const message = deletedCategories.length === 1
      ? `Category "${deletedCategories[0]?.title || 'Category'}" deleted`
      : `${deletedCategories.length} categories deleted`;

    setBudgetState((currentState) => {
      const nextCategories = currentState.categories.filter((cat) => !idsToDelete.includes(cat.id));
      return {
        ...currentState,
        categories: nextCategories,
      };
    });

    setToast({
      visible: true,
      message,
    });

    return true;
  };

  const handleAddAccount = (newAccount) => {
    const title = newAccount.title.trim();
    const color = newAccount.color;
    const icon = newAccount.icon || 'bank';
    const startingBalance = Number(newAccount.startingBalance) || 0;

    if (!title || title.length > 20 || !color || !Number.isFinite(startingBalance)) {
      return false;
    }

    const isDuplicate = budgetState.accounts.some(
      (acc) => acc.title.trim().toLowerCase() === title.toLowerCase()
    );
    if (isDuplicate) {
      return false;
    }

    const accountId = title.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Date.now();
    setBudgetState((currentState) => {
      const nextAccounts = [
        ...currentState.accounts,
        { id: accountId, title, color, icon, startingBalance },
      ];
      return {
        ...currentState,
        accounts: nextAccounts,
      };
    });

    setToast({
      visible: true,
      message: `Account "${title}" added`,
    });

    return accountId;
  };

  const handleUpdateAccount = (accountId, updates) => {
    const title = updates.title.trim();
    const color = updates.color;
    const icon = updates.icon || 'bank';
    const startingBalance = Number(updates.startingBalance) || 0;

    if (!title || title.length > 20 || !color || !Number.isFinite(startingBalance)) {
      return false;
    }

    const isDuplicate = budgetState.accounts.some(
      (acc) => acc.title.trim().toLowerCase() === title.toLowerCase() && acc.id !== accountId
    );
    if (isDuplicate) {
      return false;
    }

    setBudgetState((currentState) => {
      const nextAccounts = currentState.accounts.map((acc) =>
        acc.id === accountId ? { ...acc, title, color, icon, startingBalance } : acc
      );
      return {
        ...currentState,
        accounts: nextAccounts,
      };
    });

    setToast({
      visible: true,
      message: `Account "${title}" updated`,
    });

    return true;
  };

  const handleDeleteAccounts = (accountIdOrIds) => {
    const idsToDelete = Array.isArray(accountIdOrIds)
      ? accountIdOrIds
      : [accountIdOrIds];

    if (idsToDelete.length === 0) return false;

    let failed = false;
    setBudgetState((currentState) => {
      const remainingAccounts = currentState.accounts.filter(
        (acc) => !idsToDelete.includes(acc.id)
      );

      if (remainingAccounts.length === 0) {
        failed = true;
        return currentState;
      }

      const fallbackId = remainingAccounts[0].id;
      const nextTransactions = currentState.transactions.map((t) => {
        if (idsToDelete.includes(t.accountId)) {
          return { ...t, accountId: fallbackId };
        }
        return t;
      });

      return {
        ...currentState,
        accounts: remainingAccounts,
        transactions: nextTransactions,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    if (failed) {
      Alert.alert('Cannot delete', 'You must keep at least one active account.');
      return false;
    }

    const message = idsToDelete.length === 1 ? 'Account deleted' : `${idsToDelete.length} accounts deleted`;
    setToast({
      visible: true,
      message,
    });

    return true;
  };

  const handleUpdateTransaction = (transactionId, updates) => {
    const amount = Number(updates.amount);

    if (!updates.title.trim() || !updates.category || !Number.isFinite(amount) || amount <= 0 || !updates.date) {
      return false;
    }

    const transactionExists = budgetState.transactions.some(
      (transaction) => transaction.id === transactionId
    );

    if (!transactionExists) {
      return false;
    }

    const currentTx = budgetState.transactions.find((t) => t.id === transactionId);
    const nextType = currentTx.type || (currentTx.category === 'income' ? 'income' : 'expense');

    // Validation 1: check if vault has sufficient funds for this direct expense update
    if (updates.accountId === 'goal_vault' && nextType !== 'income') {
      const currentVaultBalance = dashboardData.budgetSummary.accountBalances['goal_vault'] || 0;
      const alreadySpent = currentTx.accountId === 'goal_vault' ? currentTx.amountValue : 0;
      const availableVaultBalance = currentVaultBalance + alreadySpent;
      if (amount > availableVaultBalance) {
        Alert.alert(
          'Insufficient Funds',
          `You only have ${formatMoney(availableVaultBalance)} available in your Savings Vault, but you are trying to spend ${formatMoney(amount)}.`
        );
        return false;
      }
    }

    // Validation 2: check if reducing/modifying savings deposits or increasing withdrawals makes the vault negative
    if (currentTx.category === 'savings' && currentTx.goalId) {
      const currentVaultBalance = dashboardData.budgetSummary.accountBalances['goal_vault'] || 0;
      if (currentTx.type === 'expense') {
        const vaultDiff = amount - currentTx.amountValue;
        if (vaultDiff < 0) { // reducing deposit amount
          const decreaseAmount = Math.abs(vaultDiff);
          if (decreaseAmount > currentVaultBalance) {
            Alert.alert(
              'Insufficient Funds',
              `Reducing this deposit by ${formatMoney(decreaseAmount)} would make your Savings Vault balance negative.`
            );
            return false;
          }
        }
      } else {
        const vaultDiff = amount - currentTx.amountValue;
        if (vaultDiff > 0) { // increasing withdrawal amount
          if (vaultDiff > currentVaultBalance) {
            Alert.alert(
              'Insufficient Funds',
              `Withdrawing an extra ${formatMoney(vaultDiff)} would make your Savings Vault balance negative.`
            );
            return false;
          }
        }
      }
    }

    setBudgetState((currentState) => {
      const transactionIndex = currentState.transactions.findIndex((transaction) => transaction.id === transactionId);

      if (transactionIndex === -1) {
        return currentState;
      }

      const currentTransaction = currentState.transactions[transactionIndex];
      const nextCreatedAt = parseDateString(updates.date, currentTransaction.createdAt);
      
      const nextType = currentTransaction.type || (currentTransaction.category === 'income' ? 'income' : 'expense');

      let nextGoals = currentState.goals || [];
      if (currentTransaction.category === 'savings' && currentTransaction.goalId) {
        const oldVal = currentTransaction.amountValue;
        const newVal = Math.abs(amount);
        const diff = newVal - oldVal;
        const change = currentTransaction.type === 'expense' ? diff : -diff;

        nextGoals = nextGoals.map(g => {
          if (g.id === currentTransaction.goalId) {
            const newSaved = Math.max(0, g.savedAmount + change);
            return {
              ...g,
              savedAmount: newSaved,
              completed: newSaved >= g.targetAmount,
            };
          }
          return g;
        });
      }

      const nextTransaction = {
        ...currentTransaction,
        title: updates.title.trim(),
        category: updates.category,
        accountId: updates.accountId || currentTransaction.accountId || 'bank',
        photoUri: updates.photoUri !== undefined ? updates.photoUri : (currentTransaction.photoUri || null),
        amountValue: Math.abs(amount),
        amount: formatTransactionAmount(Math.abs(amount), updates.category, nextType),
        date: updates.date.trim(),
        createdAt: nextCreatedAt,
      };

      const nextTransactions = currentState.transactions.map((transaction) =>
        transaction.id === transactionId ? nextTransaction : transaction
      );

      nextTransactions.sort((a, b) => b.createdAt - a.createdAt);

      let nextMonthlyIncome = currentState.monthlyIncome;
      if (currentTransaction.isBaseIncome) {
        nextMonthlyIncome = Math.abs(amount);
      }

      return {
        ...currentState,
        monthlyIncome: nextMonthlyIncome,
        transactions: nextTransactions,
        goals: nextGoals,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    return true;
  };

  const handleDeleteTransaction = (transactionIdOrIds) => {
    const idsToDelete = Array.isArray(transactionIdOrIds)
      ? transactionIdOrIds
      : [transactionIdOrIds];

    // Validation: make sure deleting these transactions doesn't result in a negative vault balance
    const txsToDelete = budgetState.transactions.filter(t => idsToDelete.includes(t.id));
    let netVaultChange = 0;
    txsToDelete.forEach(t => {
      if (t.category === 'savings' && t.goalId) {
        if (t.type === 'expense') {
          netVaultChange -= t.amountValue;
        } else {
          netVaultChange += t.amountValue;
        }
      } else if (t.accountId === 'goal_vault') {
        const type = t.type || (t.category === 'income' ? 'income' : 'expense');
        if (type === 'expense') {
          netVaultChange += t.amountValue; // refund
        } else {
          netVaultChange -= t.amountValue;
        }
      }
    });

    if (netVaultChange < 0) {
      const currentVaultBalance = dashboardData.budgetSummary.accountBalances['goal_vault'] || 0;
      if (Math.abs(netVaultChange) > currentVaultBalance) {
        Alert.alert(
          'Insufficient Funds',
          `Deleting these transactions would deduct ${formatMoney(Math.abs(netVaultChange))} from your Savings Vault, but you only have ${formatMoney(currentVaultBalance)} left.`
        );
        return false;
      }
    }

    const deletedTxCount = idsToDelete.length;
    const message = deletedTxCount === 1
      ? 'Transaction deleted'
      : `${deletedTxCount} transactions deleted`;

    setBudgetState((currentState) => {
      const txsToDelete = currentState.transactions.filter(t => idsToDelete.includes(t.id));

      let nextGoals = currentState.goals || [];
      txsToDelete.forEach(tx => {
        if (tx.goalId) {
          nextGoals = nextGoals.map(g => {
            if (g.id === tx.goalId) {
              let unlocked = g.unlocked;
              let purchased = g.purchased;
              let newSaved = g.savedAmount;

              if (tx.category === 'savings') {
                if (tx.type === 'expense') {
                  // regular savings deposit deletion: subtract from savedAmount
                  const change = -tx.amountValue;
                  newSaved = Math.max(0, g.savedAmount + change);
                } else if (tx.type === 'income') {
                  // unlock transaction deletion: restore savedAmount
                  unlocked = false;
                  newSaved = Math.min(g.targetAmount, g.savedAmount + tx.amountValue);
                }
              } else {
                if (tx.type === 'expense') {
                  // purchase transaction deletion: restore savedAmount
                  purchased = false;
                  newSaved = Math.min(g.targetAmount, g.savedAmount + tx.amountValue);
                }
              }

              return {
                ...g,
                savedAmount: newSaved,
                completed: newSaved >= g.targetAmount,
                unlocked,
                purchased,
              };
            }
            return g;
          });
        }
      });

      const nextTransactions = currentState.transactions.filter((t) => !idsToDelete.includes(t.id));

      let nextMonthlyIncome = currentState.monthlyIncome;
      const containsBaseIncome = currentState.transactions.some(
        (t) => idsToDelete.includes(t.id) && t.isBaseIncome
      );
      if (containsBaseIncome) {
        nextMonthlyIncome = 0;
      }

      return {
        ...currentState,
        monthlyIncome: nextMonthlyIncome,
        transactions: nextTransactions,
        goals: nextGoals,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    setToast({
      visible: true,
      message,
    });

    return true;
  };

  const handleSaveGoal = (goalData) => {
    const target = Number(goalData.targetAmount);
    const saved = Number(goalData.savedAmount ?? 0);
    if (!goalData.name.trim() || !Number.isFinite(target) || target <= 0) {
      return false;
    }

    const newGoal = {
      id: 'goal-' + Date.now(),
      name: goalData.name.trim(),
      targetAmount: target,
      savedAmount: saved,
      targetDate: goalData.targetDate || getLocalDateString(new Date()),
      startDate: getLocalDateString(new Date()),
      notes: (goalData.notes || '').trim(),
      priority: goalData.priority || 'Medium',
      completed: goalData.completed || saved >= target,
      type: goalData.type || 'spend',
      unlocked: false,
      purchased: false,
    };

    setBudgetState((currentState) => {
      let nextTransactions = currentState.transactions;
      if (saved > 0) {
        const txData = {
          title: `Saved to ${newGoal.name}`,
          amount: saved,
          category: 'savings',
          type: 'expense',
          date: getCurrentDateLabel(),
        };
        const nextTx = {
          ...createTransactionRecord(txData),
          goalId: newGoal.id,
        };
        nextTransactions = [nextTx, ...currentState.transactions];
        nextTransactions.sort((a, b) => b.createdAt - a.createdAt);
      }

      return {
        ...currentState,
        goals: [...(currentState.goals || []), newGoal],
        transactions: nextTransactions,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    setToast({
      visible: true,
      message: `Goal "${newGoal.name}" created`,
    });

    return true;
  };

  const handleUpdateGoal = (goalId, updates) => {
    const target = Number(updates.targetAmount);
    const saved = Number(updates.savedAmount);
    if (!updates.name.trim() || !Number.isFinite(target) || target <= 0) {
      return false;
    }

    setBudgetState((currentState) => {
      const goalIndex = (currentState.goals || []).findIndex((g) => g.id === goalId);
      if (goalIndex === -1) return currentState;

      const oldGoal = currentState.goals[goalIndex];
      const referenceSavedAmount = currentState.allowTimeTravel
        ? getVisibleSavedAmount(oldGoal, currentState.transactions, Date.now())
        : oldGoal.savedAmount;
      const savedDiff = saved - referenceSavedAmount;

      let nextTransactions = currentState.transactions;
      if (savedDiff !== 0) {
        const txData = {
          title: savedDiff > 0 ? `Saved to ${updates.name.trim()}` : `Withdrew from ${updates.name.trim()}`,
          amount: Math.abs(savedDiff),
          category: 'savings',
          type: savedDiff > 0 ? 'expense' : 'income',
          date: getCurrentDateLabel(),
        };
        const nextTx = {
          ...createTransactionRecord(txData),
          goalId: goalId,
        };
        nextTransactions = [nextTx, ...currentState.transactions];
        nextTransactions.sort((a, b) => b.createdAt - a.createdAt);
      }

      const nextGoals = (currentState.goals || []).map((g) => {
        if (g.id === goalId) {
          const finalSaved = Math.round(currentState.allowTimeTravel
            ? Math.max(0, g.savedAmount + savedDiff)
            : saved);
          const completed = updates.completed !== undefined ? updates.completed : (finalSaved >= target);
          return {
            ...g,
            name: updates.name.trim(),
            targetAmount: target,
            savedAmount: finalSaved,
            targetDate: updates.targetDate,
            notes: (updates.notes || '').trim(),
            priority: updates.priority || 'Medium',
            completed,
            type: updates.type || g.type || 'spend',
          };
        }
        return g;
      });

      return {
        ...currentState,
        goals: nextGoals,
        transactions: nextTransactions,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    setToast({
      visible: true,
      message: 'Goal updated',
    });

    return true;
  };

  const handleDeleteGoal = (goalIdOrIds, keepHistory = false) => {
    const idsToDelete = Array.isArray(goalIdOrIds) ? goalIdOrIds : [goalIdOrIds];

    setBudgetState((currentState) => {
      const goalsToDelete = (currentState.goals || []).filter((g) => idsToDelete.includes(g.id));
      const nextGoals = (currentState.goals || []).filter((g) => !idsToDelete.includes(g.id));
      
      const nextTransactions = (currentState.transactions || []).map(t => {
        if (idsToDelete.includes(t.goalId)) {
          const isFinished = goalsToDelete.some(g => g.id === t.goalId && (g.unlocked || g.purchased));
          if (keepHistory || isFinished) {
            return { ...t, goalId: null }; // Unlink
          }
        }
        return t;
      });

      const finalTransactions = nextTransactions.filter(
        (t) => {
          if (t.category === 'savings' && idsToDelete.includes(t.goalId)) {
            const isFinished = goalsToDelete.some(g => g.id === t.goalId && (g.unlocked || g.purchased));
            if (!isFinished && !keepHistory) {
              return false; // Delete and refund
            }
          }
          return true;
        }
      );

      return {
        ...currentState,
        goals: nextGoals,
        transactions: finalTransactions,
        expensesByCategory: rebuildExpensesByCategory(finalTransactions),
      };
    });

    const deletedCount = idsToDelete.length;
    setToast({
      visible: true,
      message: deletedCount === 1 ? 'Goal deleted' : `${deletedCount} goals deleted`,
    });

    return true;
  };

  const handleSaveRecurringExpense = (expenseData) => {
    const amount = Number(expenseData.amountValue);
    if (!expenseData.name.trim() || !Number.isFinite(amount) || amount <= 0) {
      return false;
    }

    const newExpense = {
      id: 'recurring-' + Date.now(),
      name: expenseData.name.trim(),
      amountValue: amount,
      frequency: expenseData.frequency || 'Monthly',
      dueDay: Number(expenseData.dueDay) || 1,
      category: expenseData.category || 'bills',
      accountId: expenseData.accountId || 'bank',
      startDate: getLocalDateString(new Date()),
      lastPaidCycleStart: null,
      lastTransactionId: null,
    };

    setBudgetState((currentState) => {
      return {
        ...currentState,
        recurringExpenses: [...(currentState.recurringExpenses || []), newExpense],
      };
    });

    setToast({
      visible: true,
      message: `Recurring expense "${newExpense.name}" created`,
    });

    return true;
  };

  const handleUpdateRecurringExpense = (expenseId, updates) => {
    const amount = Number(updates.amountValue);
    if (!updates.name.trim() || !Number.isFinite(amount) || amount <= 0) {
      return false;
    }

    setBudgetState((currentState) => {
      const nextExpenses = (currentState.recurringExpenses || []).map((item) => {
        if (item.id === expenseId) {
          return {
            ...item,
            name: updates.name.trim(),
            amountValue: amount,
            frequency: updates.frequency || item.frequency,
            dueDay: Number(updates.dueDay) || item.dueDay,
            category: updates.category || item.category,
            accountId: updates.accountId || item.accountId || 'bank',
          };
        }
        return item;
      });

      return {
        ...currentState,
        recurringExpenses: nextExpenses,
      };
    });

    setToast({
      visible: true,
      message: 'Recurring expense updated',
    });

    return true;
  };

  const handleDeleteRecurringExpense = (expenseIdOrIds) => {
    const idsToDelete = Array.isArray(expenseIdOrIds) ? expenseIdOrIds : [expenseIdOrIds];

    setBudgetState((currentState) => {
      const expensesToDelete = (currentState.recurringExpenses || []).filter((item) => idsToDelete.includes(item.id));
      const transactionIdsToRemove = expensesToDelete
        .map((exp) => exp.lastTransactionId)
        .filter(Boolean);

      let nextTransactions = currentState.transactions;
      if (transactionIdsToRemove.length > 0) {
        nextTransactions = currentState.transactions.filter(
          (t) => !transactionIdsToRemove.includes(t.id)
        );
      }

      const nextExpenses = (currentState.recurringExpenses || []).filter((item) => !idsToDelete.includes(item.id));
      return {
        ...currentState,
        recurringExpenses: nextExpenses,
        transactions: nextTransactions,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    const deletedCount = idsToDelete.length;
    setToast({
      visible: true,
      message: deletedCount === 1 ? 'Recurring expense deleted' : `${deletedCount} recurring expenses deleted`,
    });

    return true;
  };

  const handleToggleRecurringPaid = (expenseId) => {
    const today = new Date();
    const currentCycleStart = getCurrentCycleStart(latestBudgetStateRef.current.incomeSchedule, today);

    setBudgetState((currentState) => {
      const targetIndex = (currentState.recurringExpenses || []).findIndex((item) => item.id === expenseId);
      if (targetIndex === -1) return currentState;

      const targetExpense = currentState.recurringExpenses[targetIndex];
      const isPaid = targetExpense.lastPaidCycleStart && targetExpense.lastPaidCycleStart >= currentCycleStart;

      let nextTransactions = currentState.transactions;
      let nextLastTransactionId = targetExpense.lastTransactionId;
      let nextLastPaidCycleStart = targetExpense.lastPaidCycleStart;

      if (!isPaid) {
        const txData = {
          title: `Paid ${targetExpense.name}`,
          amount: targetExpense.amountValue,
          category: targetExpense.category,
          accountId: targetExpense.accountId || 'bank',
          type: 'expense',
          date: getCurrentDateLabel(),
        };
        const nextTx = createTransactionRecord(txData);
        nextLastTransactionId = nextTx.id;
        nextLastPaidCycleStart = currentCycleStart;

        nextTransactions = [nextTx, ...currentState.transactions];
        nextTransactions.sort((a, b) => b.createdAt - a.createdAt);
      } else {
        if (targetExpense.lastTransactionId) {
          nextTransactions = currentState.transactions.filter(
            (t) => t.id !== targetExpense.lastTransactionId
          );
        }
        nextLastTransactionId = null;
        nextLastPaidCycleStart = null;
      }

      const nextExpenses = (currentState.recurringExpenses || []).map((item) => {
        if (item.id === expenseId) {
          return {
            ...item,
            lastPaidCycleStart: nextLastPaidCycleStart,
            lastTransactionId: nextLastTransactionId,
          };
        }
        return item;
      });

      return {
        ...currentState,
        recurringExpenses: nextExpenses,
        transactions: nextTransactions,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    return true;
  };

  if (!isHydrated) {
    return null;
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.background} translucent={false} />
      <View style={[styles.appShell, { backgroundColor: colors.background }]}>
        {clockError && !budgetState.allowTimeTravel ? (
          <ClockBlockScreen
            errorType={clockError}
            onRetry={() => checkClockValidity(budgetState)}
          />
        ) : (
          <>
            {activeScreen === 'dashboard' ? (
              <DashboardScreen
                ref={dashboardRef}
                budgetSummary={dashboardData.budgetSummary}
                categorySummaries={dashboardData.categorySummaries}
                recentTransactions={dashboardData.recentTransactions}
                goals={dashboardData.processedGoals || []}
                incomeSchedule={budgetState.incomeSchedule}
                finScoreData={finScoreData}
                previousCycleScore={previousCycleScore}
                insights={insights}
                onToggleRecurringPaid={handleToggleRecurringPaid}
                onNavigateToTab={handleNavigateToTab}
                lastFocusIndex={lastFocusIndex}
                onFocusIndexChange={setLastFocusIndex}
                onSaveGoal={handleSaveGoal}
                onUpdateGoal={handleUpdateGoal}
                onDeleteGoal={handleDeleteGoal}
                onAddAccount={handleAddAccount}
                onUpdateAccount={handleUpdateAccount}
                onDeleteAccounts={handleDeleteAccounts}
                onOpenProfile={() => setActiveScreen('profile')}
                onOpenSettings={() => setActiveScreen('settings')}
                onViewAllTransactions={() => setActiveScreen('transactions')}
                onDeleteTransaction={handleDeleteTransaction}
                onManageAccounts={() => setActiveScreen('manageAccounts')}
                onInitiateGoalAction={handleInitiateGoalAction}
              />
            ) : activeScreen === 'budgets' ? (
              <BudgetCenterScreen
                ref={budgetCenterRef}
                categories={budgetState.categories}
                categorySummaries={dashboardData.categorySummaries}
                budgetSummary={dashboardData.budgetSummary}
                incomeSchedule={budgetState.incomeSchedule}
                transactions={budgetState.transactions || []}
                accounts={budgetState.accounts || []}
                onAddCategory={handleAddCategory}
                onUpdateCategory={handleUpdateCategory}
                onDeleteCategory={handleDeleteCategory}
                onDeleteTransaction={handleDeleteTransaction}
                onOpenProfile={() => setActiveScreen('profile')}
                onOpenSettings={() => setActiveScreen('settings')}
                onAddExpensePress={() => {
                  setModalExpenseOnly(true);
                  setModalVisible(true);
                }}
                onDetailsModalToggle={(isOpen) => setIsDetailsModalOpen(isOpen)}
                pendingNavigation={pendingBudgetNavigation}
                onClearPendingNavigation={() => setPendingBudgetNavigation(null)}
                onShowToast={showToast}
              />
            ) : activeScreen === 'recurringExpenses' ? (
              <RecurringExpensesScreen
                ref={recurringExpensesRef}
                recurringExpenses={budgetState.recurringExpenses || []}
                categories={budgetState.categories}
                accounts={dashboardData.budgetSummary.accounts || budgetState.accounts}
                currentCycleStart={getCurrentCycleStart(budgetState.incomeSchedule)}
                remainingBalance={dashboardData.budgetSummary.remainingBalance}
                onSaveRecurringExpense={handleSaveRecurringExpense}
                onUpdateRecurringExpense={handleUpdateRecurringExpense}
                onDeleteRecurringExpense={handleDeleteRecurringExpense}
                onToggleRecurringPaid={handleToggleRecurringPaid}
                onOpenProfile={() => setActiveScreen('profile')}
                onOpenSettings={() => setActiveScreen('settings')}
                modalVisible={recurringModalVisible}
                setModalVisible={setRecurringModalVisible}
                editingExpense={editingRecurringExpense}
                setEditingExpense={setEditingRecurringExpense}
              />
            ) : activeScreen === 'manageAccounts' ? (
              <ManageAccountsScreen
                budgetSummary={dashboardData.budgetSummary}
                monthlyIncome={budgetState.monthlyIncome}
                incomeSchedule={budgetState.incomeSchedule}
                onUpdateIncomeAndSchedule={handleUpdateIncomeAndSchedule}
                onAddAccount={handleAddAccount}
                onUpdateAccount={handleUpdateAccount}
                onDeleteAccounts={handleDeleteAccounts}
                onBack={() => setActiveScreen('dashboard')}
                onOpenProfile={() => setActiveScreen('profile')}
                onOpenSettings={() => setActiveScreen('settings')}
              />
            ) : activeScreen === 'add' ? (
              <AddExpenseScreen
                title={screens[activeScreen].label}
                categories={budgetState.categories}
                accounts={dashboardData.budgetSummary.accounts || budgetState.accounts}
                defaultAccount={budgetState.defaultAccount}
                onSaveExpense={handleSaveTransaction}
                onAddCategory={handleAddCategory}
                onOpenProfile={() => setActiveScreen('profile')}
                onOpenSettings={() => setActiveScreen('settings')}
                prefilledTx={prefilledTx}
              />
            ) : activeScreen === 'transactions' ? (
              <TransactionsScreen
                ref={transactionsRef}
                title={screens[activeScreen].label}
                transactions={dashboardData.recentTransactions}
                categories={budgetState.categories}
                accounts={dashboardData.budgetSummary.accounts || budgetState.accounts}
                onUpdateTransaction={handleUpdateTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                onOpenProfile={() => setActiveScreen('profile')}
                onOpenSettings={() => setActiveScreen('settings')}
              />
            ) : activeScreen === 'settings' ? (
              <SettingsScreen
                onOpenProfile={() => setActiveScreen('profile')}
                onOpenSettings={() => setActiveScreen('settings')}
                allowTimeTravel={budgetState.allowTimeTravel}
                onToggleTimeTravel={handleToggleTimeTravel}
                currency={budgetState.currency || 'USD'}
                onChangeCurrency={handleChangeCurrency}
                monthlyIncome={budgetState.monthlyIncome}
                incomeSchedule={budgetState.incomeSchedule}
                onUpdateIncomeAndSchedule={handleUpdateIncomeAndSchedule}
                weekStartDay={budgetState.weekStartDay || 'Monday'}
                onUpdateWeekStartDay={handleUpdateWeekStartDay}
                notificationsEnabled={budgetState.notificationsEnabled}
                onToggleNotifications={handleToggleNotifications}
                defaultAccount={budgetState.defaultAccount || 'bank'}
                onUpdateDefaultAccount={handleUpdateDefaultAccount}
                accounts={budgetState.accounts || []}
                categories={budgetState.categories || []}
                transactions={budgetState.transactions || []}
                onClearAppData={handleClearAppData}
              />
            ) : activeScreen === 'profile' ? (
              <ProfileScreen
                budgetSummary={dashboardData.budgetSummary}
                transactions={budgetState.transactions || []}
                accounts={budgetState.accounts || []}
                categories={budgetState.categories || []}
                currency={budgetState.currency || 'USD'}
                finScoreData={finScoreData}
                previousCycleScore={previousCycleScore}
                insights={insights}
                onToggleRecurringPaid={handleToggleRecurringPaid}
                onNavigateToTab={handleNavigateToTab}
                onOpenProfile={() => setActiveScreen('profile')}
                onOpenSettings={() => setActiveScreen('settings')}
              />
            ) : (
              <ActiveScreen
                title={screens[activeScreen].label}
                monthlyIncome={budgetState.monthlyIncome}
                onUpdateMonthlyIncome={handleUpdateIncomeAndSchedule}
                onOpenProfile={() => setActiveScreen('profile')}
                onOpenSettings={() => setActiveScreen('settings')}
              />
            )}
            <View style={[styles.navigationSafeArea, { backgroundColor: colors.surface }]}>
              <BottomNavigation
                tabs={tabs}
                activeTab={activeScreen}
                onTabPress={handleTabPress}
              />
            </View>
            {['dashboard', 'budgets', 'recurringExpenses', 'transactions'].includes(activeScreen) && !modalVisible && !recurringModalVisible && !isDetailsModalOpen && (
              <FloatingActionButton onPress={handleFabPress} />
            )}
            <AddExpenseModal
              visible={modalVisible}
              onClose={() => {
                setModalVisible(false);
              }}
              expenseOnly={modalExpenseOnly}
              categories={budgetState.categories}
              accounts={dashboardData.budgetSummary.accounts || budgetState.accounts}
              defaultAccount={budgetState.defaultAccount}
              onSaveExpense={handleSaveExpenseInModal}
              onAddCategory={handleAddCategory}
            />
          </>
        )}
        <Toast
          visible={toast.visible}
          message={toast.message}
          onClose={() => setToast((t) => ({ ...t, visible: false }))}
        />
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

const androidStatusBarHeight = Platform.OS === 'android' ? NativeStatusBar.currentHeight ?? 0 : 0;
const androidNavigationInset = 0;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: androidStatusBarHeight,
  },
  appShell: {
    flex: 1,
  },
  navigationSafeArea: {
    paddingBottom: androidNavigationInset,
  },
});
