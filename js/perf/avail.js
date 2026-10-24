/* Thrust and power available: prop, turbojet/turbofan and afterburning models vs airspeed and altitude. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, P = ASL.perf;
  const cv = document.getElementById('av-curve');
  if (!cv) return;
  const st = { view: 'thrust', h: 10000, v: 253.5, shp: 5290, eta: 0.8, tsl: 17460, show: { prop: true, jet: true, ab: true } };
  const R = {
    h: ASL.range('av-h', (x) => `${x.toLocaleString()} ft`, (x) => { st.h = x; upd(); }),
    v: ASL.range('av-v', (x) => `${x.toFixed(1)} ft/s (${(x / A.KT).toFixed(0)} kt)`, (x) => { st.v = x; upd(); }),
    shp: ASL.range('av-shp', (x) => `${x.toLocaleString()} hp`, (x) => { st.shp = x; upd(); }),
    eta: ASL.range('av-eta', (x) => x.toFixed(2), (x) => { st.eta = x; upd(); }),
    tsl: ASL.range('av-tsl', (x) => `${x.toLocaleString()} lb`, (x) => { st.tsl = x; upd(); }),
  };
  const view = ASL.seg(document.getElementById('av-view'), (v) => { st.view = v; vw.invalidate(); });
  const showEl = document.getElementById('av-show');
  const SHOW = [['prop', 'Prop'], ['jet', 'Turbojet/fan'], ['ab', 'Afterburning']];
  showEl.innerHTML = SHOW.map(([k, n]) => `<button type="button" class="chip" data-k="${k}" aria-pressed="true">${n}</button>`).join('');
  for (const b of showEl.querySelectorAll('.chip')) b.addEventListener('click', () => {
    st.show[b.dataset.k] = !st.show[b.dataset.k]; b.setAttribute('aria-pressed', String(st.show[b.dataset.k])); vw.invalidate();
  });
  const readEl = document.getElementById('av-read');
  const vw = ASL.view(cv, draw);

  function mdl() {
    const atm = A.atmEng(st.h), s = atm.rho / P.RHO_SL;
    const PAp = st.eta * st.shp * P.HP * s;
    return {
      atm, s,
      prop: { T: (V) => PAp / Math.max(V, 1), P: () => PAp },
      jet: { T: () => st.tsl * s, P: (V) => st.tsl * s * V },
      ab: { T: (V) => st.tsl * s * (1 + 0.7 * V / atm.a), P: (V) => st.tsl * s * (1 + 0.7 * V / atm.a) * V },
    };
  }
  function upd() {
    const m = mdl(), V = st.v, M = V / m.atm.a;
    const rows = [
      ['σ = ρ<sub>alt</sub>/ρ<sub>SL</sub>', `${m.atm.rho.toFixed(6)}/${P.RHO_SL.toFixed(6)} = ${m.s.toFixed(4)}`],
      ['Mach at this speed', `${M.toFixed(3)} (a = ${m.atm.a.toFixed(1)} ft/s)`],
      ['<span class="c-prop">Prop P<sub>A</sub></span>', `${Math.round(m.prop.P()).toLocaleString()} ft·lb/s (${P.hp(m.prop.P())})`],
      ['<span class="c-prop">Prop T<sub>A</sub> = P<sub>A</sub>/V</span>', P.lb(m.prop.T(V))],
      ['<span class="c-jet">Jet T<sub>A</sub></span>', P.lb(m.jet.T(V))],
      ['<span class="c-jet">Jet P<sub>A</sub> = T<sub>A</sub>V</span>', `${Math.round(m.jet.P(V)).toLocaleString()} ft·lb/s (${P.hp(m.jet.P(V))})`],
      ['<span class="c-ab">Afterburning T<sub>A</sub></span>', `${P.lb(m.ab.T(V))} (× ${(1 + 0.7 * M).toFixed(2)})`],
    ];
    readEl.innerHTML = rows.map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    vw.invalidate();
  }

  function draw(ctx, w, h) {
    const m = mdl(), isT = st.view === 'thrust', xr = [0, 1000];
    const f = (key, V) => (isT ? m[key].T(V) : m[key].P(V) / P.HP);
    const sl = { prop: { T: (V) => st.eta * st.shp * P.HP / Math.max(V, 1), P: () => st.eta * st.shp * P.HP }, jet: { T: () => st.tsl, P: (V) => st.tsl * V } };
    const jetOn = st.show.jet || st.show.ab;
    const ymax = isT
      ? Math.max(jetOn ? st.tsl * 1.25 : 0, st.show.ab ? f('ab', xr[1]) * 1.05 : 0, st.show.prop ? sl.prop.T(200) : 0, 100)
      : Math.max(jetOn ? (st.tsl * xr[1] / P.HP) * 1.08 : 0, st.show.ab ? f('ab', xr[1]) * 1.05 : 0, st.show.prop ? st.eta * st.shp * 1.4 : 0, 10);
    const pts = (fn) => { const out = []; for (let V = 10; V <= xr[1]; V += 4) { const y = fn(V); out.push([V, y > ymax * 1.05 ? NaN : y]); } return out; };
    const series = [];
    if (st.show.prop) {
      series.push({ pts: pts((V) => (isT ? sl.prop.T(V) : sl.prop.P(V) / P.HP)), color: ASL.rgba('--prop', 0.35), width: 1.4, dash: [4, 4] });
      series.push({ pts: pts((V) => f('prop', V)), color: ASL.tok('--prop'), width: 2.6 });
    }
    if (st.show.jet) {
      series.push({ pts: pts((V) => (isT ? sl.jet.T(V) : sl.jet.P(V) / P.HP)), color: ASL.rgba('--jet', 0.35), width: 1.4, dash: [4, 4] });
      series.push({ pts: pts((V) => f('jet', V)), color: ASL.tok('--jet'), width: 2.6 });
    }
    if (st.show.ab) series.push({ pts: pts((V) => f('ab', V)), color: ASL.tok('--ab'), width: 2.2 });
    const px = 62, py = 12, pw = w - px - 14, ph = h - py - 30;
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr: [0, ymax], xLabel: 'airspeed V (ft/s)', yLabel: isT ? 'thrust available (lb)' : 'power available (hp)',
      yFmt: (v) => Math.round(v).toLocaleString(), series,
      after: (c, X, Y) => {
        c.font = ASL.font(10, 'mono', 700); c.textAlign = 'left';
        const lab = (key, tok, txt, V) => { const y = f(key, V); if (st.show[key] && y < ymax * 0.97) { c.fillStyle = ASL.tok(tok); c.fillText(txt, X(V) + 4, Y(y) - 7); } };
        if (isT) { lab('prop', '--prop', 'prop: falls as 1/V', 520); lab('jet', '--jet', 'jet: constant', 120); lab('ab', '--ab', 'afterburning: rises with M', 560); }
        else { lab('prop', '--prop', 'prop: constant', 80); lab('jet', '--jet', 'jet: P = TV, linear', 700); lab('ab', '--ab', 'afterburning', 420); }
        // probe speed
        c.strokeStyle = ASL.rgba('--ink', 0.45); c.lineWidth = 1; c.setLineDash([3, 3]);
        c.beginPath(); c.moveTo(X(st.v), Y(0)); c.lineTo(X(st.v), Y(ymax)); c.stroke(); c.setLineDash([]);
        for (const [key, tok] of [['prop', '--prop'], ['jet', '--jet'], ['ab', '--ab']]) {
          const y = f(key, st.v);
          if (st.show[key] && y <= ymax) { c.fillStyle = ASL.tok(tok); c.beginPath(); c.arc(X(st.v), Y(y), 4.5, 0, 2 * Math.PI); c.fill(); }
        }
        c.fillStyle = ASL.tok('--ink-3'); c.font = ASL.font(10, 'mono'); c.textAlign = 'right';
        c.fillText(`solid: ${st.h.toLocaleString()} ft · dashed: sea level`, px + pw - 4, py + 12);
        // sonic marker
        const a = m.atm.a; if (a < xr[1]) { c.strokeStyle = ASL.rgba('--ink-3', 0.6); c.beginPath(); c.moveTo(X(a), Y(0)); c.lineTo(X(a), Y(ymax * 0.12)); c.stroke(); c.textAlign = 'right'; c.fillText('M = 1', X(a) - 4, Y(ymax * 0.06)); }
      },
    });
  }

  P.loadAvail = (id) => {
    const p = { low: { h: 10000, v: 253.5 }, high: { h: 30000, v: 676 } }[id];
    if (p) {
      Object.assign(st, p, { shp: 5290, eta: 0.8, tsl: 17460 });
      for (const k of ['h', 'v', 'shp', 'eta', 'tsl']) R[k].set(st[k]);
      upd();
    }
    P.scroll('avail');
  };
  upd();
})();
