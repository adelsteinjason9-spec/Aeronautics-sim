/* Power-off glide: hodograph (sink rate vs horizontal speed) and glide path from the drag polar. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, P = ASL.perf;
  const c1 = document.getElementById('gl-hodo');
  if (!c1) return;
  const st = { ac: P.ac('c172'), h: 8000, t: 0.3 };
  let m = P.model(st.ac, { h: st.h });
  const span = () => [m.Vstall, Math.max(m.VLD * 2.2, m.Vstall * 2.4)];
  const V = (t = st.t) => { const [a, b] = span(); return a + (b - a) * t; };
  const vSl = ASL.range('gl-v', (x) => P.vBoth(V(x)), (x) => { st.t = x; upd(); });
  const hSl = ASL.range('gl-h', (x) => `${x.toLocaleString()} ft`, (x) => { st.h = x; m = P.model(st.ac, { h: st.h }); vSl.set(st.t); upd(); });
  const chips = P.chips(document.getElementById('gl-ac'), ['c172', 't38', 'crj', 'c295', 'glider'], (ac) => { st.ac = ac; m = P.model(ac, { h: st.h }); atLD(); upd(); }, 'c172');
  const readEl = document.getElementById('gl-read');
  const vh = ASL.view(c1, drawHodo), vp = ASL.view(document.getElementById('gl-path'), drawPath);
  const atLD = () => { const [a, b] = span(); st.t = ASL.clamp((m.VLD - a) / (b - a), 0, 1); vSl.set(st.t); };

  function glide(v) {
    const cl = m.cl(v), cd = m.cd0 + m.k * cl * cl, ld = cl / cd, g = Math.atan(1 / ld);
    return { cl, cd, ld, g, sink: v * Math.sin(g), hor: v * Math.cos(g) };
  }
  function upd() {
    const v = V(), g = glide(v), R = st.h * g.ld, best = glide(m.VLD), ms = glide(m.VPR);
    const rows = [
      ['C<sub>L</sub>, L/D', `${g.cl.toFixed(3)}, ${g.ld.toFixed(2)}`],
      ['Glide angle γ = tan⁻¹(1/(L/D))', `${(g.g / ASL.DEG).toFixed(2)}°`],
      ['Sink rate V sin γ', `${g.sink.toFixed(1)} ft/s (${(g.sink * 60).toFixed(0)} ft/min)`],
      ['Range h·(L/D)', `${Math.round(R).toLocaleString()} ft (${(R / 5280).toFixed(1)} mi)`],
      ['Time aloft ≈ h / sink rate', `${(st.h / g.sink / 60).toFixed(1)} min`],
      ['Best glide: V, γ, range', `${P.vBoth(m.VLD)}, ${(best.g / ASL.DEG).toFixed(2)}°, ${(st.h * m.LDmax / 5280).toFixed(1)} mi`],
      ['Minimum sink: V, sink rate', `${P.vBoth(m.VPR)}, ${ms.sink.toFixed(1)} ft/s`],
    ];
    if (v < m.Vstall * 1.001) rows.unshift(['Warning', '<b class="c-unstable">at stall speed</b>']);
    readEl.innerHTML = rows.map(([k, val]) => `<div class="readout"><span class="k">${k}</span><span class="v">${val}</span></div>`).join('');
    vh.invalidate(); vp.invalidate();
  }

  function drawHodo(ctx, w, h) {
    const [lo, hi] = span(), pts = [];
    for (let v = lo; v <= hi * 1.04; v += (hi - lo) / 200) { const g = glide(v); pts.push([g.hor, -g.sink]); }
    const xmax = hi * 1.08, ymax = Math.max(...pts.map((p) => -p[1])) * 1.1;
    const px = 50, py = 12, pw = w - px - 12, ph = h - py - 28;
    const best = glide(m.VLD), ms = glide(m.VPR), cur = glide(V());
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, xmax], yr: [-ymax, 0], yTicks: ASL.niceTicks(-ymax, 0, 4),
      xLabel: 'horizontal speed (ft/s)', yLabel: 'sink rate (ft/s), plotted downward', yFmt: (v) => Math.abs(v).toFixed(0),
      before: (c, X) => { c.fillStyle = ASL.rgba('--unstable', 0.07); c.fillRect(px, py, X(glide(m.Vstall).hor) - px, ph); },
      series: [{ pts, color: ASL.tok('--ink'), width: 2.6 }],
      after: (c, X, Y) => {
        c.font = ASL.font(10, 'mono', 700);
        const slope = best.sink / best.hor, xe = Math.min(xmax, ymax / slope);
        c.strokeStyle = ASL.tok('--accent'); c.lineWidth = 1.4; c.setLineDash([6, 4]);
        c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(xe), Y(-xe * slope)); c.stroke(); c.setLineDash([]);
        c.fillStyle = ASL.tok('--accent');
        c.beginPath(); c.arc(X(best.hor), Y(-best.sink), 5, 0, 2 * Math.PI); c.fill();
        c.textAlign = 'left'; c.fillText('best glide (L/D max): tangent', X(best.hor) + 8, Y(-best.sink) + 16);
        c.beginPath(); c.arc(X(ms.hor), Y(-ms.sink), 5, 0, 2 * Math.PI); c.fill();
        c.textAlign = 'center'; c.fillText('min sink', X(ms.hor), Y(-ms.sink) - 10);
        c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(X(cur.hor), Y(-cur.sink), 5, 0, 2 * Math.PI); c.fill();
        c.fillStyle = ASL.tok('--ink-3'); c.font = ASL.font(10, 'mono'); c.textAlign = 'right';
        c.fillText(`${st.ac.name} · ${st.h.toLocaleString()} ft`, px + pw - 4, py + ph - 24);
      },
    });
  }

  function drawPath(ctx, w, h) {
    const g = glide(V()), Rbest = st.h * m.LDmax, R = st.h * g.ld;
    const px = 12, py = 16, pw = w - 24, ph = h - py - 22;
    const X = (d) => px + (d / (Rbest * 1.05)) * pw, Y = (z) => py + ph - (z / st.h) * ph;
    ctx.strokeStyle = ASL.tok('--grid'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, Y(0)); ctx.lineTo(px + pw, Y(0)); ctx.stroke();
    ctx.fillStyle = ASL.rgba('--grid', 0.25); ctx.fillRect(px, Y(0), pw, 6);
    ctx.strokeStyle = ASL.tok('--accent'); ctx.setLineDash([6, 4]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(X(0), Y(st.h)); ctx.lineTo(X(Rbest), Y(0)); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = ASL.tok('--ink'); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(X(0), Y(st.h)); ctx.lineTo(X(R), Y(0)); ctx.stroke();
    ctx.fillStyle = ASL.tok('--ink'); ctx.beginPath(); ctx.arc(X(0), Y(st.h), 4, 0, 2 * Math.PI); ctx.fill();
    ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'right'; ctx.fillStyle = ASL.tok('--ink');
    ctx.fillText(`${(R / 5280).toFixed(1)} mi`, Math.min(X(R), px + pw) - 4, Y(0) - 6);
    ctx.fillStyle = ASL.tok('--accent'); ctx.fillText(`best ${(Rbest / 5280).toFixed(1)} mi`, X(Rbest) - 4, Y(0) - 20);
    const ex = (pw / (Rbest * 1.05)) / (ph / st.h);
    ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(10, 'mono'); ctx.textAlign = 'left';
    ctx.fillText(`${st.h.toLocaleString()} ft · vertical scale ×${(1 / ex).toFixed(0)}`, px + 8, py - 2);
  }

  P.loadGlide = (id) => {
    if (id === 'c172') { st.ac = P.ac('c172'); chips.set('c172'); st.h = 8000; hSl.set(8000); m = P.model(st.ac, { h: st.h }); atLD(); upd(); }
    P.scroll('glide');
  };
  atLD();
  upd();
})();
