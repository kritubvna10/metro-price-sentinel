# Metro Vancouver Price Sentinel Network

Metro Vancouver's first culturally-specific grocery affordability tracker. Monitors prices across **22 stores** in Metro Vancouver and calculates two metrics no other public tool tracks:

- **Store Premium Score**: how much more each store's basket costs than the cheapest store, comparing only items priced at every store.
- **Poverty Penalty**: the extra dollars low-income families pay per bi-weekly basket simply because they cannot afford to buy in bulk.

> **Data: May–November 2026.** Price observations across 22 stores and 7 culturally specific baskets.

This is a [Vite](https://vite.dev) + [React](https://react.dev) + TypeScript single-page app. It is **not** a set of static HTML pages: the dashboard is compiled at build time and reads the price CSV in the browser at runtime.

---

## What's in this repo

```
metro-price-sentinel/
├── index.html                          # Vite entry HTML (mounts the React app)
├── src/
│   ├── main.tsx                        # App bootstrap
│   ├── App.tsx                         # Routes: "/" (home), "/dashboard" and "/methodology"
│   ├── pages/Dashboard.tsx             # Interactive dashboard
│   ├── pages/Methodology.tsx           # Methodology and sources page
│   ├── components/                     # Home sections + dashboard widgets
│   ├── hooks/usePriceData.ts           # Loads + aggregates the CSV, derives city/chain
│   ├── hooks/useForecastData.ts        # Loads the forecast JSON
│   └── theme/tokens.ts                 # Colours and fonts
├── public/
│   ├── data/sentinel_prices_master.csv # Price data: update this file to refresh the dashboard
│   ├── data/price_forecast.json        # Forecast data (the forecast is currently shown as "Coming soon")
│   └── sitemap.xml                     # Sitemap for search engines
├── vite.config.ts                      # base is set to "/metro-price-sentinel/"
└── README.md
```

The dashboard fetches `public/data/sentinel_prices_master.csv` at runtime (via `fetch()` + PapaParse) and aggregates it per store. No price data is hardcoded in the dashboard. **You only need to replace the CSV and push**: the GitHub Actions workflow rebuilds and redeploys automatically (see [Deploy](#deploy-to-github-pages)). The Vite rebuild still happens, but it runs in CI so you never do it by hand.

---

## How the comparison works

- For each store, only its **most recent collection** is used, and only **small** pack sizes.
- An item counts as priced when it is available with a price above $0. Packs much smaller or larger than the target size (`pack_status` = `OUT`) are left out.
- Only items priced at **every** store are compared, so no store looks cheaper just because it is missing items.
- Gap % = (store total ÷ cheapest total − 1) × 100. The cheapest store is the 0% reference.
- "All" adds the 7 community baskets together.
- Yearly figure = per trip gap × 26 trips (one every two weeks). It is not shown when a basket has fewer than 4 shared items.
- The Korean basket currently shows a provisional note, because it has only 4 shared items and one Superstore price is still being rechecked.
- The price forecast is being rebuilt, so the dashboard shows it as "Coming soon".

---

## Local development

```bash
# Install dependencies (first time only)
npm install

# Start the dev server with hot reload
npm run dev
# then open the URL Vite prints (default http://localhost:5173)
```

Other scripts:

```bash
npm run build     # Type-check (tsc -b) + production build into dist/
npm run preview   # Serve the production build locally to sanity-check it
npm run lint      # ESLint
```

---

## Deploy to GitHub Pages

The site lives under a sub-path, so `vite.config.ts` sets:

```ts
base: '/metro-price-sentinel/',
```

If you rename the repo, update that `base` to match (`/<repo-name>/`).

### Automatic deploy (recommended)

`.github/workflows/deploy.yml` rebuilds and redeploys the site on **every push to `main`**. Edit, commit, push, and the live site updates in a couple of minutes.

One-time setup:

1. Push this project to the `main` branch on GitHub.
2. **GitHub repo → Settings → Pages → Source: GitHub Actions.**

That's it. The workflow installs deps, runs `npm run build`, copies `index.html` → `404.html` (so `/dashboard` survives a refresh), and deploys.

Your site will be live at `https://YOUR_USERNAME.github.io/metro-price-sentinel/`.

Browsers may keep the old CSV for up to 10 minutes after a deploy, so a refresh can be needed to see new numbers.

### Manual deploy (fallback)

If you'd rather publish by hand to the `gh-pages` branch instead of using Actions:

```bash
npm run build
cp dist/index.html dist/404.html          # SPA routing fix
npx gh-pages -d dist
# or target a specific remote:
# npx gh-pages -d dist -r https://github.com/YOUR_USERNAME/metro-price-sentinel.git
```

Then set **Settings → Pages → Source: Deploy from a branch → `gh-pages` / `(root)`**.

> Pick **one** Pages source, "GitHub Actions" *or* "Deploy from a branch", not both.

---

## Data update workflow

### CSV column reference

| Column | Description |
| --- | --- |
| `store_name` | Full store name (must match exactly for city/chain mapping) |
| `store_postal` | Store postal code |
| `product_name` | Product name (used for category detection) |
| `persona` | Community basket: South Asian, Chinese, Filipino, Korean, European, Indigenous, Others |
| `size_type` | `small` or `bulk` |
| `description` | Product description as listed on the store website |
| `price_cad` | Price in Canadian dollars (leave blank if unavailable) |
| `unit` | `each` or `per_kg` |
| `available` | `TRUE` or `FALSE` |
| `price_approximate` | `TRUE` if the price is estimated |
| `collection_date` | Date collected (`YYYY-MM-DD`) |
| `needs_manual_review` | `TRUE` if the data needs verification |
| `is_on_sale` | `TRUE` or `FALSE`: whether the item was on sale when collected |
| `regular_price_cad` | Pre-sale price in CAD, populated only when the collected `description` contained a recoverable "was $X.XX" figure; left blank otherwise. A blank value does **not** mean "not on sale": use `is_on_sale` for that |
| `pack_ratio` | Collected pack size divided by the target pack size for that product (blank when it cannot be read) |
| `pack_status` | `IN` (ratio 0.75 to 1.5), `OUT` (outside that window, left out of the comparison), `UNKNOWN`, `NA`, `NA_BULK` or `NA_UNAVAILABLE` |

### Update steps

1. Collect new prices from store websites (pcexpress.ca, nofrills.ca, freshco.com, saveonfoods.com, walmart.ca).
2. Check each new batch with the validator and merge it into the master CSV (outside this repo). The validator adds `is_on_sale`, `regular_price_cad`, `pack_ratio` and `pack_status`.
3. Copy the merged master over `public/data/sentinel_prices_master.csv`. **Keep the header row unchanged.**
4. For out-of-stock items, `available` is `FALSE` and `price_cad` is blank.
5. Commit and push:

   ```bash
   git add public/data/sentinel_prices_master.csv
   git commit -m "Price update YYYY-MM-DD"
   git push
   ```

That's all. With automatic deploy enabled (see [Deploy](#deploy-to-github-pages)), the push triggers GitHub Actions, which rebuilds and republishes the dashboard within a couple of minutes, with no manual rebuild step.

**Collection rotation:** Prices are gathered on a weekly rolling rotation of five batches (A through E), each covering a subset of the 22 stores. The rotation is on its third full loop through every store. On-sale items are recorded at their sale price, with the exact original ("was") price captured in `regular_price_cad` whenever the listing exposes it.

### Adding a new store

1. Add the store's rows to the CSV using its exact `store_name`.
2. City and chain are derived from the store name in `src/hooks/usePriceData.ts`:
   - City: add a line to the city map (`CITY_BY_STORE`) with the exact store name and its city, e.g. `'Store Name': 'City',`.
   - Chain: if the name doesn't already contain a recognized chain substring, add a `name.includes('<Chain>')` branch to `deriveChain()`.

   A store missing from the city map shows as city `"Other"` (with a console warning); an unmatched chain shows as `"Other"`.

---

## Project background

- **7 culturally specific baskets**: South Asian, Chinese, Filipino, Korean, European, Indigenous, Others.
- **22 stores** across Vancouver, Burnaby, Surrey, Richmond, Coquitlam, Langley, Delta, North Vancouver, New Westminster, and Maple Ridge.
- **3 chain tiers**: discount (No Frills, FreshCo/CHALO!), mid-tier (Superstore, Save-On-Foods), mass (Walmart).
- **Price observations** collected May–November 2026. Each store is revisited about every two weeks. The live site shows the current counts.
- **2 package sizes** (small + bulk) per product, recorded for the planned poverty-penalty analysis.

> **Bulk-vs-small "poverty penalty" analysis is future work**, pending structured package-size data across all stores.

The `/dashboard` route provides the interactive store comparison, and `/methodology` explains how the numbers are made. The home page sections explain the community baskets and the research decisions behind each one.

---

## Contact

**Kritubvna Sharma**, kritubvnabhattarai10@gmail.com

_Data collected from store websites. Some prices approximate. Data: May–November 2026. Each store is revisited about every two weeks._
