import * as FileSystem from 'expo-file-system/legacy';

/**
 * Copies a temporary photo URI (from camera cache or gallery cache)
 * into Expo's permanent local document storage directory.
 * This guarantees the image persists permanently across Expo refreshes & app restarts.
 */
export async function savePhotoPermanently(tempUri) {
  if (!tempUri || typeof tempUri !== 'string') {
    return null;
  }

  // If already saved in the permanent document directory, return it directly
  if (FileSystem.documentDirectory && tempUri.startsWith(FileSystem.documentDirectory)) {
    return tempUri;
  }

  try {
    const photoDir = `${FileSystem.documentDirectory}fintrack_photos/`;
    const dirInfo = await FileSystem.getInfoAsync(photoDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(photoDir, { intermediates: true });
    }

    const cleanUri = tempUri.split('?')[0];
    const ext = cleanUri.split('.').pop() || 'jpg';
    const filename = `receipt_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;
    const permUri = `${photoDir}${filename}`;

    await FileSystem.copyAsync({
      from: tempUri,
      to: permUri,
    });

    return permUri;
  } catch (error) {
    console.error('[FinTrack PhotoStorage] Failed to save photo permanently:', error);
    return tempUri; // Fallback to tempUri if copy fails to prevent breaking app flow
  }
}

/**
 * Validates if an image file exists at the given URI.
 */
export async function isImageFileValid(uri) {
  if (!uri || typeof uri !== 'string') return false;
  try {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists;
  } catch (error) {
    return false;
  }
}
