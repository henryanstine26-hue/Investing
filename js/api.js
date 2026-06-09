/* ═══════════════ APEX INVEST — live data (Finnhub) ═══════════════
 * Optional. Paste a free key from finnhub.io in ⚙ Settings and the app
 * overlays real-time quotes onto the bundled universe. No key → demo mode.
 */

const LiveData = {
  key: localStorage.getItem("apex_api_key") || "",
  timer: null,
  REFRESH_MS: 30000,

  get active() { return !!this.key; },

  setKey(key) {
    this.key = (key || "").trim();
    if (this.key) localStorage.setItem("apex_api_key", this.key);
    else localStorage.removeItem("apex_api_key");
    this.restart();
    updateDataBadge();
  },

  restart() {
    clearInterval(this.timer);
    if (!this.active) return;
    this.refresh();
    this.timer = setInterval(() => this.refresh(), this.REFRESH_MS);
  },

  /* Symbols worth keeping fresh: focused stock, watchlist, portfolio. */
  prioritySymbols() {
    const syms = new Set([state.focus]);
    state.watchlist.forEach((s) => syms.add(s));
    state.holdings.forEach((h) => syms.add(h.sym));
    return [...syms].filter((s) => MARKET[s]);
  },

  async fetchQuote(sym) {
    const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(sym)}&token=${this.key}`;
    const res = await fetch(url);
    if (res.status === 401 || res.status === 403) throw new Error("bad-key");
    if (!res.ok) throw new Error("http-" + res.status);
    return res.json();
  },

  async refresh() {
    if (!this.active) return;
    const syms = this.prioritySymbols();
    let updated = 0;
    for (const sym of syms) {
      try {
        const q = await this.fetchQuote(sym);
        if (q && q.c) {
          const m = MARKET[sym];
          m.price = q.c;
          m.prevClose = q.pc || m.prevClose;
          m.change = q.d != null ? q.d : m.price - m.prevClose;
          m.changePct = q.dp != null ? q.dp : ((m.price - m.prevClose) / m.prevClose) * 100;
          if (q.h) m.high52 = Math.max(m.high52, q.h);
          if (q.l) m.low52 = Math.min(m.low52, q.l);
          m.history[m.history.length - 1] = q.c; // pin chart endpoint to live price
          m.isLive = true;
          updated++;
        }
      } catch (err) {
        if (err.message === "bad-key") {
          toast("⚠ API key rejected by Finnhub — back to demo data.");
          this.setKey("");
          return;
        }
        break; // network/rate-limit: stop this round quietly, retry next tick
      }
    }
    if (updated) {
      renderAll();
      updateDataBadge(true);
    }
  },
};
