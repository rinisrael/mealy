# Mealy

Dinner planner for 2. Plans menus, builds grocery lists, tracks pantry, stores recipes. Prices are rough ₱ estimates.

Single static file (`index.html`). Data is stored in Supabase.

## Setup

1. Create a Supabase project.
2. Run `schema.sql` in Supabase → SQL Editor.
3. In `index.html`, set `SB` (project REST URL) and `KEY` (publishable key).
4. Host the file. GitHub Pages: Settings → Pages → Deploy from branch `main`, folder `/ (root)`.

## Data

| Table | Holds |
|---|---|
| `pantry` | Ingredients at home |
| `recipes` | Generated recipes and approval status |
| `app_state` | Plan, dates, settings |
| `photos` | Dish photos |

## Notes

- The publishable key is public by design. The default policies allow anyone with it to read and write. Add Supabase Auth and restrict policies to `authenticated` for private use.
- Photo analysis, "Generate more" and Mia only work inside Claude's artifact runtime.
