import { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import BudgetSummary from '../components/BudgetSummary';
import TransactionDetailsModal from '../components/TransactionDetailsModal';
import TransactionItem from '../components/TransactionItem';
import { colors, radii, shadows, spacing } from '../theme/theme';

export default function TransactionsScreen({
  title,
  budgetSummary,
  transactions,
  categories = [],
  onUpdateTransaction,
  onDeleteTransaction,
  onOpenProfile,
  onOpenSettings,
}) {
  const categoryFilters = useMemo(
    () => [{ id: 'all', title: 'All' }, { id: 'income', title: 'Income' }, ...categories],
    [categories]
  );

  const categoryLabels = useMemo(
    () =>
      categories.reduce(
        (labels, category) => ({ ...labels, [category.id]: category.title }),
        { income: 'Income' }
      ),
    [categories]
  );

  const editCategoryOptions = useMemo(
    () => [{ id: 'income', title: 'Income' }, ...categories],
    [categories]
  );
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedTransactionId, setSelectedTransactionId] = useState(null);

  const sortedTransactions = useMemo(
    () => [...transactions].sort((left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0)),
    [transactions]
  );

  const filteredTransactions = useMemo(
    () =>
      activeFilter === 'all'
        ? sortedTransactions
        : sortedTransactions.filter((transaction) => transaction.category === activeFilter),
    [activeFilter, sortedTransactions]
  );

  const selectedTransaction = useMemo(
    () => transactions.find((transaction) => transaction.id === selectedTransactionId) ?? null,
    [selectedTransactionId, transactions]
  );

  useEffect(() => {
    if (selectedTransactionId && !selectedTransaction) {
      setSelectedTransactionId(null);
    }
  }, [selectedTransaction, selectedTransactionId]);

  const confirmDeleteTransaction = (transaction) => {
    Alert.alert(
      'Delete transaction?',
      'This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDeleteTransaction(transaction.id);
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleTransactionAction = (transaction) => {
    Alert.alert(
      'Transaction Actions',
      `Options for "${transaction.title}"`,
      [
        {
          text: 'Edit',
          onPress: () => {
            setSelectedTransactionId(transaction.id);
          },
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            confirmDeleteTransaction(transaction);
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title={title}
        subtitle="Newest transactions first"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TransactionItem
            transaction={item}
            categoryLabel={categoryLabels[item.category] ?? item.category ?? 'Uncategorized'}
            showCategory
            onPress={() => setSelectedTransactionId(item.id)}
            onLongPress={handleTransactionAction}
            onMenuPress={handleTransactionAction}
          />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <BudgetSummary summary={budgetSummary} />

            <View>
              <Text style={styles.sectionTitle}>Filter by category</Text>
              <View style={styles.filters}>
                {categoryFilters.map((filter) => {
                  const isActive = activeFilter === filter.id;

                  return (
                    <Pressable
                      key={filter.id}
                      onPress={() => setActiveFilter(filter.id)}
                      style={({ pressed }) => [
                        styles.filterChip,
                        isActive && styles.filterChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                        {filter.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No transactions found</Text>
            <Text style={styles.emptyBody}>Try a different category filter.</Text>
          </View>
        }
      />
      <TransactionDetailsModal
        visible={Boolean(selectedTransaction)}
        transaction={selectedTransaction}
        categoryOptions={editCategoryOptions}
        onClose={() => setSelectedTransactionId(null)}
        onSaveTransaction={onUpdateTransaction}
        onDeleteTransaction={onDeleteTransaction}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  headerContent: {
    gap: spacing.xl,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFEAD8',
  },
  filterText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  filterTextActive: {
    color: colors.primaryDark,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  emptyTitle: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  emptyBody: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});