/* Reynolds number and flat-plate boundary layer explorer. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const cvs = document.getElementById('bl-canvas');
  if (!cvs) return;

  const WATER = { en: { rho: 1.938, mu: 2.093e-5 }, si: { rho: 1000, mu: 0.001002 } };
  const RANGE = {
    en: { h: [0, 40000, 500, 'ft'], v: [1, 1500, 'ft/s'], l: [0.01, 40, 'ft'] },
    si: { h: [0, 12, 0.1, 'km'], v: [0.3, 450, 'm/s'], l: [0.003, 12, 'm'] },
  };
  const st = { units: 'en', fluid: 'air', h: 0, V: 779.8, L: 7.156 };
  const PRESETS = [
    { id: 'p51', name: 'P-51 Voodoo (Problem 4)', units: 'en', fluid: 'air', h: 0, V: 779.8, L: 7.156 },
    { id: 'glider', name: 'Glider wing, 2 km', units: 'si', fluid: 'air', h: 2, V: 15, L: 0.0904 },
    { id: 'gwater', name: 'Same glider in water', units: 'si', fluid: 'water', h: 0, V: 15, L: 0.0904 },
    { id: 'c172', name: 'Cessna 172 cruise', units: 'en', fluid: 'air', h: 8000, V: 205.4, L: 4.8 },
    { id: 'jet', name: 'Airliner wing, 35,000 ft', units: 'en', fluid: 'air', h: 35000, V: 780, L: 20 },
  ];
  let preset = 'p51';

  const hEl = document.getElementById('bl-h'), vEl = document.getElementById('bl-v'), lEl = document.getElementById('bl-l');
  const hOut = document.getElementById('bl-h-out'), vOut = document.getElementById('bl-v-out'), lOut = document.getElementById('bl-l-out');
  const logTo = (t, r) => r[0] * Math.pow(r[1] / r[0], t);
  const logFrom = (x, r) => Math.log(x / r[0]) / Math.log(r[1] / r[0]);
  const unitsSeg = ASL.seg(document.getElementById('bl-units'), (u) => { convertUnits(u); preset = null; sync(); });
  const fluidSeg = ASL.seg(document.getElementById('bl-fluid'), (f) => { st.fluid = f; preset = null; sync(); });
  const chips = document.getElementById('bl-presets');
  chips.innerHTML = PRESETS.map((p) => `<button type="button" class="chip" data-id="${p.id}" aria-pressed="false">${p.name}</button>`).join('');
  for (const b of chips.querySelectorAll('.chip')) b.addEventListener('click', () => load(b.dataset.id));

  hEl.addEventListener('input', () => { st.h = +hEl.value; preset = null; sync(false); });
  vEl.addEventListener('input', () => { st.V = logTo(+vEl.value, RANGE[st.units].v); preset = null; sync(false); });
  lEl.addEventListener('input', () => { st.L = logTo(+lEl.value, RANGE[st.units].l); preset = null; sync(false); });

  function convertUnits(u) {
    if (u === st.units) return;
    const ft = 0.3048;
    if (u === 'si') { st.h = st.h * ft / 1000; st.V *= ft; st.L *= ft; } else { st.h = st.h * 1000 / ft; st.V /= ft; st.L /= ft; }
    st.units = u;
  }
  const fmtNum = (x) => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x >= 1 ? x.toFixed(2) : x.toFixed(4));
  function sync(setSliders = true) {
    const r = RANGE[st.units];
    if (setSliders) {
      hEl.min = r.h[0]; hEl.max = r.h[1]; hEl.step = r.h[2]; hEl.value = st.h;
      vEl.value = ASL.clamp(logFrom(st.V, r.v), 0, 1); lEl.value = ASL.clamp(logFrom(st.L, r.l), 0, 1);
    }
    hEl.disabled = st.fluid === 'water';
    hOut.textContent = st.fluid === 'water' ? 'n/a (water)' : `${st.units === 'en' ? Math.round(st.h).toLocaleString() : st.h.toFixed(1)} ${r.h[3]}`;
    vOut.textContent = `${fmtNum(st.V)} ${r.v[2]}`;
    lOut.textContent = `${fmtNum(st.L)} ${r.l[2]}`;
    for (const b of chips.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.id === preset));
    unitsSeg.set(st.units, false); fluidSeg.set(st.fluid, false);
    calc(); v.invalidate();
  }
  function load(id) {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    Object.assign(st, { units: p.units, fluid: p.fluid, h: p.h, V: p.V, L: p.L });
    preset = id; sync();
  }
  A.loadBL = (id) => { load(id); cvs.scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'center' }); };

  let res = null;
  function props() {
    if (st.fluid === 'water') return WATER[st.units];
    const atm = st.units === 'en' ? A.atmEng(st.h) : A.atmSI(st.h);
    return { rho: atm.rho, mu: atm.mu };
  }
  const readEl = document.getElementById('bl-read');
  function calc() {
    const { rho, mu } = props();
    const Re = (rho * st.V * st.L) / mu;
    const xcr = (A.RE_CR * mu) / (rho * st.V);
    const lamFrac = Math.min(1, xcr / st.L);
    const deltaLam = (x) => (5 * x) / Math.sqrt(Math.max(1, (rho * st.V * x) / mu));
    const deltaTurb = (x) => (0.37 * x) / Math.pow(Math.max(1, (rho * st.V * x) / mu), 0.2);
    const cfLam = 1.328 / Math.sqrt(Re), cfTurb = 0.074 / Math.pow(Re, 0.2);
    const cfMix = Re > A.RE_CR ? Math.max(cfLam * 0, 0.074 / Math.pow(Re, 0.2) - 1742 / Re) : cfLam;
    res = { rho, mu, Re, xcr, lamFrac, deltaLam, deltaTurb, cfLam, cfTurb, cfMix };
    const u = st.units === 'en' ? { r: 'slug/ft³', m: 'slug/(ft·s)', l: 'ft' } : { r: 'kg/m³', m: 'kg/(m·s)', l: 'm' };
    const dTE = xcr < st.L ? deltaTurb(st.L) : deltaLam(st.L);
    const small = (x) => (st.units === 'en' ? `${(x * 12).toFixed(x * 12 < 1 ? 3 : 2)} in` : `${(x * 1000).toFixed(x * 1000 < 1 ? 3 : 1)} mm`);
    const rows = [
      ['ρ, μ', `${A.sci(rho, 3)} ${u.r}<br>${A.sci(mu, 3)} ${u.m}`],
      ['Re<sub>L</sub> = ρVL/μ', A.sci(Re, 2)],
      ['x<sub>cr</sub> = Re<sub>cr</sub>μ/(ρV)', `${xcr < 100 ? fmtNum(xcr) : A.sci(xcr)} ${u.l}`],
      ['Laminar part of L', `${(lamFrac * 100).toFixed(lamFrac < 0.1 ? 1 : 0)}%`],
      ['δ at trailing edge', small(dTE)],
      ['C<sub>f</sub> all laminar', A.sci(cfLam, 3)],
      ['C<sub>f</sub> all turbulent', A.sci(cfTurb, 3)],
      ['C<sub>f</sub> mixed (est.)', A.sci(cfMix, 3)],
    ];
    readEl.innerHTML = rows.map(([k, val]) => `<div class="readout"><span class="k">${k}</span><span class="v">${val}</span></div>`).join('');
  }

  const v = ASL.view(cvs, draw);
  function draw(ctx, w, h) {
    if (!res) return;
    const pad = 16, x0 = 40, x1 = w - 26;
    const plateY = h * 0.78;
    const L = st.L;
    const X = (x) => x0 + (x / L) * (x1 - x0);
    const turbFrom = Math.min(res.xcr, L);
    const dAt = (x) => (x <= turbFrom ? res.deltaLam(x) : Math.max(res.deltaTurb(x), res.deltaLam(turbFrom)));
    let dMax = 0;
    for (let i = 1; i <= 200; i++) dMax = Math.max(dMax, dAt((i / 200) * L));
    const sy = (plateY - 46) / Math.max(dMax, 1e-9);
    const exag = sy / ((x1 - x0) / L);
    // freestream
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.6); ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) ASL.arrow(ctx, 8, 22 + k * 14, 34, 22 + k * 14, ASL.rgba('--ink-3', 0.8), 1.2, 6);
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'left'; ctx.fillText('V∞', 10, 14);
    // boundary-layer regions
    const fillRegion = (a, b, col) => {
      if (b <= a) return;
      ctx.beginPath(); ctx.moveTo(X(a), plateY);
      for (let i = 0; i <= 120; i++) { const x = a + ((b - a) * i) / 120; ctx.lineTo(X(x), plateY - dAt(x) * sy); }
      ctx.lineTo(X(b), plateY); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    };
    fillRegion(0, turbFrom, ASL.rgba('--lam', 0.22));
    fillRegion(turbFrom, L, ASL.rgba('--turb', 0.2));
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) { const x = (L * i) / 240; const y = plateY - dAt(x) * sy; i ? ctx.lineTo(X(x), y) : ctx.moveTo(X(x), y); }
    ctx.strokeStyle = ASL.tok('--ink-2'); ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
    // eddies in the turbulent part
    if (turbFrom < L) {
      ctx.strokeStyle = ASL.rgba('--turb', 0.7); ctx.lineWidth = 1.2;
      let seed = 7;
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      for (let i = 0; i < 26; i++) {
        const x = turbFrom + rnd() * (L - turbFrom);
        const d = dAt(x) * sy;
        const y = plateY - (0.2 + 0.6 * rnd()) * d;
        const r = Math.max(2.5, Math.min(9, d * 0.18));
        ctx.beginPath(); ctx.arc(X(x), y, r, rnd() * 6, rnd() * 6 + 4.2); ctx.stroke();
      }
    }
    // velocity profiles
    for (const fr of [0.18, 0.55, 0.92]) {
      const x = fr * L, d = dAt(x) * sy, turb = x > turbFrom;
      const W = Math.min(46, (x1 - x0) * 0.09);
      const xb = X(x);
      ctx.strokeStyle = ASL.tok('--ink-3'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(xb, plateY); ctx.lineTo(xb, plateY - d - 6); ctx.stroke();
      ctx.beginPath();
      for (let k = 0; k <= 20; k++) {
        const eta = k / 20;
        const u = turb ? Math.pow(eta, 1 / 7) : 2 * eta - 2 * eta ** 3 + eta ** 4;
        const px = xb + u * W, py = plateY - eta * d;
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.lineTo(xb + W, plateY - d - 6);
      ctx.strokeStyle = turb ? ASL.tok('--turb') : ASL.tok('--lam'); ctx.lineWidth = 2; ctx.stroke();
      for (const eta of [0.25, 0.5, 0.85]) {
        const u = turb ? Math.pow(eta, 1 / 7) : 2 * eta - 2 * eta ** 3 + eta ** 4;
        ASL.arrow(ctx, xb, plateY - eta * d, xb + u * W, plateY - eta * d, turb ? ASL.rgba('--turb', 0.7) : ASL.rgba('--lam', 0.7), 1, 5);
      }
    }
    // plate
    ctx.fillStyle = ASL.tok('--plane-edge'); ctx.fillRect(x0 - 4, plateY, x1 - x0 + 8, 5);
    ctx.fillStyle = ASL.rgba('--ink-3', 0.35);
    for (let x = x0; x < x1; x += 7) ctx.fillRect(x, plateY + 5, 3, 4);
    // transition marker
    ctx.font = ASL.font(10.5, 'mono', 700);
    if (res.xcr < L) {
      const xt = X(res.xcr);
      ctx.strokeStyle = ASL.tok('--ink'); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(xt, plateY + 12); ctx.lineTo(xt, 30); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = ASL.tok('--ink'); ctx.textAlign = xt > w * 0.7 ? 'right' : 'left';
      ctx.fillText(`transition x_cr = ${(res.lamFrac * 100).toFixed(res.lamFrac < 0.1 ? 1 : 0)}% of L`, xt + (xt > w * 0.7 ? -6 : 6), 40);
      ctx.fillStyle = ASL.tok('--lam'); ctx.textAlign = 'left'; if (xt - x0 > 70) ctx.fillText('laminar', x0 + 4, plateY - 8);
      ctx.fillStyle = ASL.tok('--turb'); ctx.textAlign = 'right'; ctx.fillText('turbulent', x1 - 4, plateY + 26);
    } else {
      ctx.fillStyle = ASL.tok('--lam'); ctx.textAlign = 'left';
      ctx.fillText(`all laminar: x_cr is ${(res.xcr / L).toFixed(1)}× the length`, x0 + 4, 40);
    }
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'right';
    ctx.fillText(`thickness drawn ×${exag >= 100 ? Math.round(exag) : exag.toFixed(1)}   Re_L = ${A.sciTxt(res.Re)}`, x1, h - pad + 6);
    ctx.textAlign = 'left'; ctx.fillText('x = 0', x0 - 4, h - pad + 6);
  }

  load('p51');
})();
