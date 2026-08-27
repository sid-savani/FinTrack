/**
 * Deterministic Receipt Parser Service
 * 
 * Extracts structured transaction draft data (Merchant, Total Amount, Date/Time, Payment Method)
 * from normalized OCR text and lines using deterministic heuristics and candidate scoring.
 * Pure JavaScript with zero external or native dependencies.
 */

import { cleanMonetaryAmount, normalizeLines, normalizeText } from './receiptNormalizer.js';
import { getCurrentDateLabel } from '../../data/dashboardData.js';

// Generic headers to exclude from merchant detection
const EXCLUDE_HEADER_KEYWORDS = [
  'TAX INVOICE', 'RETAIL INVOICE', 'INVOICE', 'CASH MEMO', 'BILL OF SUPPLY',
  'ESTIMATE', 'RECEIPT', 'CUSTOMER COPY', 'STORE COPY', 'MERCHANT COPY',
  'DUPLICATE COPY', 'ORIGINAL FOR RECIPIENT', 'TAX BILL', 'PAYMENT RECEIPT',
  'ORDER CONFIRMATION', 'ORDER RECEIPT', 'FINAL BILL', 'CASH RECEIPT',
  'WELCOME', 'THANK YOU', 'THANKS FOR VISITING', 'VISIT AGAIN',
  'CREDIT CARD SALE', 'DEBIT CARD SALE', 'CARD SALE', 'CASH SALE', 'PAYMENT MODE',
];

// Address / noise indicators
const NOISE_INDICATORS = [
  'GSTIN', 'GST NO', 'GST NUMBER', 'CIN', 'PAN', 'FSSAI', 'TIN', 'ST NO',
  'PHONE', 'PH NO', 'TEL', 'MOB', 'MOBILE', 'CONTACT', 'EMAIL', 'WEBSITE', 'WWW.',
  'PINCODE', 'PIN CODE', 'PIN -', 'PIN-', 'PLOT NO', 'SECTOR', 'ROAD', 'STREET',
  'LANE', 'FLOOR', 'NAGAR', 'NEAR', 'OPP', 'BEHIND', 'DISTRICT', 'STATE:',
  'INVOICE:', 'INVOICE NO', 'INVOICE #', 'BILL NO', 'BILL #', 'BILL NO:', 'ORDER NO', 'ORDER #', 'ORDER ID', 'TOKEN NO', 'TABLE NO', 'CASHIER:',
];

// High-confidence amount labels (ordered by priority/strength)
const HIGH_PRIORITY_TOTAL_LABELS = [
  'GRAND TOTAL',
  'NET AMOUNT',
  'NET PAYABLE',
  'NET TOTAL',
  'TOTAL AMOUNT',
  'TOTAL PAYABLE',
  'AMOUNT PAYABLE',
  'BALANCE DUE',
  'AMOUNT DUE',
  'FINAL TOTAL',
  'TOTAL',
  'PAYABLE',
];

const SECONDARY_TOTAL_LABELS = [
  'SUB TOTAL',
  'SUBTOTAL',
  'TOTAL ITEMS',
  'TOTAL QTY',
  'MRP',
];

const EXCLUDED_AMOUNT_LABELS = [
  'CASH TENDERED',
  'CASH GIVEN',
  'CASH TENDER',
  'CASH PAID',
  'CHANGE DUE',
  'CHANGE RETURNED',
  'CHANGE',
  'DISCOUNT',
  'SAVINGS',
  'YOU SAVED',
  'CGST',
  'SGST',
  'IGST',
  'VAT',
  'ROUND OFF',
  'ROUNDING',
];

/**
 * Parses raw OCR text or line objects into a structured draft result.
 * @param {string|{ text: string, lines?: Array }} rawInput 
 * @returns {object} Structured draft with merchant, amount, date, paymentMethod, confidence scores.
 */
