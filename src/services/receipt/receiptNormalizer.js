/**
 * Receipt Normalizer Service
 * 
 * Provides pure deterministic text normalization utilities for raw OCR output.
 * Handles whitespace cleanup, unicode standardization, currency normalization,
 * and OCR character substitution fixes without any external dependencies.
 */

/**
 * Normalizes a raw string by cleaning up whitespace and control characters.
 * @param {string} rawText 
 * @returns {string}
 */
export function normalizeText(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return '';
  }

  return rawText
    // Replace non-breaking spaces and irregular whitespace with standard space
    .replace(/[\u00A0\u1680\u180e\u2000-\u200a\u202f\u205f\u3000\ufeff]/g, ' ')
    // Standardize newline characters
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Remove unprintable control characters (except newline and tab)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Normalize excessive horizontal whitespace per line
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

/**
 * Normalizes raw OCR lines into a clean array of line objects.
 * @param {Array<{ text: string, confidence?: number, boundingBox?: object }>} rawLines 
 * @returns {Array<{ text: string, confidence: number, boundingBox?: object }>}
 */
export function normalizeLines(rawLines) {
  if (!Array.isArray(rawLines)) {
    return [];
  }

  return rawLines
    .map((lineObj) => {
      const text = typeof lineObj === 'string' ? lineObj : (lineObj?.text || '');
      const cleanedText = text.trim();
      const confidence = typeof lineObj?.confidence === 'number' ? lineObj.confidence : 1.0;
      const boundingBox = lineObj?.boundingBox || null;

      return {
        text: cleanedText,
        confidence,
        boundingBox,
      };
    })
    .filter((l) => l.text.length > 0);
}

/**
 * Cleans monetary substrings (e.g. "₹ 842.00", "Rs. 1,249.50", "$ 45.00")
 * into pure numeric values.
 * @param {string} rawAmountStr 
 * @returns {number|null}
 */
export function cleanMonetaryAmount(rawAmountStr) {
  if (!rawAmountStr || typeof rawAmountStr !== 'string') {
    return null;
  }

  let str = rawAmountStr.trim();

  // Strip currency prefixes/suffixes
  str = str.replace(/^(?:₹|Rs\.?|INR|\$|EUR|GBP|USD)\s*/i, '');
  str = str.replace(/\s*(?:₹|Rs\.?|INR|\$|EUR|GBP|USD)$/i, '');

  // Handle OCR substitutions like O/o for 0 in decimal amounts (e.g. "12.O0" or "842.o0")
  str = str.replace(/\.([Oo0-9]{2})$/, (match, decimals) => {
    return '.' + decimals.replace(/[Oo]/g, '0');
  });

  // Remove commas used as thousands separators (e.g. "1,249.50" -> "1249.50")
  str = str.replace(/,/g, '');

  // Match decimal or integer pattern
  const match = str.match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) {
    return null;
  }

  const parsed = parseFloat(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}
