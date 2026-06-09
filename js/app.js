/* ═══════════════ APEX INVEST — UI wiring ═══════════════ */

const state = {
  focus: "NVDA",
  range: 90,
  moverMode: "gainers",
  watchlist: JSON.parse(localStorage.getItem("apex_watchlist") || '["AAPL","NVDA","MSFT","TSLA","AMZN"]'),
  holdings: JSON.parse(localStorage.getItem("apex_holdings") || "[]"),
  risk: 1,
  strategy: "auto",
};

const $ = (id) => document.getElementById(id);
const save = () => {
  localStorage.setItem("apex_watchlist", JSON.stringify(state.watchlist));
  localStorage.setItem("apex_holdings", JSON.stringify(state.holdings));
};

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ── navigation ── */
document.querySelectorAll(".nav-btn").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    btn.classList.add("active");
    $("view-" + btn.dataset.view).classList.add("active");
    renderAll();
  })
);

/* ── ticker tape ── */
function renderTicker() {
  const items = Object.values(MARKET).map((s) => {
    const cls = s.changePct >= 0 ? "up" : "down";
    const arrow = s.changePct >= 0 ? "▲" : "▼";
    return `<span class="tick-item" data-sym="${s.sym}"><span class="sym">${s.sym}</span><span class="px">${fmt.money(s.price)}</span><span class="${cls}">${arrow} ${fmt.pct(s.changePct)}</span></span>`;
  }).join("");
  $("tickerTrack").innerHTML = items + items; // duplicated for seamless loop
  $("tickerTrack").querySelectorAll(".tick-item").forEach((el) =>
    el.addEventListener("click", () => focusStock(el.dataset.sym))
  );
}

/* ── indices row ── */
function renderIndices() {
  $("indicesRow").innerHTML = INDICES.map((ix, i) => {
    const cls = ix.changePct >= 0 ? "up" : "down";
    return `<div class="index-card"><div><div class="nm">${ix.name}</div><div class="vl">${fmt.num(ix.price, ix.price > 10000 ? 0 : 2)}</div><div class="ch ${cls}">${fmt.signed(ix.change)} (${fmt.pct(ix.changePct)})</div></div><canvas id="ixSpark${i}"></canvas></div>`;
  }).join("");
  INDICES.forEach((ix, i) => drawSparkline($("ixSpark" + i), ix.history.slice(-60), ix.changePct >= 0));
}

