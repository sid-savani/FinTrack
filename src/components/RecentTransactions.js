import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import TransactionItem from './TransactionItem';
import { radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import SectionHeader from './SectionHeader';

export default function RecentTransactions({ recentTransactions, accounts = [], onViewAll, onDeleteTransaction }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());

  const accountLabels = accounts.reduce((acc, a) => ({ ...acc, [a.id]: a.title }), {});
  const accountColors = accounts.reduce((acc, a) => ({ ...acc, [a.id]: a.color }), {});

  const displayedTransactions = recentTransactions.slice(0, 5);

  const handleLongPress = (transaction) => {
    setIsSelectionMode(true);
    setSelectedIds(new Set([transaction.id]));
  };

  const handlePress = (transaction) => {
    if (isSelectionMode) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(transaction.id)) {
          next.delete(transaction.id);
        } else {
          next.add(transaction.id);
        }
        return next;
      });
    }
  };

  const handleCancel = () => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;

    Alert.alert(
      'Delete Selected?',
      `Are you sure you want to delete the ${selectedIds.size} selected transactions? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: () => {
            const idsToDelete = Array.from(selectedIds);
            onDeleteTransaction(idsToDelete);
            handleCancel();
          },
        },
      ]
    );
  };

  return (
    <View>
      {isSelectionMode ? (
        <View style={styles.selectionHeaderContainer}>
          <Text style={styles.selectionTitle}>{selectedIds.size} Selected</Text>
          <View style={styles.selectionActions}>
            <Pressable
              onPress={handleCancel}
              style={({ pressed }) => [styles.selectionCancelButton, pressed && styles.pressed]}
            >
              <Text style={styles.selectionCancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleBulkDelete}
              disabled={selectedIds.size === 0}
              style={({ pressed }) => [
                styles.selectionDeleteButton,
                selectedIds.size === 0 && styles.disabledButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.selectionDeleteText}>Delete ({selectedIds.size})</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <SectionHeader title="Recent Transactions" actionLabel="View All" onActionPress={onViewAll} />
      )}
      <View style={styles.list}>
        {displayedTransactions.length > 0 ? (
          displayedTransactions.map((transaction) => {
            const accId = transaction.accountId || 'bank';
            return (
              <TransactionItem
                key={transaction.id}
                transaction={transaction}
                accountLabel={accountLabels[accId] ?? 'Bank'}
                accountColor={accountColors[accId] ?? '#3B82F6'}
                onPress={isSelectionMode ? () => handlePress(transaction) : undefined}
                onLongPress={handleLongPress}
                isSelectionMode={isSelectionMode}
                isSelected={selectedIds.has(transaction.id)}
              />
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No transactions to display</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const getStyles = (colors, isDark) =>
  StyleSheet.create({
    list: {
      overflow: 'hidden',
      borderRadius: radii.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    selectionHeaderContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
      paddingBottom: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    selectionTitle: {
      color: colors.navy,
      fontSize: 19,
      fontWeight: '800',
    },
    selectionActions: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    selectionCancelButton: {
      paddingHorizontal: spacing.md,
      paddingVertical: 6,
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
      paddingVertical: 6,
      borderRadius: radii.sm,
      backgroundColor: colors.redSoft,
      borderWidth: 1,
      borderColor: colors.redBorder,
    },
    selectionDeleteText: {
      color: colors.red,
      fontSize: 13,
      fontWeight: '800',
    },
    disabledButton: {
      opacity: 0.5,
    },
    pressed: {
      opacity: 0.8,
    },
    emptyContainer: {
      paddingVertical: spacing.xl,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      color: colors.textMuted,
      fontSize: 14,
      fontWeight: '600',
    },
  });