export function parseReceipt(rawInput) {
  let fullText = '';
  let lines = [];

  if (typeof rawInput === 'string') {
    fullText = normalizeText(rawInput);
    lines = normalizeLines(fullText.split('\n').map((t) => ({ text: t })));
  } else if (rawInput && typeof rawInput === 'object') {
    fullText = normalizeText(rawInput.text || rawInput.fullText || '');
    if (Array.isArray(rawInput.lines) && rawInput.lines.length > 0) {
      lines = normalizeLines(rawInput.lines);
    } else {
      lines = normalizeLines(fullText.split('\n').map((t) => ({ text: t })));
    }
  }

  if (!fullText && lines.length === 0) {
    return {
      merchant: { value: '', confidence: 0 },
      amount: { value: null, confidence: 0 },
      date: { value: getCurrentDateLabel(), dateObj: null, confidence: 0 },
      paymentMethod: { value: null, confidence: 0 },
      rawText: '',
      lines: [],
    };
  }

  const merchantResult = extractMerchant(lines);
  const amountResult = extractTotalAmount(lines, fullText);
  const dateResult = extractDateAndTime(lines, fullText);
  const paymentResult = extractPaymentMethod(lines, fullText);

  return {
    merchant: merchantResult,
    amount: amountResult,
    date: dateResult,
    paymentMethod: paymentResult,
    rawText: fullText,
    lines,
  };
}

/**
 * Deterministically extracts the merchant name from the top header lines.
 */
function extractMerchant(lines) {
  if (!lines || lines.length === 0) {
    return { value: '', confidence: 0 };
  }

  const candidates = [];
  const topLines = lines.slice(0, Math.min(8, lines.length));

  topLines.forEach((lineObj, index) => {
    const rawLine = lineObj.text.trim();
    const upper = rawLine.toUpperCase();

    if (rawLine.length < 2 || rawLine.length > 60) return;

    // Check if line is a generic excluded header
    const isExcludedHeader = EXCLUDE_HEADER_KEYWORDS.some((kw) => upper === kw || upper.startsWith(kw + ' ') || upper.endsWith(' ' + kw));
    if (isExcludedHeader) return;

    // Check if line is address/contact/tax noise
    const isNoise = NOISE_INDICATORS.some((noise) => upper.includes(noise));
    if (isNoise) return;

    // Ignore lines that look purely like phone numbers or dates or single numbers
    if (/^\+?\d[\d\s-]{7,}\d$/.test(rawLine)) return;
    if (/^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/.test(rawLine)) return;
    if (/^[₹$€£]?\s*\d+(?:[.,]\d+)?\s*$/.test(rawLine)) return;

    // Candidate scoring
    let score = 50;

    // Position score (earlier lines score higher)
    score += (8 - index) * 6;

    // Length score: good merchant names are usually 3-30 characters
    if (rawLine.length >= 4 && rawLine.length <= 30) {
      score += 15;
    }

    // Letters vs numbers ratio: merchant names are predominantly letters
    const letters = (rawLine.match(/[a-zA-Z]/g) || []).length;
    const digits = (rawLine.match(/\d/g) || []).length;
    if (letters > 0 && digits === 0) {
      score += 20;
    } else if (digits > letters) {
      score -= 30;
    }

    // High confidence if it includes known business suffix
    if (/\b(MART|STORE|SUPERMARKET|BAZAAR|CAFE|RESTAURANT|BAKERY|PHARMACY|FOODS|VENTURES|ENTERPRISES|LTD|PVT|LLP|INC|CORP)\b/i.test(rawLine)) {
      score += 25;
    }

    // If all uppercase or title case, slight boost
    if (rawLine === rawLine.toUpperCase() && letters >= 3) {
      score += 10;
    }

    candidates.push({
      text: cleanMerchantName(rawLine),
      score,
      confidence: Math.min(0.95, Math.max(0.2, score / 100)),
    });
  });

  if (candidates.length === 0) {
    return { value: '', confidence: 0 };
  }

  // Sort descending by score
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];

  return {
    value: best.text,
    confidence: best.confidence,
  };
}

