/* Aircraft drag polar explorer: C_D = C_D0 + kC_L^2, the (L/D)max tangent, and drag vs airspeed at fixed weight. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const pc = document.getElementById('dp-polar');
  if (!pc) return;
  const CLMAX = 1.6; // clean-wing estimate, same as the coefficients section
  const st = { ac: 'c172', cd0: 0.032, k: 0.058, w: 2200, s: 174, h: 8000, v: 205.4, src: null };

  const PRESETS = {
    c180: { cd0: 0.034, k: 1 / (Math.PI * 0.7 * 8.04), w: 2850, s: 159.8, h: 10000, v: 262.0 },
    c172: { cd0: 0.032, k: 1 / (Math.PI * 0.73 * 7.49), w: 2200, s: 174, h: 8000, v: 205.4 },
  };
  const NOTES = {
    c180: 'Problem 9 loaded: C<sub>D0</sub> = 0.034, k = 1/(π · 0.7 · 8.04) = 0.0566, W = 2,850 lb, S = 159.8 ft², 10,000 ft, 155 kt = 262 ft/s. Expect D ≈ 375 lb, about 87% of it parasite: at max cruise speed C<sub>L</sub> is small, so kC<sub>L</sub>² is small.',
    c172: 'Slide 37 loaded: C<sub>D0</sub> = 0.032, k = 1/(π · 0.73 · 7.49) = 0.0582, W = 2,200 lb, S = 174 ft², 8,000 ft, 140 mph = 205.4 ft/s. Expect D ≈ 261 lb. Set k to 1/(π · 0.73 · 10) = 0.0436 to try AR = 10: D only drops to about 250 lb, because parasite drag dominates at this speed.',
  };

  /* ---------- controls ---------- */
  const chips = document.getElementById('dp-ac');
  chips.innerHTML = A.AIRCRAFT.map((a) => `<button type="button" class="chip" data-id="${a.id}" aria-pressed="false">${a.name}</button>`).join('') +
    '<button type="button" class="chip" data-id="custom" aria-pressed="false">Custom</button>';
  const syncChips = () => { for (const b of chips.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.id === st.ac)); };
  const custom = () => { st.ac = 'custom'; st.src = null; };
  const R = {
    cd0: ASL.range('dp-cd0', (x) => x.toFixed(3), (x) => { st.cd0 = x; custom(); upd(); }),
    k: ASL.range('dp-k', (x) => x.toFixed(4), (x) => { st.k = x; custom(); upd(); }),
    w: ASL.range('dp-w', (x) => `${x.toLocaleString()} lb`, (x) => { st.w = x; st.src = null; upd(); }),
    s: ASL.range('dp-s', (x) => `${x.toFixed(1)} ft²`, (x) => { st.s = x; st.src = null; upd(); }),
    h: ASL.range('dp-h', (x) => `${x.toLocaleString()} ft`, (x) => { st.h = x; st.src = null; upd(); }),
    v: ASL.range('dp-v', (x) => `${x.toFixed(1)} ft/s · ${(x / A.MPH).toFixed(0)} mph`, (x) => { st.v = x; st.src = null; upd(); }),
  };
  const setAll = () => { for (const key in R) R[key].set(st[key]); };
  for (const b of chips.querySelectorAll('.chip')) {
    b.addEventListener('click', () => {
      const ac = A.AIRCRAFT.find((a) => a.id === b.dataset.id);
      if (ac) { st.cd0 = ac.cd0; st.k = ac.k; R.cd0.set(st.cd0); R.k.set(st.k); }
      st.ac = b.dataset.id; st.src = null;
      upd();
    });
  }

  /* ---------- model ---------- */
  const ldMax = () => 1 / (2 * Math.sqrt(st.k * st.cd0));
  const clStar = () => Math.sqrt(st.cd0 / st.k);
  function at(V) {
    const atm = A.atmEng(st.h), q = 0.5 * atm.rho * V * V, cl = st.w / (q * st.s);
    const cdi = st.k * cl * cl, cd = st.cd0 + cdi;
    return { atm, q, cl, cdi, cd, dp: st.cd0 * q * st.s, di: cdi * q * st.s, d: cd * q * st.s };
  }
  const vFor = (cl) => Math.sqrt((2 * st.w) / (A.atmEng(st.h).rho * st.s * cl));

  /* ---------- readouts ---------- */
  const readEl = document.getElementById('dp-read'), noteEl = document.getElementById('dp-note');
  const tbody = document.querySelector('#dp-table tbody');
  const vp = ASL.view(pc, drawPolar);
  const vd = ASL.view(document.getElementById('dp-drag'), drawDrag);

  function upd() {
    syncChips();
    const o = at(st.v), vMd = vFor(clStar()), vs = vFor(CLMAX);
    const pPar = Math.round((o.dp / o.d) * 100);
    const rows = [
      ['q = ½ρV²', `${o.q.toFixed(2)} lb/ft²`],
      ['C<sub>L</sub> = W/(qS)', o.cl.toFixed(3)],
      ['C<sub>D</sub> = C<sub>D0</sub> + kC<sub>L</sub>²', `${st.cd0.toFixed(3)} + ${o.cdi.toFixed(4)} = ${o.cd.toFixed(4)}`],
      ['D = C<sub>D</sub>qS', `${o.d.toFixed(0)} lb`],
      ['parasite / lift-dependent', `<span class="c-par">${o.dp.toFixed(0)} lb (${pPar}%)</span> / <span class="c-ind">${o.di.toFixed(0)} lb (${100 - pPar}%)</span>`],
      ['L/D = C<sub>L</sub>/C<sub>D</sub>', (o.cl / o.cd).toFixed(1)],
      ['(L/D)<sub>max</sub> = 1/(2√(kC<sub>D0</sub>))', `${ldMax().toFixed(1)} at C<sub>L</sub> = ${clStar().toFixed(3)}`],
      ['min-drag speed, D<sub>min</sub> = W/(L/D)<sub>max</sub>', `${vMd.toFixed(0)} ft/s (${(vMd / A.MPH).toFixed(0)} mph), ${(st.w / ldMax()).toFixed(0)} lb`],
      [`V<sub>stall</sub> (C<sub>L,max</sub> ≈ ${CLMAX})`, `${vs.toFixed(0)} ft/s (${(vs / A.MPH).toFixed(0)} mph)`],
    ];
    readEl.innerHTML = rows.map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    let note;
    if (st.src) note = NOTES[st.src];
    else if (o.cl > CLMAX) note = `<b class="c-unstable">C<sub>L</sub> = ${o.cl.toFixed(2)} is above C<sub>L,max</sub>: this airplane cannot hold level flight this slowly.</b> Speed up past V<sub>stall</sub>.`;
    else if (st.ac !== 'custom' && st.ac !== 'c172') note = 'Polar from the lecture table. The weight, wing area and altitude sliders are still the Cessna-sized defaults, so read the dimensional drag loosely; (L/D)<sub>max</sub> and its C<sub>L</sub> depend only on C<sub>D0</sub> and k, so those are the airplane’s real values.';
    else note = `Parasite drag C<sub>D0</sub>qS grows with V², lift-dependent drag kW²/(qS) falls with 1/V², and they are equal at the minimum-drag speed. You are ${st.v < vMd ? 'slower than' : 'faster than'} it, so ${st.v < vMd ? 'lift-dependent' : 'parasite'} drag is the larger part.`;
    noteEl.innerHTML = note;
    tbody.innerHTML = A.AIRCRAFT.map((a) => {
      const ld = 1 / (2 * Math.sqrt(a.k * a.cd0)), cls = Math.sqrt(a.cd0 / a.k);
      return `<tr${a.id === st.ac ? ' class="on"' : ''}><td>${a.name}</td><td>${a.cd0.toFixed(3)}</td><td>${a.k.toFixed(3)}</td><td>${ld.toFixed(1)}</td><td>${cls.toFixed(3)}</td></tr>`;
    }).join('');
    vp.invalidate(); vd.invalidate();
  }

  function decimals(ticks) {
    const step = ticks.length > 1 ? ticks[1] - ticks[0] : 1;
    return Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  }

  /* ---------- polar: C_L (up) vs C_D (across) ---------- */
  function drawPolar(ctx, w, h) {
    const px = 46, py = 14, pw = w - px - 14, ph = h - py - 30;
    const clTop = CLMAX, cdTop = st.cd0 + st.k * clTop * clTop;
    const xr = [0, cdTop * 1.04], yr = [0, clTop];
    const xt = ASL.niceTicks(xr[0], xr[1], 5), xd = decimals(xt);
    const pts = [];
    for (let c = 0; c <= clTop + 1e-9; c += 0.02) pts.push([st.cd0 + st.k * c * c, c]);
    const o = at(st.v), ld = ldMax(), cs = clStar();
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xTicks: xt, yTicks: [0, 0.4, 0.8, 1.2, 1.6],
      xLabel: 'drag coefficient C_D', yLabel: 'C_L', xFmt: (v) => v.toFixed(xd), yFmt: (v) => ASL.fmt(v, 1),
      before: (c, X, Y) => {
        c.fillStyle = ASL.rgba('--par', 0.14); c.fillRect(X(0), Y(clTop), X(st.cd0) - X(0), Y(0) - Y(clTop));
        c.beginPath(); c.moveTo(X(st.cd0), Y(0));
        for (const [x, y] of pts) c.lineTo(X(x), Y(y));
        c.lineTo(X(st.cd0), Y(clTop)); c.closePath(); c.fillStyle = ASL.rgba('--ind', 0.12); c.fill();
      },
      series: [{ pts, color: ASL.tok('--ink'), width: 2.6 }],
      after: (c, X, Y) => {
        c.font = ASL.font(10, 'mono', 700);
        // tangent from the origin
        const cdEnd = Math.min(xr[1], clTop / ld);
        c.strokeStyle = ASL.tok('--accent'); c.lineWidth = 1.6; c.setLineDash([6, 4]);
        c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(cdEnd), Y(cdEnd * ld)); c.stroke(); c.setLineDash([]);
        c.beginPath(); c.arc(X(2 * st.cd0), Y(cs), 6, 0, 2 * Math.PI); c.stroke();
        c.fillStyle = ASL.tok('--accent'); c.textAlign = 'left';
        const tx = X(2 * st.cd0) + 10, ty = Y(cs) + 4;
        c.fillText(`(L/D)max = ${ld.toFixed(1)}`, tx, ty);
        c.fillStyle = ASL.tok('--ink-3'); c.font = ASL.font(10, 'mono');
        c.fillText(`C_L* = ${cs.toFixed(2)}, C_D = 2C_D0`, tx, ty + 14);
        // region labels
        c.font = ASL.font(10, 'mono', 700); c.fillStyle = ASL.tok('--par'); c.textAlign = 'center';
        c.save(); c.translate(X(st.cd0 / 2), Y(clTop * 0.55)); c.rotate(-Math.PI / 2); c.fillText('parasite C_D0', 0, 4); c.restore();
        c.fillStyle = ASL.tok('--ind'); c.textAlign = 'left';
        const cl9 = clTop * 0.92;
        c.fillText('lift-dependent kC_L²', X(st.cd0) + 6, Y(cl9));
        // operating point with its drag split
        if (o.cl <= clTop) {
          c.strokeStyle = ASL.rgba('--ink', 0.4); c.lineWidth = 1; c.setLineDash([3, 3]);
          c.beginPath(); c.moveTo(X(o.cd), Y(0)); c.lineTo(X(o.cd), Y(o.cl)); c.stroke(); c.setLineDash([]);
          c.lineWidth = 4; c.lineCap = 'round';
          c.strokeStyle = ASL.tok('--par'); c.beginPath(); c.moveTo(X(0) + 2, Y(o.cl)); c.lineTo(X(st.cd0), Y(o.cl)); c.stroke();
          c.strokeStyle = ASL.tok('--ind'); c.beginPath(); c.moveTo(X(st.cd0), Y(o.cl)); c.lineTo(X(o.cd), Y(o.cl)); c.stroke();
          c.lineCap = 'butt';
          c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(X(o.cd), Y(o.cl), 5, 0, 2 * Math.PI); c.fill();
          const right = X(o.cd) < px + pw * 0.62;
          c.textAlign = right ? 'left' : 'right';
          c.fillText(`you: L/D = ${(o.cl / o.cd).toFixed(1)}`, X(o.cd) + (right ? 9 : -9), Y(o.cl) + (right ? 16 : -8));
        } else {
          c.fillStyle = ASL.tok('--unstable'); c.textAlign = 'right';
          c.fillText(`C_L = ${o.cl.toFixed(2)}: above C_L,max (off scale)`, px + pw - 4, py + 12);
        }
        // C_D0 marker on the axis
        c.fillStyle = ASL.tok('--par'); c.textAlign = 'left'; c.font = ASL.font(10, 'mono');
        c.fillText(`C_D0 = ${st.cd0.toFixed(3)}`, X(st.cd0) + 5, Y(0) - 6);
      },
    });
  }

  /* ---------- drag vs airspeed at fixed weight ---------- */
  function drawDrag(ctx, w, h) {
    const px = 50, py = 14, pw = w - px - 14, ph = h - py - 30;
    const xr = [60, 400], vs = vFor(CLMAX), v0 = Math.max(xr[0], vs);
    const par = [], ind = [], tot = [];
    for (let V = v0; V <= xr[1] + 1e-9; V += 1) { const o = at(V); par.push([V, o.dp]); ind.push([V, o.di]); tot.push([V, o.d]); }
    const ymax = Math.max(tot[0][1], tot[tot.length - 1][1]) * 1.08;
    const yt = ASL.niceTicks(0, ymax, 4);
    const o = at(st.v), vMd = vFor(clStar()), dMin = st.w / ldMax();
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr: [0, ymax], xTicks: [100, 150, 200, 250, 300, 350, 400], yTicks: yt,
      xLabel: 'airspeed V (ft/s)', yLabel: 'drag (lb)', yFmt: (v) => v.toFixed(0),
      before: (c, X) => {
        if (vs > xr[0]) {
          c.fillStyle = ASL.rgba('--unstable', 0.08); c.fillRect(px, py, X(Math.min(vs, xr[1])) - px, ph);
        }
      },
      series: [
        { pts: par, color: ASL.tok('--par'), width: 2, dash: [6, 4] },
        { pts: ind, color: ASL.tok('--ind'), width: 2, dash: [6, 4] },
        { pts: tot, color: ASL.tok('--ink'), width: 2.6 },
      ],
      after: (c, X, Y) => {
        c.font = ASL.font(10, 'mono', 700);
        if (vs > xr[0] + 14) {
          c.fillStyle = ASL.tok('--unstable'); c.textAlign = 'left';
          c.save(); c.translate(X(Math.min(vs, xr[1])) - 6, py + 58); c.rotate(Math.PI / 2); c.fillText('below V_stall', 0, 0); c.restore();
        }
        // minimum drag where the two parts are equal; its label sits in the emptier top corner
        if (vMd >= v0 && vMd <= xr[1]) {
          c.strokeStyle = ASL.tok('--accent'); c.lineWidth = 1.6;
          c.beginPath(); c.arc(X(vMd), Y(dMin), 6, 0, 2 * Math.PI); c.stroke();
          c.beginPath(); c.arc(X(vMd), Y(dMin / 2), 3.5, 0, 2 * Math.PI); c.stroke();
          const leftTop = tot[0][1] < tot[tot.length - 1][1];
          const tx = leftTop ? X(v0) + 8 : px + pw - 8;
          c.textAlign = leftTop ? 'left' : 'right';
          c.fillStyle = ASL.tok('--accent');
          c.fillText(`○ D_min ${dMin.toFixed(0)} lb at ${vMd.toFixed(0)} ft/s`, tx, py + 30);
          c.fillStyle = ASL.tok('--ink-3'); c.font = ASL.font(10, 'mono');
          c.fillText('parasite = lift-dependent there', tx, py + 44);
          c.font = ASL.font(10, 'mono', 700);
        }
        // operating speed
        if (st.v >= v0) {
          c.strokeStyle = ASL.rgba('--ink', 0.4); c.lineWidth = 1; c.setLineDash([3, 3]);
          c.beginPath(); c.moveTo(X(st.v), Y(0)); c.lineTo(X(st.v), Y(Math.min(o.d, ymax))); c.stroke(); c.setLineDash([]);
          for (const [val, tok] of [[o.dp, '--par'], [o.di, '--ind']]) { if (val <= ymax) { c.fillStyle = ASL.tok(tok); c.beginPath(); c.arc(X(st.v), Y(val), 3.5, 0, 2 * Math.PI); c.fill(); } }
          if (o.d <= ymax) {
            c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(X(st.v), Y(o.d), 5, 0, 2 * Math.PI); c.fill();
            c.font = ASL.font(10, 'mono', 700);
            // label on the side where the total-drag curve is lower, so it never sits on the line
            const right = st.v < vMd;
            c.textAlign = right ? 'left' : 'right';
            c.fillText(`D = ${o.d.toFixed(0)} lb`, X(st.v) + (right ? 9 : -9), Y(o.d) - 9);
          }
        }
      },
    });
  }

  A.loadPolar = (id) => {
    const p = PRESETS[id];
    if (p) { Object.assign(st, p, { ac: 'custom', src: id }); setAll(); upd(); }
    document.getElementById('dp-panel').scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };
  upd();
})();
