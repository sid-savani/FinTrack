# Project Status

## Project Overview

FinTrack is an offline-first personal budgeting app built with Expo and React Native. It currently centers on a polished dashboard shell with manual navigation, a functional Add Expense flow, a functional Transactions screen, and working local AsyncStorage persistence.

## Completed Features

- Dynamic user-managed category system (Create, Edit, Delete categories, assign custom budgets and colors) stored in AsyncStorage
- Strict category validation rules (whitespace trimming, case-insensitive uniqueness, empty check, and 20-character limit checks)
- Advanced color picker modal presenting 30 curated fintech colors
- Currency amount text wrapping protection (single-line layouts and auto-scaling font sizes using native styling to prevent layout breaks on large numbers)
- Manual tab navigation in [App.js](App.js)
- Bottom navigation containing Dashboard, Budgets, and Transactions
- Dashboard layout and styling
- Header actions for profile and settings
- Functional Add Expense flow powered by React state
- Functional Transactions screen with filters and sorted history
- Local persistence with Expo SDK 54 compatible AsyncStorage
- Dedicated Budget Center screen with Monthly Income and Category Budget modal editors
- Transaction editing (Title, Amount, Category, Date) and deletion with long-press or overflow/menu button triggers and deletion confirmation dialog
- Replaced top dashboard card with a dynamic "Money Remaining" health indicator card featuring an animated progress bar and status badges
- Replaced third summary card with a "Smart Daily Spending Guidance" / "Daily Recovery" card showing daily spendable budgets and recovery plans
- Standardized all dashboard summary cards to ensure side-by-side visual symmetry, vertical text alignments, and responsive font scaling
- Upgraded the fixed-income system to a dynamic Cash Flow Tracker calculating `Available Money = Starting Income + Additional Income - Expenses`
- Created the "Income Schedule" configuration section in settings, supporting Monthly, Weekly, Bi-Weekly, Daily, and Custom payday frequencies
- Added dynamic "Days until payday" calculation logic to compute correct daily spend limits and recovery guides
- Built the "Add Income" transaction flow inside the Add tab to record freelance, bonuses, salary adjustments, and gifts
- Added type-based filters (All, Income, Expenses) with dynamic category chip updating on the Transactions screen
- Enabled positive sign formatting (+$X) and positive styling (green text) for all income transactions across lists and details modals
- Summary cards, balance card, budget overview, and recent transactions UI
- Shared theme system in [src/theme/theme.js](src/theme/theme.js)
- Reusable presentational components for the main dashboard shell
- Real, dynamic SVG-based budget donut chart visualization on the Dashboard mapping category colors and spending proportions dynamically
- Visual budget overspending feedback states (warning at 80%+, budget reached at 100%, and "Over by $X" at >100%) on category budget cards with amber/red styling, and a subtle warning indicator bar ("X budgets exceeded") on the Dashboard when limits are exceeded
- Automatic, timezone-safe Pay-Cycle Rollover & Payday Income Processing that logs scheduled paychecks dynamically and rolls available balances forward without duplication
- Removed dedicated Add tab and introduced a Floating Action Button (FAB) on Dashboard, Budgets, and Transactions screens to open the transaction form overlay modal
- Implemented custom animated success Toast/Snackbar notifications fading and sliding in/out above the bottom navigation bar upon saving new transactions
- Implemented a 5-chip limit logic for category selection in the transaction logging form, showing the first 5 categories and appending the selected category as a 6th chip if it is not in the first 5
- Added a "More... ▼" category selector chip opening a bottom-sheet styled list of all dynamic categories showing their names, custom colors, and budget limits
- Enabled inline category creation via a "+ New" chip in the transaction form, opening a creation overlay (Name, Budget, Color picker circles) that saves the category dynamically and auto-selects it
- Integrated the expanded 80-color custom picker modal inside the inline category creation modal, featuring a statically randomized row-by-row color distribution for layout variety, and aligned the grid layouts centrally for symmetry
- Designed a consolidated Filters Bottom Sheet Modal on the Transactions screen containing Transaction Type, Date Range, and collapsible Category chips, resolving list vertical clutter
- Rendered horizontal active filter tags directly under the search row on the Transactions tab, displaying selected filters and allowing quick removal by tapping '✕'
- Added an interactive, theme-matched search icon (magnifying glass) inside the Transactions search bar that transitions border and stroke colors to emerald green (`colors.primary`) upon text input focus
- Created a lightweight custom calendar date picker modal to choose specific day filters without installing external date libraries
- Truncated category names strictly longer than 9 characters inside the Budget Limits listing on the Budget Center screen to "9 characters + ..." (e.g., "Entertain..."), resolving horizontal text layout overlaps with budget limit amounts while preserving original category names elsewhere in modals, inputs, and charts
- Cleaned up the Transactions tab layout by removing the three summary cards (Income, Goal Progress, and Safe Daily Spend) from the top of the screen to improve focus and vertical space efficiency
- Restricted category cards in the Budget Overview chart section to 3 cards per page, utilizing a refined vertical capsule pill next to the middle card for bidirectional paging with smooth vertical slide/fade transitions, and resolved shadow clipping issues across all pages
- Added dynamic Savings Goals configuration (title, target amount, target completion date, category mapping) with positive/negative transactions representing deposits and withdrawals
- Developed paycheck-by-paycheck target planning calculating dynamic cycle savings requirements based on pay cycle duration and remaining dates
- Created a 3-page horizontal pager on the Dashboard, adding Savings Allocation and Goal Progress list views next to the Budget Overview chart
- Upgraded the category vertical pager capsule to a morphing control transitioning smoothly from a 30px glassy circle with dynamic padding alignments on terminal pages to a 72px pill on middle pages, utilizing scroll-based opacity fade out animations on scroll
- Normalized card list layouts by rendering transparent placeholder items to preserve box dimensions and keep pager alignment locked vertically across all pages
- Added the Recurring Expenses tab shell after the Budgets tab, using the `reccuringexpenses.png` asset and displaying the text "this is recurringexpenses page"
- Implemented Multiple Accounts support (Bank, Cash, E-Wallet) mapping transaction flow allocations dynamically with transaction `accountId` properties
- Created an interactive Asset Allocation overlay modal triggered by pressing the "Money Remaining" card on the Dashboard, rendering dynamic colored dots, account percentages, and a proportional horizontal segmented asset distribution bar
- Integrated horizontal selector chip rows for accounts inside the transaction creation form (FAB) and transaction details editor modals to facilitate clean fund allocation and edits
- Added custom Account Creation inline form inside the account manager view
- Designed a custom slide-up Bottom Sheet Modal for editing account details (title, color choice picker)
- Developed press-and-hold Selection Mode to select multiple accounts for bulk deletion, including transaction re-routing safeguards that migrate histories to remaining active accounts, and aligned the selection bar layout position and styling to match the Transactions tab selection bar (full-width, fixed at top below header)
- Rendered stylized color-coded uppercase badges (`BANK`, `CASH`, `E-WALLET`) on transaction lists next to category or date labels to track deductions without list clutter
- Added dedicated full-screen `ManageAccountsScreen` navigation view to handle all account configurations, additions, details edit modals, and bulk check deletion selectors cleanly on a single page
- Fixed sliding background modal glitches by setting edit modals to smooth fade transitions, and centered the Manage Accounts button inside the main balances overlay modal
- Added ScrollView wrapper layers inside both transaction details and category limit modals, fixing height constraints by making the form inputs scrollable while keeping action button footers static at the bottom of the card sheets
- Integrated "Pay From Account" selector chips inside the recurring bills creator modal, assigning account identifiers to recurring expenses
- Rendered colored deduction account badges on recurring expense list cards next to the category tags, and mapped transactions of paid bills to deduct dynamically from their associated accounts
- Upgraded the category limits list in the Budget Overview by replacing separate floating cards and vertical pager capsules with a ScrollView nested within a single unified card box, incorporating a custom green scroll knob indicator when listing more than 3 category limits
- Upgraded the Account Balances Modal layout to wrap account lists dynamically in a ScrollView when there are more than 4 accounts in the Balance Modal, centering them when there are fewer, and rendering a matching custom vertical green indicator scrollbar
- Implemented parent-child scroll gesture locking by binding touch lifecycle events (`onTouchStart`, `onTouchEnd`, `onTouchCancel`) on the category limits ScrollView to dynamically disable the parent Dashboard's layout ScrollView, preventing vertical scroll chaining/bubbling
- Fixed categories card shadow clipping by splitting the list container into an outer shadow container (`categoriesBoxOuter` with visible overflow) and an inner wrapper (`categoriesBoxInner` with rounded corners and hidden overflow)
- Removed top and bottom grey line dividers from the categories ScrollView to ensure a clean, professional aesthetic
- Calibrated the category list visible height bounds to `290px` to comfortably fit exactly 3 item rows cleanly on launch without clipping the third item
- Switchable base currency preference (USD / INR) in settings with dynamic rendering updates across all screens
- Optional manual exchange rate conversion rate dialog prompting on currency switch, enabling users to multiply and migrate existing transactions, budgets, income, account opening balances, goals, and recurring expenses to the new base currency, with skip/fallback triggers to prevent errors
- Integrated virtual Savings Vault account routing deposits/withdrawals dynamically to preserve total Net Worth while locking spendable balances, and protected the vault from deletion/editing in Manage Accounts.
- Enabled direct transaction logging and updates to/from the Savings Vault by routing dynamic computed account lists to FAB and edit forms.
- Enforced strict overdraft and negative balance protection rules on the Savings Vault inside creation, update, and deletion routines.
- Created automatic fund return on goal deletion: removing a goal automatically deletes linked savings history and refunds checking/cash balances.
- Added completed goal redirection action triggers ("Unlock" to return savings to Bank, and "Make Purchase" to buy items from the vault) which pre-populate the transaction forms.
- Added visual lock icon indicators (`🔒`) to the Savings Vault in list selectors, modals, and managers.
- Completed Goal Discarding (Keep History): Added a "Discard" action button to finished goals (unlocked/purchased) inside the timeline view. Tapping it prompts for confirmation, deletes the goal itself, and preserves the transaction ledger history by unlinking those transactions (setting `goalId = null`) rather than deleting them.
- TipCard Component Cleanup: Removed the legacy static `TipCard` component from the Dashboard Screen layout and deleted its source file `TipCard.js` to streamline visual presentation.
- Transaction Details Modal & Add Expense Form Account Filtering: Configured `filteredAccounts` in the forms to prevent selecting the virtual `goal_vault` account for general non-goal expense transactions, preventing ledger balance inconsistencies. If the selected account is filtered out, the input dynamically resets to the first available asset account.
- Goal Unlocked/Purchased Persistence Self-Healing: Programmed database validation logic on app load inside `budgetStorage.js` that checks for the existence of active unlock/purchase transactions to dynamically heal and keep goal `unlocked` / `purchased` state variables in sync with local storage ledger records.
- Goal Completion and Progress Bar Normalization: Updated `processedGoals` mapping to evaluate `completed` as `true` once a goal is unlocked or purchased, even after its saved amount resets to `0`. Linked this with `effectiveSaved` rendering in `BudgetOverview.js` to ensure finished goal timelines continue to show `100%` and `$targetAmount / $targetAmount` with their Discard buttons.
- Production-Ready Theme System (Light, Dark & System Default): Created matching `lightTheme` and `darkTheme` token definitions sharing identical color properties (`#0F1720` dark background, `#18232F` dark surfaces, `#10B981` mint green identity, `#263545` dark borders), `ThemeProvider` and `useTheme()` hook with local `@fintrack_theme_mode` AsyncStorage persistence & system preference listener (`useColorScheme`), an Appearance section in `SettingsScreen.js` with checkmark theme selector modal, and connected all screens & components dynamically.

