/* Range and endurance explorer: the four equation-sheet forms, flown at constant altitude and constant C_L.
   Compares the two sensible strategies for the aircraft (its max-endurance C_L and its max-range C_L)
   and plots range or endurance against cruise altitude. */
(function () {
  'use strict';
  const ASL = window.ASL, R = ASL.range;
  const cvs = document.getElementById('br-canvas');
  if (!cvs) return;
  const $ = (id) => document.getElementById(id);
  const IDS = ['sf50', 'a380', 'q400'];
  const st = { ac: R.ac('a380'), h: 10000, f: 85, q: 'range' };
  const U = () => R.U[st.ac.u];
  const strat = () => (st.ac.kind === 'jet' ? [['ld', 'max endurance'], ['jr', 'max range']] : [['pr', 'max endurance'], ['ld', 'max range']]);
  const W2 = () => st.ac.W - (st.f / 100) * st.ac.fuel;

  const sl = {
    h: ASL.range('br-h', (x) => U().H(x), (x) => { st.h = x; upd(); }),
    f: ASL.range('br-f', (x) => `${x}% (${U().F((x / 100) * st.ac.fuel)})`, (x) => { st.f = x; upd(); }),
  };
  const qSeg = ASL.seg($('br-q'), (v) => { st.q = v; upd(); });
  const chips = R.chips($('br-ac'), IDS, (ac) => { setAc(ac); upd(); }, st.ac.id);
  const vw = ASL.view(cvs, draw);

  function setAc(ac, o = {}) {
    st.ac = ac;
    const u = R.U[ac.u];
    sl.h.el.max = u.hMax; sl.h.el.step = u.hStep;
    st.h = o.h ?? ac.h; st.f = o.f ?? st.f;
    sl.h.set(st.h); sl.f.set(st.f);
  }
  // can the airplane hold this C_L in level flight at the start weight?
  const feasible = (h, cond) => { const m = R.model(st.ac, { h, W: st.ac.W }); return m.exT(m.pt[cond].V) >= 0; };

  function upd() {
    const u = U(), ac = st.ac, w1 = ac.W, w2 = W2();
    sl.f.set(st.f);
    const res = strat().map(([cond, name]) => ({ cond, name, ok: feasible(st.h, cond), ...R.breguet(ac, st.h, w1, w2, cond) }));
    const bestR = Math.max(...res.map((r) => r.R)), bestE = Math.max(...res.map((r) => r.E));
    const a = U().atm(st.h).a;
    $('br-table').innerHTML = `<thead><tr><th>Fly at</th><th>C<sub>L</sub></th><th>L/D</th><th>V start → end</th><th>Range</th><th>Endurance</th></tr></thead><tbody>${res.map((r) => `
      <tr class="${r.ok ? '' : 'na'}"><td><span class="tag ${r.name === 'max range' ? 'rng' : 'endur'}">${r.name}</span> ${R.html(R.CONDS.find((c) => c.id === r.cond).ratio)} max${r.ok ? '' : '<br><span class="hint">not enough ' + (ac.kind === 'jet' ? 'thrust' : 'power') + ' at this altitude</span>'}</td>
      <td>${r.cl.toFixed(3)}</td><td>${r.ld.toFixed(2)}</td><td>${u.Vs(r.V1)} → ${u.Vs(r.V2)}<br><span class="hint">M ${(r.V1 / a).toFixed(2)} → ${(r.V2 / a).toFixed(2)}</span></td>
      <td class="${r.R === bestR ? 'best' : ''}">${u.D(r.R)}</td><td class="${r.E === bestE ? 'best' : ''}">${r.E.toFixed(2)} hr</td></tr>`).join('')}</tbody>`;
    const jet = ac.kind === 'jet';
    R.readouts($('br-read'), [
      ['W<sub>1</sub> (start)', u.F(w1)], ['W<sub>2</sub> = W<sub>1</sub> − fuel burned', u.F(w2)],
      ['ln(W<sub>1</sub>/W<sub>2</sub>)', Math.log(w1 / w2).toFixed(4)],
      jet ? ['√W<sub>1</sub> − √W<sub>2</sub>', (Math.sqrt(w1) - Math.sqrt(w2)).toFixed(2)] : ['1/√W<sub>2</sub> − 1/√W<sub>1</sub>', (1 / Math.sqrt(w2) - 1 / Math.sqrt(w1)).toExponential(3)],
      jet ? ['c<sub>t</sub>', `${ac.ct} /hr = ${(ac.ct / 3600).toExponential(3)} /s`] : ['c', `${ac.c} lb/(hp·hr) = ${(ac.c / (550 * 3600)).toExponential(3)} /ft`],
      ['ρ at ' + u.H(st.h), `${U().atm(st.h).rho.toPrecision(4)} ${u.id === 'si' ? 'kg/m³' : 'slug/ft³'}`],
    ]);
    const mach = res.find((r) => r.name === 'max range').V1 / a;
    $('br-note').innerHTML = (jet
      ? 'Jet: range grows with altitude (the same drag at a higher true airspeed), endurance does not change with altitude at all.'
      : 'Propeller: range does not change with altitude (no ρ in the equation), endurance is best low down (E ∝ √ρ).')
      + (mach > 0.85 ? ` <b class="c-marginal">The max-range speed here is M ${mach.toFixed(2)}.</b> The model has no compressibility drag, so the real airplane would cruise slower and get less range than this.` : '')
      + ' Dashed parts of a curve are altitudes where the engines cannot hold that C<sub>L</sub> at the start weight.';
    vw.invalidate();
  }

  function draw(ctx, w, h) {
    const u = U(), ac = st.ac, w1 = ac.W, w2 = W2(), isR = st.q === 'range';
    const px = 58, py = 14, pw = w - px - 14, ph = h - py - 30;
    const hMax = u.hMax, n = 90, S = strat();
    const val = (r) => (isR ? r.R / u.dDiv : r.E);
    const series = [], cols = { 'max endurance': ASL.tok('--endur'), 'max range': ASL.tok('--rng') };
    let yTop = 0;
    const curves = S.map(([cond, name]) => {
      const ok = [], no = [];
      for (let i = 0; i <= n; i++) {
        const hh = (hMax * i) / n, v = val(R.breguet(ac, hh, w1, w2, cond)), f = feasible(hh, cond);
        ok.push([hh, f ? v : NaN]); no.push([hh, f ? NaN : v]);
        if (f) yTop = Math.max(yTop, v);
      }
      // join the dashed part to the solid part
      for (let i = 1; i <= n; i++) if (isNaN(no[i - 1][1]) && !isNaN(no[i][1])) no[i - 1][1] = ok[i - 1][1];
      return { cond, name, ok, no };
    });
    yTop = Math.max(yTop, ...S.map(([cond]) => val(R.breguet(ac, st.h, w1, w2, cond)))) * 1.18 || 1;
    for (const c of curves) {
      series.push({ pts: c.no.map(([x, y]) => [x, y > yTop ? NaN : y]), color: cols[c.name], width: 1.6, dash: [5, 5] });
      series.push({ pts: c.ok, color: cols[c.name], width: 2.6 });
    }
    const hf = (v) => (!v ? '0' : u.id === 'si' ? (v / 1000).toFixed(0) : (v / 1000).toFixed(0) + 'k');
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, hMax], yr: [0, yTop], xFmt: hf, xCount: 7,
      xLabel: `cruise altitude (${u.id === 'si' ? 'km' : 'ft'})`, yLabel: isR ? `range (${u.dU})` : 'endurance (hr)',
      yFmt: (v) => (yTop < 20 ? v.toFixed(1) : Math.round(v).toLocaleString()),
      series,
      after: (c, X, Y) => {
        const acc = ASL.tok('--accent');
        c.strokeStyle = acc; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(st.h), py); c.lineTo(X(st.h), py + ph); c.stroke();
        c.font = ASL.font(10, 'mono', 700);
        // legend in the top-left corner, then the value of each curve at the chosen altitude
        curves.forEach((cv, i) => {
          const v = val(R.breguet(ac, st.h, w1, w2, cv.cond));
          if (v <= yTop) { c.fillStyle = ASL.tok('--surface'); c.strokeStyle = cols[cv.name]; c.lineWidth = 2.2; c.beginPath(); c.arc(X(st.h), Y(v), 4.5, 0, 2 * Math.PI); c.fill(); c.stroke(); }
          const ly = py + 30 + i * 15;
          c.strokeStyle = cols[cv.name]; c.lineWidth = 2.6; c.beginPath(); c.moveTo(px + 8, ly - 4); c.lineTo(px + 26, ly - 4); c.stroke();
          c.fillStyle = cols[cv.name]; c.textAlign = 'left'; c.fillText(`flown at its ${cv.name} C_L`, px + 32, ly);
        });
      },
    });
  }

  /* worked-problem loader: id:quantity:percent */
  R.loadBr = (spec) => {
    const [id, q = 'range', f] = spec.split(':');
    const ac = R.ac(id); if (!ac) return;
    chips.set(id); setAc(ac, { f: f ? +f : undefined });
    st.q = q; qSeg.set(q, false);
    upd(); R.scroll('breguet');
  };
  setAc(st.ac);
  upd();
})();
