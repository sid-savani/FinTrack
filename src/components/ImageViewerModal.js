import { useMemo } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function ImageViewerModal({ visible, imageUri, title, onClose }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  if (!visible || !imageUri) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.header}>
          <Text numberOfLines={1} style={styles.title}>
            {title || 'Photo View'}
          </Text>
          <Pressable
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            onPress={onClose}
          >
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>

        <Pressable style={styles.imageContainer} onPress={onClose}>
          <Image
            source={{ uri: imageUri }}
            style={styles.fullImage}
            resizeMode="contain"
          />
        </Pressable>
      </View>
    </Modal>
  );
}

const getStyles = (colors, isDark) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: isDark ? 'rgba(0, 0, 0, 0.95)' : 'rgba(11, 23, 39, 0.95)',
      justifyContent: 'space-between',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 50,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.md,
      zIndex: 10,
    },
    title: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: '800',
      flex: 1,
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    closeText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '800',
    },
    imageContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.md,
    },
    fullImage: {
      width: '100%',
      height: '100%',
    },
    pressed: {
      opacity: 0.75,
    },
  });
