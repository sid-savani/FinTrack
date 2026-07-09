import { ScrollView, StyleSheet, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import AddExpenseForm from '../components/AddExpenseForm';
import { colors, spacing } from '../theme/theme';

export default function AddExpenseScreen({
  title,
  categories = [],
  accounts = [],
  onSaveExpense,
  onAddCategory,
  onOpenProfile,
  onOpenSettings,
  prefilledTx = null,
}) {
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
          onSaveExpense={onSaveExpense}
          onAddCategory={onAddCategory}
          autoFocus={false}
          prefilledTx={prefilledTx}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
  },
});