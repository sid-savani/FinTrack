import { Image, StyleSheet, Text, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import { colors, radii, shadows, spacing } from '../theme/theme';

export default function SettingsScreen({ onOpenProfile, onOpenSettings }) {
  return (
    <View style={styles.screen}>
      <AppHeader
        title="Settings"
        subtitle="App preferences"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <View style={styles.content}>
        <View style={styles.card}>
          <Image
            source={require('../../assets/settings.png')}
            style={styles.icon}
            resizeMode="contain"
          />
          <Text style={styles.title}>Settings & Preferences</Text>
          <Text style={styles.body}>
            This area will contain system configurations, dark mode preferences, and backup settings in a future update.
          </Text>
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
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  icon: {
    width: 64,
    height: 64,
  },
  title: {
    marginTop: spacing.lg,
    color: colors.navy,
    fontSize: 22,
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
