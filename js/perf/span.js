/* Spanwise loading: elliptic lift minus wing, fuel and engine weight → shear and bending along the half span. */
(function () {
  'use strict';
  const ASL = window.ASL;
  const cv = document.getElementById('sp-canvas');
  if (!cv) return;
  const W = 500000, s = 100, lam = 0.25, WS = 50000, WE = 20000, FMAX = 200000, ETA_F = 0.8, N = 240;
  const st = { n: 1, eng: 0.33, fuel: 0.7, taxi: false };
  ASL.range('sp-n', (x) => `${x.toFixed(1)}g`, (x) => { st.n = x; upd(); });
  ASL.range('sp-eng', (x) => (x < 0.02 ? 'on the fuselage' : `${x.toFixed(2)} of semispan (${Math.round(x * s)} ft)`), (x) => { st.eng = x; upd(); });
  ASL.range('sp-fuel', (x) => `${x}% (${Math.round((x / 100) * FMAX).toLocaleString()} lb)`, (x) => { st.fuel = x / 100; upd(); });
  ASL.seg(document.getElementById('sp-case'), (v) => { st.taxi = v === 'taxi'; upd(); });
  const pill = document.getElementById('sp-pill'), readEl = document.getElementById('sp-read');
  const vw = ASL.view(cv, draw);

  const chord = (e) => 1 - (1 - lam) * e;
  const cInt = (1 + lam) / 2;
  let fInt = 0; for (let i = 0; i < 400; i++) { const e = ((i + 0.5) / 400) * ETA_F; fInt += chord(e) ** 2 * (ETA_F / 400); }

  function solve(o) {
    const n = o.n, eta = Array.from({ length: N + 1 }, (_, i) => i / N), de = 1 / N;
    const lift = eta.map((e) => (o.taxi ? 0 : ((4 / Math.PI) * (n * W / 2) / s) * Math.sqrt(Math.max(0, 1 - e * e))));
    const wst = eta.map((e) => (WS / 2) / (s * cInt) * chord(e));
    const wf = eta.map((e) => (e <= ETA_F ? ((o.fuel * FMAX) / 2) / (s * fInt) * chord(e) ** 2 : 0));
    const g = n; // load factor multiplies inertia in flight; on the ground it acts as the bump factor
    const p = eta.map((_, i) => lift[i] - g * (wst[i] + wf[i]));
    const engOn = o.eng >= 0.02, Pe = engOn ? -g * WE : 0;
    const V = new Array(N + 1).fill(0), M = new Array(N + 1).fill(0);
    for (let i = N - 1; i >= 0; i--) {
      V[i] = V[i + 1] + 0.5 * (p[i] + p[i + 1]) * de * s;
      if (engOn && eta[i] < o.eng && eta[i + 1] >= o.eng) V[i] += Pe;
    }
    for (let i = N - 1; i >= 0; i--) M[i] = M[i + 1] + 0.5 * (V[i] + V[i + 1]) * de * s;
    return { eta, lift, wst, wf, p, V, M, Pe, engOn };
  }

  let cur, ref;
  function upd() {
    cur = solve(st);
    ref = solve({ ...st, fuel: 0, eng: 0 });
    const Mr = cur.M[0], Mref = ref.M[0];
    const rows = [
      ['Root shear', `${Math.round(cur.V[0]).toLocaleString()} lb`],
      ['Root bending moment', `${(Mr / 1e6).toFixed(2)} × 10⁶ ft·lb`],
      ['Same wing, nothing hung on it', `${(Mref / 1e6).toFixed(2)} × 10⁶ ft·lb`],
      ['Weight on each wing', `${Math.round(WS / 2 + (st.fuel * FMAX) / 2 + (cur.engOn ? WE : 0)).toLocaleString()} lb`],
    ];
    if (!st.taxi) rows.push(['Bending relief', `${(((Mref - Mr) / Mref) * 100).toFixed(0)}%`]);
    readEl.innerHTML = rows.map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    if (st.taxi) { pill.className = 'pill marginal'; pill.textContent = `Taxiing: no lift, the root bends down (${(Mr / 1e6).toFixed(1)} × 10⁶ ft·lb)`; }
    else { pill.className = 'pill stable'; pill.textContent = `In flight: ${(((Mref - Mr) / Mref) * 100).toFixed(0)}% less root bending than a bare wing`; }
    vw.invalidate();
  }

  function draw(ctx, w, h) {
    if (!cur) return;
    const px = 58, pw = w - px - 14, gap = 12, top = 8, bottom = 26;
    const ph = (h - top - bottom - 2 * gap) / 3;
    const xr = [0, 1];
    const panel = (i) => top + i * (ph + gap);
    const fmtK = (v) => `${Math.round(v / 1000)}k`;
    // 1) load intensity
    const lMax = Math.max(...cur.lift, ...ref.lift, 1), wMax = Math.max(...cur.eta.map((_, i) => st.n * (cur.wst[i] + cur.wf[i])));
    const y1 = [-Math.max(wMax * 1.3, lMax * 0.25), Math.max(lMax * 1.15, wMax * 0.3)];
    ASL.chart(ctx, {
      x: px, y: panel(0), w: pw, h: ph, xr, yr: y1, xTicks: [0, 0.25, 0.5, 0.75, 1], hideXLabels: true, yTicks: ASL.niceTicks(y1[0], y1[1], 3), xZero: true,
      yLabel: 'load per ft of span (lb/ft)', yFmt: fmtK,
      series: [
        { pts: cur.eta.map((e, i) => [e, cur.lift[i]]), color: ASL.tok('--ind'), width: 2 },
        { pts: cur.eta.map((e, i) => [e, -st.n * (cur.wst[i] + cur.wf[i])]), color: ASL.tok('--par'), width: 2 },
        { pts: cur.eta.map((e, i) => [e, cur.p[i]]), color: ASL.tok('--ink'), width: 2.2 },
      ],
      after: (c, X, Y) => {
        c.font = ASL.font(10, 'mono', 700); c.textAlign = 'left';
        if (cur.engOn) {
          const x = X(st.eng), y0 = Y(0), len = Math.min(ph * 0.45, 26 + 10 * st.n);
          ASL.arrow(c, x, y0, x, y0 + len, ASL.tok('--par'), 2.4, 8);
          c.fillStyle = ASL.tok('--par'); c.fillText(`engine ${fmtK(st.n * WE)} lb`, x + 6, y0 + len - 2);
        }
      },
    });
    // 2) shear
    const vAll = [...cur.V, ...ref.V], y2 = [Math.min(0, ...vAll) * 1.15 - 1, Math.max(0, ...vAll) * 1.15 + 1];
    ASL.chart(ctx, {
      x: px, y: panel(1), w: pw, h: ph, xr, yr: y2, xTicks: [0, 0.25, 0.5, 0.75, 1], hideXLabels: true, yTicks: ASL.niceTicks(y2[0], y2[1], 3), xZero: true,
      yLabel: 'shear force (lb)', yFmt: fmtK,
      series: [
        { pts: ref.eta.map((e, i) => [e, ref.V[i]]), color: ASL.rgba('--ink-3', 0.8), width: 1.4, dash: [5, 4] },
        { pts: cur.eta.map((e, i) => [e, cur.V[i]]), color: ASL.tok('--shear'), width: 2.4 },
      ],
    });
    // 3) bending
    const mAll = [...cur.M, ...ref.M], y3 = [Math.min(0, ...mAll) * 1.15 - 1, Math.max(0, ...mAll) * 1.15 + 1];
    ASL.chart(ctx, {
      x: px, y: panel(2), w: pw, h: ph, xr, yr: y3, xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: ASL.niceTicks(y3[0], y3[1], 3), xZero: true,
      xLabel: 'spanwise station 2y/b (root → tip)', yLabel: 'bending moment (ft·lb)', yFmt: (v) => `${(v / 1e6).toFixed(1)}M`, xFmt: (v) => v.toFixed(2),
      series: [
        { pts: ref.eta.map((e, i) => [e, ref.M[i]]), color: ASL.rgba('--ink-3', 0.8), width: 1.4, dash: [5, 4] },
        { pts: cur.eta.map((e, i) => [e, cur.M[i]]), color: ASL.tok('--accent'), width: 2.6 },
      ],
    });
  }
  upd();
})();
