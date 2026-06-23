import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../theme/theme';

export default function TransactionItem({ transaction, categoryLabel, showCategory = false, onPress }) {
  const isIncome = transaction.amount.startsWith('+');

  const content = (
    <>
      <View style={[styles.avatar, isIncome ? styles.incomeAvatar : styles.expenseAvatar]}>
        <Text style={styles.avatarText}>{transaction.title.charAt(0)}</Text>
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{transaction.title}</Text>
        {showCategory ? <Text style={styles.category}>{categoryLabel}</Text> : null}
        <Text style={styles.date}>{transaction.date}</Text>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.amount, isIncome && styles.incomeAmount]}>{transaction.amount}</Text>
    </>
  );

  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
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
});