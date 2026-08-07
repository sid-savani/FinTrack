import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useMemo } from 'react';

import { spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function SectionHeader({ title, actionLabel, onActionPress, actionStyle, actionTextStyle, titleStyle }) {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={styles.header}>
      <Text style={[styles.title, titleStyle]}>{title}</Text>
      {actionLabel ? (
        <TouchableOpacity onPress={onActionPress} activeOpacity={0.7} style={actionStyle}>
          <Text style={[styles.action, actionTextStyle]}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const getStyles = (colors) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    title: {
      color: colors.navy,
      fontSize: 19,
      fontWeight: '800',
    },
    action: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: '700',
    },
  });
