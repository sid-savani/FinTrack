import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import ImageViewerModal from './ImageViewerModal';
import { spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { formatTransactionAmount } from '../data/dashboardData';

export default function TransactionItem({
  transaction,
  categoryLabel,
  accountLabel,
  accountColor,
  showCategory = false,
  onPress,
  onLongPress,
  onMenuPress,
  isSelectionMode = false,
  isSelected = false,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  const [isPhotoViewerVisible, setIsPhotoViewerVisible] = useState(false);
  const isIncome = transaction.type === 'income' || transaction.category === 'income';
  const displayAmount = formatTransactionAmount(transaction.amountValue, transaction.category, transaction.type);

  const content = (
    <>
      {isSelectionMode && (
        <View style={[styles.checkboxContainer, isSelected && styles.checkboxSelected]}>
          {isSelected && <View style={styles.checkboxInner} />}
        </View>
      )}
      <View style={[styles.avatar, isIncome ? styles.incomeAvatar : styles.expenseAvatar]}>
        {transaction.photoUri ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              setIsPhotoViewerVisible(true);
            }}
            style={({ pressed }) => [styles.avatarPressable, pressed && styles.pressed]}
          >
            <Image source={{ uri: transaction.photoUri }} style={styles.photoAvatar} resizeMode="cover" />
          </Pressable>
        ) : (
          <Text style={styles.avatarText}>{transaction.title.charAt(0)}</Text>
        )}
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{transaction.title}</Text>
        <View style={styles.metaRow}>
          {showCategory && categoryLabel ? (
            <Text numberOfLines={1} style={styles.category}>{categoryLabel}</Text>
          ) : null}
          {showCategory && categoryLabel && accountLabel ? (
            <Text style={styles.separator}>•</Text>
          ) : null}
          {accountLabel ? (
            <View style={[styles.accountBadge, { backgroundColor: `${accountColor || '#3B82F6'}20` }]}>
              <Text numberOfLines={1} style={[styles.accountBadgeText, { color: accountColor || colors.primaryDark }]}>
                {accountLabel}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.date}>{transaction.date}</Text>
      </View>
      <View style={styles.rightContainer}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.amount, isIncome ? styles.incomeAmount : styles.expenseAmount]}>{displayAmount}</Text>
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
    return (
      <>
        <View style={styles.row}>{content}</View>
        <ImageViewerModal
          visible={isPhotoViewerVisible}
          imageUri={transaction.photoUri}
          title={transaction.title}
          onClose={() => setIsPhotoViewerVisible(false)}
        />
      </>
    );
  }

  return (
    <>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress ? () => onLongPress(transaction) : undefined}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        {content}
      </Pressable>
      <ImageViewerModal
        visible={isPhotoViewerVisible}
        imageUri={transaction.photoUri}
        title={transaction.title}
        onClose={() => setIsPhotoViewerVisible(false)}
      />
    </>
  );
}

const getStyles = (colors, isDark) =>
  StyleSheet.create({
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
      backgroundColor: colors.redSoft,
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
    expenseAmount: {
      color: colors.red,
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
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 2,
      flexWrap: 'wrap',
    },
    separator: {
      color: colors.textMuted,
      fontSize: 10,
      fontWeight: '600',
    },
    accountBadge: {
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
      maxWidth: 90,
    },
    accountBadgeText: {
      fontSize: 9,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    photoAvatar: {
      width: 42,
      height: 42,
      borderRadius: 16,
    },
    avatarPressable: {
      width: 42,
      height: 42,
      borderRadius: 16,
      overflow: 'hidden',
    },
  });