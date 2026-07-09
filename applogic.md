# FinTrack - How Your Budget Calculations Work

This document explains the math and logic behind FinTrack in simple, everyday language. You don't need any coding or math background to understand how the app calculates your spending limits and keeps track of your goals.

---

## 1. Income & Cash Flow (Where Your Money Goes)

### Base Income vs. Extra Income
FinTrack breaks your money down into two streams:
* **Regular Income (Base Monthly Income):** This is your main starting paycheck (e.g., your monthly salary).
* **Extra Income:** Any other money you make during the month, such as freelance work, bonuses, cash gifts, or side gigs, which you log manually.

**Total Income = Your Regular Monthly Income + All Extra Income Logged**

### Your Remaining Balance
* **Total Expenses:** The sum of all money you have logged as spent. (This includes money you transfer into your savings goals, since that money is "spent" out of your main checking balance).
* **Remaining Balance:** The actual cash left in your account right now. 
  
  **Remaining Balance = Total Income - Total Expenses**

---

## 2. Category Budgets (Setting Spending Limits)

When you set up budgets for categories (like Groceries, Transport, or Bills), the app checks your spending against your limits:

### Visual Color Alerts (Red, Yellow, Green)
To help you see how you are doing at a glance, the app color-codes your categories:
* 🔴 **Overspent or Reached (100% or more):** You have hit or exceeded your limit. The app will show a red alert and tell you exactly how much you are over budget (e.g., *"Over by $50"*).
* 🟡 **Warning (80% to 99%):** You are getting very close to your limit. The progress bar turns yellow/amber to warn you to slow down.
* 🟢 **Normal (Under 80%):** You are in the safe zone. The progress bar shows your custom category color and tells you how much money is left (e.g., *"$60 left"*).

### Why the App Uses "Committed Expenses" instead of just "Spent Cash"
If you set a budget, you expect to spend that money. To keep your daily spending suggestions safe, the app calculates your **Committed Expenses** (your absolute worst-case scenario).
* If you set a budget of **$300** for Groceries but have only spent **$100** so far, the app still assumes you are going to spend the remaining **$200** later in the month. Therefore, it subtracts the full **$300** from your safe daily spending calculations.
* If you overspend a category (for example, you budgeted **$300** but spent **$350**), the app uses the actual spent amount (**$350**) instead.
* **Uncategorized Expenses:** Any miscellaneous purchases that don't fit into your defined budget categories are also added to your committed expenses.

---

## 3. Savings Goals (Planning for the Future)

You can create goals to buy items (Spend Goals like a *"New Laptop"*) or build wealth (Savings Goals like an *"Emergency Fund"*).

### Saving Money & Withdrawing Money
* **Saving (Depositing):** When you add money to a goal, the app logs a transaction under the category `savings`. This counts as a completed expense from your main balance and locks it into your goal.
* **Withdrawing:** If you need to take money out of a goal back into your main account, the app logs a transaction that adds the cash back to your available funds and lowers your goal progress.
* **Days Remaining ($D$):** Calculated as the ceiling of days from today to the target completion date. If the date is in the past, it defaults to `1` day:
  $$D = \max\left(1, \left\lceil \frac{\text{Target Date} - \text{Today}}{86,400,000\text{ ms}} \right\rceil\right)$$
* **Recommended Daily Saving ($R_{\text{daily}}$):** The remaining target budget divided by the remaining days:
  $$R_{\text{daily}} = \frac{\max(0, \text{Target Amount} - \text{Saved Amount})}{D}$$

### Paycheck-by-Paycheck Savings targets (Pay Cycle Savings)
Instead of forcing you to save the entire goal at once, the app breaks it down into your paycheck periods (your cycle):
1. The app finds the start of your current paycheck period (Cycle Start Date) based on your payday schedule.
2. It looks at how much money you have successfully saved towards your goal *since that payday* (Saved This Cycle = Savings - Withdrawals).
3. It determines the target amount you *should* save during this cycle to stay on track.
   * **Cycle Days ($C_{\text{days}}$):** Based on pay frequency (Monthly = `30`, Bi-Weekly = `14`, Weekly = `7`, Daily = `1`).
   * **Days Remaining at Cycle Start ($D_{\text{start}}$):**
     $$D_{\text{start}} = \max\left(1, \left\lceil \frac{\text{Target Date} - \text{Cycle Start}}{86,400,000\text{ ms}} \right\rceil\right)$$
   * **Goal Remaining at Cycle Start ($R_{\text{start}}$):**
     $$R_{\text{start}} = \max(0, \text{Target Amount} - (\text{Saved Amount} - \text{Saved This Cycle}))$$
   * **Recommended Daily Saving at Start ($R_{\text{daily, start}}$):**
     $$R_{\text{daily, start}} = \frac{R_{\text{start}}}{D_{\text{start}}}$$
   * **Recommended Cycle Saving ($R_{\text{cycle}}$):**
     $$R_{\text{cycle}} = \min(R_{\text{start}}, R_{\text{daily, start}} \times C_{\text{days}})$$
   * **Cycle Savings Remaining:**
     $$\text{Cycle Savings Remaining} = \max(0, R_{\text{cycle}} - \text{Saved This Cycle})$$
