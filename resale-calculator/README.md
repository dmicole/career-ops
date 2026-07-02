# Resale Calculator

A standalone tool for figuring out where to resell an item for the best **net** payout — after
each marketplace's fees, not just the sticker price. It is unrelated to the career-ops job-search
system elsewhere in this repo; it lives in this folder on its own.

## What it does — and doesn't do

- **Does:** given a price you expect to sell an item for, computes your actual take-home on each
  platform (eBay, Poshmark, Mercari, StockX, Depop, Facebook Marketplace, GOAT, OfferUp, Grailed,
  Vinted, local cash) using real, sourced fee structures, and ranks them best-to-worst.
- **Doesn't:** know what your item is actually worth. It has no live pricing data. Before you use
  it, go check sold/completed listings on the platforms you're considering (eBay's "Sold" filter,
  StockX/GOAT price history, a Poshmark/Depop search) to get a realistic number, then plug that
  price in here to see who lets you keep the most of it.

Fee data was gathered via live web search (see `fees.json` → `sources` per platform) and is
current as of the `verifiedAt` date in that file. Platforms change fees often — re-check the
source links before a real listing decision.

## Use it in a browser

```
cd resale-calculator
python3 -m http.server 8000
```

Then open `http://localhost:8000`. (A plain `file://` double-click won't work in most browsers
because they block `fetch()` of local JSON files — the tiny local server sidesteps that.)

Pick a category (this narrows the platform list to ones that make sense for that kind of item),
enter your expected sale price, and optionally your own shipping cost or whether it's a local/cash
sale. The table updates live and highlights the platform with the best net payout.

## Use it from the terminal

```
node calculate.mjs 85 sneakers_streetwear
```

```
node calculate.mjs 45 clothing_fashion --ship-cost=6 --self-ship
node calculate.mjs 60 general --local
```

Categories: `general`, `clothing_fashion`, `sneakers_streetwear`, `electronics`,
`designer_luxury`, `everything`.

## Files

| File | Purpose |
|------|---------|
| `fees.json` | Sourced fee data per platform + category presets. Edit here if a platform changes its fees. |
| `calc.mjs` | Pure fee-math functions, shared by both the browser page and the CLI. |
| `index.html` | Browser calculator (ES module, imports `calc.mjs` directly). |
| `calculate.mjs` | Terminal calculator (Node), reads `fees.json` and reuses `calc.mjs`. |

## Updating fee data

Marketplaces change commission rates without much notice. If a number looks stale, search for
`"<platform> seller fees" <current year>`, update the relevant entry in `fees.json` (keep the
`sources` array pointing at the platform's own help page when possible), and bump `verifiedAt`.
