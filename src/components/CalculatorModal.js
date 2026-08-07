import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

const SCREEN_HEIGHT = Dimensions.get('window').height;

/**
 * Safe expression parser & evaluator supporting operator precedence (+, −, ×, ÷, %, ())
 */
export function parseAndEvaluate(expr) {
  if (!expr || !expr.trim()) {
    return { isValid: true, result: null, display: '', error: null };
  }

  // Strip trailing operators and trailing open parens if incomplete at the end
  let sanitized = expr.trim();
  while (sanitized.length > 0) {
    const next = sanitized.replace(/[\+\−\×\÷\+\-\*\/\(]+$/, '').trim();
    if (next === sanitized) break;
    sanitized = next;
  }

  if (!sanitized) {
    return { isValid: true, result: null, display: '', error: null };
  }

  // Normalize visual mathematical symbols
  let normalized = sanitized
    .replace(/×/g, '*')
    .replace(/−/g, '-')
    .replace(/÷/g, '/');

  // Insert implicit multiplication before ( or after )
  normalized = normalized.replace(/(\d|\))\s*\(/g, '$1*(');
  normalized = normalized.replace(/\)\s*(\d)/g, ')*$1');

  // Tokenize numbers, operators, and parentheses
  const regex = /(\d+\.?\d*|\.\d+|[\+\-\*\/\%\(\)])/g;
  const rawTokens = normalized.match(regex);

  if (!rawTokens || rawTokens.join('') !== normalized.replace(/\s+/g, '')) {
    return { isValid: false, result: null, display: '', error: 'Invalid format' };
  }

  // Pre-process % percentage tokens (e.g. 50 * 10% -> 50 * (10 / 100))
  const tokens = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const t = rawTokens[i];
    if (t === '%') {
      if (i > 0 && (/\d/.test(rawTokens[i - 1]) || rawTokens[i - 1] === ')')) {
        tokens.push('/');
        tokens.push('100');
      } else {
        return { isValid: false, result: null, display: '', error: 'Invalid % placement' };
      }
    } else {
      tokens.push(t);
    }
  }

  // Validate balanced parentheses
  let openCount = 0;
  for (const t of tokens) {
    if (t === '(') openCount++;
    if (t === ')') openCount--;
    if (openCount < 0) {
      return { isValid: false, result: null, display: '', error: 'Unbalanced parentheses' };
    }
  }
  if (openCount !== 0) {
    return { isValid: false, result: null, display: '', error: 'Unbalanced parentheses' };
  }

  // Shunting-yard algorithm (Infix to RPN)
  const outputQueue = [];
  const operatorStack = [];
  const precedence = { '+': 1, '-': 1, '*': 2, '/': 2 };
  let expectOperand = true;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (!isNaN(parseFloat(token))) {
      outputQueue.push(parseFloat(token));
      expectOperand = false;
    } else if (token === '(') {
      operatorStack.push(token);
      expectOperand = true;
    } else if (token === ')') {
      while (operatorStack.length > 0 && operatorStack[operatorStack.length - 1] !== '(') {
        outputQueue.push(operatorStack.pop());
      }
      if (operatorStack.length === 0) {
        return { isValid: false, result: null, display: '', error: 'Mismatched parentheses' };
      }
      operatorStack.pop(); // Remove '('
      expectOperand = false;
    } else if (['+', '-', '*', '/'].includes(token)) {
      if (expectOperand) {
        if (token === '-') {
          outputQueue.push(0); // Unary minus: 0 - x
        } else if (token === '+') {
          continue; // Unary plus: ignore
        } else {
          return { isValid: false, result: null, display: '', error: 'Incomplete operator' };
        }
      }
      while (
        operatorStack.length > 0 &&
        operatorStack[operatorStack.length - 1] !== '(' &&
        precedence[operatorStack[operatorStack.length - 1]] >= precedence[token]
      ) {
        outputQueue.push(operatorStack.pop());
      }
      operatorStack.push(token);
      expectOperand = true;
    }
  }

  if (expectOperand) {
    return { isValid: false, result: null, display: '', error: 'Incomplete expression' };
  }

  while (operatorStack.length > 0) {
    const op = operatorStack.pop();
    if (op === '(' || op === ')') {
      return { isValid: false, result: null, display: '', error: 'Mismatched parentheses' };
    }
    outputQueue.push(op);
  }

  // RPN Evaluation
  const evalStack = [];
  for (const token of outputQueue) {
    if (typeof token === 'number') {
      evalStack.push(token);
    } else {
      if (evalStack.length < 2) {
        return { isValid: false, result: null, display: '', error: 'Invalid expression' };
      }
      const b = evalStack.pop();
      const a = evalStack.pop();
      let res = 0;
      if (token === '+') res = a + b;
      else if (token === '-') res = a - b;
      else if (token === '*') res = a * b;
      else if (token === '/') {
        if (Math.abs(b) < 0.000000001) {
          return { isValid: false, result: null, display: '', error: 'Cannot divide by zero' };
        }
        res = a / b;
      }
      evalStack.push(res);
    }
  }

  if (evalStack.length !== 1 || !isFinite(evalStack[0])) {
    return { isValid: false, result: null, display: '', error: 'Invalid calculation' };
  }

  const val = evalStack[0];
  const rounded = Math.round(val * 10000) / 10000;
  const displayStr = rounded.toString();

  return {
    isValid: true,
    result: rounded,
    display: displayStr,
    error: null,
  };
}