4. Once you save that portion, the app flags your goal for this cycle as *"Cycle Reached!"*


---

## 4. Daily Spending Guidance (How Much Can I Spend Today?)

The app features a smart card on the dashboard that tells you exactly how much cash is safe to spend today.

### Step 1: Calculate Your "Safe Spend Cushion"
The app calculates your **Safe Spend Cushion** by taking your total income and subtracting:
* Your worst-case category budgets (Committed Expenses).
* The cycle savings targets you still need to meet for your goals before next payday.

### Step 2: Determine the Daily Limit
The app checks how many days are left until your next payday:
* **If you have money left in your cushion:** The app divides your Safe Spend Cushion by the number of days until payday.
  * This is your **Safe Daily Spend** (e.g., *"$25/day"*).
  * If your cushion is healthy, it highlights green. If your cushion is thin (less than 30% of your total income), it highlights yellow to advise caution.
* **If your cushion is negative (you are over budget):** The app divides the deficit by the days until payday.
  * This is your **Daily Recovery** target (e.g., *"Save $10/day"*). It shows you how much you need to cut back daily to balance your budget by next payday. It highlights red as an alert.
  * If payday is today, it tells you to *"Review Budget"*.

---

## 5. Payday Rollovers (Getting Paid Automatically)

You don't need to manually log your regular paycheck transaction every time you get paid. The app handles it:

* **Automatic Logging:** Whenever you open the app, it checks the calendar. If a payday date has passed since you last opened the app, it automatically writes a paycheck transaction into your history.
* **No Double Paychecks:** The app remembers the dates it processed. If you close and reopen the app on the same day, it knows not to create duplicate paychecks.
* **Time Travel & Clock Safety:** If you change your device clock (for travel or timezone testing), the app has safety checks to prevent paycheck logging glitches:
  * **Clock Rollback Self-Healing**: If the device clock rolls back in time (past the last processed payday date), the app automatically scans transaction history up to the new clock time and restores each recurring bill's paid status (`lastPaidCycleStart` and `lastTransactionId`) to the latest valid non-future transaction in your history, preventing false pending/overdue warnings.
  * **Future-Paid Check**: A bill is checked if paid in the current month using a `>=` comparison. If you travel forward, pay for a future month, and travel back, the bill is recognized as paid for the current month.

---

## 6. Timezone & Date Safeguards
Dates can be tricky on phones because timezones can shift a date forward or backward by a day. 
* To prevent your budgets from rolling over early or late, FinTrack ignores global internet times. 
* Instead, it reads the calendar year, month, and day directly from your phone's clock. Midnight on your phone is always midnight for your budget, no matter where you travel.

---

## 7. Multiple Accounts Tracking (Where Your Money Resides)

FinTrack allows you to track your money across custom active financial assets (defaulting to **Bank**, **Cash**, and **E-Wallet**).

* **Account Customization**: You can add new custom accounts, configure their opening starting balances, select custom colors, and edit details inside the dedicated Accounts screen.
* **Transaction Assignment**: Every transaction you log (both income, expense, and recurring bill) is assigned to one of these accounts. 
  * Expenses subtract from the selected account's balance.
  * Incomes add to the selected account's balance.
* **Dynamic Rebuilding**: The individual balances are derived dynamically from transaction history. This ensures that editing or deleting a transaction automatically keeps all account balances in sync:
  $$\text{Account Balance} = \text{Starting Balance} + \sum (\text{Incomes to Account}) - \sum (\text{Expenses from Account})$$
* **Payday Auto-Depositing**: Regular payday rollover checks and initial income setups deposit funds into the default **Bank** account.
* **Allocation Modal & Segmented Bar**: Pressing the main "Money Remaining" card on the Dashboard opens an overlay dialog showing your distribution. It calculates the percentage of positive balances and renders a proportional colored progress bar reflecting your financial allocation. If there are more than 4 accounts, it enables a constrained scroll view with a custom green scroll bar.

---

## 8. Base Currency & Exchange Rate Conversions

FinTrack allows you to switch your base currency settings (from **USD** to **INR** or vice-versa) inside preferences.

