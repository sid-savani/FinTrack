/**
 * Standalone Deterministic Test Suite for Receipt Parsing & Matching
 * 
 * Can be executed directly with Node: `node src/services/receipt/receiptTestCases.js`
 */

import { parseReceipt } from './receiptParser.js';
import { matchCategory } from './receiptCategoryMatcher.js';
import { matchAccount } from './receiptAccountMatcher.js';

const mockCategories = [
  { id: 'groceries', title: 'Groceries', color: '#FBBF24', budget: 300 },
  { id: 'dining', title: 'Food & Dining', color: '#EF4444', budget: 200 },
  { id: 'transport', title: 'Transport', color: '#10B981', budget: 150 },
  { id: 'bills', title: 'Bills & Utilities', color: '#EF7185', budget: 400 },
  { id: 'shopping', title: 'Shopping', color: '#8B5CF6', budget: 250 },
];

const mockAccounts = [
  { id: 'bank', title: 'Bank Account', color: '#3B82F6', icon: 'bank' },
  { id: 'cash', title: 'Cash', color: '#10B981', icon: 'cash' },
  { id: 'ewallet', title: 'E-Wallet', color: '#8B5CF6', icon: 'wallet' },
  { id: 'hdfc_card', title: 'HDFC Credit Card', color: '#6366F1', icon: 'card' },
];

const testCases = [
  {
    name: '1. Basic Indian Receipt (DMART + ₹ + UPI)',
    rawText: `
      TAX INVOICE
      DMART SUPERMARKET
      Andheri West, Mumbai
      Date: 27/08/2026 18:42
      
      Amul Milk 500ml    30.00
      Whole Wheat Bread   45.00
      Farm Fresh Eggs    75.00
      
      TOTAL ₹150.00
      Paid via UPI
      Thank You Visit Again
    `,
    expected: {
      merchantContains: 'DMART',
      amount: 150,
      paymentMethod: 'UPI',
      category: 'groceries',
      account: null, // UPI must NOT guess account
    },
  },
  {
    name: '2. Tax Receipt (Subtotal + CGST/SGST = Grand Total)',
    rawText: `
      BLUE TOKAI COFFEE ROASTERS
      Bill No: 4589
      Subtotal       700.00
      CGST @ 9%       63.00
      SGST @ 9%       63.00
      Grand Total    826.00
      Paid by Cash
    `,
    expected: {
      merchantContains: 'BLUE TOKAI',
      amount: 826,
      paymentMethod: 'CASH',
      category: 'dining',
      account: 'cash', // Unambiguous cash account
    },
  },
  {
    name: '3. Discount Receipt (MRP - Discount = Net Amount)',
    rawText: `
      ZARA RETAIL INDIA
      Invoice: ZR-88910
      MRP          1200.00
      Discount      250.00
      Net Amount    950.00
      Credit Card Sale
    `,
    expected: {
      merchantContains: 'ZARA',
      amount: 950,
      paymentMethod: 'CARD',
      category: 'shopping',
    },
  },
  {
    name: '4. Cash Receipt with Tender & Change (Total vs Cash vs Change)',
    rawText: `
      RELIANCE FRESH
      Store # 104
      TOTAL         850.00
      CASH TENDER  1000.00
      CHANGE DUE    150.00
      Paid in Cash
    `,
    expected: {
      merchantContains: 'RELIANCE',
      amount: 850,
      paymentMethod: 'CASH',
      category: 'groceries',
      account: 'cash',
    },
  },
  {
    name: '5. Noisy Receipt with GSTIN, Phone, & Multiple Numbers',
    rawText: `
      ORIGINAL FOR RECIPIENT
      SHELL PETROL PUMP
      GSTIN: 27AABCU9603R1ZM
      Contact: 9876543210
      Invoice No: 104928
      Date: 15-Aug-2026 10:30 AM
      
      Power Petrol 25.4L
      Rate: 104.50
      
      Total Amount: ₹2654.30
      UPI Ref: 982374982374
    `,
    expected: {
      merchantContains: 'SHELL',
      amount: 2654.3,
      paymentMethod: 'UPI',
      category: 'transport',
      account: null,
    },
  },
  {
    name: '6. Partial Receipt (Merchant + Amount, No Date)',
    rawText: `
      TATA POWER ELECTRICITY
      Account No: 99182374
      Amount Payable: ₹1420.00
    `,
    expected: {
      merchantContains: 'TATA POWER',
      amount: 1420,
      category: 'bills',
    },
  },
  {
    name: '7. Malformed / Empty OCR (Safe Handling)',
    rawText: `
      *&^%$#@!
      ---
    `,
    expected: {
      amount: null,
    },
  },
  {
    name: '8. Multiline Total (Keyword on Line 1, Amount on Line 2)',
    rawText: `
      APOLLO PHARMACY
      Date: 20-08-2026
      Medicine A    120.00
      Medicine B    230.00
      TOTAL AMOUNT
      350.00
      PAID BY UPI
    `,
    expected: {
      merchantContains: 'APOLLO',
      amount: 350,
      paymentMethod: 'UPI',
    },
  },
  {
    name: '9. Specific Card Matching (HDFC Card matched via account keyword)',
    rawText: `
      DECATHLON SPORTS
      Date: 12-Aug-2026
      Football 499.00
      TOTAL ₹499.00
      HDFC Bank Credit Card **** 4129
    `,
    expected: {
      merchantContains: 'DECATHLON',
      amount: 499,
      paymentMethod: 'CARD',
      account: 'hdfc_card',
    },
  },
];

