/**
 * Receipt OCR Service
 * 
 * Narrow platform-agnostic abstraction layer over on-device text recognition.
 * Uses `@dariyd/react-native-text-recognition` (Google ML Kit on Android, Apple Vision on iOS).
 * 
 * Isolates all native OCR calls and returns normalized text & line structures.
 * Gracefully handles missing native module (e.g. standard Expo Go) or unreadable images.
 */

let TextRecognitionModule = null;
try {
  const mod = require('@dariyd/react-native-text-recognition');
  TextRecognitionModule = mod?.recognizeText ? mod : (mod?.default || mod);
} catch (e) {
  TextRecognitionModule = null;
}

/**
 * Performs local on-device OCR on a stored image URI.
 * @param {string} imageUri - Local file path (e.g., file:///...)
 * @returns {Promise<{
 *   success: boolean,
 *   text: string,
 *   lines: Array<{ text: string, confidence: number, boundingBox?: object }>,
 *   error?: string,
 *   errorCode?: string
 * }>}
 */
export async function scanReceiptImage(imageUri) {
  if (!imageUri || typeof imageUri !== 'string') {
    return {
      success: false,
      text: '',
      lines: [],
      error: 'Invalid image path provided for receipt scanning.',
      errorCode: 'INVALID_URI',
    };
  }

  // Ensure file:// scheme for local files
  const cleanUri = imageUri.startsWith('file://') || imageUri.startsWith('content://')
    ? imageUri
    : `file://${imageUri}`;

  if (!TextRecognitionModule || typeof TextRecognitionModule.recognizeText !== 'function') {
    return {
      success: false,
      text: '',
      lines: [],
      error: 'On-device OCR is only available in an Expo Development Build. You can still attach the photo and enter transaction details manually.',
      errorCode: 'NATIVE_MODULE_UNAVAILABLE',
    };
  }

  try {
    const ocrResult = await TextRecognitionModule.recognizeText(cleanUri, {
      recognitionLevel: 'line',
      useFastRecognition: false,
    });

    if (!ocrResult || ocrResult.error) {
      return {
        success: false,
        text: '',
        lines: [],
        error: ocrResult?.errorMessage || 'Could not recognize text from this receipt photo.',
        errorCode: 'OCR_PROCESSING_FAILED',
      };
    }

    const fullText = ocrResult.fullText || '';
    const rawElements = ocrResult.pages?.[0]?.elements || [];

    const lines = rawElements.map((el) => ({
      text: el.text || '',
      confidence: typeof el.confidence === 'number' ? el.confidence : 0.95,
      boundingBox: el.boundingBox || null,
    })).filter((l) => l.text.trim().length > 0);

    return {
      success: true,
      text: fullText,
      lines,
    };
  } catch (error) {
    const errMsg = error?.message || 'Error occurred during on-device OCR.';
    return {
      success: false,
      text: '',
      lines: [],
      error: errMsg,
      errorCode: 'OCR_EXCEPTION',
    };
  }
}
