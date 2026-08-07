import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function ClockBlockScreen({ errorType, onRetry }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const isRollback = errorType === 'rollback';
  
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>⏰</Text>
        </View>
        <Text style={styles.title}>Inaccurate Device Clock</Text>
        <Text style={styles.body}>
          {isRollback
            ? 'We detected that your device’s date/time is set to the past. Please update your device settings to the correct time to run the app safely.'
            : 'Your device’s clock is not synchronized with network time. Please enable automatic date & time in your device settings to continue.'}
        </Text>
        
        <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.8}>
          <Text style={styles.retryText}>Check Again</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.xl,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.xl,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      ...shadows.card,
      width: '100%',
      maxWidth: 360,
    },
    iconContainer: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.redSoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.lg,
    },
    icon: {
      fontSize: 36,
    },
    title: {
      color: colors.navy,
      fontSize: 20,
      fontWeight: '900',
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
    body: {
      color: colors.textMuted,
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      fontWeight: '600',
      marginBottom: spacing.xl,
    },
    retryBtn: {
      backgroundColor: colors.primary,
      paddingVertical: 12,
      paddingHorizontal: spacing.xl,
      borderRadius: radii.md,
      width: '100%',
      alignItems: 'center',
    },
    retryText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '800',
    },
  });
};
