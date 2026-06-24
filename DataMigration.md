# Data Migration - Dynamic Categories System

## 1. Migration Logic
To ensure backward compatibility, the local state load sequence detects state shapes:

```javascript
// Migration check in normalizeBudgetState
let categories = storedState?.categories;
if (!Array.isArray(categories)) {
  const oldBudgets = storedState?.categoryBudgets ?? {};
  categories = [
    { id: 'rent', title: 'Rent', color: '#3B82F6', budget: Number.isFinite(oldBudgets.rent) ? oldBudgets.rent : 600 },
    { id: 'bills', title: 'Bills', color: '#EF7185', budget: Number.isFinite(oldBudgets.bills) ? oldBudgets.bills : 400 },
    { id: 'groceries', title: 'Groceries', color: '#FBBF24', budget: Number.isFinite(oldBudgets.groceries) ? oldBudgets.groceries : 300 },
    { id: 'transport', title: 'Transport', color: '#10B981', budget: Number.isFinite(oldBudgets.transport) ? oldBudgets.transport : 150 },
  ];
}
```

## 2. Dynamic Totals Derivation
Instead of manually incrementing category spend limits, the refactored layout rebuilds spending categories on state transitions:

```javascript
const rebuildExpensesByCategory = (transactions) => {
  const totals = {};
  for (const t of transactions) {
    if (t.category !== 'income') {
      totals[t.category] = (totals[t.category] ?? 0) + t.amountValue;
    }
  }
  return totals;
};
```
This guarantees that even if a category color or configuration changes, transaction sums remain completely accurate.
