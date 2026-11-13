/* Shared model for the Range & Climb Lab.
   Every aircraft comes from ASEN 2502 Practice Set 2 and keeps the units it is given in
   (English: lb, ft, s, slug; SI: N, m, s, kg), so the numbers match the hand solutions.
   Required (SLUF): T_R = qSC_D0 + kW²/(qS), P_R = T_R·V.
   Available (equation sheet): jet T_A = T_A,SL·σ; prop P_A = η_p·P_shaft,SL·σ, T_A = P_A/V.
   Range and endurance: the four equation-sheet forms (W1 = start weight, W2 = end weight). */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const R = (ASL.range = ASL.range || {});
  const loc = (x, d = 0) => x.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });

  /* ---------- unit systems ---------- */
  R.U = {
    eng: {
      id: 'eng', g: 32.2, rho0: A.atmEng(0).rho, atm: (h) => A.atmEng(h), hMax: 45000, hStep: 500,
      vU: 'ft/s', fU: 'lb', pU: 'hp', pDiv: 550, dU: 'nmi', dDiv: 6076, rocMul: 60, rocU: 'ft/min', service: 100 / 60,
      V: (v) => (isFinite(v) ? `${loc(v, 0)} ft/s (${loc(v / A.KT, 0)} kt)` : '—'),
      Vs: (v) => (isFinite(v) ? `${loc(v, 0)} ft/s` : '—'),
      F: (f) => `${loc(f, 0)} lb`,
      P: (p) => `${loc(p / 550, p / 550 < 100 ? 1 : 0)} hp`,
      H: (h) => `${loc(h, 0)} ft`,
      D: (d) => `${loc(d / 6076, 0)} nmi`,
      Dh: (d) => `${loc(d / 5280, 1)} mi`,
      roc: (r) => `${loc(r, 1)} ft/s (${loc(r * 60, 0)} ft/min)`,
    },
    si: {
      id: 'si', g: 9.80, rho0: A.atmSI(0).rho, atm: (h) => A.atmSI(h / 1000), hMax: 14000, hStep: 250,
      vU: 'm/s', fU: 'N', pU: 'kW', pDiv: 1000, dU: 'km', dDiv: 1000, rocMul: 1, rocU: 'm/s', service: 0.508,
      V: (v) => (isFinite(v) ? `${loc(v, 1)} m/s` : '—'),
      Vs: (v) => (isFinite(v) ? `${loc(v, 1)} m/s` : '—'),
      F: (f) => (Math.abs(f) >= 1e5 ? `${loc(f / 1000, 1)} kN` : `${loc(f, 0)} N`),
      P: (p) => (Math.abs(p) >= 1e8 ? `${loc(p / 1e6, 1)} MW` : `${loc(p / 1000, p < 1e5 ? 1 : 0)} kW`),
      H: (h) => `${loc(h / 1000, h % 1000 ? 2 : 0)} km`,
      D: (d) => `${loc(d / 1000, 0)} km`,
      Dh: (d) => `${loc(d / 1000, 1)} km`,
      roc: (r) => `${loc(r, 2)} m/s`,
    },
  };

  /* ---------- Practice Set 2 aircraft ----------
     clmax is NOT given in the practice set: the values are typical clean-wing guesses, used only to shade the
     stall region and to keep the best-angle climb speed realistic. */
  R.AIRCRAFT = [
    { id: 'sf50', name: 'Cirrus Vision Jet', kind: 'jet', u: 'eng', W: 6000, S: 195.7, b: 38.7, cd0: 0.025, e: 0.81, tsl: 1850, ct: 0.5, fuel: 1000, h: 10000, clmax: 1.5, ps: '1 and 5' },
    { id: 'p3', name: 'P-3C Orion', kind: 'prop', u: 'si', W: 400000, S: 120.8, b: 30.4, cd0: 0.021, e: 0.825, psl: 4 * 3430e3, eta: 0.8, h: 8000, clmax: 1.6, ps: '2 and 3' },
    { id: 'p8', name: 'P-8A Poseidon', kind: 'jet', u: 'si', W: 500000, S: 135, cd0: 0.0145, k: 0.043, tsl: 240e3, h: 8000, clmax: 1.5, ps: '2 and 3' },
    { id: 'c180', name: 'Cessna 180', kind: 'prop', u: 'eng', W: 2600, S: (35 + 10 / 12) * ((5 + 4 / 12) + (3 + 7 / 12)) / 2, b: 35 + 10 / 12, cd0: 0.034, e: 0.7, psl: 300 * 550, eta: 0.8, h: 10000, clmax: 1.6, ps: '4' },
    { id: 'a380', name: 'Airbus A380', kind: 'jet', u: 'si', W: 5e6, S: 845, b: 80, cd0: 0.0145, e: 0.80, tsl: 1392e3, ct: 0.5, fuel: 2e6, h: 10000, clmax: 1.5, ps: '6' },
    { id: 'q400', name: 'Dash 8 Q400', kind: 'prop', u: 'eng', W: 67200, S: 689, b: 93.25, cd0: 0.0165, e: 0.85, psl: 10000 * 550, eta: 0.88, c: 0.60, fuel: 8200, h: 20000, clmax: 1.6, ps: '7' },
    { id: 'ventus', name: 'Ventus 2 sailplane', kind: 'glider', u: 'si', W: 5150, S: 9.7, b: 15, cd0: 0.010, e: 0.85, h: 2000, clmax: 1.4, ps: '8' },
  ];
  for (const ac of R.AIRCRAFT) {
    if (ac.b) ac.AR = (ac.b * ac.b) / ac.S;
    if (ac.k == null) ac.k = 1 / (Math.PI * ac.e * ac.AR);
  }
  R.ac = (id) => R.AIRCRAFT.find((a) => a.id === id);

  /* The three lift coefficients that matter. Each maximizes one ratio of the drag polar C_D = C_D0 + kC_L². */
  R.CONDS = [
    { id: 'pr', ratio: 'C_{L}^{3/2}/C_{D}', name: 'minimum power required', rule: 'kC_{L}² = 3C_{D0}', mult: 3 },
    { id: 'ld', ratio: 'C_{L}/C_{D}', name: 'L/D max (minimum drag)', rule: 'kC_{L}² = C_{D0}', mult: 1 },
    { id: 'jr', ratio: 'C_{L}^{1/2}/C_{D}', name: 'C_L^½/C_D max', rule: 'kC_{L}² = C_{D0}/3', mult: 1 / 3 },
  ];
  /* What each condition is used for, by aircraft kind. */
  R.USE = {
    jet: { ld: 'max endurance', jr: 'max range' },
    prop: { pr: 'max endurance', ld: 'max range' },
    glider: { pr: 'minimum sink', ld: 'best glide range' },
  };

  /* Model for one aircraft at one altitude and weight. o: { h, W, thr } in the aircraft's own units. */
  R.model = function (ac, o = {}) {
    const u = R.U[ac.u];
    const h = o.h ?? ac.h, W = o.W ?? ac.W, thr = o.thr ?? 1;
    const atm = u.atm(h), rho = atm.rho, sigma = rho / u.rho0;
    const { cd0, k, S } = ac;
    const q = (V) => 0.5 * rho * V * V;
    const m = { ac, u, h, W, thr, atm, rho, sigma, cd0, k, S, q };
    m.cl = (V) => W / (q(V) * S);
    m.cd = (V) => cd0 + k * m.cl(V) ** 2;
    m.Tpar = (V) => q(V) * S * cd0;
    m.Tind = (V) => (k * W * W) / (q(V) * S);
    m.TR = (V) => m.Tpar(V) + m.Tind(V);
    m.PR = (V) => m.TR(V) * V;
    m.Vfor = (cl) => Math.sqrt((2 * W) / (rho * S * cl));
    m.LDmax = 1 / (2 * Math.sqrt(k * cd0));
    m.pt = {};
    for (const c of R.CONDS) {
      const cl = Math.sqrt((c.mult * cd0) / k), cd = cd0 * (1 + c.mult), V = m.Vfor(cl);
      m.pt[c.id] = { id: c.id, cl, cd, ld: cl / cd, V, TR: (W * cd) / cl, PR: ((W * cd) / cl) * V, M: V / atm.a };
    }
    m.Vstall = m.Vfor(ac.clmax);
    if (ac.kind === 'jet') {
      m.TA = () => ac.tsl * sigma * thr;
      m.PA = (V) => m.TA() * V;
    } else if (ac.kind === 'prop') {
      m.PA = () => ac.eta * ac.psl * sigma * thr;
      m.TA = (V) => m.PA() / Math.max(V, 1e-6);
    } else { m.TA = () => 0; m.PA = () => 0; }
    m.exT = (V) => m.TA(V) - m.TR(V);
    m.exP = (V) => m.PA(V) - m.PR(V);
    m.roc = (V) => m.exP(V) / W;
    m.theta = (V) => Math.asin(ASL.clamp(m.exT(V) / W, -1, 1));
    // fuel flow per hour at speed V in SLUF (weight units per hour), when the practice set gives an SFC
    if (ac.ct) m.ff = (V) => ac.ct * m.TR(V);
    else if (ac.c) m.ff = (V) => (ac.c * m.PR(V)) / (ac.eta * 550); // c in lb/(hp·hr), English aircraft only
    // level-flight speed limits: where T_A = T_R
    const vTop = m.pt.ld.V * 8, roots = [];
    if (ac.kind !== 'glider') {
      let Vp = m.pt.ld.V * 0.12, prev = m.exT(Vp);
      const dV = vTop / 3000;
      for (let V = Vp + dV; V <= vTop; V += dV) {
        const e = m.exT(V);
        if ((e >= 0) !== (prev >= 0)) {
          let lo = Vp, hi = V;
          for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; ((m.exT(mid) >= 0) === (prev >= 0)) ? (lo = mid) : (hi = mid); }
          roots.push((lo + hi) / 2);
        }
        prev = e; Vp = V;
      }
    }
    m.Vmax = roots.length ? roots[roots.length - 1] : NaN;
    m.VminT = roots.length > 1 ? roots[0] : NaN;
    m.canFly = isFinite(m.Vmax) && m.Vmax > m.Vstall;
    m.Vmin = m.canFly ? Math.max(m.Vstall, isFinite(m.VminT) ? m.VminT : 0) : NaN;
    // best rate (max excess power) and best angle (max excess thrust) between V_min and V_max
    m.best = { rate: { V: NaN, v: -Infinity }, angle: { V: NaN, v: -Infinity } };
    if (m.canFly) {
      const n = 600;
      for (let i = 0; i <= n; i++) {
        const V = m.Vmin + ((m.Vmax - m.Vmin) * i) / n, et = m.exT(V), ep = et * V;
        if (ep > m.best.rate.v) m.best.rate = { V, v: ep };
        if (et > m.best.angle.v) m.best.angle = { V, v: et };
      }
    }
    return m;
  };

  /* Highest rate of climb at altitude h (0 if level flight is not possible there). */
  R.rocMax = (ac, h, W) => { const m = R.model(ac, { h, W }); return m.canFly ? Math.max(0, m.best.rate.v / m.W) : 0; };
  /* Altitude where the best rate of climb falls to `target` (0 = absolute ceiling). */
  R.ceiling = function (ac, W, target = 0) {
    const u = R.U[ac.u], top = u.id === 'eng' ? 100000 : 30000;
    if (R.rocMax(ac, 0, W) <= target) return 0;
    if (R.rocMax(ac, top, W) > target) return top;
    let lo = 0, hi = top;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; R.rocMax(ac, mid, W) > target ? (lo = mid) : (hi = mid); }
    return (lo + hi) / 2;
  };

  /* Range and endurance from the equation sheet, flown at constant altitude and constant C_L.
     cond: 'pr' | 'ld' | 'jr'. Returns { R (ft or m), E (hours), V1, V2 } or null if the SFC is not given. */
  R.breguet = function (ac, h, W1, W2, cond) {
    const u = R.U[ac.u], rho = u.atm(h).rho, { cd0, k, S } = ac;
    const mult = R.CONDS.find((c) => c.id === cond).mult;
    const cl = Math.sqrt((mult * cd0) / k), cd = cd0 * (1 + mult);
    const out = { cl, cd, ld: cl / cd, V1: Math.sqrt((2 * W1) / (rho * S * cl)), V2: Math.sqrt((2 * W2) / (rho * S * cl)) };
    if (ac.kind === 'jet' && ac.ct) {
      const ctS = ac.ct / 3600; // per second
      out.E = (1 / ac.ct) * (cl / cd) * Math.log(W1 / W2); // hours
      out.R = Math.sqrt(8 / (rho * S)) * (1 / ctS) * (Math.sqrt(cl) / cd) * (Math.sqrt(W1) - Math.sqrt(W2));
    } else if (ac.kind === 'prop' && ac.c) {
      const cS = ac.c / (550 * 3600); // lb/(hp·hr) -> 1/ft
      out.R = (ac.eta / cS) * (cl / cd) * Math.log(W1 / W2);
      out.E = ((ac.eta / cS) * (cl ** 1.5 / cd) * Math.sqrt(2 * rho * S) * (1 / Math.sqrt(W2) - 1 / Math.sqrt(W1))) / 3600; // hours
    } else return null;
    return out;
  };

  /* ---------- UI helpers shared by the sections ---------- */
  R.chips = function (el, ids, onPick, current) {
    el.innerHTML = ids.map((id) => `<button type="button" class="chip" data-id="${id}" aria-pressed="${id === current}">${R.ac(id).name}</button>`).join('');
    const set = (id) => { for (const b of el.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.id === id)); };
    for (const b of el.querySelectorAll('.chip')) b.addEventListener('click', () => { set(b.dataset.id); onPick(R.ac(b.dataset.id)); });
    return { set };
  };
  R.readouts = (el, rows) => { el.innerHTML = rows.map(([k, v, cls]) => `<div class="readout${cls ? ' ' + cls : ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join(''); };
  R.scroll = (id) => document.getElementById(id).scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  R.loc = loc;
  // C_L^{3/2} style text -> HTML
  R.html = (t) => t
    .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
    .replace(/([A-Za-zαηρσθ∞)ẆẇṁΔ])_\{([^}]+)\}/g, '$1<sub>$2</sub>')
    .replace(/([A-Za-zαηρσθ∞)ẆẇṁΔ])_([A-Za-z0-9]+(?:,[A-Za-z0-9]+)?)/g, '$1<sub>$2</sub>');
})();
