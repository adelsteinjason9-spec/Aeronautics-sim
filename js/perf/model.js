/* Shared performance model for the Performance & Structures Lab.
   SLUF: T_R = D = qSC_D0 + kW²/(qS), P_R = T_R·V.
   Available (lecture's simplified models): jet T_A = T_A,SL·σ (constant with V);
   prop P_A = η_p·P_shaft,SL·σ (constant with V), T_A = P_A/V. σ = ρ/ρ_SL. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const P = (ASL.perf = ASL.perf || {});
  P.RHO_SL = A.atmEng(0).rho;
  P.HP = 550; // ft·lb/s per hp

  P.AIRCRAFT = [
    { id: 'c172', name: 'Cessna 172', kind: 'prop', W: 2200, Wmin: 1600, Wmax: 2550, S: 174, cd0: 0.032, k: 0.058, clmax: 1.6, shp: 160, eta: 0.8,
      note: 'Drag polar from the lecture table (Brandt). 160 shp and η<sub>p</sub> = 0.8 are typical values for a 172 engine and propeller.' },
    { id: 't38', name: 'T-38', kind: 'jet', W: 12000, Wmin: 8000, Wmax: 13000, S: 170, cd0: 0.019, k: 1 / (Math.PI * 0.606 * 3.75), clmax: 0.9, tsl: 3540,
      note: 'Numbers from the lecture example (slide 27). The 3,540 lb sea-level thrust is treated as the whole airplane’s thrust, no afterburner.' },
    { id: 'crj', name: 'CRJ-200', kind: 'jet', W: 51000, Wmin: 32000, Wmax: 53000, S: 520, cd0: 0.022, k: 1 / (Math.PI * 0.8 * 9.3), clmax: 1.4, tsl: 17460,
      note: 'Weight and thrust (2 × 8,730 lb) from the lecture example (slide 42). C<sub>D0</sub>, e<sub>0</sub> and C<sub>L,max</sub> are estimates.' },
    { id: 'c295', name: 'C-295', kind: 'prop', W: 51150, Wmin: 32000, Wmax: 51150, S: 636, cd0: 0.030, k: 1 / (Math.PI * 0.8 * 11.3), clmax: 1.5, shp: 5290, eta: 0.8,
      note: 'Weight, power (2 × 2,645 shp) and η<sub>p</sub> from the lecture example (slide 42). C<sub>D0</sub>, e<sub>0</sub> and C<sub>L,max</sub> are estimates.' },
    { id: 'glider', name: 'Sailplane', kind: 'glider', W: 1000, Wmin: 700, Wmax: 1300, S: 150, cd0: 0.008, k: 0.0145, clmax: 1.4,
      note: 'A generic high-performance sailplane (AR ≈ 24): illustrative numbers, no engine.' },
  ];
  P.ac = (id) => P.AIRCRAFT.find((a) => a.id === id);

  /* Build a model for one aircraft at one condition.
     o: { h (ft), W (lb), thr (0..1), dirty (bool) } */
  P.model = function (ac, o = {}) {
    const h = o.h ?? 0, W = o.W ?? ac.W, thr = o.thr ?? 1;
    const atm = A.atmEng(h), rho = atm.rho, sigma = rho / P.RHO_SL;
    const cd0 = ac.cd0 * (o.dirty ? 1.6 : 1), k = ac.k, S = ac.S;
    const clmax = ac.clmax + (o.dirty ? 0.4 : 0);
    const q = (V) => 0.5 * rho * V * V;
    const m = { ac, h, W, thr, atm, rho, sigma, cd0, k, S, clmax, q };
    m.cl = (V) => W / (q(V) * S);
    m.Tpar = (V) => q(V) * S * cd0;
    m.Tind = (V) => (k * W * W) / (q(V) * S);
    m.TR = (V) => m.Tpar(V) + m.Tind(V);
    m.PR = (V) => m.TR(V) * V;
    m.Vfor = (cl) => Math.sqrt((2 * W) / (rho * S * cl));
    m.LDmax = 1 / (2 * Math.sqrt(k * cd0));
    m.clLD = Math.sqrt(cd0 / k);
    m.VLD = m.Vfor(m.clLD);
    m.TRmin = W / m.LDmax;
    m.clPR = Math.sqrt((3 * cd0) / k);
    m.VPR = m.Vfor(m.clPR);
    m.PRmin = m.PR(m.VPR);
    m.Vstall = m.Vfor(clmax);
    if (ac.kind === 'jet') {
      m.TAsl = ac.tsl * thr;
      m.TA = () => m.TAsl * sigma;
      m.PA = (V) => m.TA(V) * V;
    } else if (ac.kind === 'prop') {
      m.PAsl = ac.eta * ac.shp * P.HP * thr;
      m.PA = () => m.PAsl * sigma;
      m.TA = (V) => m.PA(V) / Math.max(V, 1);
    } else {
      m.TA = () => 0; m.PA = () => 0;
    }
    // Speeds where T_A = T_R (same as P_A = P_R): scan, then bisect each crossing
    const ex = (V) => m.TA(V) - m.TR(V);
    const roots = [];
    let prev = ex(5), Vp = 5;
    for (let V = 6; V <= 3000; V += 2) {
      const e = ex(V);
      if ((e >= 0) !== (prev >= 0)) {
        let lo = Vp, hi = V;
        for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; ((ex(mid) >= 0) === (prev >= 0)) ? (lo = mid) : (hi = mid); }
        roots.push((lo + hi) / 2);
      }
      prev = e; Vp = V;
    }
    m.Vmax = roots.length ? roots[roots.length - 1] : NaN;
    m.VminT = roots.length > 1 ? roots[0] : NaN;
    m.canFly = ac.kind !== 'glider' && isFinite(m.Vmax) && m.Vmax > m.Vstall;
    m.Vmin = m.canFly ? Math.max(m.Vstall, isFinite(m.VminT) ? m.VminT : 0) : NaN;
    m.vminBy = m.canFly ? (m.Vstall >= (m.VminT || 0) ? 'stall' : 'thrust') : '';
    // largest excess thrust and power inside the flyable band
    m.exT = { V: NaN, v: -Infinity }; m.exP = { V: NaN, v: -Infinity };
    if (m.canFly) {
      for (let V = m.Vmin; V <= m.Vmax; V += 0.5) {
        const et = ex(V), ep = et * V;
        if (et > m.exT.v) m.exT = { V, v: et };
        if (ep > m.exP.v) m.exP = { V, v: ep };
      }
    }
    m.mach = (V) => V / atm.a;
    return m;
  };

  /* Aircraft chip row helper. ids: which presets; onPick(ac). Returns { set(id) }. */
  P.chips = function (el, ids, onPick, current) {
    el.innerHTML = ids.map((id) => `<button type="button" class="chip" data-id="${id}" aria-pressed="${id === current}">${P.ac(id).name}</button>`).join('');
    const set = (id) => { for (const b of el.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.id === id)); };
    for (const b of el.querySelectorAll('.chip')) b.addEventListener('click', () => { set(b.dataset.id); onPick(P.ac(b.dataset.id)); });
    return { set };
  };

  /* number helpers */
  P.ft = (V) => `${V.toFixed(0)} ft/s`;
  P.kt = (V) => `${(V / A.KT).toFixed(0)} kt`;
  P.vBoth = (V) => (isFinite(V) ? `${V.toFixed(0)} ft/s (${(V / A.KT).toFixed(0)} kt)` : '—');
  P.lb = (x) => `${Math.round(x).toLocaleString()} lb`;
  P.hp = (x) => `${Math.round(x / P.HP).toLocaleString()} hp`;
  P.scroll = (id) => document.getElementById(id).scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
})();
