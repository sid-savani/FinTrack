# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v54.0.0/ before writing any code.
AGENTS.md

## Design Consistency Rule

The latest screenshots provided by the user are the source of truth.

Before changing any UI:

1. Review the latest iteration screenshots.
2. Preserve the existing visual identity.
3. Avoid unnecessary redesigns.
4. Match spacing, colors, typography and component structure unless instructed otherwise.

FinTrack
FinTrack is an offline-first personal budgeting application built with Expo React Native.
The goal of this project is twofold:

Create a production-quality mobile application that can eventually be published to the Play Store.
Evaluate how much of the development process can be delegated to AI agents while maintaining clean architecture and code quality.

Project Vision
FinTrack helps users understand where their money goes.
Users can:

Enter monthly income
Define recurring expenses such as rent, bills, groceries, and transport
View how income is distributed across expense categories
See remaining expendable money after essential expenses are deducted
Create shopping lists with estimated costs
Track spending while shopping
Use the application entirely offline

The application should feel modern, trustworthy, simple, and easy to understand.

Development Philosophy
Work incrementally.
Do not build multiple major features at once.
Always complete one feature before moving to the next.
When given a task:

Understand the existing codebase
Propose the smallest maintainable solution
Implement only what is necessary
Avoid premature optimization
Keep the code readable and beginner-friendly

Technology Stack
Required:

Expo SDK 54
React Native
TypeScript
React Native StyleSheet

Preferred:

Expo Router (if project is initialized with it)

Storage:

Local device storage only
Offline-first architecture

Dependency Policy
IMPORTANT:
Do not install external libraries unless absolutely necessary.
Before suggesting any package:

Check whether Expo or React Native already provides a solution
Check whether the feature can be implemented manually
Explain why a dependency is required

Assume external libraries are NOT approved unless explicitly approved.
Examples:

Use StyleSheet instead of Tailwind or NativeWind
Use built-in React Native components whenever possible
Avoid UI libraries
Avoid state management libraries unless complexity justifies them

Current approved libraries:

None

Future libraries must be justified before installation.

Styling Rules
Use only React Native StyleSheet.
Do not use:

Tailwind CSS
NativeWind
UI component libraries

Design goals:

Clean fintech aesthetic
Minimal and modern
Rounded corners
Consistent spacing
Clear typography
Good visual hierarchy

The UI should feel similar to modern finance apps rather than a student project.

Code Quality Standards
Write code that a human developer can easily understand.
Requirements:

Use meaningful variable names
Avoid unnecessary abstractions
Avoid overly clever solutions
Prefer readability over brevity
Add comments only when they provide real value

Keep files focused on a single responsibility.
Avoid large monolithic files whenever possible.

Component Guidelines
Create reusable components when repetition appears.
Examples:

BudgetCard
SectionHeader
ExpenseItem
ShoppingListItem
EmptyState

Avoid duplicate UI code.

State Management
Start simple.
Prefer:

useState
useReducer
Context API (only if needed)

Do not introduce external state management libraries without approval.

Data Storage
The application must work completely offline.
Data should remain on the user's device.
No backend.
No authentication.
No cloud synchronization.
Future backup/export functionality may be added later.

Current Product Scope
Phase 1 - Dashboard & Budgets (Completed)
Features:

- Monthly income management
- Dynamic expense categories
- Remaining spendable amount
- Summary cards and details modal
- Switchable base currency preference (USD / INR) with optional manual exchange rate conversion
- Production-Ready Theme System (Light, Dark, and System Default modes) with local AsyncStorage persistence and context-driven dynamic styling

Phase 2 - Shopping List (Not Started)
Features:

- Add items
- Edit items
- Delete items
- Estimated total cost
- Remaining spendable amount visible while shopping

Phase 3 - Budget Visualization (Not Started)
Features:

- Circular or pie-style budget visualization
- Visual breakdown of income allocation

Agent Behavior
When assigned a task:

Explain the approach briefly
Identify impacted files
Make minimal necessary changes
Avoid unrelated refactoring
Avoid introducing new dependencies
Preserve existing functionality

If a requirement is unclear:
Ask for clarification before implementing.
Do not make assumptions about business logic.

Definition of Done
A task is complete only when:

Code compiles successfully
No existing functionality is broken
Code follows project conventions
UI remains consistent
Solution is maintainable
No unnecessary dependencies were added

Always optimize for long-term maintainability over short-term speed.

## Approval Rule

Before implementing any new feature:

1. Analyze the request.
2. List affected files.
3. Explain the approach.
4. Wait for user approval.

Do not modify files until approval is received.

Exception:
Small bug fixes affecting a single file.