function cleanMerchantName(str) {
  const cleaned = str
    .replace(/^[*#~>\-\s.,:;!?]+|[*#~>\-\s.,:;!?]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // If no letters or digits remain, it's just punctuation noise
  if (!/[a-zA-Z0-9]/.test(cleaned)) {
    return '';
  }

  return cleaned;
}

/**
 * Deterministically extracts the final transaction total amount using semantic candidate scoring.
 */
function extractTotalAmount(lines, fullText) {
  const candidates = [];

  // Pass 1: Line-by-line semantic analysis
  lines.forEach((lineObj, lineIndex) => {
    const lineText = lineObj.text.trim();
    const upper = lineText.toUpperCase();

    // Check for high-priority total keywords
    let matchedKeyword = null;
    let keywordPriority = 0;

    for (let i = 0; i < HIGH_PRIORITY_TOTAL_LABELS.length; i++) {
      const kw = HIGH_PRIORITY_TOTAL_LABELS[i];
      if (upper.includes(kw)) {
        matchedKeyword = kw;
        keywordPriority = 100 - i * 5; // e.g. GRAND TOTAL = 100, TOTAL = 50
        break;
      }
    }

    // Check if line contains an excluded label (e.g., cash tender, change, discount)
    const isExcluded = EXCLUDED_AMOUNT_LABELS.some((exKw) => upper.includes(exKw));

    // Extract monetary amounts on this line or the immediate next line
    const extractedAmount = cleanMonetaryAmount(lineText);

    if (extractedAmount !== null && extractedAmount > 0) {
      // Check if amount is actually a phone number, GSTIN, date, or invoice number
      if (!isPlausibleMonetaryValue(lineText, extractedAmount)) {
        return;
      }

      let score = 20;

      if (matchedKeyword && !isExcluded) {
        score += keywordPriority + 40;
      } else if (isExcluded) {
        score -= 60;
      } else {
        // Amount without explicit total label
        // Check if previous line had a total keyword
        if (lineIndex > 0) {
          const prevUpper = lines[lineIndex - 1].text.toUpperCase();
          for (let i = 0; i < HIGH_PRIORITY_TOTAL_LABELS.length; i++) {
            const kw = HIGH_PRIORITY_TOTAL_LABELS[i];
            if (prevUpper.includes(kw)) {
              score += 100 - i * 5 + 30;
              break;
            }
          }
        }
      }

      // Currency symbol presence adds confidence
      if (/[₹$€£]|RS\.?|INR/i.test(lineText)) {
        score += 15;
      }

      // Bottom position boost (totals are typically in the bottom 50% of receipt)
      if (lines.length > 3 && lineIndex >= Math.floor(lines.length * 0.4)) {
        score += 15;
      }

      candidates.push({
        amount: extractedAmount,
        score,
        lineIndex,
        matchedKeyword,
      });
    } else if (matchedKeyword && !isExcluded && lineIndex + 1 < lines.length) {
      // The keyword is on this line, but the amount might be on the immediate next line
      const nextLineText = lines[lineIndex + 1].text.trim();
      const nextAmount = cleanMonetaryAmount(nextLineText);

      if (nextAmount !== null && nextAmount > 0 && isPlausibleMonetaryValue(nextLineText, nextAmount)) {
        let score = keywordPriority + 35;
        if (/[₹$€£]|RS\.?|INR/i.test(nextLineText)) {
          score += 15;
        }

        candidates.push({
          amount: nextAmount,
          score,
          lineIndex: lineIndex + 1,
          matchedKeyword,
        });
      }
    }
  });

  // Pass 2: If no high-confidence keyword match, evaluate standalone currency lines
  if (candidates.length === 0) {
    const currencyMatches = fullText.match(/(?:₹|Rs\.?|INR|\$)\s*(\d+(?:,\d+)*(?:\.\d{1,2})?)/gi);
    if (currencyMatches) {
      currencyMatches.forEach((m) => {
        const val = cleanMonetaryAmount(m);
        if (val !== null && val > 0 && val < 1000000) {
          candidates.push({
            amount: val,
            score: 30,
            lineIndex: -1,
            matchedKeyword: null,
          });
        }
      });
    }
  }

  if (candidates.length === 0) {
    return { value: null, confidence: 0 };
  }

  // Filter out negative scores
  const validCandidates = candidates.filter((c) => c.score > 0);
  if (validCandidates.length === 0) {
    return { value: null, confidence: 0 };
  }

  // Sort by score descending
  validCandidates.sort((a, b) => b.score - a.score);
  const best = validCandidates[0];

  const confidence = Math.min(0.98, Math.max(0.3, best.score / 120));

  return {
    value: best.amount,
    confidence,
  };
}

/**
 * Verifies that a numeric string isn't a phone number, pin code, or GST number.
 */
function isPlausibleMonetaryValue(lineText, amount) {
  // Reject numbers that look like Indian phone numbers (10-12 digits without decimal)
  if (Number.isInteger(amount) && amount >= 6000000000 && amount <= 999999999999) {
    return false;
  }

  // Reject 6-digit pin codes
  if (Number.isInteger(amount) && amount >= 100000 && amount <= 999999 && !/[₹$€£]|RS\.?|INR/i.test(lineText)) {
    // If adjacent to PIN / PINCODE, definitely a pincode
    if (/PIN/i.test(lineText)) return false;
  }

  // Reject 4-digit years (e.g. 2024, 2025, 2026) unless explicitly preceded by currency symbol
  if (Number.isInteger(amount) && amount >= 2020 && amount <= 2035 && !/[₹$€£]|RS\.?|INR/i.test(lineText)) {
    if (/DATE|TIME|YEAR|EXP/i.test(lineText)) return false;
  }

  return true;
}

/**
 * Deterministically extracts receipt date and time.
 * Returns a formatted date string consistent with FinTrack presentation: `getCurrentDateLabel(dateObj)`
 */
function extractDateAndTime(lines, fullText) {
  let detectedDate = null;
  let confidence = 0;

  // Month names mapping
  const monthMap = {
    jan: 0, january: 0,
    feb: 1, february: 1,
    mar: 2, march: 2,
    apr: 3, april: 3,
    may: 4,
    jun: 5, june: 5,
    jul: 6, july: 6,
    aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    oct: 9, october: 9,
    nov: 10, november: 10,
    dec: 11, december: 11,
  };

  // Pattern 1: DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY (Indian standard)
  const ddmmyyyyRegex = /\b([0-3]?\d)[-/.\s]([0-1]?\d)[-/.\s](20\d{2}|\d{2})\b/;
  // Pattern 2: DD Mon YYYY or DD-Mon-YYYY (e.g. 27 Aug 2026, 27-AUG-26)
  const ddMonYyyyRegex = /\b([0-3]?\d)[-/.\s]([A-Za-z]{3,9})[-/.\s](20\d{2}|\d{2})\b/;
  // Pattern 3: Mon DD, YYYY (e.g. Aug 27, 2026)
  const monDdYyyyRegex = /\b([A-Za-z]{3,9})\s+([0-3]?\d)(?:st|nd|rd|th)?,?\s+(20\d{2}|\d{2})\b/i;

  for (const lineObj of lines) {
    const text = lineObj.text;

    // Try Pattern 2: DD Mon YYYY
    const match2 = text.match(ddMonYyyyRegex);
    if (match2) {
      const day = parseInt(match2[1], 10);
      const monStr = match2[2].toLowerCase();
      let year = parseInt(match2[3], 10);
      if (year < 100) year += 2000;

      if (monthMap[monStr] !== undefined && day >= 1 && day <= 31) {
        detectedDate = new Date(year, monthMap[monStr], day, 12, 0, 0);
        confidence = 0.92;
        break;
      }
    }

    // Try Pattern 3: Mon DD YYYY
    const match3 = text.match(monDdYyyyRegex);
    if (match3) {
      const monStr = match3[1].toLowerCase();
      const day = parseInt(match3[2], 10);
      let year = parseInt(match3[3], 10);
      if (year < 100) year += 2000;

      if (monthMap[monStr] !== undefined && day >= 1 && day <= 31) {
        detectedDate = new Date(year, monthMap[monStr], day, 12, 0, 0);
        confidence = 0.92;
        break;
      }
    }

    // Try Pattern 1: DD/MM/YYYY
    const match1 = text.match(ddmmyyyyRegex);
    if (match1) {
      const part1 = parseInt(match1[1], 10);
      const part2 = parseInt(match1[2], 10);
      let year = parseInt(match1[3], 10);
      if (year < 100) year += 2000;

      // Interpret as DD/MM/YYYY (Indian standard) unless part1 > 12
      let day = part1;
      let month = part2 - 1; // 0-indexed

      if (part2 > 12 && part1 <= 12) {
        // Fallback to MM/DD/YYYY
        day = part2;
        month = part1 - 1;
      }

      if (month >= 0 && month <= 11 && day >= 1 && day <= 31 && year >= 2000 && year <= 2040) {
        detectedDate = new Date(year, month, day, 12, 0, 0);
        confidence = 0.88;
        break;
      }
    }
  }

  // Extract time if present (e.g. 18:42 or 6:42 PM)
  const timeRegex = /\b([0-1]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\s*(AM|PM|am|pm)?\b/;
  for (const lineObj of lines) {
    const timeMatch = lineObj.text.match(timeRegex);
    if (timeMatch) {
      let hours = parseInt(timeMatch[1], 10);
      const minutes = parseInt(timeMatch[2], 10);
      const meridiem = timeMatch[4] ? timeMatch[4].toUpperCase() : null;

      if (meridiem === 'PM' && hours < 12) hours += 12;
      if (meridiem === 'AM' && hours === 12) hours = 0;

      if (!detectedDate) {
        detectedDate = new Date();
      }
      detectedDate.setHours(hours, minutes, 0, 0);
      confidence = Math.max(confidence, 0.75);
      break;
    }
  }

  if (detectedDate && !isNaN(detectedDate.getTime())) {
    return {
      value: getCurrentDateLabel(detectedDate),
      dateObj: detectedDate,
      confidence,
    };
  }

  return {
    value: getCurrentDateLabel(),
    dateObj: null,
    confidence: 0,
  };
}

/**
 * Deterministically extracts payment method terms from receipt text.
 */
function extractPaymentMethod(lines, fullText) {
  const upper = fullText.toUpperCase();

  // Check UPI keywords
  if (/\b(UPI|GPAY|GOOGLE PAY|PHONEPE|PAYTM|BHIM|VPA|QR CODE)\b/.test(upper)) {
    return { value: 'UPI', confidence: 0.9 };
  }

  // Check CASH keywords
  if (/\b(CASH|CASH TENDER|PAID BY CASH|CASH MEMO)\b/.test(upper)) {
    return { value: 'CASH', confidence: 0.88 };
  }

  // Check CARD keywords
  if (/\b(CREDIT CARD|DEBIT CARD|VISA|MASTERCARD|RUPAY|AMEX|CARD\s*\*{3,4}|POS SALE)\b/.test(upper)) {
    return { value: 'CARD', confidence: 0.85 };
  }

  // Check WALLET
  if (/\b(WALLET|AMAZON PAY)\b/.test(upper)) {
    return { value: 'WALLET', confidence: 0.8 };
  }

  // Check NET BANKING
  if (/\b(NET BANKING|IMPS|NEFT|RTGS)\b/.test(upper)) {
    return { value: 'NET_BANKING', confidence: 0.8 };
  }

  return { value: null, confidence: 0 };
}
