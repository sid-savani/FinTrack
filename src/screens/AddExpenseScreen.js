import { ScrollView, StyleSheet, View } from 'react-native';
import { useMemo } from 'react';

import AppHeader from '../components/AppHeader';
import AddExpenseForm from '../components/AddExpenseForm';
import { spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function AddExpenseScreen({
  title,
  categories = [],
  accounts = [],
  defaultAccount,
  onSaveExpense,
  onAddCategory,
  onOpenProfile,
  onOpenSettings,
  prefilledTx = null,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={styles.screen}>
      <AppHeader
        title={title}
        subtitle="Add a transaction locally"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AddExpenseForm
          categories={categories}
          accounts={accounts}
          defaultAccount={defaultAccount}
          onSaveExpense={onSaveExpense}
          onAddCategory={onAddCategory}
          autoFocus={false}
          prefilledTx={prefilledTx}
        />
      </ScrollView>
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
      padding: spacing.xl,
    },
  });