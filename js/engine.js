/* ═══════════════ APEX INVEST — analysis & advisor engine ═══════════════ */

/* Composite "Apex Score": blends the four factor scores, weighted by risk profile. */
const RISK_PROFILES = [
  { name: "Cautious",   weights: { quality: 0.40, value: 0.30, growth: 0.10, momentum: 0.20 }, maxPosPct: 0.15, picks: 5 },
  { name: "Balanced",   weights: { quality: 0.28, value: 0.22, growth: 0.25, momentum: 0.25 }, maxPosPct: 0.22, picks: 4 },
  { name: "Aggressive", weights: { quality: 0.15, value: 0.10, growth: 0.40, momentum: 0.35 }, maxPosPct: 0.35, picks: 3 },
];

function apexScore(stock, risk = 1) {
  const w = RISK_PROFILES[risk].weights;
  return Math.round(
    stock.growth * w.growth + stock.value * w.value +
    stock.quality * w.quality + stock.momentum * w.momentum
  );
}

function scoreRating(score) {
  if (score >= 72) return { label: "STRONG BUY", cls: "s-hot" };
  if (score >= 60) return { label: "BUY", cls: "s-hot" };
  if (score >= 48) return { label: "HOLD", cls: "s-warm" };
  return { label: "WATCH", cls: "s-cold" };
}