export function runParserTests() {
  console.log('=============================================');
  console.log('FinTrack Deterministic Receipt Parser Tests');
  console.log('=============================================\n');

  let passed = 0;
  let failed = 0;

  testCases.forEach((tc) => {
    try {
      const parsed = parseReceipt(tc.rawText);
      const matchedCat = matchCategory(parsed, mockCategories);
      const matchedAcc = matchAccount(parsed, mockAccounts, 'bank');

      const errors = [];

      if (tc.expected.merchantContains) {
        if (!parsed.merchant.value.toUpperCase().includes(tc.expected.merchantContains.toUpperCase())) {
          errors.push(`Merchant expected to contain "${tc.expected.merchantContains}", got "${parsed.merchant.value}"`);
        }
      }

      if (tc.expected.amount !== undefined) {
        if (parsed.amount.value !== tc.expected.amount) {
          errors.push(`Amount expected ${tc.expected.amount}, got ${parsed.amount.value}`);
        }
      }

      if (tc.expected.paymentMethod !== undefined) {
        const actualPayment = parsed.paymentMethod.value || null;
        if (actualPayment !== tc.expected.paymentMethod) {
          errors.push(`Payment Method expected ${tc.expected.paymentMethod}, got ${actualPayment}`);
        }
      }

      if (tc.expected.category !== undefined) {
        const actualCat = matchedCat?.categoryId || null;
        if (actualCat !== tc.expected.category) {
          errors.push(`Category expected "${tc.expected.category}", got "${actualCat}"`);
        }
      }

      if (tc.expected.account !== undefined) {
        const actualAcc = matchedAcc?.accountId || null;
        if (actualAcc !== tc.expected.account) {
          errors.push(`Account expected "${tc.expected.account}", got "${actualAcc}"`);
        }
      }

      if (errors.length === 0) {
        console.log(`✓ PASS: ${tc.name}`);
        console.log(`  Parsed: [${parsed.merchant.value || 'No Merchant'}] [₹${parsed.amount.value ?? 0}] [${parsed.paymentMethod.value || 'None'}] -> Cat: [${matchedCat?.categoryId || 'Default'}] Acc: [${matchedAcc?.accountId || 'Default'}]`);
        passed++;
      } else {
        console.error(`✗ FAIL: ${tc.name}`);
        errors.forEach((e) => console.error(`    - ${e}`));
        failed++;
      }
    } catch (err) {
      console.error(`✗ ERROR in ${tc.name}:`, err);
      failed++;
    }
  });

  console.log('\n---------------------------------------------');
  console.log(`Results: ${passed} passed, ${failed} failed (${testCases.length} total)`);
  console.log('---------------------------------------------\n');

  return { passed, failed, total: testCases.length };
}

// Auto-run if executed directly
if (typeof process !== 'undefined' && process.argv && process.argv[1]?.includes('receiptTestCases')) {
  runParserTests();
}
