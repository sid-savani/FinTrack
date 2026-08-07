import { useMemo, useRef, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { savePhotoPermanently } from '../data/photoStorage';
import { radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function CameraModal({ visible, onClose, onPhotoCaptured }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState('back');
  const [flash, setFlash] = useState('off');
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const cameraRef = useRef(null);

  const toggleCameraFacing = () => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  const toggleFlash = () => {
    setFlash((current) => {
      if (current === 'off') return 'on';
      if (current === 'on') return 'auto';
      return 'off';
    });
  };

  const handleTakePicture = async () => {
    if (!cameraRef.current || isCapturing) return;
    try {
      setIsCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });
      if (photo && photo.uri) {
        setCapturedPhoto(photo.uri);
      }
    } catch (error) {
      console.error('[FinTrack Camera] Failed to capture photo:', error);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
  };

  const handleUsePhoto = async () => {
    if (capturedPhoto) {
      const permUri = await savePhotoPermanently(capturedPhoto);
      onPhotoCaptured(permUri);
      setCapturedPhoto(null);
      onClose();
    }
  };

  const handleClose = () => {
    setCapturedPhoto(null);
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.container}>
        {!permission ? (
          <View style={styles.messageContainer}>
            <Text style={styles.messageText}>Requesting camera permission...</Text>
          </View>
        ) : !permission.granted ? (
          <View style={styles.messageContainer}>
            <Text style={styles.titleText}>Camera Permission Needed</Text>
            <Text style={styles.messageText}>
              FinTrack needs access to your camera so you can attach photo receipts to your transactions.
            </Text>
            <Pressable
              style={({ pressed }) => [styles.permissionButton, pressed && styles.pressed]}
              onPress={requestPermission}
            >
              <Text style={styles.permissionButtonText}>Grant Permission</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
              onPress={handleClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        ) : capturedPhoto ? (
          /* Preview captured image screen */
          <View style={styles.previewContainer}>
            <Image source={{ uri: capturedPhoto }} style={styles.previewImage} resizeMode="contain" />
            <View style={styles.previewTopHeader}>
              <Text style={styles.headerTitleText}>Photo Preview</Text>
              <Pressable
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
                onPress={handleClose}
              >
                <Text style={styles.iconButtonText}>✕</Text>
              </Pressable>
            </View>
            <View style={styles.previewBottomBar}>
              <Pressable
                style={({ pressed }) => [styles.retakeButton, pressed && styles.pressed]}
                onPress={handleRetake}
              >
                <Text style={styles.retakeButtonText}>📷 Retake</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.usePhotoButton, pressed && styles.pressed]}
                onPress={handleUsePhoto}
              >
                <Text style={styles.usePhotoButtonText}>✓ Use Photo</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          /* Live camera screen */
          <View style={styles.cameraContainer}>
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFillObject}
              facing={facing}
              flash={flash}
            >
              <SafeAreaControls
                flash={flash}
                onToggleFlash={toggleFlash}
                onToggleFacing={toggleCameraFacing}
                onClose={handleClose}
                onCapture={handleTakePicture}
                isCapturing={isCapturing}
                styles={styles}
              />
            </CameraView>
          </View>
        )}
      </View>
    </Modal>
  );
}

function SafeAreaControls({ flash, onToggleFlash, onToggleFacing, onClose, onCapture, isCapturing, styles }) {
  return (
    <View style={styles.overlayControls}>
      {/* Top control bar */}
      <View style={styles.topBar}>
        <Pressable
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          onPress={onClose}
        >
          <Text style={styles.iconButtonText}>✕</Text>
        </Pressable>
        <Text style={styles.cameraHeaderTitle}>In-App Camera</Text>
        <Pressable
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          onPress={onToggleFlash}
        >
          <Text style={styles.iconButtonText}>
            {flash === 'off' ? '⚡ Off' : flash === 'on' ? '⚡ On' : '⚡ Auto'}
          </Text>
        </Pressable>
      </View>

      {/* Bottom control bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomSideControl}>
          <Pressable
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            onPress={onToggleFacing}
          >
            <Text style={styles.iconButtonText}>🔄</Text>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.shutterButton,
            isCapturing && styles.shutterButtonDisabled,
            pressed && !isCapturing && styles.pressed,
          ]}
          onPress={onCapture}
          disabled={isCapturing}
        >
          <View style={styles.shutterButtonInner} />
        </Pressable>

        <View style={styles.bottomSideControl} />
      </View>
    </View>
  );
}

const getStyles = (colors, isDark) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#000000',
    },
    messageContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.xl,
      backgroundColor: colors.surface,
    },
    titleText: {
      fontSize: 20,
      fontWeight: '800',
      color: colors.navy,
      marginBottom: spacing.sm,
      textAlign: 'center',
    },
    messageText: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginBottom: spacing.xl,
      lineHeight: 20,
    },
    permissionButton: {
      backgroundColor: colors.primary,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      borderRadius: radii.md,
      marginBottom: spacing.md,
    },
    permissionButtonText: {
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 15,
    },
    cancelButton: {
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.lg,
    },
    cancelButtonText: {
      color: colors.textMuted,
      fontWeight: '600',
      fontSize: 14,
    },
    cameraContainer: {
      flex: 1,
    },
    overlayControls: {
      flex: 1,
      justifyContent: 'space-between',
      paddingTop: 50,
      paddingBottom: 40,
      paddingHorizontal: spacing.lg,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cameraHeaderTitle: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
      textShadowColor: 'rgba(0,0,0,0.6)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    bottomBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
    },
    bottomSideControl: {
      width: 50,
      alignItems: 'center',
    },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: 'rgba(0, 0, 0, 0.45)',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.25)',
    },
    iconButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    shutterButton: {
      width: 76,
      height: 76,
      borderRadius: 38,
      borderWidth: 4,
      borderColor: '#FFFFFF',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    shutterButtonInner: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: '#FFFFFF',
    },
    shutterButtonDisabled: {
      opacity: 0.5,
    },
    previewContainer: {
      flex: 1,
      backgroundColor: '#000000',
    },
    previewImage: {
      flex: 1,
      width: '100%',
      height: '100%',
    },
    previewTopHeader: {
      position: 'absolute',
      top: 50,
      left: spacing.lg,
      right: spacing.lg,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    headerTitleText: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: '800',
      textShadowColor: 'rgba(0,0,0,0.7)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    previewBottomBar: {
      position: 'absolute',
      bottom: 40,
      left: spacing.lg,
      right: spacing.lg,
      flexDirection: 'row',
      justifyContent: 'space-around',
      gap: spacing.md,
    },
    retakeButton: {
      flex: 1,
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
      paddingVertical: 14,
      borderRadius: radii.md,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.4)',
    },
    retakeButtonText: {
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 15,
    },
    usePhotoButton: {
      flex: 1,
      backgroundColor: colors.primary,
      paddingVertical: 14,
      borderRadius: radii.md,
      alignItems: 'center',
    },
    usePhotoButtonText: {
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 15,
    },
    pressed: {
      opacity: 0.75,
    },
  });
