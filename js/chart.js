/* ==========================================================
   StockSprouts — tiny canvas charting engine
   Candles / OHLC bars / line / area, volume, SMA/EMA,
   Bollinger, RSI & MACD panes, markers, lines, crosshair.
   ========================================================== */
(function () {
  "use strict";
  const TA = () => window.SS.TA;
  const css = n => window.SS.cssVar(n);

  class Chart {
    constructor(container, opts) {
      this.box = typeof container === "string" ? document.querySelector(container) : container;
      this.box.classList.add("chart-box");
      this.canvas = document.createElement("canvas");
      this.tip = document.createElement("div"); this.tip.className = "chart-tip";
      this.box.append(this.canvas, this.tip);
      this.ctx = this.canvas.getContext("2d");
      this.o = Object.assign({
        data: [], type: "candle", overlays: [], bb: null, volume: false, pane: null,
        hlines: [], markers: [], zones: [], lines: [], highlight: [], crosshair: true,
        rightPad: 2, axisW: 58, onClick: null, fixedRange: null, labels: true, minBars: 0
      }, opts);
      this.hover = -1;
      this._bind();
      this.resize();
    }
    update(p) { Object.assign(this.o, p); this.render(); }
    _bind() {
      const ro = new ResizeObserver(() => this.resize()); ro.observe(this.box);
      document.addEventListener("themechange", () => this.render());
      const pos = e => { const r = this.canvas.getBoundingClientRect(); const t = e.touches ? e.touches[0] : e; return { x: t.clientX - r.left, y: t.clientY - r.top }; };
      const move = e => {
        if (!this.o.crosshair || !this.layout) return;
        const p = pos(e); const i = this.xToIndex(p.x);
        this.hover = i; this.hy = p.y; this.render(); this._tip(p);
      };
      this.canvas.addEventListener("mousemove", move);
      this.canvas.addEventListener("touchmove", e => { move(e); }, { passive: true });
      this.canvas.addEventListener("mouseleave", () => { this.hover = -1; this.tip.style.opacity = 0; this.render(); });
      this.canvas.addEventListener("click", e => {
        if (!this.o.onClick || !this.layout) return;
        const p = pos(e); this.o.onClick(this.xToIndex(p.x), this.yToPrice(p.y), p);
      });
    }
    resize() {
      const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = w * dpr; this.canvas.height = h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.W = w; this.H = h; this.render();
    }
    xToIndex(x) { const L = this.layout; const i = Math.floor((x - L.left) / L.step); return Math.max(0, Math.min(this.o.data.length - 1, i)); }
    xOf(i) { const L = this.layout; return L.left + L.step * i + L.step / 2; }
    yOf(p) { const L = this.layout; return L.top + (L.max - p) / (L.max - L.min) * L.mainH; }
    yToPrice(y) { const L = this.layout; return L.max - (y - L.top) / L.mainH * (L.max - L.min); }

    _tip(p) {
      const d = this.o.data[this.hover]; if (!d) return;
      const chg = (d.c - d.o) / d.o * 100;
      let html = `<b>#${this.hover + 1}</b> O ${d.o.toFixed(2)} H ${d.h.toFixed(2)} L ${d.l.toFixed(2)} C <span style="color:${d.c >= d.o ? css("--up") : css("--down")}">${d.c.toFixed(2)} (${chg >= 0 ? "+" : ""}${chg.toFixed(2)}%)</span>`;
      if (this.o.volume) html += ` · Vol ${d.v.toLocaleString()}`;
      if (this._paneVals) {
        const v = this._paneVals(this.hover); if (v) html += "<br>" + v;
      }
      this.tip.innerHTML = html; this.tip.style.opacity = 1;
      const tw = this.tip.offsetWidth;
      let x = p.x + 14; if (x + tw > this.W - 8) x = p.x - tw - 14;
      this.tip.style.left = Math.max(4, x) + "px"; this.tip.style.top = "8px";
    }

    render() {
      const c = this.ctx, o = this.o, data = o.data; if (!this.W) return;
      const W = this.W, H = this.H;
      const C = { bg: css("--chart-bg"), grid: css("--chart-grid"), ink: css("--ink"), muted: css("--muted"), up: css("--up"), down: css("--down"), brand: css("--brand"), gold: css("--gold"), sky: css("--sky") };
      c.clearRect(0, 0, W, H); c.fillStyle = C.bg; c.fillRect(0, 0, W, H);
      if (!data.length) return;

      const closes = data.map(d => d.c);
      const paneH = o.pane ? Math.round(H * 0.27) : 0;
      const top = 14, bottom = 18;
      const mainH = H - top - bottom - paneH - (o.pane ? 10 : 0);
      const left = 6, right = W - o.axisW;
      const nBars = Math.max(data.length, o.minBars);
      const step = (right - left) / (nBars + o.rightPad);

      // compute overlays first to include in range
      const ov = o.overlays.map(x => ({ ...x, vals: x.values || (x.kind === "ema" ? TA().ema(closes, x.period) : TA().sma(closes, x.period)) }));
      const bb = o.bb ? TA().bollinger(closes, o.bb.n || 20, o.bb.k || 2) : null;

      let min = Infinity, max = -Infinity;
      data.forEach(d => { const lo = o.type === "line" || o.type === "area" ? d.c : d.l; const hi = o.type === "line" || o.type === "area" ? d.c : d.h; if (lo < min) min = lo; if (hi > max) max = hi; });
      ov.forEach(x => x.vals.forEach(v => { if (v != null) { min = Math.min(min, v); max = Math.max(max, v); } }));
      if (bb) bb.up.forEach((v, i) => { if (v != null) { max = Math.max(max, v); min = Math.min(min, bb.lo[i]); } });
      o.hlines.forEach(h => { if (h.fit !== false) { min = Math.min(min, h.y); max = Math.max(max, h.y); } });
      o.lines.forEach(l => l.points.forEach(p => { min = Math.min(min, p[1]); max = Math.max(max, p[1]); }));
      if (o.fixedRange) { min = o.fixedRange[0]; max = o.fixedRange[1]; }
      const pad = (max - min) * 0.08 || 1; min -= pad; max += pad;
      this.layout = { left, right, top, mainH, step, min, max, paneTop: top + mainH + 10, paneH };

      // grid + axis
      c.strokeStyle = C.grid; c.lineWidth = 1; c.fillStyle = C.muted; c.font = "11px " + css("--font-mono");
      c.textAlign = "left"; c.textBaseline = "middle";
      const ticks = niceTicks(min, max, Math.max(3, Math.round(mainH / 55)));
      ticks.forEach(t => { const y = this.yOf(t); if (y < top - 2 || y > top + mainH + 2) return; c.beginPath(); c.moveTo(left, y + .5); c.lineTo(right, y + .5); c.stroke(); if (o.labels) c.fillText(t.toFixed(t < 10 ? 2 : t < 1000 ? 1 : 0), right + 6, y); });
      const vstep = Math.max(1, Math.round(80 / step));
      for (let i = 0; i < nBars; i += vstep) { const x = Math.round(left + step * i + step / 2) + .5; c.beginPath(); c.moveTo(x, top); c.lineTo(x, top + mainH); c.stroke(); }

      // zones
      o.zones.forEach(z => { const y1 = this.yOf(z.y1), y2 = this.yOf(z.y2); c.fillStyle = z.color; c.fillRect(left, Math.min(y1, y2), right - left, Math.abs(y2 - y1)); if (z.label) { c.fillStyle = z.text || C.ink; c.textAlign = "left"; c.fillText(z.label, left + 6, Math.min(y1, y2) + 10); } });

      // volume
      if (o.volume) {
        const vmax = Math.max(...data.map(d => d.v));
        const vh = mainH * 0.2;
        data.forEach((d, i) => {
          const h = d.v / vmax * vh; c.globalAlpha = .28;
          c.fillStyle = d.c >= d.o ? C.up : C.down;
          c.fillRect(this.xOf(i) - step * .35, top + mainH - h, Math.max(1, step * .7), h);
        });
        c.globalAlpha = 1;
      }

      // bollinger
      if (bb) {
        c.beginPath(); let started = false;
        bb.up.forEach((v, i) => { if (v == null) return; const x = this.xOf(i), y = this.yOf(v); started ? c.lineTo(x, y) : (c.moveTo(x, y), started = true); });
        for (let i = bb.lo.length - 1; i >= 0; i--) { if (bb.lo[i] == null) continue; c.lineTo(this.xOf(i), this.yOf(bb.lo[i])); }
        c.closePath(); c.fillStyle = hexA(C.sky, .1); c.fill();
        this._path(bb.up, C.sky, 1.2); this._path(bb.lo, C.sky, 1.2); this._path(bb.mid, C.sky, 1, [4, 4]);
      }

      // price
      const hl = new Set(o.highlight);
      if (o.type === "line" || o.type === "area") {
        if (o.type === "area") {
          const g = c.createLinearGradient(0, top, 0, top + mainH); g.addColorStop(0, hexA(C.brand, .35)); g.addColorStop(1, hexA(C.brand, 0));
          c.beginPath(); data.forEach((d, i) => i ? c.lineTo(this.xOf(i), this.yOf(d.c)) : c.moveTo(this.xOf(i), this.yOf(d.c)));
          c.lineTo(this.xOf(data.length - 1), top + mainH); c.lineTo(this.xOf(0), top + mainH); c.closePath(); c.fillStyle = g; c.fill();
        }
        this._path(closes, C.brand, 2.2);
      } else {
        const bw = Math.max(1, step * 0.66);
        data.forEach((d, i) => {
          const x = this.xOf(i), up = d.c >= d.o, col = up ? C.up : C.down;
          c.globalAlpha = hl.size && !hl.has(i) ? .35 : 1;
          c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(1, Math.min(2, step * .12));
          if (o.type === "ohlc") {
            c.beginPath(); c.moveTo(x, this.yOf(d.h)); c.lineTo(x, this.yOf(d.l));
            c.moveTo(x - bw / 2, this.yOf(d.o)); c.lineTo(x, this.yOf(d.o));
            c.moveTo(x, this.yOf(d.c)); c.lineTo(x + bw / 2, this.yOf(d.c)); c.stroke();
          } else {
            c.beginPath(); c.moveTo(x, this.yOf(d.h)); c.lineTo(x, this.yOf(d.l)); c.stroke();
            const y1 = this.yOf(Math.max(d.o, d.c)), y2 = this.yOf(Math.min(d.o, d.c));
            c.fillRect(x - bw / 2, y1, bw, Math.max(1, y2 - y1));
          }
          if (hl.has(i)) { c.globalAlpha = 1; c.strokeStyle = C.gold; c.lineWidth = 2; const y1 = this.yOf(d.h) - 4, y2 = this.yOf(d.l) + 4; roundRect(c, x - step * .55, y1, step * 1.1, y2 - y1, 4); c.stroke(); }
        });
        c.globalAlpha = 1;
      }

      // moving averages
      ov.forEach(x => {
        if (x.colors) { for (let i = 1; i < x.vals.length; i++) { if (x.vals[i] == null || x.vals[i - 1] == null || x.colors[i] !== x.colors[i - 1]) continue; c.beginPath(); c.moveTo(this.xOf(i - 1), this.yOf(x.vals[i - 1])); c.lineTo(this.xOf(i), this.yOf(x.vals[i])); c.strokeStyle = x.colors[i]; c.lineWidth = x.width || 2.5; c.stroke(); } }
        else this._path(x.vals, x.color || C.gold, x.width || 2, x.dash);
      });

      // custom lines
      o.lines.forEach(l => {
        c.beginPath(); l.points.forEach((p, k) => { const X = this.xOf(p[0]), Y = this.yOf(p[1]); k ? c.lineTo(X, Y) : c.moveTo(X, Y); });
        c.strokeStyle = l.color || C.brand; c.lineWidth = l.width || 2; c.setLineDash(l.dash || []); c.stroke(); c.setLineDash([]);
        if (l.label) { const p = l.points[l.points.length - 1]; c.fillStyle = l.color || C.brand; c.font = "bold 11px " + css("--font-body"); c.textAlign = "right"; c.fillText(l.label, this.xOf(p[0]) - 4, this.yOf(p[1]) - 10); }
      });

      // horizontal lines
      o.hlines.forEach(h => {
        const y = Math.round(this.yOf(h.y)) + .5; c.strokeStyle = h.color || C.brand; c.lineWidth = h.width || 1.5; c.setLineDash(h.dash || [6, 4]);
        c.beginPath(); c.moveTo(left, y); c.lineTo(right, y); c.stroke(); c.setLineDash([]);
        c.fillStyle = h.color || C.brand; c.fillRect(right, y - 9, o.axisW, 18);
        c.fillStyle = "#fff"; c.textAlign = "left"; c.font = "bold 11px " + css("--font-mono"); c.fillText(h.y.toFixed(2), right + 5, y);
        if (h.label) { c.fillStyle = h.color || C.brand; c.textAlign = "left"; c.font = "bold 12px " + css("--font-body"); c.fillText(h.label, left + 6, y - 10); }
      });

      // markers
      o.markers.forEach(m => {
        const d = data[m.i]; if (!d) return; const x = this.xOf(m.i);
        const above = m.above !== false; const y = above ? this.yOf(d.h) - 14 : this.yOf(d.l) + 14;
        c.fillStyle = m.color || C.brand; c.beginPath();
        if (above) { c.moveTo(x, y + 8); c.lineTo(x - 6, y); c.lineTo(x + 6, y); } else { c.moveTo(x, y - 8); c.lineTo(x - 6, y); c.lineTo(x + 6, y); }
        c.fill();
        if (m.label) { c.font = "bold 11px " + css("--font-body"); c.textAlign = "center"; const ty = above ? y - 8 : y + 12; const tw = c.measureText(m.label).width + 10; c.fillStyle = m.color || C.brand; roundRect(c, x - tw / 2, ty - 8, tw, 16, 6); c.fill(); c.fillStyle = "#fff"; c.fillText(m.label, x, ty); }
      });

      // last price tag
      const last = data[data.length - 1];
      if (o.labels) {
        const y = this.yOf(last.c); const col = last.c >= last.o ? C.up : C.down;
        c.fillStyle = col; c.fillRect(right, y - 9, o.axisW, 18); c.fillStyle = "#fff"; c.textAlign = "left"; c.font = "bold 11px " + css("--font-mono"); c.fillText(last.c.toFixed(2), right + 5, y);
      }

      // sub pane
      this._paneVals = null;
      if (o.pane) this._renderPane(C, closes);

      // crosshair
      if (this.hover >= 0 && o.crosshair) {
        const x = this.xOf(this.hover); c.strokeStyle = C.muted; c.setLineDash([3, 3]); c.lineWidth = 1;
        c.beginPath(); c.moveTo(x, top); c.lineTo(x, H - bottom); c.stroke();
        if (this.hy > top && this.hy < top + mainH) { c.beginPath(); c.moveTo(left, this.hy); c.lineTo(right, this.hy); c.stroke(); c.setLineDash([]); c.fillStyle = C.ink; c.fillRect(right, this.hy - 9, o.axisW, 18); c.fillStyle = C.bg; c.textAlign = "left"; c.fillText(this.yToPrice(this.hy).toFixed(2), right + 5, this.hy); }
        c.setLineDash([]);
      }
    }
    _path(vals, color, width, dash, map) {
      const c = this.ctx; c.beginPath(); let s = false;
      vals.forEach((v, i) => { if (v == null) return; const x = this.xOf(i), y = map ? map(v) : this.yOf(v); s ? c.lineTo(x, y) : (c.moveTo(x, y), s = true); });
      c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash || []); c.lineJoin = "round"; c.stroke(); c.setLineDash([]);
    }
    _renderPane(C, closes) {
      const c = this.ctx, L = this.layout, o = this.o;
      const pt = L.paneTop, ph = L.paneH;
      c.fillStyle = C.grid; c.fillRect(L.left, pt - 6, L.right - L.left, 1);
      c.font = "bold 11px " + css("--font-body"); c.fillStyle = C.muted; c.textAlign = "left";
      if (o.pane === "rsi") {
        const r = TA().rsi(closes, o.rsiPeriod || 14);
        const map = v => pt + (100 - v) / 100 * ph;
        c.fillStyle = hexA(C.brand, .08); c.fillRect(L.left, map(70), L.right - L.left, map(30) - map(70));
        [70, 50, 30].forEach(v => { c.strokeStyle = v === 50 ? C.grid : v === 70 ? hexA(C.down, .6) : hexA(C.up, .6); c.setLineDash([4, 4]); c.beginPath(); c.moveTo(L.left, map(v) + .5); c.lineTo(L.right, map(v) + .5); c.stroke(); c.setLineDash([]); c.fillStyle = C.muted; c.font = "11px " + css("--font-mono"); c.fillText(v, L.right + 6, map(v)); });
        this._path(r, C.brand, 1.8, null, map);
        c.fillStyle = C.ink; c.font = "bold 11px " + css("--font-body"); c.fillText("RSI(" + (o.rsiPeriod || 14) + ")", L.left + 6, pt + 8);
        this._paneVals = i => r[i] != null ? "RSI " + r[i].toFixed(1) : "";
      } else if (o.pane === "custom" && o.paneSeries) {
        let lo = Infinity, hi = -Infinity;
        if (o.paneRange) { lo = o.paneRange[0]; hi = o.paneRange[1]; }
        else o.paneSeries.forEach(sr => sr.vals.forEach(v => { if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }));
        if (hi === lo) hi = lo + 1;
        const map = v => pt + (hi - v) / (hi - lo) * ph;
        (o.paneLevels || []).forEach(v => { c.strokeStyle = C.grid; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(L.left, map(v) + .5); c.lineTo(L.right, map(v) + .5); c.stroke(); c.setLineDash([]); c.fillStyle = C.muted; c.font = "11px " + css("--font-mono"); c.fillText(v, L.right + 6, map(v)); });
        o.paneSeries.forEach(sr => this._path(sr.vals, sr.color || C.brand, sr.width || 1.8, sr.dash, map));
        c.fillStyle = C.ink; c.font = "bold 11px " + css("--font-body"); c.fillText(o.paneTitle || "", L.left + 6, pt + 8);
        this._paneVals = i => o.paneSeries.map(sr => sr.vals[i] != null ? `${sr.name || ""} ${sr.vals[i].toFixed(Math.abs(sr.vals[i]) > 1000 ? 0 : 2)}` : "").join(" · ");
      } else if (o.pane === "macd") {
        const m = TA().macd(closes);
        let mx = 0; [m.line, m.signal, m.hist].forEach(a => a.forEach(v => { if (v != null) mx = Math.max(mx, Math.abs(v)); }));
        mx = mx || 1; const map = v => pt + ph / 2 - v / mx * ph / 2 * .92;
        m.hist.forEach((v, i) => { if (v == null) return; c.fillStyle = hexA(v >= 0 ? C.up : C.down, .55); const y0 = map(0), y1 = map(v); c.fillRect(this.xOf(i) - L.step * .33, Math.min(y0, y1), Math.max(1, L.step * .66), Math.abs(y1 - y0)); });
        c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L.left, map(0)); c.lineTo(L.right, map(0)); c.stroke();
        this._path(m.line, C.brand, 1.8, null, map); this._path(m.signal, C.gold, 1.6, null, map);
        c.fillStyle = C.ink; c.fillText("MACD(12,26,9)", L.left + 6, pt + 8);
        this._paneVals = i => m.line[i] != null ? `MACD ${m.line[i].toFixed(2)} · Signal ${m.signal[i] != null ? m.signal[i].toFixed(2) : "–"}` : "";
      }
    }
  }

  function niceTicks(min, max, n) {
    const span = max - min; if (span <= 0) return [min];
    const raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const st = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= raw) || raw;
    const out = []; for (let v = Math.ceil(min / st) * st; v <= max; v += st) out.push(+v.toFixed(10));
    return out;
  }
  function hexA(col, a) {
    col = col.trim();
    if (col.startsWith("#")) {
      let h = col.slice(1); if (h.length === 3) h = h.split("").map(x => x + x).join("");
      const n = parseInt(h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
    }
    return col;
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* simple XY line chart for calculators (compounding etc.) */
  class LineChart {
    constructor(container, opts) {
      this.box = typeof container === "string" ? document.querySelector(container) : container;
      this.box.classList.add("chart-box");
      this.canvas = document.createElement("canvas"); this.tip = document.createElement("div"); this.tip.className = "chart-tip";
      this.box.append(this.canvas, this.tip); this.ctx = this.canvas.getContext("2d");
      this.o = Object.assign({ series: [], xLabel: "", yFmt: v => v.toFixed(0), xFmt: v => v, zeroLine: false, bars: false, vlines: [] }, opts);
      new ResizeObserver(() => this.resize()).observe(this.box);
      document.addEventListener("themechange", () => this.render());
      this.canvas.addEventListener("mousemove", e => { const r = this.canvas.getBoundingClientRect(); this.mx = e.clientX - r.left; this.render(); });
      this.canvas.addEventListener("mouseleave", () => { this.mx = null; this.tip.style.opacity = 0; this.render(); });
      this.resize();
    }
    update(p) { Object.assign(this.o, p); this.render(); }
    resize() { const w = this.box.clientWidth, h = this.box.clientHeight; if (!w) return; const d = Math.min(devicePixelRatio || 1, 2); this.canvas.width = w * d; this.canvas.height = h * d; this.ctx.setTransform(d, 0, 0, d, 0, 0); this.W = w; this.H = h; this.render(); }
    render() {
      const c = this.ctx, o = this.o, W = this.W, H = this.H; if (!W) return;
      const C = { bg: css("--chart-bg"), grid: css("--chart-grid"), muted: css("--muted"), ink: css("--ink") };
      c.clearRect(0, 0, W, H); c.fillStyle = C.bg; c.fillRect(0, 0, W, H);
      if (!o.series.length) return;
      const L = 64, R = W - 14, T = 16, B = H - 30;
      let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
      o.series.forEach(s => s.pts.forEach(([x, y]) => { xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); }));
      if (o.yMin !== undefined) ymin = Math.min(ymin, o.yMin);
      const pad = (ymax - ymin) * .08 || 1; ymax += pad; if (o.yMin === undefined) ymin -= pad;
      const X = x => L + (x - xmin) / (xmax - xmin || 1) * (R - L), Y = y => T + (ymax - y) / (ymax - ymin) * (B - T);
      c.font = "11px " + css("--font-mono"); c.fillStyle = C.muted; c.strokeStyle = C.grid; c.textBaseline = "middle";
      niceTicks(ymin, ymax, 5).forEach(t => { c.beginPath(); c.moveTo(L, Y(t) + .5); c.lineTo(R, Y(t) + .5); c.stroke(); c.textAlign = "right"; c.fillText(o.yFmt(t), L - 6, Y(t)); });
      c.textAlign = "center"; niceTicks(xmin, xmax, Math.min(10, Math.round((R - L) / 70))).forEach(t => c.fillText(o.xFmt(t), X(t), B + 14));
      if (o.zeroLine && ymin < 0 && ymax > 0) { c.strokeStyle = C.muted; c.lineWidth = 1.5; c.beginPath(); c.moveTo(L, Y(0)); c.lineTo(R, Y(0)); c.stroke(); }
      o.vlines.forEach(v => { c.strokeStyle = v.color; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(v.x), T); c.lineTo(X(v.x), B); c.stroke(); c.setLineDash([]); if (v.label) { c.fillStyle = v.color; c.textAlign = "left"; c.font = "bold 11px " + css("--font-body"); c.fillText(v.label, X(v.x) + 4, T + 8); } });
      o.series.forEach(s => {
        if (s.fill) {
          c.beginPath(); s.pts.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)));
          const base = Y(Math.max(ymin, Math.min(ymax, s.fillTo === undefined ? ymin : s.fillTo)));
          c.lineTo(X(s.pts[s.pts.length - 1][0]), base); c.lineTo(X(s.pts[0][0]), base); c.closePath(); c.fillStyle = hexA(s.color, .14); c.fill();
        }
        c.beginPath(); s.pts.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)));
        c.strokeStyle = s.color; c.lineWidth = s.width || 2.5; c.setLineDash(s.dash || []); c.lineJoin = "round"; c.stroke(); c.setLineDash([]);
      });
      if (this.mx != null && this.mx > L && this.mx < R) {
        const xv = xmin + (this.mx - L) / (R - L) * (xmax - xmin);
        c.strokeStyle = C.muted; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(this.mx, T); c.lineTo(this.mx, B); c.stroke(); c.setLineDash([]);
        let html = `<b>${o.xLabel} ${o.xFmt(Math.round(xv * 100) / 100)}</b>`;
        o.series.forEach(s => {
          if (s.noTip) return;
          let best = s.pts[0]; s.pts.forEach(p => { if (Math.abs(p[0] - xv) < Math.abs(best[0] - xv)) best = p; });
          c.fillStyle = s.color; c.beginPath(); c.arc(X(best[0]), Y(best[1]), 4, 0, 7); c.fill();
          html += `<br><span style="color:${s.color}">●</span> ${s.name}: ${o.yFmt(best[1])}`;
        });
        this.tip.innerHTML = html; this.tip.style.opacity = 1; const tw = this.tip.offsetWidth;
        this.tip.style.left = (this.mx + 12 + tw > W ? this.mx - tw - 12 : this.mx + 12) + "px"; this.tip.style.top = "10px";
      }
    }
  }

  /* mini static SVG of a few candles. cs: [{o,h,l,c}] in any price units */
  function candleSVG(cs, opt) {
    opt = Object.assign({ w: 160, h: 120, trend: null }, opt);
    let mn = Infinity, mx = -Infinity; cs.forEach(k => { mn = Math.min(mn, k.l); mx = Math.max(mx, k.h); });
    const pad = (mx - mn) * .12 || 1; mn -= pad; mx += pad;
    const Y = v => 8 + (mx - v) / (mx - mn) * (opt.h - 16);
    const step = opt.w / (cs.length + 1), bw = Math.min(26, step * .6);
    let s = `<svg viewBox="0 0 ${opt.w} ${opt.h}" class="illus" role="img" aria-label="candles">`;
    if (opt.trend) s += `<path d="M6 ${opt.trend === "down" ? 14 : opt.h - 14} L ${opt.w - 6} ${opt.trend === "down" ? opt.h - 14 : 14}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 4" fill="none" opacity=".5"/>`;
    cs.forEach((k, i) => {
      const x = step * (i + 1), up = k.c >= k.o, col = k.col || (up ? "var(--up)" : "var(--down)");
      const y1 = Y(Math.max(k.o, k.c)), y2 = Y(Math.min(k.o, k.c));
      s += `<line x1="${x}" x2="${x}" y1="${Y(k.h)}" y2="${Y(k.l)}" stroke="${col}" stroke-width="2.5" stroke-linecap="round" opacity="${k.dim ? .35 : 1}"/>`;
      s += `<rect x="${x - bw / 2}" y="${y1}" width="${bw}" height="${Math.max(2, y2 - y1)}" rx="2" fill="${col}" opacity="${k.dim ? .35 : 1}"/>`;
    });
    return s + "</svg>";
  }

  window.SS = window.SS || {};
  window.SS.candleSVG = candleSVG;
  window.SS.Chart = Chart;
  window.SS.LineChart = LineChart;
  window.SS.hexA = hexA;
})();
