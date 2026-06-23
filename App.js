import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, SafeAreaView, StatusBar as NativeStatusBar, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import BottomNavigation from './src/components/BottomNavigation';
import {
  buildDashboardData,
  expenseCategoryIds,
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

const expenseCategoryIdSet = new Set(expenseCategoryIds);

const isExpenseCategory = (category) => expenseCategoryIdSet.has(category);

const updateExpenseTotalsForTransaction = (currentTotals, oldTransaction, nextTransaction) => {
  const nextTotals = { ...currentTotals };
  const oldAmount = Math.abs(parseTransactionAmount(oldTransaction.amountValue ?? oldTransaction.amount));
  const nextAmount = Math.abs(parseTransactionAmount(nextTransaction.amountValue ?? nextTransaction.amount));

  if (isExpenseCategory(oldTransaction.category)) {
    nextTotals[oldTransaction.category] = Math.max(0, (nextTotals[oldTransaction.category] ?? 0) - oldAmount);
  }

  if (isExpenseCategory(nextTransaction.category)) {
    nextTotals[nextTransaction.category] = (nextTotals[nextTransaction.category] ?? 0) + nextAmount;
  }

  return nextTotals;
};

const createTransactionRecord = ({ title, amount, category }) => {
  const numericAmount = Math.abs(Number(amount) || 0);

  return {
    id: String(Date.now()),
    title: title.trim(),
    category,
    date: getCurrentDateLabel(),
    createdAt: Date.now(),
    amountValue: numericAmount,
    amount: formatTransactionAmount(numericAmount, category),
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

  const handleSaveExpense = (expense) => {
    const amount = Number(expense.amount);

    if (!expense.title.trim() || !expense.category || !Number.isFinite(amount) || amount <= 0) {
      return false;
    }

    const nextTransaction = createTransactionRecord(expense);

    setBudgetState((currentState) => ({
      ...currentState,
      expensesByCategory: {
        ...currentState.expensesByCategory,
        [expense.category]: (currentState.expensesByCategory[expense.category] ?? 0) + nextTransaction.amountValue,
      },
      transactions: [
        nextTransaction,
        ...currentState.transactions,
      ],
    }));

    return true;
  };

  const handleUpdateCategoryBudgets = (nextCategoryBudgets) => {
    const updatedBudgets = {};
    for (const categoryId of expenseCategoryIds) {
      const amount = Number(nextCategoryBudgets[categoryId]);

      if (!Number.isFinite(amount) || amount < 0) {
        return false;
      }
      updatedBudgets[categoryId] = amount;
    }

    setBudgetState((currentState) => ({
      ...currentState,
      categoryBudgets: updatedBudgets,
    }));

    return true;
  };

  const handleUpdateMonthlyIncome = (nextMonthlyIncome) => {
    const amount = Number(nextMonthlyIncome);

    if (!Number.isFinite(amount) || amount < 0) {
      return false;
    }

    setBudgetState((currentState) => ({
      ...currentState,
      monthlyIncome: amount,
    }));

    return true;
  };

  const handleUpdateTransaction = (transactionId, updates) => {
    const amount = Number(updates.amount);

    if (!updates.title.trim() || !updates.category || !Number.isFinite(amount) || amount <= 0) {
      return false;
    }

    let didUpdate = false;

    setBudgetState((currentState) => {
      const transactionIndex = currentState.transactions.findIndex((transaction) => transaction.id === transactionId);

      if (transactionIndex === -1) {
        return currentState;
      }

      const currentTransaction = currentState.transactions[transactionIndex];
      const nextTransaction = {
        ...currentTransaction,
        title: updates.title.trim(),
        category: updates.category,
        amountValue: Math.abs(amount),
        amount: formatTransactionAmount(Math.abs(amount), updates.category),
      };

      didUpdate = true;

      return {
        ...currentState,
        expensesByCategory: updateExpenseTotalsForTransaction(
          currentState.expensesByCategory,
          currentTransaction,
          nextTransaction
        ),
        transactions: currentState.transactions.map((transaction) =>
          transaction.id === transactionId ? nextTransaction : transaction
        ),
      };
    });

    return didUpdate;
  };

  const handleDeleteTransaction = (transactionId) => {
    let didDelete = false;

    setBudgetState((currentState) => {
      const transactionToDelete = currentState.transactions.find((transaction) => transaction.id === transactionId);

      if (!transactionToDelete) {
        return currentState;
      }

      didDelete = true;

      const nextTotals = { ...currentState.expensesByCategory };

      if (isExpenseCategory(transactionToDelete.category)) {
        const deletedAmount = Math.abs(parseTransactionAmount(transactionToDelete.amountValue ?? transactionToDelete.amount));
        nextTotals[transactionToDelete.category] = Math.max(
          0,
          (nextTotals[transactionToDelete.category] ?? 0) - deletedAmount
        );
      }

      return {
        ...currentState,
        expensesByCategory: nextTotals,
        transactions: currentState.transactions.filter((transaction) => transaction.id !== transactionId),
      };
    });

    return didDelete;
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
            categoryBudgets={budgetState.categoryBudgets}
            onUpdateMonthlyIncome={handleUpdateMonthlyIncome}
            onUpdateCategoryBudgets={handleUpdateCategoryBudgets}
            onOpenProfile={() => setActiveScreen('profile')}
            onOpenSettings={() => setActiveScreen('settings')}
          />
        ) : activeScreen === 'add' ? (
          <AddExpenseScreen
            title={screens[activeScreen].label}
            onSaveExpense={handleSaveExpense}
            onOpenProfile={() => setActiveScreen('profile')}
            onOpenSettings={() => setActiveScreen('settings')}
          />
        ) : activeScreen === 'transactions' ? (
          <TransactionsScreen
            title={screens[activeScreen].label}
            budgetSummary={dashboardData.budgetSummary}
            transactions={budgetState.transactions}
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
            onUpdateMonthlyIncome={handleUpdateMonthlyIncome}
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
