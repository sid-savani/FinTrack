import { StyleSheet, Text, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import { colors, spacing, radii } from '../theme/theme';

export default function RecurringExpensesScreen({ onOpenProfile, onOpenSettings }) {
  return (
    <View style={styles.screen}>
      <AppHeader
        title="Recurring"
        subtitle="Manage regular payments"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.body}>this is recurringexpenses page</Text>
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
  },
  body: {
    color: colors.navy,
    fontSize: 18,
    lineHeight: 22,
    textAlign: 'center',
    fontWeight: '600',
  },
});
