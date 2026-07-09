# FinTrack - Functionality Added

This document tracks all completed features, UI/UX enhancements, optimizations, and bug fixes implemented in FinTrack.

---

## 📱 Navigation & Core Layout
1. **Manual Bottom Navigation**: Implemented manual tab navigation in [App.js](file:///c:/Users/Slim%203%205EIN/OneDrive/Desktop/FinTrack/App.js), switching screens dynamically between **Dashboard**, **Budgets**, and **Transactions**.
2. **Tab Bar Cleanup**: Removed legacy/unused screens like "Reports" and the bottom "Profile" tab to clean up the navigation layout.
3. **Floating Action Button (FAB)**: Replaced the dedicated "Add" navigation tab with an interactive FAB overlay button positioned above the tab bar across all screens (Dashboard, Budgets, and Transactions). Tapping it opens the transaction logging form overlay modal.
4. **Interactive Success Toasts**: Added a custom animated success Toast/Snackbar notification that slides/fades in above the bottom navigation bar to provide feedback when a transaction is logged or deleted successfully.
5. **Navbar Alignments**: Fixed visual styling layout gaps around the bottom navigation bar across varying mobile screen resolutions.
6. **Recurring Expenses Tab**: Inserted a new "Recurring" navigation tab directly after the Budgets tab in the bottom bar, using the `reccuringexpenses.png` asset and redirecting to a placeholder screen that displays "this is recurringexpenses page" and retains FAB support.

---

## 📊 Dashboard Screen
6. **Unified Balance & Money Remaining**: Designed a premium top-level "Money Remaining" card displaying available funds (`Income + Additional Income - Expenses`) with a dynamic health progress bar, color-coded health states (Green, Amber, Red, Dark Red), and overspent warning labels.
7. **SVG Budget Donut Chart**: Integrated a fully dynamic budget overview donut chart on the Dashboard using `react-native-svg`. It maps active categories to their exact colors and spending percentages, featuring a central total-spent summary and a gray fallback track for zero-spending states.
8. **Collapsible Category Breakdown**: Added a toggleable segment under the donut chart showing active categories (spending > $0) represented as stylish chips with category colors and total spent.
9. **Hold-to-Peek Category Transactions**: Implemented a gesture-driven transaction preview popup triggered by holding a category breakdown chip. It shows matching category transactions over a translucent overlay with haptic feedback and custom drag-scroll velocity controls.
10. **Smart Daily Spending Guidance**: Created a "Daily Guidance" card displaying the user's daily spend limit or a recovery savings plan. It computes the remaining days in the cycle dynamically using a payday countdown.
11. **Symmetric Summary Cards**: Standardized all dashboard summary cards to have identical heights, top-aligned titles, bottom-aligned values, and responsive font-scaling to prevent layout breaking.
12. **Budget Exceeded Alerts**: Added a persistent global warning banner ("X budgets exceeded") on the Dashboard when category limits are crossed.
13. **Vertical Category Paging**: Restricted category cards under the budget donut chart to 3 visible cards per page. Implemented a refined vertical capsule pill next to the middle card for bidirectional paging with smooth vertical slide/fade transitions, and resolved shadow clipping issues across all pages, preserving original card dimensions.

---

## 💼 Budget Center & Category Management
14. **Dedicated Budget Center**: Created the Budget Center Screen to configure Monthly Income, Payday schedules, and Category Budgets in one place.
15. **Income Schedule & Payday Cash Flow**: Enabled dynamic paycheck scheduling supporting **Monthly**, **Weekly**, **Bi-Weekly**, **Daily**, and **Custom** date frequencies.
16. **Timezone-Safe Payday Rollover**: Implemented automatic pay-cycle rollover on startup/activation. Missed paydays are recorded as scheduled income transactions, advancing the next payday dates safely using local time calculations without retro backfill duplicates.
17. **Dynamic Category Creation**: Implemented category creation and editing. Categories support case-insensitive uniqueness, whitespace trimming, and a 20-character limit check.
18. **Category Truncation**: Truncated category names longer than 9 characters (e.g., `"Entertain..."`) on the Budget Center limits list to protect text labels from overlapping with budget limits.
19. **Multi-Select Category Deletion**: Added bulk deletion support on the Budget Center screen. Users can long-press a category to enter selection mode, select multiple items, and delete them simultaneously with a single confirmation prompt.

---

## 📝 Transaction Logging & Editing
20. **Form Category Quick-Chips**: Displays the first 5 categories as interactive quick-selection chips. If the selected category is outside the first 5, it is temporarily appended as a 6th chip.
21. **"More... ▼" Category Bottom Sheet**: Added a bottom sheet containing all categories, their custom colors, and budget limits to facilitate rapid categorizing when chips are hidden.
22. **Inline Category Creation**: Allowed creating custom categories directly inside the transaction logging form via a `+ New` button chip, bypassing the need to navigate to Settings.
23. **80-Color Fintech Palette**: Designed an expanded, statically randomized 80-color palette grid inside the category builder modal to let users style category badges.
24. **Add Income & Expense Flows**: Supported logging both Expenses and Income types (with metadata tags like Freelance, Bonus, Salary, Gift). Income records display positive green styling (`+$X`) across lists.
25. **Single-Line Currency Autoscaling**: Configured single-line text layout wrapping protection with native font auto-scaling across all currency fields to prevent visual layout breaks on extremely large sums.
26. **Full Transaction CRUD**: Added modal editors to change Title, Amount, Category, and Date. Updating details automatically rebuilds budget balances, updates timestamps, and triggers confirm-to-delete dialogs.
27. **Edit Form Date Picker**: Integrated the custom calendar picker directly into the transaction details edit modal, allowing users to modify dates on logged transactions.

---

## 🔍 Transactions History, Filters & Search
28. **Consolidated Filters Bottom Sheet**: Moved search filters (Type, Date Range, Category chips) into a clean bottom drawer to clear up vertical list space.
29. **Horizontal Active Filter Tags**: Placed quick-remove tag pills under the search row on the Transactions Screen to let users clear active filters by clicking `✕`.
30. **Theme-Matched Search Highlight**: Programmed interactive magnifying glass search icons that transition to the primary emerald color theme upon text focus.
31. **Custom Calendar Picker**: Developed a lightweight custom calendar date picker modal from scratch to select specific filter days or transaction dates without introducing external calendar package dependencies.
32. **Custom Picker Year Selector**: Enhanced the calendar date picker to support quick year switching and decorated the modals with custom calendar logo assets.
33. **Multi-Select Transaction Deletion**: Enabled bulk transaction deletion on both the Dashboard (Recent Transactions) and the Transactions list. Users can long-press any card to enter selection mode, select multiple transactions, and delete them in bulk, immediately updates all budget metrics.
34. **Clean Transactions Header**: Removed the three summary cards (Income, Goal Progress, and Safe Daily Spend) from the top of the Transactions tab to free up vertical space and keep the screen focused on list management and filtering.

---

## 💾 Storage & Reliability
35. **Local AsyncStorage Sync**: Integrated offline-first data storage aligned with Expo SDK 54. Synchronizes budget snapshots automatically on changes and when the app moves to the background.
36. **Validation Integrity**: Standardized synchronous state validation to prevent invalid entries (e.g. negative sums, empty inputs, duplicate categories).
37. **Unified Formatting Utilities**: Configured global `formatCurrency` and calendar calculations to round values consistently and avoid discrepancy between lists, summaries, and charts.

---

## 🎯 Savings Goals & Progress Tracking
38. **Goal Savings Configuration**: Allows configuring savings goals with target amounts, target completion dates, and mapping them to specific categories or projects.
39. **Horizontal Multi-Page Carousel**: Added two additional screens ("Savings Allocation" and "Goal Progress") to the Dashboard overview pager carousel.
40. **Dynamic Cycle Savings Calculations**: Computes cycle targets and daily recommended allocations based on paycheck frequencies (Monthly, Weekly, Bi-Weekly, Daily) and remaining days to target dates.
41. **Goal Withdrawals and Deposits**: Logs goal transactions as custom `savings` categories. Depositing money acts as an expense to lock checking funds, while withdrawing acts as income to release cash.
42. **Glassy Morphing Pagination Capsule**: Upgraded the category pager to a morphing control. It renders as a 30px glassy circle with vertical padding controls for centering a single active arrow on terminal pages (Page 1 or the Last Page) and morphs smoothly to a 72px pill when multi-directional pagination is available.
43. **Height-Normalized Card Container**: Preserved list dimensions on slides with fewer than 3 category entries by rendering transparent placeholder nodes, guaranteeing a flat box height and locked vertical alignment at all times.
44. **Scroll-Based Opacity Fade**: Bound capsule rendering to horizontal `scrollX` interpolation to fade out pager controls cleanly when swiping between slide pages.
45. **Virtual Savings Vault Account**: Integrated an automatically managed virtual "Savings Vault" account that aggregates all saved goal funds. Routes deposits and withdrawals dynamically to maintain correct total Net Worth, prevents double-deduction on spending goal completion by allowing expenses directly from the vault, and protects the vault from manual deletion or editing in the Manage Accounts screen.

---

## 🏦 Multiple Accounts & Balance Breakdown
45. **Dynamic Accounts System**: Integrated multiple financial accounts support (Bank, Cash, E-Wallet) and mapped all transactions to specific account keys.
46. **Interactive Asset Breakdown Modal**: Wrapped the main dashboard remaining balance card in a Pressable to trigger a glassy bottom modal card displaying fund distribution.
47. **Segmented Allocation Progress Bar**: Designed a proportional multi-colored segmented horizontal progress bar representing cash asset percentage allocations visually inside the overlay modal.
48. **Form & Editor Selectors**: Added horizontal selector chip rows inside both the FAB overlay transaction logger and transaction details editor modals to facilitate clean fund allocation.
49. **Payday Rollover Auto-Depositing**: Integrated payday rollover paycheck and settings starting income creation logic to automatically credit the Bank account by default.
50. **Inline Account Creation**: Created an inline account creation form supporting title entry and curated color picked selections.
51. **Bottom Sheet Account Editor**: Developed a clean bottom sheet modal for editing account details (names, theme colors) without interface clutter.
52. **Selection Mode Bulk Account Deletion**: Enabled bulk accounts deletion by long-pressing items to select them. Includes validation blocking last remaining account deletion and transaction re-routing to fallback accounts. Aligned the layout position and styling of the bulk accounts selection bar to match the Transactions tab selection bar, placing it directly under the App Header (outside the ScrollView) with a full-width design, hiding the summary card, and adjusting padding, gaps, and typography sizes.
53. **Styled Deduction Badges**: Rendered color-coded tint badges on transaction rows under the title, tracking deductions on category or date lines to avoid title/amount clutter.
54. **Dedicated Full-Screen Accounts Manager Page**: Migrated account lists, inline creators, check selection delete tools, and editor sheet modals onto a dedicated full-screen screen (`ManageAccountsScreen`), resolving cluttered overlay issues.
55. **Centered Navigation Balances Action**: Configured centered buttons layout inside the balances modal, pointing the primary trigger to redirect seamlessly to the manage accounts screen.
56. **Account Configuration Starting Balance**: Included numeric starting balance inputs inside account creation and editing layouts, allowing custom opening asset values that align with cycle cash flows.
57. **Modal Sheet Scroll Height Optimizations**: Embedded ScrollView container wrappers inside transaction details and budget category modals, locking action button footers statically at the bottom for accessibility across all mobile device heights.
58. **Recurring Bills Account Association**: Integrated account selection chips in the recurring bill builder modal. Logs transactions mapping automatically to the specified account. Renders colored uppercase deduction badges on bill cards.
59. **Nested Scrollable Category Limits Container**: Replaced separate floating category cards in the Budget Overview with clean row views inside a unified card container (`categoriesBox`). Wraps list rows dynamically in a ScrollView (`maxHeight: 290`) and renders a custom vertical green indicator scrollbar on the right if there are more than 3 categories, keeping card heights flat.
60. **Account Balances Scrollable Selection**: Configured vertical ScrollView wrapping for account balance lists when there are more than 4 accounts in the Balance Modal. Centres accounts when there are fewer than 4 items, and renders a custom green indicator scrollbar on the right.
61. **Category Limits Touch Gesture Scroll Lock**: Bound pointer down and lift lifecycle events (`onTouchStart`, `onTouchEnd`, `onTouchCancel`) on the category limits ScrollView to dynamically disable the parent Dashboard's layout ScrollView, preventing vertical scroll chaining/bubbling.
62. **Categories Card Shadow and Divider Layout Polish**: Split the container card into an outer shadow container (`categoriesBoxOuter` with visible overflow and bottom margin spacer) and an inner wrapper (`categoriesBoxInner` with overflow hidden). Removed top and bottom grey line separators and calibrated the visible heights to 290px to fit exactly 3 category rows cleanly.
63. **Base Currency Preferences & Switching**: Integrated user-selectable base currency preferences (USD and INR) under settings, with dynamic formatting automatically updating all screen cards, transaction items, limit lists, and chart metrics.
64. **Dynamic Value Auto-Conversion**: Programmed an optional exchange rate multiplier prompt when switching base currencies. Scales all income schedules, dynamic budgets, transaction amountValues, account starting balances, savings targets, and recurring payments automatically while supporting skip options to switch symbols only.

---

## 💖 FinScore - Financial Health Score
65. **FinScore Centralized Calculations**: Programmed a standalone scoring service [finScoreService.js](file:///c:/Users/Slim%203%205EIN/OneDrive/Desktop/FinTrack/src/data/finScoreService.js) that computes the financial health of the current pay cycle. Handles budget discipline (severity-based), expected-progress savings goals (on-schedule tracking with 5% grace zone and overdue penalties), safe spending (income-scaled overdrafts), piecewise budget usage, recurring bills (strictly overdue status check), and consistency daily habits check. Includes proportional weight redistribution for unconfigured features.
66. **Dynamic Dashboard Widget Card**: Designed a premium dashboard card [FinScoreCard.js](file:///c:/Users/Slim%203%205EIN/OneDrive/Desktop/FinTrack/src/components/FinScoreCard.js) located immediately below the balance card, featuring animated score counting (600ms ease-out) and color-coded status badges.
67. **Transparency Breakdown Modal**: Created [FinScoreDetailsModal.js](file:///c:/Users/Slim%203%205EIN/OneDrive/Desktop/FinTrack/src/components/FinScoreDetailsModal.js) bottom sheet modal that displays detailed raw scores, final scaled score contributions, positive habits, deductions, and actual recommendations generated from financial data.
68. **Legacy Goal Compatibility**: Built dynamic fallback logic for pre-existing goals without `startDate`, checking earliest transaction timestamps or calculating 90-day offsets to ensure exact expected progress measurements.
69. **Multiple Budget Warnings in Budget Center**: Replaced the single budget warning card with a sorted alerts array showing all categories exceeding 80%+ utilization. Shows the first 2 warnings by default, with an expandable toggle button (`"Show X More Alert(s) ▼"`) for additional warnings. Built inline `"View"` buttons to trigger auto-scroll and highlight pulsing.
70. **Polished Alerts Card borders**: Redesigned the alerts card layout to use a uniform 1.5px border outline and removed the asymmetric left border. Dynamic soft borders and background tints correspond to the health states (Mint/Green for healthy, Amber/Yellow for warnings, Rose/Red for overspent).
71. **Status Counters Spacing**: Added visual gap spacing (10px) between status counters in the top hero card. Reclaimed horizontal space by reducing row padding (6px) and setting font size to 11 to keep all counters cleanly on a single line.
72. **Self-Healing Recurring Bills Rollback**: Added dynamic recovery state updates in `processMissedAutopays` for recurring expenses during clock rollbacks. Scans transaction history up to current date and automatically restores `lastPaidCycleStart` and `lastTransactionId` from the latest valid non-future transaction. Also updated `isPaid` checking to use `>=` instead of strict equality `===` so that future-paid bills are recognized as paid in the current month.
73. **FinScore Temporal Dead Zone Fix**: Fixed a critical runtime ReferenceError in the goals calculation callback by reordering the declaration of variables before their evaluation.
74. **Virtual Savings Vault Account**: Injected a virtual `goal_vault` account into the ledger list dynamically, calculating dynamic transfer balances (deposits subtract from Bank/Cash, withdrawals add back) to maintain accurate total Net Worth. Locked the vault account in the Manage Accounts screen from direct deletion or editing.
75. **Overdraft & Negative Balance Validation**: Added strict balance verification rules in the transaction creator (FAB), updater, and deletion routines to block actions that would result in a negative vault balance, displaying clear descriptive alerts.
76. **Auto-Refund on Goal Deletion**: Modified goal deletion to automatically scan and delete all associated savings transactions, returning locked funds back to their original source accounts.
77. **Completed Goal Action Redirection (Unlock / Make Purchase)**: Added dynamic completed action buttons on timeline goal cards. Savings goals show a button to "Unlock 🔓" (releasing vault funds back to Bank) and spend goals show a button to "Make Purchase 🛍️" (paying from vault). Both actions auto-fill form details (Title, Type, Amount, Category, Account) and switch to the creation panel.
78. **Visual Lock Indicators**: Appended a lock emoji (`🔒`) next to the "Savings Vault" in the balances modal, the FAB transaction creation form, and the detail editors.
79. **Completed Goal Discarding (Keep History)**: Added a "Discard" action button to finished goals (unlocked/purchased) inside the timeline view. Tapping it prompts for confirmation, deletes the goal itself, and preserves the transaction ledger history by unlinking those transactions (setting `goalId = null`) rather than deleting them.
80. **TipCard Component Cleanup**: Removed the legacy static `TipCard` component from the Dashboard Screen layout and deleted its source file `TipCard.js` to streamline visual presentation.
81. **Transaction Details Modal & Add Expense Form Account Filtering**: Configured `filteredAccounts` in the forms to prevent selecting the virtual `goal_vault` account for general non-goal expense transactions, preventing ledger balance inconsistencies. If the selected account is filtered out, the input dynamically resets to the first available asset account.
82. **Goal Unlocked/Purchased Persistence Self-Healing**: Programmed database validation logic on app load inside `budgetStorage.js` that checks for the existence of active unlock/purchase transactions to dynamically heal and keep goal `unlocked` / `purchased` state variables in sync with local storage ledger records.
83. **Goal Completion and Progress Bar Normalization**: Updated `processedGoals` mapping to evaluate `completed` as `true` once a goal is unlocked or purchased, even after its saved amount resets to `0`. Linked this with `effectiveSaved` rendering in `BudgetOverview.js` to ensure finished goal timelines continue to show `100%` and `$targetAmount / $targetAmount` with their Discard buttons.
