import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../theme/theme';

export default function TransactionItem({
  transaction,
  categoryLabel,
  showCategory = false,
  onPress,
  onLongPress,
  onMenuPress,
  isSelectionMode = false,
  isSelected = false,
}) {
  const isIncome = transaction.amount.startsWith('+');

  const content = (
    <>
      {isSelectionMode && (
        <View style={[styles.checkboxContainer, isSelected && styles.checkboxSelected]}>
          {isSelected && <View style={styles.checkboxInner} />}
        </View>
      )}
      <View style={[styles.avatar, isIncome ? styles.incomeAvatar : styles.expenseAvatar]}>
        <Text style={styles.avatarText}>{transaction.title.charAt(0)}</Text>
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{transaction.title}</Text>
        {showCategory ? <Text style={styles.category}>{categoryLabel}</Text> : null}
        <Text style={styles.date}>{transaction.date}</Text>
      </View>
      <View style={styles.rightContainer}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.amount, isIncome && styles.incomeAmount]}>{transaction.amount}</Text>
        {onMenuPress && !isSelectionMode ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onMenuPress(transaction);
            }}
            style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}
          >
            <Text style={styles.menuText}>⋮</Text>
          </Pressable>
        ) : null}
      </View>
    </>
  );

  if (!onPress && !onLongPress) {
    return <View style={styles.row}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress ? () => onLongPress(transaction) : undefined}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pressed: {
    opacity: 0.82,
  },
  avatar: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  expenseAvatar: {
    backgroundColor: '#FFE7EB',
  },
  incomeAvatar: {
    backgroundColor: colors.successSoft,
  },
  avatarText: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  copy: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  category: {
    marginTop: 2,
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  date: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  amount: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    flexShrink: 1,
  },
  incomeAmount: {
    color: colors.primaryDark,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  menuButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuText: {
    color: colors.textMuted,
    fontSize: 20,
    fontWeight: 'bold',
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
});