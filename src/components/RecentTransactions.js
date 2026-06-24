import { StyleSheet, View } from 'react-native';

import TransactionItem from './TransactionItem';
import { colors, radii, spacing } from '../theme/theme';
import SectionHeader from './SectionHeader';

export default function RecentTransactions({ recentTransactions, onViewAll }) {
  const displayedTransactions = recentTransactions.slice(0, 5);
  return (
    <View>
      <SectionHeader title="Recent Transactions" actionLabel="View All" onActionPress={onViewAll} />
      <View style={styles.list}>
        {displayedTransactions.map((transaction) => {
          return (
            <TransactionItem key={transaction.id} transaction={transaction} />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    overflow: 'hidden',
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
