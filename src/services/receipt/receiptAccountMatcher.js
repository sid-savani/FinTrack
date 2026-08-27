/**
 * Deterministic Account Matcher Service
 * 
 * Inspects parsed payment method against user's active accounts array.
 * Highly conservative:
 * - CASH: suggests an existing Cash account ONLY when there is exactly one unambiguous cash account.
 * - CARD: suggests an account ONLY when specific card evidence matches an existing account.
 * - UPI: returns null (does not guess).
 * - Ambiguous / Low confidence: returns null so the caller preserves the user's default/selected account.
 * - NEVER creates a new account.
 */

/**
 * Matches detected payment method to an existing user account.
 * @param {object} parsedData - Result from parseReceipt (paymentMethod, rawText)
 * @param {Array<{ id: string, title: string, icon?: string }>} accounts - Active user accounts
 * @param {string} [defaultAccount] - Current default account ID
 * @returns {{ accountId: string, confidence: number }|null}
 */
export function matchAccount(parsedData, accounts, defaultAccount) {
  if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
    return null;
  }

  // Filter out internal vault accounts like 'goal_vault'
  const availableAccounts = accounts.filter((acc) => acc.id !== 'goal_vault');
  if (availableAccounts.length === 0) {
    return null;
  }

  const paymentMethod = parsedData?.paymentMethod?.value;
  if (!paymentMethod) {
    return null;
  }

  // 1. CASH matching
  if (paymentMethod === 'CASH') {
    const cashMatches = availableAccounts.filter((acc) => {
      const idLower = (acc.id || '').toLowerCase();
      const titleLower = (acc.title || '').toLowerCase().trim();
      const iconLower = (acc.icon || '').toLowerCase();

      return (
        idLower === 'cash' ||
        titleLower === 'cash' ||
        iconLower === 'cash' ||
        titleLower === 'petty cash'
      );
    });

    // Only return if there is EXACTLY ONE unambiguous cash account
    if (cashMatches.length === 1) {
      return {
        accountId: cashMatches[0].id,
        confidence: 0.9,
      };
    }

    return null;
  }

  // 2. CARD matching
  if (paymentMethod === 'CARD') {
    const rawUpper = (parsedData?.rawText || '').toUpperCase();

    // Check if receipt contains specific card brand or account title keywords
    const cardMatches = availableAccounts.filter((acc) => {
      const idLower = (acc.id || '').toLowerCase();
      const titleLower = (acc.title || '').toLowerCase();
      const iconLower = (acc.icon || '').toLowerCase();

      const isCardAccount = iconLower === 'card' || idLower.includes('card') || titleLower.includes('card');
      if (!isCardAccount) return false;

      // If user has named their card e.g. "HDFC Card", check if "HDFC" appears on the receipt
      const titleWords = titleLower.split(/\s+/).filter((w) => w.length > 2 && w !== 'card' && w !== 'bank');
      if (titleWords.length > 0) {
        return titleWords.some((w) => rawUpper.includes(w.toUpperCase()));
      }

      return true;
    });

    // Only return if there is exactly one matching card account
    if (cardMatches.length === 1) {
      return {
        accountId: cardMatches[0].id,
        confidence: 0.85,
      };
    }

    return null;
  }

  // 3. UPI: Do NOT guess. Return null to leave default/selected account unchanged.
  if (paymentMethod === 'UPI') {
    return null;
  }

  // 4. Any other method / low confidence
  return null;
}