* **Formatting Utility**: A global formatter utility (`formatCurrency`) automatically detects the current preference and formats values using locale standards (e.g. `en-US` with `$` or `en-IN` with `₹` for lakh/crore grouping).
* **Optional Balances Update**: Switching base currency prompts the user to enter an optional conversion rate (multiplier). If added, the app multiplies all dynamic values:
  $$\text{Value}_{\text{new}} = \text{Value}_{\text{old}} \times \text{Rate}$$
  This scales transaction values, category budgets, monthly income, recurring expenses, account starting balances, and savings targets cleanly.
* **Skip Option**: Leaving the input blank changes only the currency symbol, leaving all numerical values exactly as they were.

---

## 9. FinScore - Financial Health Score (Your Financial Health Summary)

FinScore is a dynamic score ranging from `0` to `100` that evaluates your financial discipline, budget consistency, and goal schedules strictly during the **current pay cycle**. It resets to `100` at the start of each new pay cycle.

### Proportional Redistribution (No Setup Penalties)
To keep the app fair, you are **never penalized** for features you do not use. If you have no savings goals or recurring bills, the app ignores those categories and redistributes their weights proportionally among the remaining active categories:
$$\text{FinScore} = \text{Round}\left( \frac{\text{Sum of Earned Points on Active Categories}}{\text{Sum of Maximum Points of Active Categories}} \times 100 \right)$$

### The Six Scoring Categories

1. **Budget Discipline (Max 25 pts):**
   * Checks whether your category limits are respected.
   * Uses **severity-based overspending deductions**. If you exceed a budget category by a small amount (like `$5`), you lose very few points. If you spend double the budget limit, that category's discipline contribution drops to `0`.
2. **Savings Goals (Max 20 pts):**
   * Uses an **On-Track Schedule Model** rather than penalizing you for having incomplete long-term goals.
   * Calculates your expected savings today: $\text{Expected Progress} = \text{Days Elapsed} / \text{Goal Duration}$.
   * If your actual savings meet or exceed expected progress, or are within a **5% Grace Zone tolerance**, you get full points.
   * If the goal deadline passes and it is incomplete, points are deducted gradually based on overdue severity (up to 50% deduction over 30 days overdue).
3. **Overall Budget Usage (Max 20 pts):**
   * Evaluates your total spending against total category budgets:
     * Spent $\le$ 50% of budget: **Full 20 points**.
     * Spent between 50% and 100%: Points decrease linearly from **20 down to 10**.
     * Overspent: Points decrease from **10 down to 0**, reaching 0 if total spending exceeds your budget by 50% or more.
4. **Safe Spending (Max 15 pts):**
   * Measures your discretionary spending cushion.
   * If discretionary safe spend is positive: **Full 15 points**.
   * If it becomes negative (overdraft): Points are deducted linearly relative to your cycle income.
5. **Recurring Bills (Max 10 pts):**
   * Only bills that are strictly **overdue** in the current cycle deduct points. Upcoming bills or bills paid on time do not penalize you.
6. **Consistency Bonus (Max 10 pts):**
   * Daily habits tracker:
     * **+4 points** if no category is overspent.
     * **+3 points** if safe spending remains positive.
     * **+3 points** if today's spending is under your daily safe spend limit (or if you spent nothing today).

---

## 10. The Virtual Savings Vault & Ledger Reversals

To prevent your Net Worth ("Money Remaining") from underreporting when you save money for future goals, FinTrack utilizes a virtual account called the **Savings Vault 🔒**.

* **Dynamic Transfers**: Allocating money to goals is recorded as a transfer.
  * *Deposits* subtract from Bank/Cash and add to the Savings Vault.
  * *Withdrawals* add to Bank/Cash and subtract from the Savings Vault.
* **Overdraft & Negative Balance Validation**: Because the vault represents locked physical savings, you cannot spend more than the vault actually holds. The app checks balances on all transactions and blocks additions, edits, or deletions that would cause the Savings Vault to drop below zero.
* **Goal Deletion Fund Return**: If you delete an ongoing or completed goal, the app scans transaction history and deletes all associated savings transfers. This cancels the ledger entries and returns the money back to the source accounts (e.g. Bank).
* **Completed Goal Actions**:
  * **Unlock 🔓 (Savings Goals):** Redirects to the transaction creator prefilled as `Income` from the Savings Vault back to `Bank`. Once saved, the goal is marked as *Unlocked*.
  * **Make Purchase 🛍️ (Spend Goals):** Redirects to the transaction creator prefilled as an `Expense` paid from the `Savings Vault` (which preserves checking balances). Once saved, the goal is marked as *Purchased*.
* **Completed Goal Discarding**: Once a goal is finished (unlocked or purchased), deleting it performs a "Discard" instead of a deletion-refund. Discarding removes the goal definition but preserves the transaction history by unlinking those transactions (setting `goalId = null`) rather than deleting them.
