/* ═══════════════ APEX INVEST — demo market data ═══════════════
 * A realistic bundled snapshot so the app works with zero setup.
 * Price histories are generated with a seeded random walk so charts
 * are stable between reloads. Connect a Finnhub key (⚙) to overlay
 * real, live quotes on top of this universe.
 */

const SECTORS = {
  TECH: "Technology", SEMI: "Semiconductors", FIN: "Financials", HEALTH: "Healthcare",
  ENERGY: "Energy", CONS: "Consumer", IND: "Industrials", COMM: "Communications",
  UTIL: "Utilities", RE: "Real Estate",
};

/* price = demo snapshot price; trend = annualized drift; vol = volatility;
 * growth / value / quality / momentum = 0-100 factor scores used by the engine. */
const STOCK_UNIVERSE = [
  { sym: "AAPL", name: "Apple Inc.",            sector: SECTORS.TECH,   price: 248.32, trend: 0.10, vol: 0.22, pe: 32.1, divYield: 0.45, beta: 1.21, mktCap: 3.71e12, growth: 62, value: 38, quality: 92, momentum: 58 },
  { sym: "MSFT", name: "Microsoft Corp.",       sector: SECTORS.TECH,   price: 467.10, trend: 0.14, vol: 0.21, pe: 35.4, divYield: 0.68, beta: 0.95, mktCap: 3.47e12, growth: 74, value: 35, quality: 95, momentum: 67 },
  { sym: "NVDA", name: "NVIDIA Corp.",          sector: SECTORS.SEMI,   price: 172.45, trend: 0.30, vol: 0.45, pe: 49.8, divYield: 0.03, beta: 1.68, mktCap: 4.21e12, growth: 96, value: 18, quality: 88, momentum: 90 },
  { sym: "GOOGL", name: "Alphabet Inc.",        sector: SECTORS.COMM,   price: 196.88, trend: 0.12, vol: 0.26, pe: 23.9, divYield: 0.41, beta: 1.04, mktCap: 2.42e12, growth: 70, value: 58, quality: 90, momentum: 64 },
  { sym: "AMZN", name: "Amazon.com Inc.",       sector: SECTORS.CONS,   price: 231.55, trend: 0.16, vol: 0.30, pe: 38.2, divYield: 0.00, beta: 1.18, mktCap: 2.45e12, growth: 81, value: 30, quality: 84, momentum: 71 },
  { sym: "META", name: "Meta Platforms",        sector: SECTORS.COMM,   price: 712.20, trend: 0.18, vol: 0.33, pe: 27.6, divYield: 0.31, beta: 1.22, mktCap: 1.80e12, growth: 78, value: 49, quality: 87, momentum: 75 },
  { sym: "TSLA", name: "Tesla Inc.",            sector: SECTORS.CONS,   price: 318.40, trend: 0.08, vol: 0.55, pe: 88.3, divYield: 0.00, beta: 2.05, mktCap: 1.02e12, growth: 72, value: 10, quality: 64, momentum: 55 },
  { sym: "AVGO", name: "Broadcom Inc.",         sector: SECTORS.SEMI,   price: 264.90, trend: 0.22, vol: 0.34, pe: 36.5, divYield: 0.92, beta: 1.20, mktCap: 1.24e12, growth: 85, value: 32, quality: 89, momentum: 82 },
  { sym: "AMD",  name: "Advanced Micro Devices",sector: SECTORS.SEMI,   price: 142.18, trend: 0.10, vol: 0.48, pe: 42.7, divYield: 0.00, beta: 1.70, mktCap: 2.30e11, growth: 80, value: 26, quality: 73, momentum: 52 },
  { sym: "JPM",  name: "JPMorgan Chase",        sector: SECTORS.FIN,    price: 289.65, trend: 0.11, vol: 0.20, pe: 14.2, divYield: 1.94, beta: 1.05, mktCap: 8.10e11, growth: 48, value: 75, quality: 91, momentum: 66 },
  { sym: "V",    name: "Visa Inc.",             sector: SECTORS.FIN,    price: 354.72, trend: 0.10, vol: 0.18, pe: 30.8, divYield: 0.67, beta: 0.94, mktCap: 6.90e11, growth: 60, value: 44, quality: 94, momentum: 60 },
  { sym: "BAC",  name: "Bank of America",       sector: SECTORS.FIN,    price: 47.92,  trend: 0.08, vol: 0.24, pe: 13.0, divYield: 2.18, beta: 1.30, mktCap: 3.60e11, growth: 41, value: 78, quality: 76, momentum: 57 },
  { sym: "UNH",  name: "UnitedHealth Group",    sector: SECTORS.HEALTH, price: 312.40, trend: -0.04, vol: 0.30, pe: 12.8, divYield: 2.71, beta: 0.68, mktCap: 2.85e11, growth: 44, value: 84, quality: 80, momentum: 30 },
  { sym: "LLY",  name: "Eli Lilly & Co.",       sector: SECTORS.HEALTH, price: 824.10, trend: 0.15, vol: 0.32, pe: 41.2, divYield: 0.72, beta: 0.45, mktCap: 7.40e11, growth: 88, value: 25, quality: 90, momentum: 70 },
  { sym: "JNJ",  name: "Johnson & Johnson",     sector: SECTORS.HEALTH, price: 158.36, trend: 0.05, vol: 0.14, pe: 16.4, divYield: 3.14, beta: 0.52, mktCap: 3.80e11, growth: 32, value: 72, quality: 88, momentum: 48 },
  { sym: "XOM",  name: "Exxon Mobil",           sector: SECTORS.ENERGY, price: 118.74, trend: 0.06, vol: 0.25, pe: 13.9, divYield: 3.34, beta: 0.88, mktCap: 5.10e11, growth: 35, value: 80, quality: 78, momentum: 53 },
  { sym: "CVX",  name: "Chevron Corp.",         sector: SECTORS.ENERGY, price: 162.51, trend: 0.05, vol: 0.24, pe: 14.6, divYield: 4.02, beta: 0.92, mktCap: 2.90e11, growth: 30, value: 79, quality: 75, momentum: 50 },
  { sym: "WMT",  name: "Walmart Inc.",          sector: SECTORS.CONS,   price: 102.86, trend: 0.12, vol: 0.17, pe: 36.9, divYield: 0.88, beta: 0.50, mktCap: 8.20e11, growth: 55, value: 40, quality: 86, momentum: 68 },
  { sym: "COST", name: "Costco Wholesale",      sector: SECTORS.CONS,   price: 986.45, trend: 0.13, vol: 0.19, pe: 52.3, divYield: 0.48, beta: 0.78, mktCap: 4.40e11, growth: 58, value: 22, quality: 93, momentum: 65 },
  { sym: "CAT",  name: "Caterpillar Inc.",      sector: SECTORS.IND,    price: 398.22, trend: 0.09, vol: 0.26, pe: 18.5, divYield: 1.46, beta: 1.10, mktCap: 1.90e11, growth: 45, value: 66, quality: 82, momentum: 61 },
  { sym: "BA",   name: "Boeing Co.",            sector: SECTORS.IND,    price: 214.30, trend: 0.07, vol: 0.38, pe: 0,    divYield: 0.00, beta: 1.45, mktCap: 1.60e11, growth: 52, value: 48, quality: 50, momentum: 62 },
  { sym: "GE",   name: "GE Aerospace",          sector: SECTORS.IND,    price: 252.75, trend: 0.17, vol: 0.28, pe: 33.6, divYield: 0.57, beta: 1.15, mktCap: 2.70e11, growth: 68, value: 38, quality: 81, momentum: 79 },
  { sym: "NEE",  name: "NextEra Energy",        sector: SECTORS.UTIL,   price: 78.94,  trend: 0.06, vol: 0.20, pe: 21.4, divYield: 2.91, beta: 0.60, mktCap: 1.62e11, growth: 42, value: 62, quality: 83, momentum: 51 },
  { sym: "DUK",  name: "Duke Energy",           sector: SECTORS.UTIL,   price: 121.48, trend: 0.04, vol: 0.15, pe: 19.8, divYield: 3.45, beta: 0.45, mktCap: 9.40e10, growth: 25, value: 68, quality: 79, momentum: 47 },
  { sym: "PLD",  name: "Prologis Inc.",         sector: SECTORS.RE,     price: 112.63, trend: 0.05, vol: 0.23, pe: 26.7, divYield: 3.62, beta: 1.02, mktCap: 1.05e11, growth: 36, value: 64, quality: 77, momentum: 44 },
  { sym: "NFLX", name: "Netflix Inc.",          sector: SECTORS.COMM,   price: 1184.20, trend: 0.20, vol: 0.34, pe: 44.1, divYield: 0.00, beta: 1.28, mktCap: 5.00e11, growth: 83, value: 20, quality: 85, momentum: 81 },
  { sym: "PLTR", name: "Palantir Technologies", sector: SECTORS.TECH,   price: 138.66, trend: 0.25, vol: 0.58, pe: 230.4, divYield: 0.00, beta: 1.90, mktCap: 3.30e11, growth: 92, value: 5,  quality: 70, momentum: 88 },
  { sym: "CRM",  name: "Salesforce Inc.",       sector: SECTORS.TECH,   price: 262.34, trend: 0.06, vol: 0.29, pe: 38.9, divYield: 0.61, beta: 1.25, mktCap: 2.50e11, growth: 57, value: 46, quality: 80, momentum: 45 },
  { sym: "PG",   name: "Procter & Gamble",      sector: SECTORS.CONS,   price: 164.18, trend: 0.04, vol: 0.13, pe: 24.6, divYield: 2.55, beta: 0.42, mktCap: 3.90e11, growth: 28, value: 60, quality: 90, momentum: 46 },
  { sym: "KO",   name: "Coca-Cola Co.",         sector: SECTORS.CONS,   price: 71.42,  trend: 0.05, vol: 0.12, pe: 24.0, divYield: 2.86, beta: 0.58, mktCap: 3.10e11, growth: 26, value: 58, quality: 89, momentum: 54 },
];