export default function CalculatorModal({
  visible,
  onClose,
  initialValue = '',
  onUseResult,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const [shouldRender, setShouldRender] = useState(visible);
  const anim = useRef(new Animated.Value(0)).current;

  const [expression, setExpression] = useState('');

  useEffect(() => {
    if (visible) {
      setShouldRender(true);
      // Preload initial value if numeric
      if (initialValue && !isNaN(parseFloat(initialValue))) {
        setExpression(initialValue.toString());
      } else {
        setExpression('');
      }
    } else if (shouldRender) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setShouldRender(false);
        }
      });
    }
  }, [visible, shouldRender, anim, initialValue]);

  useEffect(() => {
    if (shouldRender && visible) {
      Animated.timing(anim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }).start();
    }
  }, [shouldRender, visible, anim]);

  const evalState = parseAndEvaluate(expression);

  const handleKeyPress = (key) => {
    if (key === 'C') {
      setExpression('');
      return;
    }

    if (key === '⌫') {
      setExpression((prev) => prev.slice(0, -1));
      return;
    }

    if (key === '=') {
      if (evalState.isValid && evalState.result !== null) {
        setExpression(evalState.display);
      }
      return;
    }

    // Decimal safety
    if (key === '.') {
      const parts = expression.split(/[\+\−\×\÷\(\)]/);
      const lastPart = parts[parts.length - 1];
      if (lastPart.includes('.')) {
        return;
      }
    }

    // Operator replacement safety: if last char is operator and new key is operator
    const isOperator = (ch) => ['+', '−', '×', '÷'].includes(ch);
    if (isOperator(key)) {
      const lastChar = expression.slice(-1);
      if (isOperator(lastChar)) {
        setExpression((prev) => prev.slice(0, -1) + key);
        return;
      }
    }

    setExpression((prev) => prev + key);
  };

  const handleUseResult = () => {
    let finalValue = '';
    if (evalState.isValid && evalState.result !== null) {
      finalValue = evalState.display;
    } else if (!isNaN(parseFloat(expression))) {
      finalValue = expression.trim();
    }
    if (onUseResult) {
      onUseResult(finalValue);
    }
    onClose();
  };

  const backdropOpacity = anim;
  const sheetTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT, 0],
  });

  const keypadRows = [
    ['C', '(', ')', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '−'],
    ['1', '2', '3', '+'],
    ['0', '.', '%', '⌫'],
  ];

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

          <Animated.View
            style={[
              styles.sheet,
              {
                transform: [{ translateY: sheetTranslateY }],
              },
            ]}
          >
            {/* Top Handle Bar */}
            <View style={styles.handle} />

            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Calculator</Text>
                <Text style={styles.subtitle}>Calculate transaction amount</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close calculator"
                onPress={onClose}
                style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </Pressable>
            </View>

            {/* Display / Screen Container */}
            <View style={styles.displayContainer}>
              <Text
                style={styles.expressionText}
                numberOfLines={2}
                adjustsFontSizeToFit
              >
                {expression || '0'}
              </Text>
              <View style={styles.resultRow}>
                {evalState.isValid && evalState.result !== null ? (
                  <Text style={styles.resultPreviewText}>
                    = {evalState.display}
                  </Text>
                ) : expression.length > 0 && evalState.error ? (
                  <Text style={styles.errorText}>{evalState.error}</Text>
                ) : (
                  <Text style={styles.resultPlaceholder}>= 0</Text>
                )}
              </View>
            </View>

            {/* Keypad Grid */}
            <View style={styles.keypad}>
              {keypadRows.map((row, rIdx) => (
                <View key={`row-${rIdx}`} style={styles.keypadRow}>
                  {row.map((btn) => {
                    const isOp = ['+', '−', '×', '÷', '%', '(', ')'].includes(btn);
                    const isClear = btn === 'C';
                    const isDel = btn === '⌫';

                    return (
                      <Pressable
                        key={btn}
                        onPress={() => handleKeyPress(btn)}
                        style={({ pressed }) => [
                          styles.key,
                          isOp && styles.keyOp,
                          isClear && styles.keyClear,
                          isDel && styles.keyDel,
                          pressed && styles.pressedKey,
                        ]}
                      >
                        <Text
                          style={[
                            styles.keyText,
                            isOp && styles.keyOpText,
                            isClear && styles.keyClearText,
                            isDel && styles.keyDelText,
                          ]}
                        >
                          {btn}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            {/* Use Result CTA */}
            <View style={styles.footer}>
              <Pressable
                onPress={handleUseResult}
                disabled={!evalState.isValid && expression.length > 0}
                style={({ pressed }) => [
                  styles.useResultBtn,
                  (!evalState.isValid && expression.length > 0) && styles.disabledBtn,
                  pressed && evalState.isValid && styles.pressed,
                ]}
              >
                <Text style={styles.useResultBtnText}>
                  {evalState.isValid && evalState.result !== null
                    ? `Use Result (${evalState.display})`
                    : 'Use Result'}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      )}
    </Modal>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  backdropPressable: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    paddingHorizontal: spacing.xl,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl : spacing.xl,
    ...shadows.card,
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
    paddingVertical: spacing.sm,
  },
  title: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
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
  displayContainer: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.md,
    marginVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 88,
    justifyContent: 'center',
  },
  expressionText: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'right',
  },
  resultRow: {
    marginTop: 6,
    alignItems: 'flex-end',
  },
  resultPreviewText: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: '900',
  },
  resultPlaceholder: {
    color: colors.textMuted,
    fontSize: 22,
    fontWeight: '700',
    opacity: 0.6,
  },
  errorText: {
    color: colors.red,
    fontSize: 13,
    fontWeight: '700',
  },
  keypad: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  keypadRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  key: {
    flex: 1,
    height: 52,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyOp: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
  },
  keyClear: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA',
  },
  keyDel: {
    backgroundColor: colors.surfaceMuted,
  },
  keyText: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '700',
  },
  keyOpText: {
    color: colors.primaryDark,
    fontSize: 22,
    fontWeight: '800',
  },
  keyClearText: {
    color: colors.red,
    fontWeight: '800',
  },
  keyDelText: {
    color: colors.textMuted,
    fontWeight: '800',
  },
  pressedKey: {
    opacity: 0.7,
    backgroundColor: colors.border,
  },
  pressed: {
    opacity: 0.75,
  },
  footer: {
    marginTop: spacing.xs,
  },
  useResultBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    backgroundColor: colors.border,
    opacity: 0.6,
  },
  useResultBtnText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '900',
  },
});
};
