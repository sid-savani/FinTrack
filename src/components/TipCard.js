import { Image, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../theme/theme';

export default function TipCard() {
  return (
    <View style={styles.card}>
      <View style={styles.iconWrap}>
        <Image source={require('../../assets/applogo.png')} style={styles.icon} resizeMode="contain" />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>Financial Tip</Text>
        <Text style={styles.body}>You are doing great. Keep tracking your expenses every week.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: '#EAF3FF',
    borderWidth: 1,
    borderColor: '#C7DBF8',
  },
  iconWrap: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: colors.surface,
  },
  icon: {
    width: 32,
    height: 32,
  },
  copy: {
    flex: 1,
  },
  title: {
    color: colors.navy,
    fontSize: 17,
    fontWeight: '900',
  },
  body: {
    marginTop: spacing.xs,
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
