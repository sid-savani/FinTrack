import { Animated, Platform, Pressable, StyleSheet } from 'react-native';
import { useMemo, useRef } from 'react';
import { getShadows } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function FloatingActionButton({ onPress, style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      useNativeDriver: true,
      tension: 100,
      friction: 6,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 100,
      friction: 6,
    }).start();
  };

  return (
    <Animated.View style={[styles.container, style, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Add transaction"
      >
        <Animated.Text style={styles.icon}>+</Animated.Text>
      </Pressable>
    </Animated.View>
  );
}

const FAB_BOTTOM = Platform.OS === 'android' ? 78 + 16 + 20 : 78 + 20;

const getStyles = (colors) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
    container: {
      position: 'absolute',
      right: 20,
      bottom: FAB_BOTTOM,
      zIndex: 999,
    },
    button: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadows.card,
      elevation: 6,
    },
    icon: {
      color: '#FFFFFF',
      fontSize: 28,
      fontWeight: '400',
      lineHeight: 30,
      textAlign: 'center',
    },
    pressed: {
      opacity: 0.9,
    },
  });
};
