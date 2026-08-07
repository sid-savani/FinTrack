import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AddExpenseForm from './AddExpenseForm';
import { radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

const SCREEN_HEIGHT = Dimensions.get('window').height;

export default function AddExpenseModal({
  visible,
  onClose,
  categories = [],
  accounts = [],
  defaultAccount,
  onSaveExpense,
  onAddCategory,
  expenseOnly = false,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  const [shouldRender, setShouldRender] = useState(visible);
  const anim = useRef(new Animated.Value(0)).current;
  const formRef = useRef(null);
  const [formState, setFormState] = useState({ isSaveDisabled: true, transactionType: 'expense' });

  const handleFormStateChange = (state) => {
    if (state.isSaveDisabled !== formState.isSaveDisabled || state.transactionType !== formState.transactionType) {
      setFormState(state);
    }
  };

  useEffect(() => {
    if (visible) {
      setShouldRender(true);
      setFormState({ isSaveDisabled: true, transactionType: 'expense' });
    } else if (shouldRender) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setShouldRender(false);
        }
      });
    }
  }, [visible, shouldRender, anim]);

  useEffect(() => {
    if (shouldRender && visible) {
      Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [shouldRender, visible, anim]);

  const backdropOpacity = anim;
  const sheetTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT, 0],
  });

  return (
    <Modal
      transparent
      visible={shouldRender}
      onRequestClose={onClose}
      animationType="none"
    >
      {shouldRender && (
        <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.backdrop,
            {
              opacity: backdropOpacity,
            },
          ]}
        >
          <Pressable style={styles.backdropPressable} onPress={onClose} />
        </Animated.View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardAvoiding}
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                transform: [{ translateY: sheetTranslateY }],
              },
            ]}
          >
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={styles.titleGroup}>
                <Image
                  source={require('../../assets/applogo.png')}
                  style={styles.logo}
                  resizeMode="contain"
                />
                <View style={styles.textContainer}>
                  <Text style={styles.title}>Add Transaction</Text>
                  <Text style={styles.subtitle}>Add a transaction locally</Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close modal"
                onPress={onClose}
                style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </Pressable>
            </View>

            <ScrollView
              style={styles.formContainer}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <AddExpenseForm
                ref={formRef}
                categories={categories}
                accounts={accounts}
                defaultAccount={defaultAccount}
                onSaveExpense={onSaveExpense}
                onAddCategory={onAddCategory}
                autoFocus={true}
                hideSubmitButton={true}
                onStateChange={handleFormStateChange}
                expenseOnly={expenseOnly}
              />
            </ScrollView>

            <View style={styles.footer}>
              <Pressable
                onPress={() => formRef.current?.submit()}
                disabled={formState.isSaveDisabled}
                style={({ pressed }) => [
                  styles.saveButton,
                  formState.transactionType === 'income' && styles.saveButtonIncome,
                  formState.isSaveDisabled && styles.saveButtonDisabled,
                  pressed && !formState.isSaveDisabled && styles.pressed,
                ]}
              >
                <Text style={styles.saveButtonText}>
                  {formState.transactionType === 'expense' ? 'Save Expense' : 'Save Income'}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
      )}
    </Modal>
  );
}

const getStyles = (colors, isDark) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: isDark ? 'rgba(0, 0, 0, 0.7)' : 'rgba(11, 31, 51, 0.45)',
    },
    backdropPressable: {
      flex: 1,
    },
    keyboardAvoiding: {
      width: '100%',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: radii.lg,
      borderTopRightRadius: radii.lg,
      maxHeight: SCREEN_HEIGHT * 0.9,
    },
    handle: {
      width: 44,
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.border,
      alignSelf: 'center',
      marginTop: spacing.md,
      marginBottom: spacing.xs,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.sm,
      paddingBottom: spacing.md,
    },
    titleGroup: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    textContainer: {
      flex: 1,
    },
    logo: {
      width: 42,
      height: 42,
      borderRadius: 14,
    },
    title: {
      color: colors.navy,
      fontSize: 24,
      fontWeight: '800',
    },
    subtitle: {
      marginTop: 2,
      color: colors.textMuted,
      fontSize: 13,
    },
    closeButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    closeButtonText: {
      color: colors.navy,
      fontSize: 16,
      fontWeight: '700',
    },
    formContainer: {
      width: '100%',
    },
    formContent: {
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.xl,
    },
    pressed: {
      opacity: 0.72,
    },
    footer: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
    },
    saveButton: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 52,
      borderRadius: radii.md,
      backgroundColor: colors.red,
    },
    saveButtonIncome: {
      backgroundColor: colors.primary,
    },
    saveButtonDisabled: {
      backgroundColor: colors.border,
      opacity: 0.65,
    },
    saveButtonText: {
      color: colors.surface,
      fontSize: 15,
      fontWeight: '900',
    },
  });
