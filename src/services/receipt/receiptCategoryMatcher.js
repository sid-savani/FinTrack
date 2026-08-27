/**
 * Deterministic Category Matcher Service
 * 
 * Matches recognized merchant names, item keywords, and receipt text against
 * the user's active categories list. Conservative matching that returns a category
 * only when confidence is high; otherwise returns null to preserve existing default.
 */

// Category domain keyword dictionaries
const CATEGORY_KEYWORDS = {
  groceries: [
    'groceries', 'grocery', 'supermarket', 'mart', 'dmart', 'd-mart', 'reliance fresh',
    'spencer', 'nature basket', 'kirana', 'bazaar', 'milk', 'bread', 'butter', 'cheese',
    'paneer', 'egg', 'eggs', 'vegetable', 'vegetables', 'fruit', 'fruits', 'rice', 'wheat',
    'flour', 'atta', 'dal', 'pulse', 'oil', 'sugar', 'salt', 'tea', 'coffee powder', 'spices',
    'soap', 'shampoo', 'detergent', 'toothpaste', 'biscuit', 'cookies', 'snacks', 'provisions',
  ],
  food_dining: [
    'food', 'dining', 'restaurant', 'cafe', 'coffee', 'coffee shop', 'coffee roasters', 'roasters',
    'bistro', 'eatery', 'kitchen', 'pizzeria', 'bakery', 'sweets', 'swiggy', 'zomato', 'mcdonald',
    'mcdonalds', 'dominos', 'pizza', 'burger', 'kfc', 'starbucks', 'subway', 'haldiram', 'biryani',
    'chai', 'tea', 'tea point', 'bar', 'pub', 'lounge', 'dhaba', 'diner', 'meals', 'lunch', 'dinner', 'breakfast',
  ],
  transport: [
    'transport', 'travel', 'fuel', 'petrol', 'diesel', 'cng', 'gas station', 'shell',
    'hpcl', 'bpcl', 'iocl', 'indian oil', 'bharat petroleum', 'hindustan petroleum',
    'uber', 'ola', 'rapido', 'taxi', 'cab', 'auto', 'metro', 'bus', 'train', 'flight',
    'toll', 'fastag', 'parking', 'garage', 'mechanic', 'car wash',
  ],
  bills: [
    'bills', 'bill', 'utility', 'utilities', 'electricity', 'electric', 'power', 'water',
    'gas bill', 'piped gas', 'cylinder', 'broadband', 'wifi', 'internet', 'airtel', 'jio',
    'vodafone', 'vi', 'bsnl', 'recharge', 'dth', 'tata play', 'maintenance', 'society maintenance',
  ],
  shopping: [
    'shopping', 'fashion', 'clothing', 'apparel', 'garments', 'shoes', 'footwear',
    'electronics', 'gadgets', 'amazon', 'flipkart', 'myntra', 'zara', 'h&m', 'westside',
    'pantaloons', 'trends', 'max fashion', 'decathlon', 'ikea', 'lifestyle', 'shoppers stop',
  ],
  health: [
    'health', 'medical', 'pharmacy', 'chemist', 'medicine', 'medicines', 'doctor', 'clinic',
    'hospital', 'apollo', 'medplus', '1mg', 'netmeds', 'diagnostic', 'pathology', 'lab test',
  ],
  rent: [
    'rent', 'house rent', 'flat rent', 'lease', 'landlord', 'society maintenance',
  ],
  entertainment: [
    'entertainment', 'movie', 'cinema', 'theatre', 'pvr', 'inox', 'cinepolis', 'bookmyshow',
    'netflix', 'prime video', 'spotify', 'hotstar', 'gaming', 'concert', 'amusement park',
  ],
};

/**
 * Matches parsed receipt data against user's categories.
 * @param {object} parsedData - Result from parseReceipt (merchant, rawText, lines)
 * @param {Array<{ id: string, title: string }>} categories - User's active categories
 * @returns {{ categoryId: string, confidence: number }|null}
 */
export function matchCategory(parsedData, categories) {
  if (!categories || !Array.isArray(categories) || categories.length === 0) {
    return null;
  }

  const merchantText = (parsedData?.merchant?.value || '').toLowerCase();
  const rawText = (parsedData?.rawText || '').toLowerCase();
  const fullSearchText = `${merchantText} ${rawText}`;

  let bestMatch = null;
  let highestScore = 0;

  categories.forEach((category) => {
    const catId = (category.id || '').toLowerCase();
    const catTitle = (category.title || '').toLowerCase();

    let score = 0;

    // 1. Direct title/ID match against merchant name (highest confidence)
    if (merchantText.length > 2) {
      if (merchantText.includes(catTitle) || catTitle.includes(merchantText)) {
        score += 80;
      }
      if (merchantText.includes(catId) || catId.includes(merchantText)) {
        score += 70;
      }
    }

    // 2. Keyword dictionary lookup
    // Find which keyword domain matches this category
    Object.keys(CATEGORY_KEYWORDS).forEach((domain) => {
      const isDomainMatch = catId.includes(domain) || catTitle.includes(domain) ||
        (domain === 'groceries' && (catId.includes('groc') || catTitle.includes('groc'))) ||
        (domain === 'food_dining' && (catId.includes('food') || catTitle.includes('food') || catId.includes('dining') || catTitle.includes('dining') || catTitle.includes('eat'))) ||
        (domain === 'transport' && (catId.includes('trans') || catTitle.includes('trans') || catId.includes('fuel') || catTitle.includes('fuel') || catTitle.includes('commute'))) ||
        (domain === 'bills' && (catId.includes('bill') || catTitle.includes('bill') || catId.includes('util') || catTitle.includes('util'))) ||
        (domain === 'shopping' && (catId.includes('shop') || catTitle.includes('shop') || catTitle.includes('cloth') || catTitle.includes('apparel'))) ||
        (domain === 'health' && (catId.includes('health') || catTitle.includes('health') || catId.includes('med') || catTitle.includes('med')));

      if (isDomainMatch) {
        const keywords = CATEGORY_KEYWORDS[domain];
        keywords.forEach((kw) => {
          // Merchant name matching keyword gives strong signal
          if (merchantText.includes(kw)) {
            score += 45;
          } else if (rawText.includes(kw)) {
            score += 15;
          }
        });
      }
    });

    if (score > highestScore) {
      highestScore = score;
      bestMatch = category;
    }
  });

  // Strict confidence threshold: require score >= 40 to make a prediction
  if (bestMatch && highestScore >= 40) {
    const confidence = Math.min(0.95, Math.max(0.65, highestScore / 100));
    return {
      categoryId: bestMatch.id,
      confidence,
    };
  }

  return null;
}
