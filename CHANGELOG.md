# Changelog

All notable changes to **Mealy** are documented in this file.

---

## [1.1.0] — 2026-12-20

### Added
- **Halal Built-In System Tag (No Pork):** Added `Halal` as a built-in system tag that automatically tags all pork-free recipes across the catalog and custom recipes. Excludes pork and pork-based ingredients (such as bacon, ham, lard, chorizo, liempo, and lechon kawali) while preserving non-pork dishes like tuna/bangus/tofu sisig and beef/chicken alternatives. Includes a one-tap **Halal** filter pill in the Recipes quick-filter rail and full support in the Meal Generator and Tag Manager.
- **One-Tap Dietary Filter Pills:** Updated the Recipes quick-filter rail to surface one-tap filter pills for `Halal` and all custom dietary tags created in the Tag Manager, combinable with cuisine, style, folder, and protein filters.
- **Sort by Ingredient Availability:** Added an **Ingredient availability** sort option in the Recipes filter drawer that ranks dishes by pantry/inventory match percentage, matched ingredient count, and missing ingredients.
- **Automatic System Tag Matching:** Recipes now automatically match existing system, dietary, and custom tags while remembering per-recipe manual tag removals.
- **Recipe View vs. Edit Mode for Folders & Tags:** Inside any recipe, assigned folders and cuisine/style tags now act as direct clickable links to their collection pages by default, with a dedicated edit (pencil) toggle to add or remove folders and tags.
- **In-App Release Notes (`/changelog`):** Added a `/changelog` documentation page linked directly from **Settings → About Mealy** (`v1.1.0`).

### Changed
- **Mobile-First Recipes Search & Filter UI:** Streamlined the Recipes header with a cleaner search row, a collapsible Filters drawer, an active filter summary bar, and a single-row scrollable quick-filter rail to reduce visual clutter on mobile screens.
- **Philippines-Available Recipe Catalog & Local Substitutes:** Removed 228 catalog recipes requiring ingredients unavailable in the Philippines without local alternatives (curating the catalog to 344 locally cookable recipes), added a Philippines ingredient availability guard to live recipe discovery, and expanded Philippine-local ingredient substitutes.
- **Tag Pill Motion (`.rtag-bar`):** Added smooth non-zooming entrance/press scaling transitions and subtle hover highlights on tag pills, respecting `prefers-reduced-motion`.

### Fixed
- **True Meal Shuffling & Reshuffling:** Fixed single-day dinner swaps, full-plan shuffles, and multi-week meal generation so reshuffling samples across the full unseen recipe pool instead of cycling repeatedly among 2–3 recipes.
- **Recipe Search / Picker Spacing:** Fixed title-to-metadata spacing in recipe search/picker result rows so dish names are cleanly separated from cuisine, protein, time, and cost metadata.

---

## [1.0.0] — Initial Release

- **Household Meal Planner:** Multi-day dinner & snack calendar with customizable serving sizes (pax), leftover prioritization, cooking status, and day skipping.
- **Smart Grocery List & Pantry Inventory:** Automatic grocery generation with Philippine peso (₱) estimates, pantry deduction, expiry tracking, ingredient alternatives, and local barcode scanning via Open Food Facts.
- **Recipe Book & Collections:** Built-in and importable recipes, custom folders, cuisine/style tags, favorites, notes, Cook Mode, and dish photo support.
- **Cloud Sync, Voice & PWA:** Shared household sync via Supabase, Siri/Alexa voice helpers, and installable offline-capable Progressive Web App support.
