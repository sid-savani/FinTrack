import { Image, StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';

import AppHeader from '../components/AppHeader';
import { radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function PlaceholderScreen({ title, onOpenProfile, onOpenSettings }) {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={styles.screen}>
      <AppHeader
        title={title}
        subtitle="Coming in a later phase"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <View style={styles.content}>
        <View style={styles.card}>
          <Image source={require('../../assets/applogo.png')} style={styles.icon} resizeMode="contain" />
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>
            This area is ready for the next FinTrack feature without adding extra dependencies.
          </Text>
        </View>
      </View>
    </View>
  );
}

const getStyles = (colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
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
    },
    icon: {
      width: 70,
      height: 70,
    },
    title: {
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