const MARKET_INDICES = [
  { sym: "^GSPC", name: "S&P 500",      price: 6284.40, trend: 0.09, vol: 0.14 },
  { sym: "^IXIC", name: "NASDAQ",       price: 20642.80, trend: 0.12, vol: 0.18 },
  { sym: "^DJI",  name: "DOW JONES",    price: 44918.25, trend: 0.07, vol: 0.12 },
  { sym: "^RUT",  name: "RUSSELL 2000", price: 2289.65, trend: 0.05, vol: 0.20 },
  { sym: "BTC",   name: "BITCOIN",      price: 108450.00, trend: 0.20, vol: 0.50 },
];

const NEWS_FEED = [
  { tag: "AI & CHIPS", tone: "up",   title: "AI capex super-cycle rolls on", body: "Hyperscaler spending guidance keeps climbing, supporting semiconductor and data-center infrastructure names through year-end." },
  { tag: "FED WATCH", tone: "flat", title: "Markets price two rate cuts this year", body: "Futures imply easing in the back half of the year as inflation drifts toward target. Rate-sensitive sectors (utilities, real estate) catch a bid." },
  { tag: "EARNINGS", tone: "up",   title: "Mega-cap earnings beat at highest rate in 3 years", body: "Roughly 80% of large caps topped estimates last season, with AI-adjacent revenue the most common upside driver." },
  { tag: "ENERGY", tone: "down", title: "Crude rangebound, dividends do the work", body: "Oil majors lean on buybacks and 3-4% yields while crude chops sideways; analysts favor integrated players with low breakevens." },
  { tag: "HEALTHCARE", tone: "down", title: "Managed care under pressure, pharma resilient", body: "Cost trends squeeze insurers while GLP-1 demand keeps big pharma growth stories intact — a wide dispersion inside one sector." },
  { tag: "DIVERSIFY", tone: "flat", title: "Concentration risk hits record highs", body: "The top 10 stocks now drive an outsized share of index returns. Advisors increasingly recommend deliberate sector diversification." },
];

