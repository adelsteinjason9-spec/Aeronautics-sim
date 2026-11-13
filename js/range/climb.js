/* Climb explorer: rate of climb = (P_A − P_R)/W against airspeed with the best-rate and best-angle
   speeds, and the best rate of climb against altitude with the absolute and service ceilings. */
(function () {
  'use strict';
  const ASL = window.ASL, R = ASL.range;
  const c1 = document.getElementById('cl-roc');
  if (!c1) return;
  const $ = (id) => document.getElementById(id);
  const IDS = ['c180', 'sf50', 'q400', 'p3', 'p8', 'a380'];
  const st = { ac: R.ac('c180'), h: 10000, t: 0.3 };
  let m = R.model(st.ac, { h: st.h }), ceil = { abs: 0, svc: 0, pts: [] };
  const U = () => R.U[st.ac.u];
  const span = () => { const a = m.Vstall * 0.9, b = Math.max(isFinite(m.Vmax) ? m.Vmax * 1.06 : 0, m.pt.jr.V * 1.3); return [a, b]; };
  const Vp = () => { const [a, b] = span(); return a + (b - a) * st.t; };

  const sl = {
    h: ASL.range('cl-h', (x) => U().H(x), (x) => { st.h = x; upd(); }),
    v: ASL.range('cl-v', () => U().V(Vp()), (x) => { st.t = x; upd(); }),
  };
  const chips = R.chips($('cl-ac'), IDS, (ac) => { setAc(ac); upd(); }, st.ac.id);
  const v1 = ASL.view(c1, drawRoc), v2 = ASL.view($('cl-ceil'), drawCeil);
  const pill = $('cl-pill');

  function setAc(ac, o = {}) {
    st.ac = ac;
    const u = R.U[ac.u];
    ceil = { abs: R.ceiling(ac, ac.W, 0), svc: R.ceiling(ac, ac.W, u.service), pts: [] };
    const top = Math.ceil((ceil.abs * 1.1) / u.hStep) * u.hStep;
    sl.h.el.max = top; sl.h.el.step = u.hStep;
    for (let i = 0; i <= 60; i++) { const hh = (top * i) / 60; ceil.pts.push([R.rocMax(ac, hh, ac.W) * u.rocMul, hh]); }
    ceil.top = top;
    st.h = Math.min(o.h ?? ac.h, top);
    sl.h.set(st.h);
    m = R.model(ac, { h: st.h });
    const [a, b] = span();
    st.t = o.V ? ASL.clamp((o.V - a) / (b - a), 0, 1) : m.canFly ? ASL.clamp((m.best.rate.V - a) / (b - a), 0, 1) : 0.4;
    sl.v.set(st.t);
  }

  function upd() {
    m = R.model(st.ac, { h: st.h });
    sl.v.set(st.t);
    const u = U(), ac = st.ac, V = Vp(), ex = m.exT(V), jet = ac.kind === 'jet';
    const rows = [
      ['Probe airspeed', u.V(V)],
      ['T<sub>A</sub> − T<sub>R</sub>', u.F(ex), ex < 0 ? 'bad' : ''],
      ['Climb angle θ = sin⁻¹((T<sub>A</sub> − T<sub>R</sub>)/W)', `${(m.theta(V) / ASL.DEG).toFixed(2)}°`],
      ['P<sub>A</sub> − P<sub>R</sub>', u.P(m.exP(V)), ex < 0 ? 'bad' : ''],
      ['ROC = (P<sub>A</sub> − P<sub>R</sub>)/W', u.roc(m.roc(V))],
    ];
    if (m.canFly) {
      const r = m.best.rate, a = m.best.angle;
      rows.push(['Best rate: V<sub>y</sub>, ROC', `${u.Vs(r.V)}, ${u.roc(r.v / m.W)}`]);
      rows.push(['Best angle: V<sub>x</sub>, θ', `${u.Vs(a.V)}, ${(Math.asin(ASL.clamp(a.v / m.W, -1, 1)) / ASL.DEG).toFixed(2)}°`]);
    }
    rows.push(['Absolute ceiling (ROC = 0)', u.H(Math.round(ceil.abs / 100) * 100)]);
    rows.push([`Service ceiling (ROC = ${u.id === 'eng' ? '100 ft/min' : '0.5 m/s'})`, u.H(Math.round(ceil.svc / 100) * 100)]);
    R.readouts($('cl-read'), rows);
    pill.className = 'pill ' + (!m.canFly ? 'unstable' : ex > 0 ? 'stable' : ex < 0 ? 'unstable' : 'neutral');
    pill.textContent = !m.canFly ? 'Above the absolute ceiling' : ex > 0 ? 'Excess power: can climb' : 'Power deficit: descending';
    const atStall = m.canFly && Math.abs(m.best.angle.V - m.Vmin) < 1e-6;
    $('cl-note').innerHTML = (jet
      ? `Jet: T<sub>A</sub> is flat, so excess thrust is largest where T<sub>R</sub> is smallest. Best angle is at L/D<sub>max</sub> (${u.Vs(m.pt.ld.V)}); best rate is faster, where the growing P<sub>A</sub> = T<sub>A</sub>V has pulled furthest ahead of P<sub>R</sub>.`
      : `Propeller: P<sub>A</sub> is flat, so excess power is largest where P<sub>R</sub> is smallest. Best rate is at the minimum-power speed (${u.Vs(m.pt.pr.V)})${m.canFly && m.pt.pr.V < m.Vmin ? ', which is below the stall speed here, so it is flown just above stall' : ''}. T<sub>A</sub> = P<sub>A</sub>/V keeps rising as you slow down, so best angle is slower still${atStall ? ': in this model it lands on the stall speed' : ''}.`)
      + ` Stall uses an assumed C<sub>L,max</sub> = ${ac.clmax}.`;
    v1.invalidate(); v2.invalidate();
  }

  function drawRoc(ctx, w, h) {
    const u = U(), [a, b] = span(), V = Vp(), k = u.rocMul;
    const pts = [];
    let top = 0, bot = 0;
    for (let v = a; v <= b; v += (b - a) / 300) { const r = m.roc(v) * k; pts.push([v, r]); top = Math.max(top, r); bot = Math.min(bot, r); }
    top = Math.max(top * 1.2, u.service * k * 3); bot = Math.max(bot, -top * 0.45);
    const px = 58, py = 14, pw = w - px - 14, ph = h - py - 30;
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, b], yr: [bot, top],
      xLabel: `airspeed V (${u.vU})`, yLabel: `rate of climb (${u.rocU})`, yFmt: (v) => (top < 20 ? v.toFixed(1) : Math.round(v).toLocaleString()),
      before: (c, X, Y) => {
        c.fillStyle = ASL.rgba('--unstable', 0.07); c.fillRect(px, py, X(m.Vstall) - px, ph);
        if (m.canFly) { // shade the climbing region
          c.beginPath(); c.moveTo(X(m.Vmin), Y(0));
          for (const [v, r] of pts) if (v >= m.Vmin && v <= m.Vmax) c.lineTo(X(v), Y(Math.max(r, 0)));
          c.lineTo(X(m.Vmax), Y(0)); c.closePath(); c.fillStyle = ASL.rgba('--avail', 0.12); c.fill();
        }
      },
      series: [{ pts: pts.map(([x, y]) => [x, y < bot ? NaN : y]), color: ASL.tok('--ink'), width: 2.6 }],
      after: (c, X, Y) => {
        c.font = ASL.font(10, 'mono', 700);
        if (m.canFly) {
          const r = m.best.rate, an = m.best.angle, ry = (r.v / m.W) * k, ay = m.roc(an.V) * k;
          // line from the origin to the best-angle point: its slope is ROC/V = sin θ
          const slope = ay / an.V, xe = Math.min(b, (top * 0.97) / slope);
          c.strokeStyle = ASL.tok('--rng'); c.lineWidth = 1.3; c.setLineDash([6, 4]);
          c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(xe), Y(xe * slope)); c.stroke(); c.setLineDash([]);
          c.fillStyle = ASL.tok('--rng'); c.beginPath(); c.arc(X(an.V), Y(ay), 5, 0, 2 * Math.PI); c.fill();
          c.textAlign = 'right'; c.fillText('best angle V_x', X(an.V) - 9, Y(ay) + 4);
          c.fillStyle = ASL.tok('--endur'); c.beginPath(); c.arc(X(r.V), Y(ry), 5, 0, 2 * Math.PI); c.fill();
          c.textAlign = X(r.V) > px + pw * 0.62 ? 'right' : 'left'; c.fillText('best rate V_y', X(r.V) + (c.textAlign === 'left' ? 9 : -9), Y(ry) - 10);
          c.fillStyle = ASL.tok('--avail'); c.beginPath(); c.arc(X(m.Vmax), Y(0), 4.5, 0, 2 * Math.PI); c.fill();
          c.textAlign = 'right'; c.fillText('V_max', X(m.Vmax) - 6, Y(0) + 15);
        } else {
          c.fillStyle = ASL.tok('--unstable'); c.textAlign = 'center';
          c.fillText('no speed with excess power at this altitude', px + pw / 2, py + 24);
        }
        const acc = ASL.tok('--accent'), y = m.roc(V) * k;
        c.strokeStyle = acc; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(V), py); c.lineTo(X(V), py + ph); c.stroke();
        if (y >= bot) { c.fillStyle = ASL.tok('--surface'); c.lineWidth = 2; c.beginPath(); c.arc(X(V), Y(y), 4, 0, 2 * Math.PI); c.fill(); c.stroke(); }
        c.fillStyle = ASL.tok('--unstable'); c.font = ASL.font(9.5, 'mono', 700);
        if (X(m.Vstall) - px > 30) { c.save(); c.translate(X(m.Vstall) - 6, py + 8); c.rotate(Math.PI / 2); c.textAlign = 'left'; c.fillText('stall*', 0, 0); c.restore(); }
      },
    });
  }

  function drawCeil(ctx, w, h) {
    const u = U(), k = u.rocMul, xmax = Math.max(...ceil.pts.map((p) => p[0])) * 1.12 || 1;
    const px = 58, py = 12, pw = w - px - 14, ph = h - py - 30;
    const hf = (v) => (!v ? '0' : u.id === 'si' ? (v / 1000).toFixed(0) : (v / 1000).toFixed(0) + 'k');
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, xmax], yr: [0, ceil.top], yFmt: hf, yCount: 5,
      xLabel: `best rate of climb (${u.rocU})`, yLabel: `altitude (${u.id === 'si' ? 'km' : 'ft'})`,
      xFmt: (v) => (xmax < 20 ? v.toFixed(1) : Math.round(v).toLocaleString()),
      series: [{ pts: ceil.pts, color: ASL.tok('--ink'), width: 2.6 }],
      after: (c, X, Y) => {
        c.font = ASL.font(10, 'mono', 700);
        const line = (hh, col, txt, dy) => {
          c.strokeStyle = col; c.lineWidth = 1.2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(px, Y(hh)); c.lineTo(px + pw, Y(hh)); c.stroke(); c.setLineDash([]);
          c.fillStyle = col; c.textAlign = 'right'; c.fillText(txt, px + pw - 6, Y(hh) + dy);
        };
        line(ceil.abs, ASL.tok('--unstable'), `absolute ceiling ${u.H(Math.round(ceil.abs / 100) * 100)}`, -5);
        line(ceil.svc, ASL.tok('--marginal'), `service ceiling ${u.H(Math.round(ceil.svc / 100) * 100)}`, 13);
        const acc = ASL.tok('--accent'), r = R.rocMax(st.ac, st.h, st.ac.W) * k;
        c.fillStyle = ASL.tok('--surface'); c.strokeStyle = acc; c.lineWidth = 2.2; c.beginPath(); c.arc(X(r), Y(st.h), 5, 0, 2 * Math.PI); c.fill(); c.stroke();
        c.fillStyle = acc; c.textAlign = 'left'; c.fillText('you are here', X(r) + 9, Y(st.h) + 4);
      },
    });
  }

  /* worked-problem loader: id[:speed] */
  R.loadCl = (spec) => {
    const [id, spd] = spec.split(':');
    const ac = R.ac(id); if (!ac) return;
    chips.set(id); setAc(ac, { V: spd ? +spd : undefined });
    upd(); R.scroll('climb');
  };
  setAc(st.ac);
  upd();
})();