/* ── focus stock + main chart ── */
function focusStock(sym) {
  if (!MARKET[sym]) return;
  state.focus = sym;
  document.querySelector('.nav-btn[data-view="dashboard"]').click();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderFocus() {
  const s = MARKET[state.focus];
  if (!s) return;
  $("focusName").textContent = `${s.sym} · ${s.name}`;
  $("focusPrice").textContent = fmt.money(s.price);
  const fc = $("focusChange");
  fc.textContent = `${fmt.signed(s.change)} (${fmt.pct(s.changePct)}) today`;
  fc.className = "focus-change " + (s.changePct >= 0 ? "up bg-up" : "down bg-down");

  drawLineChart($("mainChart"), s.history.slice(-state.range - 1), { days: state.range });

  const score = apexScore(s, state.risk);
  const rating = scoreRating(score);
  $("focusStats").innerHTML = [
    ["Apex Score", `${score} · ${rating.label}`],
    ["Sector", s.sector],
    ["Market Cap", fmt.cap(s.mktCap)],
    ["P/E Ratio", s.pe ? s.pe.toFixed(1) : "n/a"],
    ["Div Yield", s.divYield ? s.divYield.toFixed(2) + "%" : "—"],
    ["Beta", s.beta.toFixed(2)],
    ["52W High", fmt.money(s.high52)],
    ["52W Low", fmt.money(s.low52)],
  ].map(([k, v]) => `<div class="stat-chip"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("");

  const watched = state.watchlist.includes(s.sym);
  $("watchToggleBtn").textContent = watched ? "★ Watching" : "☆ Watch";
}

$("rangeBtns").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  $("rangeBtns").querySelectorAll("button").forEach((x) => x.classList.remove("active"));
  b.classList.add("active");
  state.range = +b.dataset.range;
  renderFocus();
});

$("watchToggleBtn").addEventListener("click", () => {
  const i = state.watchlist.indexOf(state.focus);
  if (i >= 0) { state.watchlist.splice(i, 1); toast(`${state.focus} removed from watchlist`); }
  else { state.watchlist.push(state.focus); toast(`★ ${state.focus} added to watchlist`); }
  save(); renderAll();
});

$("addHoldingFromFocus").addEventListener("click", () => {
  document.querySelector('.nav-btn[data-view="portfolio"]').click();
  $("hTicker").value = state.focus;
  $("hShares").focus();
});

/* ── stock list rows (watchlist / movers) ── */
function stockRowHTML(s, idPrefix, i) {
  const cls = s.changePct >= 0 ? "up" : "down";
  return `<div class="stock-row" data-sym="${s.sym}">
    <div><div class="sym">${s.sym}</div><div class="nm">${s.name}</div></div>
    <canvas id="${idPrefix}${i}"></canvas>
    <div><div class="px">${fmt.money(s.price)}</div><div class="pc ${cls}">${fmt.pct(s.changePct)}</div></div>
  </div>`;
}
function bindRows(container) {
  container.querySelectorAll(".stock-row").forEach((el) =>
    el.addEventListener("click", () => focusStock(el.dataset.sym))
  );
}

function renderWatchlist() {
  const list = state.watchlist.map((sym) => MARKET[sym]).filter(Boolean);
  $("watchlist").innerHTML = list.length
    ? list.map((s, i) => stockRowHTML(s, "wlSpark", i)).join("")
    : '<div class="empty-note">Nothing here yet — open a stock and hit ☆ Watch.</div>';
  list.forEach((s, i) => drawSparkline($("wlSpark" + i), s.history.slice(-30), s.changePct >= 0));
  bindRows($("watchlist"));
}

function renderMovers() {
  const sorted = Object.values(MARKET).sort((a, b) =>
    state.moverMode === "gainers" ? b.changePct - a.changePct : a.changePct - b.changePct
  ).slice(0, 5);
  $("moversList").innerHTML = sorted.map((s, i) => stockRowHTML(s, "mvSpark", i)).join("");
  sorted.forEach((s, i) => drawSparkline($("mvSpark" + i), s.history.slice(-30), s.changePct >= 0));
  bindRows($("moversList"));
}
$("moverTabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  $("moverTabs").querySelectorAll("button").forEach((x) => x.classList.remove("active"));
  b.classList.add("active");
  state.moverMode = b.dataset.mode;
  renderMovers();
});

/* ── news ── */
function renderNews() {
  $("pulseDate").textContent = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  $("newsGrid").innerHTML = NEWS_FEED.map((n) =>
    `<div class="news-item ${n.tone === "up" ? "up-news" : n.tone === "down" ? "down-news" : ""}">
      <h4>${n.title}</h4><p>${n.body}</p><span class="tag">${n.tag}</span></div>`
  ).join("");
}

/* ── search ── */
$("searchInput").addEventListener("input", (e) => {
  const q = e.target.value.trim().toUpperCase();
  const box = $("searchResults");
  if (!q) { box.classList.remove("open"); return; }
  const hits = Object.values(MARKET)
    .filter((s) => s.sym.includes(q) || s.name.toUpperCase().includes(q)).slice(0, 8);
  box.innerHTML = hits.length
    ? hits.map((s) => `<div class="sr-item" data-sym="${s.sym}"><span><b>${s.sym}</b> <span class="muted">${s.name}</span></span><span class="${s.changePct >= 0 ? "up" : "down"}">${fmt.money(s.price)}</span></div>`).join("")
    : '<div class="sr-item muted">No matches in tracked universe</div>';
  box.classList.add("open");
  box.querySelectorAll(".sr-item[data-sym]").forEach((el) =>
    el.addEventListener("mousedown", () => { focusStock(el.dataset.sym); box.classList.remove("open"); e.target.value = ""; })
  );
});
$("searchInput").addEventListener("blur", () => setTimeout(() => $("searchResults").classList.remove("open"), 150));

/* ── screener ── */
function renderScreener() {
  const sectorSel = $("sectorFilter");
  if (sectorSel.options.length === 1) {
    [...new Set(Object.values(MARKET).map((s) => s.sector))].sort().forEach((sec) => {
      const o = document.createElement("option"); o.value = sec; o.textContent = sec; sectorSel.appendChild(o);
    });
  }
  const sector = sectorSel.value;
  const sortBy = $("sortFilter").value;
  let rows = Object.values(MARKET).map((s) => ({ ...s, score: apexScore(s, state.risk) }));
  if (sector) rows = rows.filter((s) => s.sector === sector);
  rows.sort((a, b) => sortBy === "pe"
    ? (a.pe || 999) - (b.pe || 999)
    : (b[sortBy] || 0) - (a[sortBy] || 0));

  $("screenerBody").innerHTML = rows.map((s, i) => {
    const r = scoreRating(s.score);
    const cls = s.changePct >= 0 ? "up" : "down";
    return `<tr data-sym="${s.sym}">
      <td class="sym-cell">${s.sym}</td><td>${s.name}</td><td class="muted">${s.sector}</td>
      <td class="num">${fmt.money(s.price)}</td>
      <td class="num ${cls}">${fmt.pct(s.changePct)}</td>
      <td><canvas id="scSpark${i}"></canvas></td>
      <td class="num">${s.pe ? s.pe.toFixed(1) : "—"}</td>
      <td class="num">${s.divYield ? s.divYield.toFixed(2) : "—"}</td>
      <td class="num">${fmt.cap(s.mktCap)}</td>
      <td><span class="score-pill ${r.cls}">${s.score}<span class="bar"><i style="width:${s.score}%;background:currentColor"></i></span>${r.label}</span></td>
      <td>${state.watchlist.includes(s.sym) ? "★" : ""}</td>
    </tr>`;
  }).join("");
  rows.forEach((s, i) => drawSparkline($("scSpark" + i), s.history.slice(-60), s.changePct >= 0));
  $("screenerBody").querySelectorAll("tr").forEach((tr) =>
    tr.addEventListener("click", () => focusStock(tr.dataset.sym))
  );
}
$("sectorFilter").addEventListener("change", renderScreener);
$("sortFilter").addEventListener("change", renderScreener);

/* ── recommendations ── */
function renderRecs() {
  const picks = getTopPicks(6, state.risk);
  $("recsGrid").innerHTML = picks.map((s, i) => {
    const r = scoreRating(s.score);
    const cls = s.changePct >= 0 ? "up" : "down";
    const badge = i === 0 ? "background:linear-gradient(135deg,#ffc857,#ff9d5c);color:#1a1206"
      : "background:rgba(108,140,255,.25);color:#cdd8ff";
    return `<div class="card rec-card" data-sym="${s.sym}">
      <span class="rank-badge" style="${badge}">${i === 0 ? "👑 TOP PICK" : "#" + (i + 1)}</span>
      <div class="rec-head">
        <div class="ticker-bubble">${s.sym}</div>
        <div><b>${s.name}</b><div class="px-line">${fmt.money(s.price)} <span class="${cls}">${fmt.pct(s.changePct)}</span></div></div>
      </div>
      <div class="factor-bars">
        ${[["Momentum", s.momentum], ["Growth", s.growth], ["Value", s.value], ["Quality", s.quality]].map(([k, v]) =>
          `<div class="fb"><div class="lbl"><span>${k}</span><span>${v}</span></div><div class="tr"><i style="width:${v}%"></i></div></div>`).join("")}
      </div>
      <p class="rec-thesis">${buildThesis(s)}</p>
      <div class="rec-foot">
        <span class="score-pill ${r.cls}">APEX ${s.score} · ${r.label}</span>
        <button class="btn ghost" data-view-sym="${s.sym}">View →</button>
      </div>
    </div>`;
  }).join("");
  $("recsGrid").querySelectorAll("[data-view-sym]").forEach((b) =>
    b.addEventListener("click", (e) => { e.stopPropagation(); focusStock(b.dataset.viewSym); })
  );
}

/* ── portfolio ── */
$("holdingForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const sym = $("hTicker").value.trim().toUpperCase();
  const shares = parseFloat($("hShares").value);
  const cost = parseFloat($("hCost").value);
  if (!MARKET[sym]) { toast(`⚠ ${sym} isn't in the tracked universe yet`); return; }
  if (!(shares > 0) || !(cost > 0)) return;
  const existing = state.holdings.find((h) => h.sym === sym);
  if (existing) {
    const ns = existing.shares + shares;
    existing.cost = (existing.cost * existing.shares + cost * shares) / ns;
    existing.shares = ns;
  } else state.holdings.push({ sym, shares, cost });
  save();
  e.target.reset();
  toast(`✓ Added ${shares} ${sym}`);
  renderPortfolio();
});

$("samplePfBtn").addEventListener("click", () => {
  state.holdings = [
    { sym: "NVDA", shares: 30, cost: 121.5 },
    { sym: "AAPL", shares: 40, cost: 232.1 },
    { sym: "MSFT", shares: 12, cost: 415.0 },
    { sym: "TSLA", shares: 18, cost: 352.8 },
    { sym: "PLTR", shares: 60, cost: 96.4 },
  ];
  save();
  toast("Sample portfolio loaded — tech heavy on purpose 😉");
  renderPortfolio();
});

function renderPortfolio() {
  const stats = portfolioStats(state.holdings);
  $("pfEmpty").style.display = state.holdings.length ? "none" : "block";

  const plCls = stats.totalPL >= 0 ? "up" : "down";
  $("pfSummary").innerHTML = state.holdings.length
    ? `<span>Value <b>${fmt.money(stats.totalValue)}</b></span>
       <span>Cost <b>${fmt.money(stats.totalCost)}</b></span>
       <span>P/L <b class="${plCls}">${fmt.signed(stats.totalPL)} (${fmt.pct(stats.totalPLPct)})</b></span>`
    : "";

  $("holdingsBody").innerHTML = stats.rows.map((r) => {
    const cls = r.pl >= 0 ? "up" : "down";
    return `<tr data-sym="${r.sym}">
      <td class="sym-cell">${r.sym}</td>
      <td class="num">${fmt.num(r.shares, r.shares % 1 ? 4 : 0)}</td>
      <td class="num">${fmt.money(r.cost)}</td>
      <td class="num">${fmt.money(r.price)}</td>
      <td class="num">${fmt.money(r.value)}</td>
      <td class="num ${cls}">${fmt.signed(r.pl)}<br><span class="small">${fmt.pct(r.plPct)}</span></td>
      <td class="num">${(r.weight * 100).toFixed(1)}%</td>
      <td><button class="del-btn" data-del="${r.sym}" title="Remove">✕</button></td>
    </tr>`;
  }).join("");
  $("holdingsBody").querySelectorAll("tr").forEach((tr) =>
    tr.addEventListener("click", (e) => { if (!e.target.dataset.del) focusStock(tr.dataset.sym); })
  );
  $("holdingsBody").querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", () => {
      state.holdings = state.holdings.filter((h) => h.sym !== b.dataset.del);
      save(); renderPortfolio();
    })
  );

  // donut by sector
  const exposure = sectorExposure(stats.rows);
  const slices = Object.entries(exposure).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
  drawDonut($("donutChart"), slices);
  $("donutLegend").innerHTML = slices.map((s, i) =>
    `<span><i style="background:${DONUT_COLORS[i % DONUT_COLORS.length]}"></i>${s.label} ${stats.totalValue ? ((s.value / stats.totalValue) * 100).toFixed(0) : 0}%</span>`
  ).join("");

  const div = diversificationScore(stats);
  $("divScore").textContent = state.holdings.length ? div.score + " / 100" : "—";
  $("divFill").style.width = div.score + "%";
  $("divNote").textContent = state.holdings.length ? div.note : "Add holdings to see your diversification analysis.";
}

