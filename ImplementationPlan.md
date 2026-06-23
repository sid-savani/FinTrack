# Implementation Plan - Dynamic Categories & Validation Refactoring

## 1. Overview
The goal is to replace the hardcoded categories in FinTrack with a dynamic user-managed system, enforce uniqueness and length validation on category configurations, and allow custom color selection through an advanced color picker.

## 2. Architectural & Logic Changes
- **Derived Category Totals:** Rebuild `expensesByCategory` dynamically on transaction state changes to avoid state desync bugs.
- **Validation Constraints:** Trim leading/trailing whitespace, block empty inputs, limit category names to 20 characters, and verify uniqueness using a case-insensitive check.
- **More Colors Selection:** Add a `+` More Colors circular option in the quick palette. Tapping it triggers a secondary Advanced Color Picker modal rendering 30 distinct fintech hex colors.

## 3. Migration and Upgrades
- Detect old `categoryBudgets` objects on app startup and convert them to the dynamic `categories` array.
- Support hex values from both default and extended color palettes seamlessly.