## In Progress

- None in code

## Not Started

- Reports screen
- Editable profile and settings features
- Search
- Shopping list workflow

## Developer Notes

- Transaction edits and deletes now flow through [App.js](App.js), which keeps React state and AsyncStorage in sync.
- Category total spending (`expensesByCategory`) is dynamically derived from the transactions list on state updates (`rebuildExpensesByCategory`), ensuring legacy transaction history is correctly retained when categories are deleted.
- Validation checks for categories are executed synchronously in the [App.js](App.js) handlers to ensure that modal interfaces receive accurate transactional feedback.
- Monthly income now lives in the same persisted budget snapshot as transactions, and the Budget Center modals update it through the root React state owner.
- The Transactions screen opens a modal for editing and uses a confirmation alert before deletion.
- Unified currency formatting is done globally in `formatCurrency` by rounding to the nearest integer and stripping decimal places, ensuring zero discrepancy across different statistics and breakdown charts.
- Added base currency preference (USD / INR) stored in budgetState and initialized in a global formatting variable in `dashboardData.js` on app startup. All components use `formatCurrency` or `formatTransactionAmount` to output correct formatting dynamically.
- Days remaining for daily spending limits are calculated using the device calendar days remaining in the current month: `daysRemaining = totalDaysInMonth - currentDayOfMonth + 1`. This includes the current day as spendable.
- Automatic payday rollover logs salary transactions when paydays are crossed. When schedule configurations are modified, rollover tracking initializes to today's date string to prevent retro or duplicate paycheck generation. Timezone offset shifting is avoided by using local date parsing and formatting helper functions.

## Current Architecture

[App.js](App.js) holds the active screen state, restores the saved budget snapshot on launch, and renders a screen component plus the bottom navigation. Dashboard content is assembled from reusable components that read from the shared budget state in [src/data/dashboardData.js](src/data/dashboardData.js), while shared spacing, colors, radii, and shadows live in [src/theme/theme.js](src/theme/theme.js). The new Budget Center screen manages monthly income and budget limits, while the Add screen writes new expenses into React state. The Transactions screen reads the same transaction array without duplicating data, and the current state is saved back to AsyncStorage on change and when the app backgrounds.

## Known Limitations

- Profile and settings screens are still placeholders (settings screen cleaned up to host preferences in the future)
- Reports still exists in code but is not part of the bottom navigation
- Transactions can be viewed, filtered, edited (including Date), and deleted
- Persistence depends on Expo Go or a build that includes the SDK 54 AsyncStorage module

## Next Recommended Feature

Build the next budget workflow area: Phase 2 - Shopping List workflow.

## Future Features

- Shopping list workflow
- Export and import of budget data
- Monthly history

## Dependencies

- expo
- react
- react-native
- expo-status-bar
- react-native-svg