/* ── AI advisor ── */
const RISK_NAMES = ["Cautious", "Balanced", "Aggressive"];
$("riskSlider").addEventListener("input", (e) => {
  state.risk = +e.target.value;
  $("riskLabel").textContent = RISK_NAMES[state.risk];
});
$("strategyToggle").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  $("strategyToggle").querySelectorAll("button").forEach((x) => x.classList.remove("active"));
  b.classList.add("active");
  state.strategy = b.dataset.strategy;
});

$("adviseBtn").addEventListener("click", () => {
  const cash = parseFloat($("aiCash").value);
  if (!(cash > 0)) { toast("Enter how much cash you want to put to work"); return; }
  if (!state.holdings.length && state.strategy === "double") {
    toast("You need holdings to double down on — add some or pick Diversify");
    return;
  }
  const out = $("advisorOutput");
  out.innerHTML = '<div class="advisor-placeholder">🤖 Crunching factor scores, sector gaps and position sizes…</div>';
  setTimeout(() => {
    const result = adviseAllocation({ holdings: state.holdings, cash, strategy: state.strategy, risk: state.risk });
    renderAdvice(result, cash);
  }, 650);
});

function renderAdvice(result, cash) {
  const { verdict, plans, before, after, profile, mode } = result;
  const maxDollars = Math.max(...plans.map((p) => p.dollars), 1);
  $("advisorOutput").innerHTML = `
    <div class="verdict-banner">
      <div class="vb-icon">${verdict.icon}</div>
      <div><h4>${verdict.title}</h4><p>${verdict.body} Risk profile: <b>${profile.name}</b>. Deploying <b>${fmt.money(cash, 0)}</b> across <b>${plans.length}</b> position${plans.length === 1 ? "" : "s"}.</p></div>
    </div>
    <div class="plan-grid">
      ${plans.map((p) => `
        <div class="plan-card">
          <span class="pc-tag ${p.owned ? "tag-own" : "tag-new"}">${p.owned ? "ADD TO POSITION" : "NEW POSITION"}</span>
          <div class="pc-head"><span class="sym">${p.sym} <span class="muted small">${p.sector}</span></span><span class="alloc">${fmt.money(p.dollars, 0)}</span></div>
          <div class="pc-sub">≈ ${p.shares.toFixed(2)} shares @ ${fmt.money(p.price)} · ${((p.dollars / cash) * 100).toFixed(0)}% of new cash</div>
          <div class="pc-bar"><i style="width:${(p.dollars / maxDollars) * 100}%"></i></div>
          <p class="pc-why">${p.why}</p>
        </div>`).join("")}
    </div>
    <div class="impact-row">
      <div class="impact-box">
        <h5>Diversification impact</h5>
        <span class="big-num">${before.score} → <span class="${after.score >= before.score ? "up" : "down"}">${after.score}</span></span> / 100
        <p class="muted" style="margin-top:6px">${after.score > before.score ? "This plan spreads your risk further." : mode === "double" ? "Concentration rises slightly — that's the point of doubling down." : "Score roughly holds."}</p>
      </div>
      <div class="impact-box">
        <h5>Keep in mind</h5>
        <p class="muted">Scores are quantitative signals, not guarantees. Dollar-cost averaging into these allocations over 2–4 weeks reduces timing risk. This is research tooling, not financial advice.</p>
      </div>
    </div>`;
}

