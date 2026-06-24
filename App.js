import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, SafeAreaView, StatusBar as NativeStatusBar, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import BottomNavigation from './src/components/BottomNavigation';
import {
  buildDashboardData,
  formatTransactionAmount,
  getCurrentDateLabel,
  initialBudgetState,
  parseTransactionAmount,
} from './src/data/dashboardData';
import { loadBudgetState, saveBudgetState } from './src/data/budgetStorage';
import DashboardScreen from './src/screens/DashboardScreen';
import BudgetCenterScreen from './src/screens/BudgetCenterScreen';
import AddExpenseScreen from './src/screens/AddExpenseScreen';
import TransactionsScreen from './src/screens/TransactionsScreen';
import PlaceholderScreen from './src/screens/PlaceholderScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { colors } from './src/theme/theme';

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

const createTransactionRecord = ({ title, amount, category, type = 'expense', date }) => {
  const numericAmount = Math.abs(Number(amount) || 0);
  const dateLabel = date ? date.trim() : getCurrentDateLabel();
  const parsedCreatedAt = parseDateString(dateLabel, Date.now());

  return {
    id: String(Date.now()),
    title: title.trim(),
    category,
    type,
    date: dateLabel,
    createdAt: parsedCreatedAt,
    amountValue: numericAmount,
    amount: formatTransactionAmount(numericAmount, category, type),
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
};

const bottomTabs = ['dashboard', 'budgets', 'add', 'transactions'];

export default function App() {
  const [budgetState, setBudgetState] = useState(initialBudgetState);
  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [isHydrated, setIsHydrated] = useState(false);
  const latestBudgetStateRef = useRef(initialBudgetState);
  const dashboardData = useMemo(() => buildDashboardData(budgetState), [budgetState]);
  const ActiveScreen = screens[activeScreen].component;

  latestBudgetStateRef.current = budgetState;

  const persistBudgetState = async (nextBudgetState) => {
    if (!isHydrated) {
      return;
    }

    console.log('[FinTrack] persistBudgetState:requested', {
      monthlyIncome: nextBudgetState.monthlyIncome,
      totalTransactions: nextBudgetState.transactions.length,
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

      setBudgetState(savedBudgetState);
      setIsHydrated(true);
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

    const nextTransaction = createTransactionRecord(transactionData);

    setBudgetState((currentState) => {
      const nextTransactions = [nextTransaction, ...currentState.transactions];
      nextTransactions.sort((a, b) => b.createdAt - a.createdAt);
      return {
        ...currentState,
        transactions: nextTransactions,
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    return true;
  };

  const handleUpdateIncomeAndSchedule = (incomeAmount, schedule) => {
    const amount = Number(incomeAmount);

    if (!Number.isFinite(amount) || amount < 0) {
      return false;
    }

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
          isBaseIncome: true,
          date: getCurrentDateLabel(),
          createdAt: Date.now(),
          amountValue: amount,
          amount: formatTransactionAmount(amount, 'income', 'income'),
        };
        nextTransactions.unshift(baseTx);
        nextTransactions.sort((a, b) => b.createdAt - a.createdAt);
      }

      return {
        ...currentState,
        monthlyIncome: amount,
        incomeSchedule: schedule,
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
        { id: categoryId, title, color, budget },
      ];
      return {
        ...currentState,
        categories: nextCategories,
      };
    });

    return true;
  };

  const handleUpdateCategory = (categoryId, updates) => {
    const title = updates.title.trim();
    const budget = Number(updates.budget);
    const color = updates.color;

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
        cat.id === categoryId ? { ...cat, title, color, budget } : cat
      );
      return {
        ...currentState,
        categories: nextCategories,
      };
    });

    return true;
  };

  const handleDeleteCategory = (categoryId) => {
    setBudgetState((currentState) => {
      const nextCategories = currentState.categories.filter((cat) => cat.id !== categoryId);
      return {
        ...currentState,
        categories: nextCategories,
      };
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

    setBudgetState((currentState) => {
      const transactionIndex = currentState.transactions.findIndex((transaction) => transaction.id === transactionId);

      if (transactionIndex === -1) {
        return currentState;
      }

      const currentTransaction = currentState.transactions[transactionIndex];
      const nextCreatedAt = parseDateString(updates.date, currentTransaction.createdAt);
      
      const nextType = currentTransaction.type || (currentTransaction.category === 'income' ? 'income' : 'expense');

      const nextTransaction = {
        ...currentTransaction,
        title: updates.title.trim(),
        category: updates.category,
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
        expensesByCategory: rebuildExpensesByCategory(nextTransactions),
      };
    });

    return true;
  };

  const handleDeleteTransaction = (transactionId) => {
    const transaction = budgetState.transactions.find(
      (t) => t.id === transactionId
    );

    if (!transaction) {
      return false;
    }

    setBudgetState((currentState) => {
      const nextTransactions = currentState.transactions.filter((t) => t.id !== transactionId);

      let nextMonthlyIncome = currentState.monthlyIncome;
      if (transaction.isBaseIncome) {
        nextMonthlyIncome = 0;
      }

      return {
        ...currentState,
        monthlyIncome: nextMonthlyIncome,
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
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" backgroundColor={colors.background} translucent={false} />
      <View style={styles.appShell}>
        {activeScreen === 'dashboard' ? (
          <DashboardScreen
            budgetSummary={dashboardData.budgetSummary}
            categorySummaries={dashboardData.categorySummaries}
            recentTransactions={dashboardData.recentTransactions}
            onOpenProfile={() => setActiveScreen('profile')}
            onOpenSettings={() => setActiveScreen('settings')}
          />
        ) : activeScreen === 'budgets' ? (
          <BudgetCenterScreen
            monthlyIncome={budgetState.monthlyIncome}
            incomeSchedule={budgetState.incomeSchedule}
            categories={budgetState.categories}
            onUpdateIncomeAndSchedule={handleUpdateIncomeAndSchedule}
            onAddCategory={handleAddCategory}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={handleDeleteCategory}
            onOpenProfile={() => setActiveScreen('profile')}
            onOpenSettings={() => setActiveScreen('settings')}
          />
        ) : activeScreen === 'add' ? (
          <AddExpenseScreen
            title={screens[activeScreen].label}
            categories={budgetState.categories}
            onSaveExpense={handleSaveTransaction}
            onOpenProfile={() => setActiveScreen('profile')}
            onOpenSettings={() => setActiveScreen('settings')}
          />
        ) : activeScreen === 'transactions' ? (
          <TransactionsScreen
            title={screens[activeScreen].label}
            budgetSummary={dashboardData.budgetSummary}
            transactions={budgetState.transactions}
            categories={budgetState.categories}
            onUpdateTransaction={handleUpdateTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onOpenProfile={() => setActiveScreen('profile')}
            onOpenSettings={() => setActiveScreen('settings')}
          />
        ) : activeScreen === 'settings' ? (
          <SettingsScreen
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
        <View style={styles.navigationSafeArea}>
          <BottomNavigation
            tabs={tabs}
            activeTab={activeScreen}
            onTabPress={setActiveScreen}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const androidStatusBarHeight = Platform.OS === 'android' ? NativeStatusBar.currentHeight ?? 0 : 0;
const androidNavigationInset = Platform.OS === 'android' ? 16 : 0;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: androidStatusBarHeight,
    backgroundColor: colors.background,
  },
  appShell: {
    flex: 1,
    backgroundColor: colors.background,
  },
  navigationSafeArea: {
    paddingBottom: androidNavigationInset,
    backgroundColor: colors.surface,
  },
});
