# Mealy (v1.1.0)

Dinner planner for 2. Plans menus, builds grocery lists, tracks pantry, stores recipes. Prices are rough ₱ estimates.

Single-page web app (`index.html`) with Express backend (`server.js`). Data is stored in Supabase.

> **Version 1.1.0** — See [CHANGELOG.md](./CHANGELOG.md) (or `/changelog` in the running app) for full release notes and changes from Version 1.0 to 1.1.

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
