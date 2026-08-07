import { Image, StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';

import IconButton from './IconButton';
import { spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function AppHeader({ title = 'FinTrack', subtitle, onOpenProfile, onOpenSettings }) {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={styles.header}>
      <View style={styles.titleGroup}>
        <Image source={require('../../assets/applogo.png')} style={styles.logo} resizeMode="contain" />
        <View style={styles.textContainer}>
          <Text
            style={styles.title}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumScaleFactor={0.75}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={styles.subtitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumScaleFactor={0.85}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.actions}>
        <IconButton
          icon={require('../../assets/profile.png')}
          label="Open profile"
          onPress={onOpenProfile}
        />
        <IconButton
          icon={require('../../assets/settings.png')}
          label="Open settings"
          onPress={onOpenSettings}
        />
      </View>
    </View>
  );
}

const getStyles = (colors) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      paddingBottom: spacing.md,
    },
    titleGroup: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    textContainer: {
      flex: 1,
    },
    logo: {
      width: 42,
      height: 42,
      borderRadius: 14,
    },
    title: {
      color: colors.navy,
      fontSize: 28,
      fontWeight: '800',
    },
    subtitle: {
      marginTop: 2,
      color: colors.textMuted,
      fontSize: 14,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
  });
