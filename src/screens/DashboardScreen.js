import { ScrollView, StyleSheet, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import BalanceCard from '../components/BalanceCard';
import BudgetSummary from '../components/BudgetSummary';
import BudgetOverview from '../components/BudgetOverview';
import RecentTransactions from '../components/RecentTransactions';
import TipCard from '../components/TipCard';
import { spacing } from '../theme/theme';

export default function DashboardScreen({ budgetSummary, categorySummaries, recentTransactions, onOpenProfile, onOpenSettings, onViewAllTransactions, onDeleteTransaction }) {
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
        <BudgetSummary summary={budgetSummary} />
        <BudgetOverview budgetSummary={budgetSummary} categorySummaries={categorySummaries} transactions={recentTransactions} />
        <TipCard />
        <RecentTransactions recentTransactions={recentTransactions} onViewAll={onViewAllTransactions} onDeleteTransaction={onDeleteTransaction} />
      </ScrollView>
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
