# 📈 Apex Invest

A fancy, zero-build stock tracking & analysis web app with an AI strategy advisor.
Open `index.html` in any browser — no server, no install, no dependencies.

![status](https://img.shields.io/badge/build-static-blueviolet) ![data](https://img.shields.io/badge/live%20data-optional-green)

## Features

- **Dashboard** — animated ticker tape, market indices with sparklines, an interactive
  price chart (hover crosshair, 1M/3M/6M/1Y ranges), watchlist, and top gainers/losers.
- **Screener** — sort & filter the whole universe by sector, P/E, dividend yield,
  market cap, or Apex Score.
- **Apex AI Picks** — every stock is scored 0–100 on **momentum, growth, value and
  quality**, blended into a single Apex Score with a written investment thesis.
- **Portfolio tracker** — add your holdings (ticker, shares, avg cost) and get live
  P/L, position weights, a sector allocation donut, and a **diversification score**
  (based on position concentration/HHI, sector spread and holding count).
- **🤖 AI Strategy Advisor** — the headline feature. Enter how much cash you want to
  deploy, set your risk tolerance, and choose:
  - **🎯 Double Down** — the engine ranks *your existing holdings*, boosts quality
    names trading below your cost basis (average down) and hot-momentum winners,
    penalizes oversized positions, and splits your cash by conviction.
  - **🌐 Diversify** — finds the strongest stocks you *don't* own, overweighting
    sectors where you have little or no exposure (max one pick per sector).
  - **🤖 Let AI Decide** — looks at your diversification score and the average
    quality of your holdings, then picks the strategy for you and explains why.

  Every plan shows dollar amounts, share counts, reasoning per pick, and the
  before → after impact on your diversification score.

Everything persists in your browser via `localStorage` (watchlist, holdings, API key).

## Do I need an API?

**No to start, yes for real-time prices.**

- Out of the box the app runs on a bundled **demo snapshot** (realistic, seeded price
  histories) so every feature works instantly with zero setup.
- For **live quotes**, grab a free API key from [finnhub.io](https://finnhub.io/register)
  (free tier: 60 calls/min, no credit card), click the **⚙** icon in the header, and
  paste it in. The app then refreshes real prices every 30 seconds for your focused
  stock, watchlist and portfolio. The key never leaves your browser.

## Run it

```bash
# option 1: just open it
open index.html

# option 2: serve it (nicer for some browsers)
python3 -m http.server 8000   # → http://localhost:8000
```

Works great on GitHub Pages too — it's 100% static.

## Project layout

```
index.html      app shell
css/style.css   glassmorphism dark theme
js/data.js      demo market universe + seeded price-history generator
js/charts.js    dependency-free canvas charts (line, sparkline, donut)
js/engine.js    Apex scoring, theses, diversification math, AI advisor
js/api.js       optional Finnhub live-quote layer
js/app.js       UI wiring & state
```

## Disclaimer

For research and education only — not financial advice. Demo prices are simulated.
