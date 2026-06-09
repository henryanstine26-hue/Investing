/* ═══════════════ APEX INVEST — canvas charts (no dependencies) ═══════════════ */

function setupCanvas(canvas, cssHeight) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || canvas.parentElement.clientWidth || 300;
  const h = cssHeight || canvas.clientHeight || 100;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

/* tiny sparkline used in lists/tables */
function drawSparkline(canvas, data, positive) {
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
  const pad = 2;
  const color = positive ? "#2fd98c" : "#ff5c7a";
  ctx.beginPath();
  data.forEach((v, i) => {
    const x = pad + (i / (data.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / span) * (h - pad * 2);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = "round";
  ctx.stroke();
}

/* main price chart: gradient area fill + hover crosshair */
function drawLineChart(canvas, data, opts = {}) {
  const { ctx, w, h } = setupCanvas(canvas, opts.height || 320);
  ctx.clearRect(0, 0, w, h);
  const padL = 56, padR = 14, padT = 16, padB = 26;
  const cw = w - padL - padR, chh = h - padT - padB;
  const min = Math.min(...data), max = Math.max(...data);
  const span = (max - min) || 1;
  const lo = min - span * 0.06, hi = max + span * 0.06, range = hi - lo;

  const positive = data[data.length - 1] >= data[0];
  const lineColor = positive ? "#2fd98c" : "#ff5c7a";

  // grid + y labels
  ctx.font = "10px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#5d6680";
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (i / 4) * chh;
    const val = hi - (i / 4) * range;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillText(val >= 1000 ? Math.round(val).toLocaleString() : val.toFixed(2), 6, y + 3);
  }

  const xy = (i) => [padL + (i / (data.length - 1)) * cw, padT + ((hi - data[i]) / range) * chh];

  // area fill
  const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
  grad.addColorStop(0, positive ? "rgba(47,217,140,0.28)" : "rgba(255,92,122,0.28)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.beginPath();
  ctx.moveTo(...xy(0));
  for (let i = 1; i < data.length; i++) ctx.lineTo(...xy(i));
  ctx.lineTo(padL + cw, h - padB); ctx.lineTo(padL, h - padB); ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();

  // line
  ctx.beginPath();
  ctx.moveTo(...xy(0));
  for (let i = 1; i < data.length; i++) ctx.lineTo(...xy(i));
  ctx.strokeStyle = lineColor; ctx.lineWidth = 2.2; ctx.lineJoin = "round"; ctx.stroke();

  // glow dot at the end
  const [ex, ey] = xy(data.length - 1);
  ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2);
  ctx.fillStyle = lineColor; ctx.shadowColor = lineColor; ctx.shadowBlur = 12; ctx.fill();
  ctx.shadowBlur = 0;

  // x labels (start / mid / end dates relative to today)
  if (opts.days) {
    ctx.fillStyle = "#5d6680";
    const today = new Date();
    const lbl = (back) => {
      const d = new Date(today); d.setDate(d.getDate() - back);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    };
    ctx.fillText(lbl(opts.days), padL, h - 8);
    ctx.textAlign = "center"; ctx.fillText(lbl(Math.round(opts.days / 2)), padL + cw / 2, h - 8);
    ctx.textAlign = "right"; ctx.fillText("Today", w - padR, h - 8);
    ctx.textAlign = "left";
  }

  // hover crosshair
  canvas.onmousemove = (e) => {
    drawLineChart(canvas, data, { ...opts, _noHover: true });
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    if (mx < padL || mx > padL + cw) return;
    const idx = Math.round(((mx - padL) / cw) * (data.length - 1));
    const [px, py] = xy(idx);
    const c2 = canvas.getContext("2d");
    c2.save();
    c2.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
    c2.strokeStyle = "rgba(255,255,255,0.25)"; c2.setLineDash([4, 4]);
    c2.beginPath(); c2.moveTo(px, padT); c2.lineTo(px, h - padB); c2.stroke();
    c2.setLineDash([]);
    c2.beginPath(); c2.arc(px, py, 4.5, 0, Math.PI * 2); c2.fillStyle = "#fff"; c2.fill();
    const label = "$" + data[idx].toFixed(2);
    c2.font = "11px 'JetBrains Mono', monospace";
    const tw = c2.measureText(label).width + 14;
    const bx = Math.min(Math.max(px - tw / 2, padL), w - padR - tw);
    c2.fillStyle = "#1a2440"; c2.strokeStyle = "#6c8cff";
    c2.beginPath(); c2.roundRect(bx, py - 30, tw, 20, 6); c2.fill(); c2.stroke();
    c2.fillStyle = "#fff"; c2.textAlign = "center";
    c2.fillText(label, bx + tw / 2, py - 16);
    c2.restore();
  };
  if (!opts._noHover) canvas.onmouseleave = () => drawLineChart(canvas, data, { ...opts });
}

/* donut chart for portfolio allocation */
const DONUT_COLORS = ["#6c8cff", "#9b6cff", "#2fd98c", "#ffc857", "#ff5c7a", "#4dd6e8", "#ff9d5c", "#b8e986", "#e86cb8", "#8b94ab"];
function drawDonut(canvas, slices) {
  const dpr = window.devicePixelRatio || 1;
  const size = 260;
  canvas.width = size * dpr; canvas.height = size * dpr;
  canvas.style.width = size + "px"; canvas.style.height = size + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2, cy = size / 2, rOut = 112, rIn = 72;
  const total = slices.reduce((a, s) => a + s.value, 0);
  if (!total) {
    ctx.beginPath(); ctx.arc(cx, cy, (rOut + rIn) / 2, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = rOut - rIn; ctx.stroke();
    return;
  }
  let angle = -Math.PI / 2;
  slices.forEach((s, i) => {
    const sweep = (s.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, (rOut + rIn) / 2, angle + 0.02, angle + sweep - 0.02);
    ctx.strokeStyle = DONUT_COLORS[i % DONUT_COLORS.length];
    ctx.lineWidth = rOut - rIn;
    ctx.lineCap = "butt";
    ctx.stroke();
    angle += sweep;
  });
  ctx.fillStyle = "#e8edf7";
  ctx.font = "700 18px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText(total >= 1e6 ? fmt.cap(total) : fmt.money(total, 0), cx, cy - 2);
  ctx.fillStyle = "#8b94ab";
  ctx.font = "10px Inter, sans-serif";
  ctx.fillText("TOTAL VALUE", cx, cy + 16);
}
