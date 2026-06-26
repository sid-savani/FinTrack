import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import BalanceCard from '../components/BalanceCard';
import BudgetSummary from '../components/BudgetSummary';
import BudgetOverview from '../components/BudgetOverview';
import RecentTransactions from '../components/RecentTransactions';
import TipCard from '../components/TipCard';
import GoalModal from '../components/GoalModal';
import { spacing } from '../theme/theme';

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

  const handlePressGoalProgress = (goal) => {
    setSelectedGoal(goal || null);
    setGoalModalVisible(true);
  };

  const handlePressGoalTimelineCard = (goal) => {
    setSelectedGoal(goal);
    setGoalModalVisible(true);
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
          budgetSummary={budgetSummary}
          categorySummaries={categorySummaries}
          transactions={recentTransactions}
          goals={goals}
          incomeSchedule={incomeSchedule}
          onPressGoalCard={handlePressGoalTimelineCard}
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
});
