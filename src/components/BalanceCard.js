import { Image, StyleSheet, Text, View } from 'react-native';

import { colors, radii, shadows, spacing } from '../theme/theme';

export default function BalanceCard({ amount }) {
  return (
    <View style={styles.card}>
      <View style={styles.copy}>
        <Text style={styles.label}>Total Money In Hand</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.amount}>{amount}</Text>
      </View>
      <View style={styles.iconWrap}>
        <Image source={require('../../assets/wallet.png')} style={styles.icon} resizeMode="contain" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: '#CBEADF',
    ...shadows.card,
  },
  copy: {
    flex: 1,
  },
  label: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
  amount: {
    marginTop: spacing.sm,
    color: colors.primaryDark,
    fontSize: 34,
    fontWeight: '900',
  },
  iconWrap: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.successSoft,
  },
  icon: {
    width: 48,
    height: 48,
  },
});
