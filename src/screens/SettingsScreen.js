import { Image, StyleSheet, Text, View, Switch } from 'react-native';

import AppHeader from '../components/AppHeader';
import { colors, radii, shadows, spacing } from '../theme/theme';

export default function SettingsScreen({
  onOpenProfile,
  onOpenSettings,
  allowTimeTravel = false,
  onToggleTimeTravel,
}) {
  return (
    <View style={styles.screen}>
      <AppHeader
        title="Settings"
        subtitle="App preferences"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <View style={styles.content}>
        {/* Sandbox Settings */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Sandbox Settings</Text>
          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingTitle}>Clock Testing Mode</Text>
              <Text style={styles.settingSubtitle}>
                Allow date shifts in device settings for cycle testing. If disabled, FinTrack locks if device clock is inaccurate.
              </Text>
            </View>
            <Switch
              value={allowTimeTravel}
              onValueChange={onToggleTimeTravel}
              trackColor={{ false: colors.border, true: colors.primary + '80' }}
              thumbColor={allowTimeTravel ? colors.primary : '#F4F3F4'}
            />
          </View>
        </View>

        {/* Future Settings Placeholder */}
        <View style={[styles.card, styles.placeholderCard]}>
          <Image
            source={require('../../assets/settings.png')}
            style={styles.placeholderIcon}
            resizeMode="contain"
          />
          <Text style={styles.placeholderTitle}>System Preferences</Text>
          <Text style={styles.placeholderBody}>
            Configurations for notifications, dark mode, and backup recovery will be available in a future update.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.navy,
    marginBottom: spacing.md,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    lineHeight: 15,
  },
  placeholderCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  placeholderIcon: {
    width: 48,
    height: 48,
  },
  placeholderTitle: {
    marginTop: spacing.md,
    fontSize: 16,
    fontWeight: '900',
    color: colors.navy,
  },
  placeholderBody: {
    marginTop: spacing.xs,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
