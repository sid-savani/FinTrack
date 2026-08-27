import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { savePhotoPermanently } from '../data/photoStorage';
import { radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { scanReceiptImage } from '../services/receipt/receiptScanner';
import { parseReceipt } from '../services/receipt/receiptParser';
import { matchCategory } from '../services/receipt/receiptCategoryMatcher';
import { matchAccount } from '../services/receipt/receiptAccountMatcher';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function CameraModal({
  visible,
  mode = 'photo', // 'photo' | 'scan'
  onClose,
  onPhotoCaptured,
  onScanCompleted,
  categories = [],
  accounts = [],
  defaultAccount,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState('back');
  const [flash, setFlash] = useState('off');
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isProcessingScan, setIsProcessingScan] = useState(false);
  const cameraRef = useRef(null);

  const isScanMode = mode === 'scan';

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
    if (!cameraRef.current || isCapturing || isProcessingScan) return;

    try {
      setIsCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        skipProcessing: false,
      });

      if (!photo || !photo.uri) {
        setIsCapturing(false);
        return;
      }

      if (isScanMode) {
        // Run OCR + Parsing pipeline
        setIsProcessingScan(true);
        setIsCapturing(false);

        // 1. Save photo permanently first
        const permUri = await savePhotoPermanently(photo.uri);

        // 2. Perform on-device OCR
        const ocrResult = await scanReceiptImage(permUri);

        // 3. Deterministically parse receipt
        const parsed = parseReceipt(ocrResult);

        // 4. Match category & account
        const categoryMatch = matchCategory(parsed, categories);
        const accountMatch = matchAccount(parsed, accounts, defaultAccount);

        setIsProcessingScan(false);

        if (onScanCompleted) {
          onScanCompleted({
            photoUri: permUri,
            parsed,
            categoryMatch,
            accountMatch,
            ocrError: ocrResult.success ? null : ocrResult.error,
            rawText: ocrResult.text,
          });
        }

        handleClose();
      } else {
        // Standard photo preview mode
        setCapturedPhoto(photo.uri);
        setIsCapturing(false);
      }
    } catch (error) {
      console.error('[FinTrack Camera] Capture or OCR error:', error);
      setIsCapturing(false);
      setIsProcessingScan(false);
    }
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
  };

  const handleUsePhoto = async () => {
    if (capturedPhoto) {
      const permUri = await savePhotoPermanently(capturedPhoto);
      onPhotoCaptured && onPhotoCaptured(permUri);
      setCapturedPhoto(null);
      onClose();
    }
  };

  const handleClose = () => {
    setCapturedPhoto(null);
    setIsCapturing(false);
    setIsProcessingScan(false);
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
              FinTrack needs access to your camera to capture and scan receipts.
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
          /* Preview captured image screen (photo mode) */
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
            />

            {/* Receipt Framing Guide for Scan Mode */}
            {isScanMode && (
              <View style={styles.framingGuideContainer} pointerEvents="none">
                <View style={styles.framingBox}>
                  {/* 4 Corner Indicators */}
                  <View style={[styles.corner, styles.cornerTopLeft]} />
                  <View style={[styles.corner, styles.cornerTopRight]} />
                  <View style={[styles.corner, styles.cornerBottomLeft]} />
                  <View style={[styles.corner, styles.cornerBottomRight]} />

                  <View style={styles.framingLabelContainer}>
                    <Text style={styles.framingLabel}>PLACE RECEIPT INSIDE FRAME</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Processing Overlay during Scan */}
            {isProcessingScan && (
              <View style={styles.processingOverlay}>
                <ActivityIndicator size="large" color="#FFFFFF" />
                <Text style={styles.processingText}>Reading receipt...</Text>
                <Text style={styles.processingSubtext}>Processing OCR on-device</Text>
              </View>
            )}

            <SafeAreaControls
              isScanMode={isScanMode}
              flash={flash}
              onToggleFlash={toggleFlash}
              onToggleFacing={toggleCameraFacing}
              onClose={handleClose}
              onCapture={handleTakePicture}
              isCapturing={isCapturing || isProcessingScan}
              styles={styles}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}

function SafeAreaControls({
  isScanMode,
  flash,
  onToggleFlash,
  onToggleFacing,
  onClose,
  onCapture,
  isCapturing,
  styles,
}) {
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
        <Text style={styles.cameraHeaderTitle}>
          {isScanMode ? 'Scan Receipt' : 'Take Photo'}
        </Text>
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
      fontSize: 17,
      fontWeight: '800',
      textShadowColor: 'rgba(0,0,0,0.7)',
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
    /* Receipt Framing Guide */
    framingGuideContainer: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 2,
    },
    framingBox: {
      width: SCREEN_WIDTH * 0.82,
      height: SCREEN_HEIGHT * 0.52,
      position: 'relative',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: 'rgba(255, 255, 255, 0.45)',
      borderStyle: 'dashed',
      borderRadius: 16,
    },
    corner: {
      position: 'absolute',
      width: 32,
      height: 32,
      borderColor: '#FFFFFF',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.8,
      shadowRadius: 2,
      elevation: 4,
    },
    cornerTopLeft: {
      top: -2,
      left: -2,
      borderTopWidth: 4,
      borderLeftWidth: 4,
      borderTopLeftRadius: 12,
    },
    cornerTopRight: {
      top: -2,
      right: -2,
      borderTopWidth: 4,
      borderRightWidth: 4,
      borderTopRightRadius: 12,
    },
    cornerBottomLeft: {
      bottom: -2,
      left: -2,
      borderBottomWidth: 4,
      borderLeftWidth: 4,
      borderBottomLeftRadius: 12,
    },
    cornerBottomRight: {
      bottom: -2,
      right: -2,
      borderBottomWidth: 4,
      borderRightWidth: 4,
      borderBottomRightRadius: 12,
    },
    framingLabelContainer: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      borderRadius: 20,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    framingLabel: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.8,
    },
    /* Processing State Overlay */
    processingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      justifyContent: 'center',
      alignItems: 'center',
      gap: spacing.sm,
      zIndex: 10,
    },
    processingText: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: '800',
      marginTop: spacing.sm,
    },
    processingSubtext: {
      color: 'rgba(255, 255, 255, 0.75)',
      fontSize: 13,
      fontWeight: '600',
    },
    pressed: {
      opacity: 0.75,
    },
  });
