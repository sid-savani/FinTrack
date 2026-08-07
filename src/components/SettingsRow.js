import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function SettingsRow({
  icon,
  iconBg,
  title,
  subtitle,
  value,
  isSwitch = false,
  switchValue = false,
  onSwitchChange,
  onPress,
  isComingSoon = false,
  badgeText,
  destructive = false,
  disabled = false,
  showChevron = true,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  const effectiveIconBg = iconBg || colors.surfaceMuted;
  const isClickable = Boolean(onPress) && !isSwitch && !isComingSoon && !disabled;

  const content = (
    <View style={[styles.rowContainer, disabled && styles.rowDisabled]}>
      {Boolean(icon) && (
        <View style={[styles.iconContainer, { backgroundColor: effectiveIconBg }]}>
          {typeof icon === 'string' ? (
            <Text style={styles.iconEmoji}>{icon}</Text>
          ) : (
            icon
          )}
        </View>
      )}

      <View style={styles.textContainer}>
        <Text style={[styles.title, destructive && styles.destructiveTitle]}>
          {title}
        </Text>
        {Boolean(subtitle) && (
          <Text style={styles.subtitle}>{subtitle}</Text>
        )}
      </View>

      <View style={styles.rightContainer}>
        {Boolean(badgeText) && !isComingSoon && (
          <View style={styles.valueBadge}>
            <Text style={styles.valueBadgeText}>{badgeText}</Text>
          </View>
        )}

        {Boolean(value) && !badgeText && !isComingSoon && (
          <Text style={styles.valueText}>{value}</Text>
        )}

        {isComingSoon && (
          <View style={styles.comingSoonBadge}>
            <Text style={styles.comingSoonBadgeText}>Coming Soon</Text>
          </View>
        )}

        {isSwitch ? (
          <Switch
            value={switchValue}
            onValueChange={onSwitchChange}
            disabled={disabled}
            trackColor={{ false: colors.border, true: colors.primary + '80' }}
            thumbColor={switchValue ? colors.primary : colors.surfaceMuted}
          />
        ) : (
          isClickable && showChevron && (
            <Text style={styles.chevron}>›</Text>
          )
        )}
      </View>
    </View>
  );

  if (isClickable) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={styles.pressable}>{content}</View>;
}

const getStyles = (colors, isDark) =>
  StyleSheet.create({
    pressable: {
      borderRadius: radii.sm,
      overflow: 'hidden',
    },
    pressed: {
      opacity: 0.7,
      backgroundColor: colors.surfaceMuted + '80',
    },
    rowContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.sm,
      gap: spacing.md,
      minHeight: 56,
    },
    rowDisabled: {
      opacity: 0.6,
    },
    iconContainer: {
      width: 38,
      height: 38,
      borderRadius: radii.sm,
      justifyContent: 'center',
      alignItems: 'center',
    },
    iconEmoji: {
      fontSize: 18,
    },
    textContainer: {
      flex: 1,
      justifyContent: 'center',
    },
    title: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.navy,
    },
    destructiveTitle: {
      color: colors.red,
    },
    subtitle: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.textMuted,
      marginTop: 2,
      lineHeight: 15,
    },
    rightContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    valueText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textMuted,
    },
    valueBadge: {
      backgroundColor: colors.surfaceMuted,
      paddingHorizontal: spacing.sm,
      paddingVertical: 4,
      borderRadius: radii.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    valueBadgeText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.primaryDark,
    },
    comingSoonBadge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
      borderRadius: radii.sm,
      backgroundColor: isDark ? '#332815' : '#FEF3C7',
      borderWidth: 1,
      borderColor: isDark ? '#5C481A' : '#F59E0B',
    },
    comingSoonBadgeText: {
      color: isDark ? '#FBBF24' : '#92400E',
      fontSize: 10,
      fontWeight: '800',
    },
    chevron: {
      fontSize: 20,
      fontWeight: '600',
      color: colors.textMuted,
      marginLeft: 2,
    },
  });
