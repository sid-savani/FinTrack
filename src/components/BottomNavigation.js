import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';

import { getShadows, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function BottomNavigation({ tabs, activeTab, onTabPress }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  return (
    <View style={styles.wrapper}>
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab;

        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onTabPress(tab.key)}
            style={({ pressed }) => [
              styles.item,
              isActive && styles.activeItem,
              pressed && styles.pressed,
            ]}
          >
            <Image
              source={tab.icon}
              style={[
                styles.icon,
                isActive && styles.activeIcon,
                isDark && !isActive && styles.darkInactiveIcon,
              ]}
              resizeMode="contain"
            />
            <Text style={[styles.label, isActive && styles.activeLabel]} numberOfLines={1}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 88,
      paddingHorizontal: spacing.md,
      paddingTop: 6,
      paddingBottom: 20,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      ...shadows.card,
    },
    item: {
      flex: 1,
      flexBasis: 0,
      minHeight: 54,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      borderRadius: 16,
    },
    activeItem: {
      backgroundColor: colors.successSoft,
    },
    icon: {
      width: 24,
      height: 24,
      opacity: 0.72,
    },
    darkInactiveIcon: {
      tintColor: colors.textMuted,
      opacity: 0.85,
    },
    activeIcon: {
      opacity: 1,
      tintColor: isDark ? colors.primaryDark : undefined,
    },
    label: {
      color: colors.textMuted,
      fontSize: 11,
      fontWeight: '600',
    },
    activeLabel: {
      color: colors.primaryDark,
    },
    pressed: {
      opacity: 0.75,
    },
  });
};