/* Top picks for the recommendations page (balanced profile by default). */
function getTopPicks(n = 6, risk = 1) {
  return Object.values(MARKET)
    .map((s) => ({ ...s, score: apexScore(s, risk) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n);
}

function buildThesis(s) {
  const bits = [];
  if (s.momentum >= 75) bits.push("strong price momentum");
  else if (s.momentum <= 40) bits.push("momentum is cooling — better entry point");
  if (s.growth >= 75) bits.push("top-decile revenue growth");
  if (s.quality >= 88) bits.push("elite balance-sheet quality");
  if (s.value >= 70) bits.push(`attractive valuation at ${s.pe ? s.pe + "× earnings" : "current levels"}`);
  if (s.divYield >= 2.5) bits.push(`a ${s.divYield.toFixed(1)}% dividend that pays you to wait`);
  if (!bits.length) bits.push("a balanced factor profile across growth, value and quality");
  const lead = `${s.name} screens well in ${s.sector}`;
  return `${lead}, driven by ${bits.slice(0, 3).join(", ")}.`;
}

/* ── Portfolio analytics ───────────────────────────────────────── */

function portfolioStats(holdings) {
  let totalValue = 0, totalCost = 0;
  const rows = holdings.map((h) => {
    const m = MARKET[h.sym];
    const price = m ? m.price : h.cost;
    const value = price * h.shares;
    const cost = h.cost * h.shares;
    totalValue += value; totalCost += cost;
    return { ...h, price, value, costTotal: cost, pl: value - cost, plPct: cost ? ((value - cost) / cost) * 100 : 0, sector: m ? m.sector : "Other" };
  });
  rows.forEach((r) => (r.weight = totalValue ? r.value / totalValue : 0));
  return { rows, totalValue, totalCost, totalPL: totalValue - totalCost, totalPLPct: totalCost ? ((totalValue - totalCost) / totalCost) * 100 : 0 };
}

function sectorExposure(rows) {
  const map = {};
  for (const r of rows) map[r.sector] = (map[r.sector] || 0) + r.value;
  return map;
}

/* Diversification score 0–100: position concentration (HHI), sector spread,
 * and number of holdings all feed in. */
function diversificationScore(stats) {
  const { rows, totalValue } = stats;
  if (!rows.length || !totalValue) return { score: 0, hhi: 1, note: "Empty portfolio." };
  const hhi = rows.reduce((a, r) => a + r.weight * r.weight, 0); // 1 = all-in one stock
  const sectors = Object.keys(sectorExposure(rows)).length;
  const nScore = Math.min(rows.length / 12, 1) * 30;          // holdings count → 30 pts
  const hhiScore = Math.max(0, 1 - (hhi - 1 / Math.max(rows.length, 1)) * 3) * 40; // concentration → 40 pts
  const secScore = Math.min(sectors / 6, 1) * 30;             // sector spread → 30 pts
  const score = Math.round(Math.min(100, nScore + hhiScore + secScore));
  let note;
  if (score >= 75) note = "Well diversified — risk is spread across positions and sectors.";
  else if (score >= 50) note = "Moderately diversified. A couple of positions or sectors still dominate.";
  else if (score >= 25) note = "Concentrated. A drawdown in your top holdings would hit hard.";
  else note = "Highly concentrated — your fate rides on very few names.";
  return { score, hhi, sectors, note };
}

/* ── The AI Strategy Advisor ───────────────────────────────────────
 * strategy: "double" | "diversify" | "auto"
 * Returns { verdict, mode, plans[], before, after } */
function adviseAllocation({ holdings, cash, strategy, risk }) {
  const stats = portfolioStats(holdings);
  const div = diversificationScore(stats);
  const profile = RISK_PROFILES[risk];
  const heldSyms = new Set(stats.rows.map((r) => r.sym));

  /* AUTO mode: decide from the portfolio's shape. */
  let mode = strategy;
  let autoWhy = "";
  if (strategy === "auto") {
    if (!stats.rows.length) {
      mode = "diversify";
      autoWhy = "You have no holdings yet, so the goal is building a foundation across sectors.";
    } else if (div.score < 45) {
      mode = "diversify";
      autoWhy = `Your diversification score is ${div.score}/100 — concentrated. Spreading new money out improves risk-adjusted returns more than adding to winners right now.`;
    } else {
      const avgHeldScore = stats.rows.reduce((a, r) => a + (MARKET[r.sym] ? apexScore(MARKET[r.sym], risk) : 50), 0) / stats.rows.length;
      if (avgHeldScore >= 62) {
        mode = "double";
        autoWhy = `Your portfolio is reasonably diversified (${div.score}/100) and your existing holdings average a strong Apex Score of ${Math.round(avgHeldScore)} — reinforcing your best ideas is the higher-conviction play.`;
      } else {
        mode = "diversify";
        autoWhy = `You're diversified enough (${div.score}/100), but your current holdings average a middling Apex Score of ${Math.round(avgHeldScore)}. New money is better spent on stronger names outside your current list.`;
      }
    }
  }

  const plans = [];

  if (mode === "double" && stats.rows.length) {
    /* DOUBLE DOWN: rank existing holdings — strong score, plus a bonus when a
     * quality name is below your cost basis (averaging-down opportunity) or
     * riding hot momentum. */
    const ranked = stats.rows
      .filter((r) => MARKET[r.sym])
      .map((r) => {
        const m = MARKET[r.sym];
        const base = apexScore(m, risk);
        const dipBonus = r.plPct < -3 && m.quality >= 70 ? 12 : 0;   // buy the dip on quality
        const momoBonus = m.momentum >= 75 ? 8 : 0;                   // let winners run
        const overweightPenalty = r.weight > profile.maxPosPct ? 25 : 0;
        return { r, m, fit: base + dipBonus + momoBonus - overweightPenalty, dipBonus, momoBonus, overweightPenalty };
      })
      .sort((a, b) => b.fit - a.fit)
      .slice(0, profile.picks);

    const fitSum = ranked.reduce((a, x) => a + Math.max(x.fit, 1), 0);
    for (const x of ranked) {
      const dollars = (Math.max(x.fit, 1) / fitSum) * cash;
      const why = [];
      why.push(`Apex Score <b>${apexScore(x.m, risk)}</b> (${scoreRating(apexScore(x.m, risk)).label.toLowerCase()}).`);
      if (x.dipBonus) why.push(`Trading <b>${Math.abs(x.r.plPct).toFixed(1)}% below your cost basis</b> with quality intact — averaging down lowers your break-even.`);
      if (x.momoBonus) why.push(`Momentum is hot (${x.m.momentum}/100) — adding to a winner that's working.`);
      if (!x.dipBonus && !x.momoBonus) why.push(`Solid all-round factors in ${x.m.sector}.`);
      if (x.overweightPenalty) why.push(`Sized down: already ${(x.r.weight * 100).toFixed(0)}% of your portfolio.`);
      plans.push({
        sym: x.r.sym, name: x.m.name, sector: x.m.sector, owned: true,
        dollars, shares: dollars / x.m.price, price: x.m.price,
        why: why.join(" "),
      });
    }
  } else {
    /* DIVERSIFY: find the best-scoring names in sectors where you're light,
     * skipping anything you already own. */
    const exposure = sectorExposure(stats.rows);
    const total = stats.totalValue || 1;
    const candidates = Object.values(MARKET)
      .filter((s) => !heldSyms.has(s.sym))
      .map((s) => {
        const secWeight = (exposure[s.sector] || 0) / total;
        const gapBonus = stats.rows.length ? Math.max(0, 0.25 - secWeight) * 80 : 0; // reward absent/light sectors
        return { s, fit: apexScore(s, risk) + gapBonus, secWeight, score: apexScore(s, risk) };
      })
      .sort((a, b) => b.fit - a.fit);

    // pick with a per-sector cap so "diversify" actually spans sectors
    const picked = [];
    const sectorCount = {};
    for (const c of candidates) {
      if (picked.length >= Math.max(profile.picks, 4)) break;
      if ((sectorCount[c.s.sector] || 0) >= 1) continue;
      sectorCount[c.s.sector] = 1;
      picked.push(c);
    }
    const fitSum = picked.reduce((a, x) => a + x.fit, 0) || 1;
    for (const x of picked) {
      const dollars = (x.fit / fitSum) * cash;
      const why = [];
      why.push(`Apex Score <b>${x.score}</b> — ${buildThesis(x.s)}`);
      if (stats.rows.length && x.secWeight === 0) why.push(`You have <b>zero ${x.s.sector}</b> exposure today; this fills the gap.`);
      else if (stats.rows.length && x.secWeight < 0.1) why.push(`${x.s.sector} is only ${(x.secWeight * 100).toFixed(0)}% of your portfolio — underweight.`);
      plans.push({
        sym: x.s.sym, name: x.s.name, sector: x.s.sector, owned: false,
        dollars, shares: dollars / x.s.price, price: x.s.price,
        why: why.join(" "),
      });
    }
  }

  /* before/after diversification impact */
  const simulated = holdings.map((h) => ({ ...h }));
  for (const p of plans) {
    const existing = simulated.find((h) => h.sym === p.sym);
    if (existing) {
      const newShares = existing.shares + p.shares;
      existing.cost = (existing.cost * existing.shares + p.dollars) / newShares;
      existing.shares = newShares;
    } else {
      simulated.push({ sym: p.sym, shares: p.shares, cost: p.price });
    }
  }
  const after = diversificationScore(portfolioStats(simulated));

  const verdicts = {
    double: {
      icon: "🎯",
      title: "Plan: Double down on your highest-conviction holdings",
      body: autoWhy || `You chose to concentrate. The engine ranked your existing positions by Apex Score (${profile.name.toLowerCase()} weighting), boosted quality names trading under your cost basis, and trimmed anything already oversized. Cash is split proportionally to conviction.`,
    },
    diversify: {
      icon: "🌐",
      title: "Plan: Branch out into underweighted sectors",
      body: autoWhy || `You chose to diversify. The engine found the strongest names you don't own, overweighting sectors where you currently have little or no exposure, capped at one pick per sector.`,
    },
  };

  return { mode, verdict: verdicts[mode], plans, before: div, after, profile, stats };
}
