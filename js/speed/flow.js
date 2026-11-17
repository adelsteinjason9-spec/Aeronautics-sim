/* High-Speed & Takeoff Lab: shared compressible-flow helpers, the Mach-wave hero and the area–velocity duct.
   Regime boundaries are the ones on the Transonic Flight lecture slide (0.3, ~0.75, 1.2, 5).
   The duct uses quasi-1-D isentropic flow (γ = 1.4): dA/A = (M² − 1) dV/V. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const S = (ASL.speed = ASL.speed || {});
  const $ = (id) => document.getElementById(id);

  S.mu = (M) => Math.asin(1 / M); // Mach angle
  S.Tratio = (M) => 1 / (1 + 0.2 * M * M); // T/T0
  S.areaRatio = (M) => (1 / M) * Math.pow((1 + 0.2 * M * M) / 1.2, 3); // A/A*
  S.machFromArea = function (ar, supersonic) { // invert A/A* on one branch
    let lo = supersonic ? 1 : 0.01, hi = supersonic ? 12 : 1;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; ((S.areaRatio(m) > ar) === supersonic) ? (hi = m) : (lo = m); }
    return (lo + hi) / 2;
  };
  S.REGIMES = [
    { id: 'inc', name: 'Incompressible', range: 'M < 0.3', hi: 0.3, note: 'Not truly incompressible, but density changes are small enough to ignore. Bernoulli and continuity work as written.' },
    { id: 'sub', name: 'Subsonic', range: '0.3 < M < ~0.75', hi: 0.75, note: 'Compressibility matters, but the flow is below Mach 1 everywhere on the airplane.' },
    { id: 'tran', name: 'Transonic', range: '~0.75 < M < 1.2', hi: 1.2, note: 'A mixture of subsonic and supersonic flow. Shock waves form on the airplane and drag rises sharply.' },
    { id: 'sup', name: 'Supersonic', range: 'M > 1.2', hi: 5, note: 'All of the flow is supersonic. Heating is not yet a huge factor.' },
    { id: 'hyp', name: 'Hypersonic', range: 'M > 5', hi: Infinity, note: 'Heating and ionization effects become important.' },
  ];
  S.regime = (M) => S.REGIMES.find((r) => M < r.hi);
  S.readouts = (el, rows) => { el.innerHTML = rows.map(([k, v, cls]) => `<div class="readout${cls ? ' ' + cls : ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join(''); };
  S.html = (t) => t
    .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
    .replace(/([A-Za-zαβδηρσθμΛ∞)ṁẆ])_\{([^}]+)\}/g, '$1<sub>$2</sub>')
    .replace(/([A-Za-zαβδηρσθμΛ∞)ṁẆ])_([A-Za-z0-9]+(?:,[A-Za-z0-9]+)?)/g, '$1<sub>$2</sub>');
  S.scroll = (id) => $(id).scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  S.pill = (el, cls, txt) => { el.className = 'pill ' + cls; el.innerHTML = txt; };

  /* ---------------- hero: pressure waves from a moving source ---------------- */
  (function () {
    const cvs = $('mw-canvas');
    if (!cvs) return;
    const st = { M: 0.6, h: 30000, phase: 0.5 };
    const bar = $('mw-bar');
    bar.innerHTML = S.REGIMES.map((r) => `<span data-id="${r.id}"><b>${r.name}</b><i>${r.range}</i></span>`).join('');
    ASL.range('mw-m', (x) => `M ${x.toFixed(2)}`, (x) => { st.M = x; upd(); });
    ASL.range('mw-h', (x) => `${x.toLocaleString()} ft`, (x) => { st.h = x; upd(); });
    const vw = ASL.view(cvs, draw);
    vw.animating = !ASL.reducedMotion;
    vw.tick = (dt) => { st.phase = (st.phase + dt * 0.22) % 1; };
    function upd() {
      const r = S.regime(st.M), atm = A.atmEng(st.h), V = st.M * atm.a;
      for (const s of bar.children) s.classList.toggle('on', s.dataset.id === r.id);
      S.readouts($('mw-read'), [
        ['Flow regime', `${r.name} (${r.range})`],
        ['Speed of sound at ' + st.h.toLocaleString() + ' ft', `${atm.a.toFixed(0)} ft/s (${(atm.a / A.KT).toFixed(0)} kt), T = ${atm.T.toFixed(0)} °R`],
        ['True airspeed V = M·a', `${V.toFixed(0)} ft/s (${(V / A.KT).toFixed(0)} kt)`],
        ['Mach angle μ = sin⁻¹(1/M)', st.M > 1 ? `${(S.mu(st.M) / ASL.DEG).toFixed(1)}°` : 'none: no Mach cone below M 1'],
      ]);
      $('mw-note').innerHTML = `<b>${r.name}.</b> ${r.note} ` + (st.M < 1
        ? 'Pressure waves travel at the speed of sound, faster than the source, so they run ahead and “warn” the air that it is coming.'
        : st.M < 1.03 ? 'The source moves as fast as its own pressure waves, so they pile up into one strong front right at the nose.'
          : 'The source outruns its own pressure waves. They can only pile up along a cone behind it, the Mach cone; air ahead of the cone has no warning at all.');
      vw.invalidate();
    }
    function draw(ctx, w, h) {
      const M = st.M, cy = h / 2, sx = w * (M < 1 ? 0.42 : 0.16), N = 9;
      let R = h * 0.46; // radius of the oldest wave
      const reach = (M + 1) * R; // how far downstream the oldest wave reaches
      if (sx + reach > w - 8) R *= (w - 8 - sx) / reach;
      const acc = ASL.tok('--accent');
      ctx.lineWidth = 1.4;
      for (let k = 0; k < N; k++) {
        const t = (k + st.phase) / N;
        ctx.strokeStyle = ASL.rgba('--accent', 0.75 * (1 - t) + 0.12);
        ctx.beginPath(); ctx.arc(sx + M * R * t, cy, R * t, 0, 2 * Math.PI); ctx.stroke();
      }
      ctx.font = ASL.font(10.5, 'mono', 700);
      if (M > 1) { // Mach cone and angle
        const mu = S.mu(M), L = Math.min((w - sx) / Math.cos(mu), 2 * w);
        ctx.strokeStyle = ASL.tok('--ink'); ctx.lineWidth = 2;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx, cy); ctx.lineTo(sx + L * Math.cos(mu), cy + s * L * Math.sin(mu)); ctx.stroke(); }
        ctx.strokeStyle = ASL.tok('--ink-3'); ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(sx, cy); ctx.lineTo(w - 6, cy); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = ASL.tok('--ink'); ctx.beginPath(); ctx.arc(sx, cy, 54, -mu, 0); ctx.stroke();
        ctx.fillStyle = ASL.tok('--ink'); ctx.textAlign = 'left';
        ctx.fillText(`μ = ${(mu / ASL.DEG).toFixed(1)}°`, sx + 60, cy - 6 - Math.min(16, 54 * Math.sin(mu) * 0.5));
        ctx.fillStyle = ASL.tok('--ink-2'); ctx.fillText('Mach cone', sx + L * 0.42 * Math.cos(mu) + 8, cy - L * 0.42 * Math.sin(mu) - 6);
        ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'left'; ctx.font = ASL.font(10, 'mono', 400);
        ctx.fillText('zone of silence: no', 8, 16); ctx.fillText('warning of the source', 8, 29);
      }
      // the source and its direction of travel
      ctx.fillStyle = ASL.tok('--ink');
      ctx.beginPath(); ctx.moveTo(sx - 11, cy); ctx.lineTo(sx + 7, cy - 5); ctx.lineTo(sx + 7, cy + 5); ctx.closePath(); ctx.fill();
      ASL.arrow(ctx, sx - 16, cy + 22, sx - 16 - 34, cy + 22, acc, 2, 7);
      ctx.fillStyle = acc; ctx.textAlign = 'right'; ctx.font = ASL.font(10.5, 'mono', 700);
      ctx.fillText(`V = ${M.toFixed(2)}a`, sx - 16, cy + 40);
    }
    upd();
  })();

  /* ---------------- area–velocity relationship ---------------- */
  (function () {
    const cvs = $('du-canvas');
    if (!cvs) return;
    const st = { M: 0.5, shape: 'conv', r: 1.3 };
    ASL.range('du-m', (x) => `M ${x.toFixed(2)} (${x < 1 ? 'subsonic' : 'supersonic'})`, (x) => { st.M = Math.abs(x - 1) < 0.04 ? (x < 1 ? 0.96 : 1.04) : x; upd(); });
    ASL.range('du-ar', (x) => `${Math.round((x - 1) * 100)}%`, (x) => { st.r = x; upd(); });
    ASL.seg($('du-shape'), (v) => { st.shape = v; upd(); });
    const vw = ASL.view(cvs, draw);
    let sol = null;
    function solve() {
      const sup = st.M > 1, a1 = S.areaRatio(st.M); // inlet A/A*
      let ratio = st.shape === 'conv' ? 1 / st.r : st.r, choked = false; // exit area / inlet area
      if (a1 * ratio < 1.0005) { ratio = 1.0005 / a1; choked = true; } // cannot shrink past the sonic area
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const s = i / 40, e = s * s * (3 - 2 * s), ar = 1 + (ratio - 1) * e, M = S.machFromArea(a1 * ar, sup), T = S.Tratio(M);
        pts.push({ s, ar, M, T, V: M * Math.sqrt(T), P: Math.pow(T, 3.5), rho: Math.pow(T, 2.5) });
      }
      return { pts, in: pts[0], out: pts[40], choked, ratio, sup };
    }
    function upd() {
      sol = solve();
      const a = sol.in, b = sol.out, pct = (x, y) => { const d = (y / x - 1) * 100; return `<b class="${d > 0 ? 'c-inc' : 'c-dec'}">${d > 0 ? '↑' : '↓'} ${Math.abs(d).toFixed(0)}%</b>`; };
      const faster = b.V > a.V;
      S.readouts($('du-read'), [
        ['Mach number', `${a.M.toFixed(2)} → ${b.M.toFixed(2)}`],
        ['Velocity', pct(a.V, b.V)], ['Pressure', pct(a.P, b.P)], ['Density', pct(a.rho, b.rho)], ['Temperature', pct(a.T, b.T)],
      ]);
      S.pill($('du-pill'), faster ? 'stable' : 'marginal', `${sol.sup ? 'Supersonic' : 'Subsonic'} flow, area ${st.shape === 'conv' ? 'shrinks' : 'grows'}: velocity ${faster ? 'increases' : 'decreases'}`);
      $('du-note').innerHTML = (sol.sup
        ? `Supersonic: the density changes faster than the velocity, so the flow does the opposite of what continuity alone suggests. ${st.shape === 'conv' ? 'Squeezing it slows it down and raises its pressure.' : 'Giving it room lets it expand, speed up and drop in pressure. This is why a rocket nozzle flares outward.'}`
        : `Subsonic: density barely changes, so continuity (ρAV = constant) rules. ${st.shape === 'conv' ? 'A smaller area forces a higher velocity and a lower pressure, as in a venturi.' : 'A larger area lets the flow slow down and recover pressure, as in a diffuser.'}`)
        + (sol.choked ? ' <b class="c-marginal">The area change was capped where the flow reaches Mach 1: a duct cannot shrink past the sonic (throat) area without changing the flow upstream.</b>' : '');
      vw.invalidate();
    }
    function draw(ctx, w, h) {
      if (!sol) return;
      const x0 = 46, x1 = w - 46, cy = h / 2, big = Math.max(1, sol.ratio), h1 = (h * 0.34) / big; // inlet half-height
      const X = (s) => x0 + (x1 - x0) * s, vmax = Math.max(...sol.pts.map((p) => p.V));
      // walls
      ctx.beginPath();
      sol.pts.forEach((p, i) => (i ? ctx.lineTo(X(p.s), cy - h1 * p.ar) : ctx.moveTo(X(p.s), cy - h1 * p.ar)));
      for (let i = 40; i >= 0; i--) ctx.lineTo(X(sol.pts[i].s), cy + h1 * sol.pts[i].ar);
      ctx.closePath(); ctx.fillStyle = ASL.rgba('--accent', 0.1); ctx.fill();
      ctx.strokeStyle = ASL.tok('--ink'); ctx.lineWidth = 2.4;
      for (const sgn of [-1, 1]) { ctx.beginPath(); sol.pts.forEach((p, i) => (i ? ctx.lineTo(X(p.s), cy + sgn * h1 * p.ar) : ctx.moveTo(X(p.s), cy + sgn * h1 * p.ar))); ctx.stroke(); }
      // velocity arrows at seven stations, length ∝ V
      const acc = ASL.tok('--accent'), seg = (x1 - x0) / 7;
      for (let k = 0; k < 7; k++) {
        const p = sol.pts[Math.round(((k + 0.5) / 7) * 40)], len = seg * 0.82 * (p.V / vmax), xm = X(p.s);
        for (const fy of [-0.5, 0, 0.5]) ASL.arrow(ctx, xm - len / 2, cy + fy * h1 * p.ar, xm + len / 2, cy + fy * h1 * p.ar, acc, fy === 0 ? 2.4 : 1.5, 7);
      }
      ctx.font = ASL.font(10.5, 'mono', 700); ctx.fillStyle = ASL.tok('--ink-2');
      ctx.textAlign = 'left'; ctx.fillText(`M ${sol.in.M.toFixed(2)}`, 4, cy + 4);
      ctx.textAlign = 'right'; ctx.fillText(`M ${sol.out.M.toFixed(2)}`, w - 4, cy + 4);
      ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(10, 'mono', 400); ctx.textAlign = 'center';
      ctx.fillText('arrow length shows velocity', w / 2, h - 8);
    }
    upd();
  })();
})();
