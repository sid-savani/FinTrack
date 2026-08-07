# Next Task

## Current Status

### Completed:
- Dashboard shell and layout structure
- App theme configuration (`theme.js`)
- Manual bottom navigation (Dashboard | Budgets | Add | Transactions)
- Add Expense flow with React state updates
- Transactions screen with sorting, category filters, and details modal
- AsyncStorage persistence matching Expo SDK 54 compatibility
- Dedicated Budget Center Screen for managing Monthly Income and Category limits
- Cleaned up SettingsScreen to serve as a configurations placeholder
- Replaced top card with dynamic "Money Remaining" indicator card with animated progress bar and color states
- Replaced third summary card with "Smart Daily Spending Guidance" showing daily spend limit or recovery savings
- Standardized summary card heights, alignments, and sizes for visual symmetry
- Replaced dedicated Add navigation tab with a Floating Action Button (FAB) overlay modal and snackbar/toast saving success notifications
- Implemented a 5-chip limit logic for expense category selection with a list scroll modal for additional options, plus an inline category creator modal containing a centered extended randomized 80-color picker grid
- Added interactive, theme-matched search input with dynamic focus highlights, a custom calendar date picker modal for specific day filtering, and moved all layout filters (Type, Date, Categories) into a consolidated Filters Bottom Sheet Modal on the Transactions screen
- Implemented category label truncation for names strictly longer than 9 characters (e.g. "Entertain...") inside the Budget Limits listing on the Budget Center screen, preventing horizontal text layout overflows
- Removed the three summary cards (Income, Goal Progress, Safe Daily Spend) from the top of the Transactions screen to clean up the layout and maximize the list and filter views
- Restricted category cards inside the Budget Overview to a maximum of 3 cards vertically, introducing a refined vertical capsule pill next to the middle card for bidirectional paging with smooth vertical slide/fade transitions, and resolved shadow clipping issues across all pages
- Added dynamic Savings Goals configuration (target amounts, completion dates, category mapping) with positive/negative transactions representing deposits and withdrawals
- Developed paycheck-by-paycheck target planning calculating dynamic cycle savings requirements based on pay cycle duration and remaining dates
- Created a 3-page horizontal pager on the Dashboard, adding Savings Allocation and Goal Progress list views next to the Budget Overview chart
- Upgraded the category vertical pager capsule to a morphing control transitioning smoothly from a 30px glassy circle with dynamic padding alignments on terminal pages to a 72px pill on middle pages, utilizing scroll-based opacity fade out animations on scroll
- Normalized card list layouts by rendering transparent placeholder items to preserve box dimensions and keep pager alignment locked vertically across all pages
- Implemented Multiple Accounts support (Bank, Cash, E-Wallet) and mapped all transactions to specific account keys
- Created an interactive asset breakdown overlay modal triggered by pressing the "Money Remaining" card on the Dashboard
- Designed a proportional segmented asset distribution bar and list of account balances inside the overlay modal
- Integrated horizontal selector chip rows for accounts inside both the transaction creation form (FAB) and details editor modals
- Enabled automatic payday rollover deposits and settings starting income creations to credit the default Bank account
- Implemented inline Account Creation inside the account management panel
- Designed a custom slide-up bottom modal sheet for editing account settings
- Programmed selection-based bulk account deletion with transaction fallback reassigning
- Rendered non-cluttering color-coded deduction badges on transaction lists
- Created a dedicated ManageAccountsScreen page view and centered balances modal links
- Integrated account starting balances inside creation/editing forms
- Added ScrollView layout wrappers to transaction details and budget category modals to prevent height overflow issues
- Configured account deduction mappings and deduction tags inside recurring bills list cards and modal creation layouts
- Upgraded Budget Overview categories list by removing vertical paging capsules and implementing nested ScrollView inside a unified card box container
- Upgraded Account Balances Modal with dynamic nested ScrollView, centered layouts for under 4 items, and custom vertical green indicator scrollbar
- Fixed parent-child scroll gesture chaining by binding touch start/end events to toggle parent dashboard scrolling dynamically
- Fixed category box shadow clipping by splitting container card into outer shadow and inner clipped components
- Removed layout divider grey lines and calibrated category visible height to 290px to fit exactly 3 items cleanly
- Switchable base currency preference (USD / INR) with dynamic rendering updates across all screens
- Optional manual exchange rate conversion rate dialog prompting on currency switch, enabling users to convert existing values
- Multiple Budget Warnings in Budget Center showing a sorted warnings list with toggle show/hide buttons andView scroll-to highlight triggers
- Polished alerts card border layout (uniform 1.5px border all around) and soft health-state background tints
- Single line layout optimization for status counters (gap: 10px, padding: 6px, font size: 11px)
- Self-Healing Recurring Bills Rollback safety checks and >= payment checking to prevent clock desyncs
- FinScore Temporal Dead Zone crash fix in goals calculation callback
- Virtual Savings Vault account routing deposits/withdrawals dynamically to preserve total Net Worth while locking spendable balances, and protected the vault from deletion/editing in Manage Accounts
- Implemented strict overdraft/negative balance validation checks on the Savings Vault, blocking transaction additions, modifications, or deletions that would cause the vault balance to drop below zero
- Added automatic savings fund return on goal deletion: deleting a goal (ongoing or completed) automatically deletes all linked savings transfer transactions, restoring the funds back to their source accounts
- Implemented redirection actions for completed goals on the Dashboard Goal Timeline: Savings Goals feature an "Unlock 🔓" button to return funds to Bank, and Spend Goals feature a "Make Purchase 🛍️" button to buy items from the vault. Both actions pre-populate the transaction form with name, amount, type, account, and category
- Appended visual lock symbol indicator (`🔒`) next to "Savings Vault" in the Dashboard accounts modal, FAB creation form, and details edit modal
- Completed Goal Discarding (Keep History): Added a "Discard" button to finished goals to delete the goal while keeping the transactions in the ledger history (unlinking `goalId = null`) rather than deleting them
- TipCard Component Cleanup: Removed static `TipCard` from the Dashboard Screen layout
- Savings Vault Account Selection Filtering: Restricted Savings Vault from general non-goal transactions in both Add and edit forms to prevent ledger corruption
- Goal Unlocked/Purchased Persistence Self-Healing: Dynamic restoration and self-healing of goal unlocked/purchased status on app load in `budgetStorage.js`
- Goal Timeline Progress Preservation: Preserved `100%` progress bar and target amounts for completed goals instead of resetting them to `0%` after unlock/purchase
- Production-Ready Theme System: Created `lightTheme` and `darkTheme` matching color tokens, `ThemeContext`/`ThemeProvider` and `useTheme()` hook with `@fintrack_theme_mode` AsyncStorage persistence & system preference listener (`useColorScheme`), built Appearance section in `SettingsScreen.js` with checkmark theme selector modal, and connected all screens & components dynamically.

## Next Goal
Implement Phase 2 - Shopping List workflow.

### Requirements:
- Add a new screen or sub-workflow for Shopping Lists.
- Allow users to:
  - Add items to the shopping list with estimated costs.
  - Edit/remove shopping list items.
  - View the estimated total cost dynamically.
  - Keep the remaining spendable budget visible while shopping.

### Design Guidelines:
- Reuse the existing card, modal, and input styling patterns.
- Ensure proper local persistence for shopping lists.
- Avoid introducing any external styling or UI libraries.
