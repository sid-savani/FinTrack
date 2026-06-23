import { Image, StyleSheet, Text, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import { colors, radii, spacing } from '../theme/theme';

export default function ProfileScreen({ onOpenProfile, onOpenSettings }) {
  return (
    <View style={styles.screen}>
      <AppHeader
        title="Profile"
        subtitle="Local user profile"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <View style={styles.content}>
        <View style={styles.card}>
          <Image source={require('../../assets/profile.png')} style={styles.avatar} resizeMode="contain" />
          <Text style={styles.name}>FinTrack User</Text>
          <Text style={styles.body}>Profile details will stay on this device when added later.</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
  },
  card: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 82,
    height: 82,
  },
  name: {
    marginTop: spacing.lg,
    color: colors.navy,
    fontSize: 24,
    fontWeight: '900',
  },
  body: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    fontWeight: '600',
  },
});