/* ── seeded RNG (mulberry32) so demo charts are stable across reloads ── */
function seededRandom(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/* Generate 365 daily closes ENDING at the snapshot price (geometric walk, backwards). */
function genHistory(sym, endPrice, trend, vol, days = 365) {
  const rand = seededRandom(hashCode(sym) + 7);
  const dt = 1 / 252;
  const pts = new Array(days + 1);
  pts[days] = endPrice;
  for (let i = days - 1; i >= 0; i--) {
    const u1 = Math.max(rand(), 1e-9), u2 = rand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); // gaussian
    const ret = (trend - 0.5 * vol * vol) * dt + vol * Math.sqrt(dt) * z;
    pts[i] = pts[i + 1] / Math.exp(ret);
  }
  return pts;
}

/* Build the in-memory market: each entry gets history, day change, 52w range. */
const MARKET = {};
for (const s of STOCK_UNIVERSE) {
  const history = genHistory(s.sym, s.price, s.trend, s.vol);
  const prev = history[history.length - 2];
  MARKET[s.sym] = {
    ...s,
    history,
    prevClose: prev,
    change: s.price - prev,
    changePct: ((s.price - prev) / prev) * 100,
    high52: Math.max(...history),
    low52: Math.min(...history),
    isLive: false,
  };
}
const INDICES = MARKET_INDICES.map((ix) => {
  const history = genHistory(ix.sym, ix.price, ix.trend, ix.vol, 180);
  const prev = history[history.length - 2];
  return { ...ix, history, change: ix.price - prev, changePct: ((ix.price - prev) / prev) * 100 };
});

const fmt = {
  money: (v, d = 2) => "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }),
  num: (v, d = 2) => Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }),
  pct: (v, sign = true) => (sign && v > 0 ? "+" : "") + v.toFixed(2) + "%",
  signed: (v) => (v > 0 ? "+" : "") + fmt.num(v),
  cap: (v) => {
    if (!v) return "—";
    if (v >= 1e12) return "$" + (v / 1e12).toFixed(2) + "T";
    if (v >= 1e9) return "$" + (v / 1e9).toFixed(1) + "B";
    return "$" + (v / 1e6).toFixed(0) + "M";
  },
};