/* ── settings modal / live data ── */
function updateDataBadge(justRefreshed) {
  const b = $("dataBadge");
  if (LiveData.active) {
    b.textContent = justRefreshed ? "LIVE" : "LIVE (CONNECTING…)";
    b.classList.add("live");
  } else {
    b.textContent = "DEMO DATA";
    b.classList.remove("live");
  }
}
$("settingsBtn").addEventListener("click", () => {
  $("apiKeyInput").value = LiveData.key;
  $("settingsModal").classList.add("open");
});
$("closeSettings").addEventListener("click", () => $("settingsModal").classList.remove("open"));
$("settingsModal").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.classList.remove("open"); });
$("saveKeyBtn").addEventListener("click", () => {
  const key = $("apiKeyInput").value.trim();
  if (!key) { toast("Paste a key first, or click Use Demo Data"); return; }
  LiveData.setKey(key);
  $("settingsModal").classList.remove("open");
  toast("🔌 Live mode on — fetching real quotes…");
});
$("clearKeyBtn").addEventListener("click", () => {
  LiveData.setKey("");
  $("settingsModal").classList.remove("open");
  toast("Demo data mode");
});

/* ── render everything ── */
function renderAll() {
  renderTicker();
  renderIndices();
  renderFocus();
  renderWatchlist();
  renderMovers();
  renderNews();
  if ($("view-screener").classList.contains("active")) renderScreener();
  if ($("view-recs").classList.contains("active")) renderRecs();
  renderPortfolio();
}

window.addEventListener("resize", () => { renderFocus(); renderIndices(); });

renderAll();
updateDataBadge();
LiveData.restart();
