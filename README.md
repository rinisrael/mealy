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

## Data Sources & Attribution

- **TheMealDB** (`themealdb.com`): Open recipe discovery and ingredient imagery.
- **UniTools Recipes** (`github.com/farcrak/unitools-recipes` · UniTools — `theunitools.com`): World recipe dataset licensed under **CC BY-SA 4.0**.
- **JSON Cookbook** (`github.com/micahcochran/json-cookbook`): Schema.org JSON recipe collection under per-recipe **Creative Commons** and **Public Domain** licenses (preserved in each recipe's source credit).
- **Open Food Facts** (`world.openfoodfacts.org`): Open barcode product database (ODbL).

## Notes

- The publishable key is public by design. The default policies allow anyone with it to read and write. Add Auth and restrict policies to `authenticated` for private use.
