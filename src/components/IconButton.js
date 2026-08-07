import { Image, Pressable, StyleSheet } from 'react-native';
import { useMemo } from 'react';

import { radii } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function IconButton({ icon, label, onPress }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Image source={icon} style={styles.icon} resizeMode="contain" />
    </Pressable>
  );
}

const getStyles = (colors, isDark) =>
  StyleSheet.create({
    button: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.md,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    icon: {
      width: 24,
      height: 24,
      tintColor: isDark ? colors.text : undefined,
    },
    pressed: {
      opacity: 0.72,
    },
  });
