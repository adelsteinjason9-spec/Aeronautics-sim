/* Mission explorer: required vs available for the Practice Set 2 aircraft, with the three
   lift-coefficient conditions marked and labelled by what they are used for (endurance / range / glide).
   A third view plots "time per unit of fuel" and "distance per unit of fuel" against airspeed. */
(function () {
  'use strict';
  const ASL = window.ASL, R = ASL.range;
  const cvs = document.getElementById('ex-canvas');
  if (!cvs) return;
  const $ = (id) => document.getElementById(id);
  const st = { ac: R.ac('sf50'), h: 10000, W: 6000, view: 'thrust', t: 0.42 };
  let m = R.model(st.ac, { h: st.h, W: st.W });
  const U = () => R.U[st.ac.u];
  const xTop = () => Math.min(m.pt.ld.V * 4, Math.max(m.pt.jr.V * 1.5, isFinite(m.Vmax) ? m.Vmax * 1.1 : 0));
  const vLo = () => m.pt.pr.V * 0.55;
  const Vp = () => vLo() + (xTop() - vLo()) * st.t;

  const sl = {
    h: ASL.range('ex-h', (x) => U().H(x), (x) => { st.h = x; upd(); }),
    W: ASL.range('ex-w', (x) => U().F(x), (x) => { st.W = x; upd(); }),
    v: ASL.range('ex-v', () => U().V(Vp()), (x) => { st.t = x; upd(); }),
  };
  const view = ASL.seg($('ex-view'), (v) => { st.view = v; vw.invalidate(); });
  const chips = R.chips($('ex-ac'), R.AIRCRAFT.map((a) => a.id), (ac) => { setAc(ac); upd(); }, st.ac.id);
  const vw = ASL.view(cvs, draw);

  function setAc(ac, o = {}) {
    st.ac = ac;
    const u = R.U[ac.u];
    sl.h.el.max = u.hMax; sl.h.el.step = u.hStep;
    const wMin = ac.fuel ? ac.W - ac.fuel : ac.W * 0.7, step = (ac.W - wMin) / 100;
    sl.W.el.min = wMin; sl.W.el.max = ac.W; sl.W.el.step = step;
    st.h = o.h ?? ac.h; st.W = o.W ?? ac.W;
    m = R.model(ac, { h: st.h, W: st.W });
    sl.h.set(st.h); sl.W.set(st.W);
    if (o.V) st.t = ASL.clamp((o.V - vLo()) / (xTop() - vLo()), 0, 1);
    else st.t = ASL.clamp((m.pt.ld.V - vLo()) / (xTop() - vLo()), 0, 1);
    sl.v.set(st.t);
  }

  const useOf = (id) => (R.USE[st.ac.kind] || {})[id];
  const useCls = (use) => (/endurance|sink/.test(use) ? 'endur' : 'rng');

  function upd() {
    m = R.model(st.ac, { h: st.h, W: st.W });
    sl.v.set(st.t);
    const u = U(), ac = st.ac, V = Vp();
    // mission cards
    const cards = R.CONDS.filter((c) => useOf(c.id)).map((c) => {
      const p = m.pt[c.id], use = useOf(c.id), rows = [
        ['V', u.V(p.V)], ['C<sub>L</sub>, C<sub>D</sub>', `${p.cl.toFixed(3)}, ${p.cd.toFixed(4)}`], ['L/D', p.ld.toFixed(2)],
        ['T<sub>R</sub> = D', u.F(p.TR)], ['P<sub>R</sub>', u.P(p.PR)],
      ];
      if (m.ff) rows.push(['Fuel flow', `${R.loc(m.ff(p.V), 0)} ${u.fU}/hr`]);
      let warn = '';
      if (ac.kind === 'glider') {
        const th = Math.atan(1 / p.ld);
        rows.push(['Glide angle θ', `${(th / ASL.DEG).toFixed(2)}°`], ['Sink rate P<sub>R</sub>/W', u.roc(p.PR / m.W)], [`Range from ${u.H(st.h)}`, u.Dh(st.h * p.ld)]);
      } else if (m.exT(p.V) < 0) warn = `Needs more ${ac.kind === 'jet' ? 'thrust' : 'power'} than the engine has at ${u.H(st.h)}: it cannot hold this condition in level flight here.`;
      else if (p.M > 0.85) warn = `M ${p.M.toFixed(2)} here. The constant-C<sub>D0</sub> drag polar stops being valid near M 0.8, so treat this as the model’s answer, not the real airplane’s.`;
      return `<div class="mcard ${useCls(use)}"><h4 class="c-${useCls(use)}">${use[0].toUpperCase() + use.slice(1)}</h4>
        <span class="cond">${R.html(c.ratio)} max · ${R.html(c.rule)}</span>
        <dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>${warn ? `<span class="warn">${warn}</span>` : ''}</div>`;
    });
    $('ex-cards').innerHTML = cards.join('');
    // probe readouts
    const cl = m.cl(V), cd = m.cd(V), rows = [
      ['Probe airspeed', u.V(V) + `, M ${(V / m.atm.a).toFixed(2)}`],
      ['C<sub>L</sub> = W/(qS), C<sub>D</sub>', `${cl.toFixed(4)}, ${cd.toFixed(5)}`],
      ['L/D', (cl / cd).toFixed(2)],
      ['T<sub>R</sub> = D', u.F(m.TR(V))],
      ['P<sub>R</sub> = T<sub>R</sub>V', u.P(m.PR(V))],
    ];
    if (ac.kind !== 'glider') {
      rows.push(['T<sub>A</sub>', u.F(m.TA(V))], ['P<sub>A</sub>', u.P(m.PA(V))]);
      rows.push(['Excess power P<sub>A</sub> − P<sub>R</sub>', u.P(m.exP(V)), m.exP(V) < 0 ? 'bad' : '']);
      rows.push(['Rate of climb (P<sub>A</sub> − P<sub>R</sub>)/W', m.exP(V) >= 0 ? u.roc(m.roc(V)) : 'cannot hold level flight']);
      if (m.ff) rows.push(['Fuel flow in SLUF', `${R.loc(m.ff(V), 0)} ${u.fU}/hr`]);
    } else rows.push(['Sink rate P<sub>R</sub>/W', u.roc(m.PR(V) / m.W)], ['Glide ratio L/D', (cl / cd).toFixed(1)]);
    if (V < m.Vstall) rows[0][1] += ' <b class="c-unstable">below stall*</b>';
    R.readouts($('ex-read'), rows);
    const eng = ac.kind === 'jet' ? `T<sub>A</sub> = T<sub>A,SL</sub>σ = ${u.F(m.TA())}` : ac.kind === 'prop' ? `P<sub>A</sub> = η<sub>p</sub>P<sub>shaft,SL</sub>σ = ${u.P(m.PA())}` : 'no engine';
    $('ex-note').innerHTML = `Practice Set 2 problem ${ac.ps}. σ = ${m.sigma.toFixed(4)} at ${u.H(st.h)}; ${eng}; k = ${ac.k.toFixed(5)}; (L/D)<sub>max</sub> = ${m.LDmax.toFixed(2)}. *The stall region uses an assumed C<sub>L,max</sub> = ${ac.clmax}, which the practice set does not give.`;
    vw.invalidate();
  }

  function draw(ctx, w, h) {
    const u = U(), ac = st.ac, xr = xTop(), V = Vp();
    const px = 60, py = 14, pw = w - px - 14, ph = h - py - 30;
    const mono = (s, wt = 700) => ASL.font(s, 'mono', wt);
    const colOf = (id) => { const use = useOf(id); return use ? ASL.tok(useCls(use) === 'endur' ? '--endur' : '--rng') : ASL.tok('--ink-3'); };
    const short = { pr: 'min P_R', ld: 'L/D max', jr: '√C_L / C_D max' };
    const narrow = pw < 400; // phones: keep only the mission word on the chart
    const tag = (id) => (useOf(id) ? (narrow ? useOf(id).replace(/^(max|best|minimum) /, '').toUpperCase() : `${useOf(id).toUpperCase()} · ${short[id]}`) : narrow ? '' : short[id]);

    if (st.view === 'econ') {
      // normalized time per unit fuel and distance per unit fuel
      const burn = ac.kind === 'jet' ? m.TR : m.PR; // fuel flow ∝ T_R (jet) or P_R (prop); glider: height loss rate ∝ P_R
      const eId = ac.kind === 'jet' ? 'ld' : 'pr', rId = ac.kind === 'jet' ? 'jr' : 'ld';
      const eMax = 1 / burn(m.pt[eId].V), rMax = m.pt[rId].V / burn(m.pt[rId].V);
      const e = [], r = [];
      for (let v = vLo() * 0.8; v <= xr; v += xr / 300) { e.push([v, 1 / burn(v) / eMax]); r.push([v, v / burn(v) / rMax]); }
      const gl = ac.kind === 'glider';
      ASL.chart(ctx, {
        x: px, y: py, w: pw, h: ph, xr: [0, xr], yr: [0, 1.12], yTicks: [0, 0.25, 0.5, 0.75, 1], yFmt: (v) => `${Math.round(v * 100)}%`,
        xLabel: `airspeed V (${u.vU})`, yLabel: 'fraction of the best possible',
        before: (c, X) => { c.fillStyle = ASL.rgba('--unstable', 0.07); c.fillRect(px, py, X(m.Vstall) - px, ph); },
        series: [{ pts: e, color: ASL.tok('--endur'), width: 2.6 }, { pts: r, color: ASL.tok('--rng'), width: 2.6 }],
        after: (c, X, Y) => {
          c.font = mono(10);
          const mark = (id, col, txt, dy) => {
            const p = m.pt[id];
            c.strokeStyle = col; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(p.V), Y(0)); c.lineTo(X(p.V), Y(1)); c.stroke(); c.setLineDash([]);
            c.fillStyle = col; c.beginPath(); c.arc(X(p.V), Y(1), 5, 0, 2 * Math.PI); c.fill();
            c.textAlign = X(p.V) > px + pw * 0.6 ? 'right' : 'left'; c.fillText(txt, X(p.V) + (c.textAlign === 'left' ? 8 : -8), Y(1) + dy);
          };
          mark(eId, ASL.tok('--endur'), gl ? `longest time aloft · ${short[eId]}` : `most time per ${u.fU} of fuel · ${short[eId]}`, -8);
          mark(rId, ASL.tok('--rng'), gl ? `farthest per unit height · ${short[rId]}` : `most distance per ${u.fU} of fuel · ${short[rId]}`, 16);
          probe(c, X, Y, [1 / burn(V) / eMax, V / burn(V) / rMax]);
        },
      });
      return;
    }

    const isT = st.view === 'thrust', div = isT ? (u.id === 'si' ? 1000 : 1) : u.pDiv;
    const yv = (v) => (isT ? m.TR(v) : m.PR(v)) / div, av = (v) => (isT ? m.TA(v) : m.PA(v)) / div;
    const yTop = isT
      ? Math.max(m.pt.ld.TR * 2.7, ac.kind === 'jet' ? m.TA() * 1.18 : ac.kind === 'prop' ? m.TA(m.pt.pr.V) * 1.1 : 0) / div
      : Math.max(m.pt.pr.PR * 3.4, ac.kind === 'glider' ? 0 : m.PA(xr * 0.85) * 1.12) / div;
    const req = [], par = [], ind = [], avail = [];
    for (let v = vLo() * 0.6; v <= xr; v += xr / 400) {
      const k = isT ? 1 : v;
      req.push([v, yv(v)]); par.push([v, (m.Tpar(v) * k) / div]); ind.push([v, (m.Tind(v) * k) / div]);
      if (ac.kind !== 'glider') avail.push([v, av(v)]);
    }
    const clip = (pts) => pts.map(([x, y]) => [x, y > yTop * 1.04 ? NaN : y]);
    const fmtY = (v) => (yTop < 20 ? v.toFixed(1) : Math.round(v).toLocaleString());
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, xr], yr: [0, yTop],
      xLabel: `airspeed V (${u.vU})`, yLabel: isT ? `thrust or drag (${u.id === 'si' ? 'kN' : 'lb'})` : `power (${u.pU})`, yFmt: fmtY,
      before: (c, X, Y) => {
        c.fillStyle = ASL.rgba('--unstable', 0.07); c.fillRect(px, py, X(m.Vstall) - px, ph);
        if (m.canFly) {
          c.beginPath();
          const n = 100, a = m.Vmin, b = m.Vmax;
          for (let i = 0; i <= n; i++) { const v = a + ((b - a) * i) / n, yy = Y(Math.min(av(v), yTop)); i ? c.lineTo(X(v), yy) : c.moveTo(X(v), yy); }
          for (let i = n; i >= 0; i--) { const v = a + ((b - a) * i) / n; c.lineTo(X(v), Y(Math.min(yv(v), yTop))); }
          c.closePath(); c.fillStyle = ASL.rgba('--avail', 0.1); c.fill();
        }
      },
      series: [
        { pts: clip(par), color: ASL.tok('--par'), width: 1.4, dash: [5, 4] },
        { pts: clip(ind), color: ASL.tok('--ind'), width: 1.4, dash: [5, 4] },
        { pts: clip(avail), color: ASL.tok('--avail'), width: 2.6 },
        { pts: clip(req), color: ASL.tok('--ink'), width: 2.6 },
      ],
      after: (c, X, Y) => {
        c.font = mono(10);
        // tangent from the origin: touches T_R at C_L^½/C_D max, and P_R at L/D max
        const tId = isT ? 'jr' : 'ld', tp = m.pt[tId], slope = yv(tp.V) / tp.V, xe = Math.min(xr, (yTop * 0.98) / slope);
        c.strokeStyle = ASL.rgba('--ink-2', 0.7); c.lineWidth = 1.2; c.setLineDash([6, 4]);
        c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(xe), Y(xe * slope)); c.stroke(); c.setLineDash([]);
        c.fillStyle = ASL.tok('--ink-3'); c.font = mono(9.5, 400); c.textAlign = 'right';
        if (!narrow) c.fillText('tangent from the origin', X(xe) - 4, Y(xe * slope) + 13);
        c.font = mono(10);
        // the three conditions
        const place = isT ? { pr: [-9, 15, 'right'], ld: [0, 20, 'center'], jr: [10, 16, 'left'] } : { pr: [0, 20, 'center'], ld: [10, 14, 'left'], jr: [10, 14, 'left'] };
        for (const cnd of R.CONDS) {
          const p = m.pt[cnd.id], y = yv(p.V);
          if (y > yTop || p.V > xr) continue;
          const col = colOf(cnd.id), on = !!useOf(cnd.id);
          c.strokeStyle = col; c.globalAlpha = on ? 0.6 : 0.35; c.lineWidth = 1; c.setLineDash([3, 3]);
          c.beginPath(); c.moveTo(X(p.V), Y(0)); c.lineTo(X(p.V), Y(y)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
          c.fillStyle = col; c.beginPath(); c.arc(X(p.V), Y(y), on ? 5.5 : 3.5, 0, 2 * Math.PI); c.fill();
          let [dx, dy, al] = place[cnd.id];
          if (al === 'left' && X(p.V) > px + pw * 0.55) { al = 'right'; dx = -dx; dy = -10; } // keep the label inside the plot
          c.textAlign = al; c.font = mono(on ? 10 : 9.5, on ? 700 : 400);
          c.fillText(tag(cnd.id), X(p.V) + dx, Y(y) + dy);
        }
        if (m.canFly && yv(m.Vmax) <= yTop) {
          c.fillStyle = ASL.tok('--avail'); c.beginPath(); c.arc(X(m.Vmax), Y(yv(m.Vmax)), 4.5, 0, 2 * Math.PI); c.fill();
          c.textAlign = 'right'; c.font = mono(10); c.fillText('V_max', X(m.Vmax) - 8, Y(yv(m.Vmax)) - 8);
        }
        c.fillStyle = ASL.tok('--unstable'); c.font = mono(9.5);
        if (X(m.Vstall) - px > 30) { c.save(); c.translate(X(m.Vstall) - 6, py + 8); c.rotate(Math.PI / 2); c.textAlign = 'left'; c.fillText('stall*', 0, 0); c.restore(); }
        probe(c, X, Y, ac.kind === 'glider' ? [yv(V)] : [yv(V), av(V)]);
      },
    });

    function probe(c, X, Y, ys) {
      const acc = ASL.tok('--accent');
      c.strokeStyle = acc; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(V), py); c.lineTo(X(V), py + ph); c.stroke();
      for (const y of ys) { if (!isFinite(y)) continue; c.fillStyle = ASL.tok('--surface'); c.strokeStyle = acc; c.lineWidth = 2; c.beginPath(); c.arc(X(V), Y(Math.min(y, 1e12)), 4, 0, 2 * Math.PI); c.fill(); c.stroke(); }
    }
  }

  /* worked-problem loader: id = aircraft[:view[:speed]] */
  R.loadEx = (spec) => {
    const [id, v = 'thrust', spd] = spec.split(':');
    const ac = R.ac(id); if (!ac) return;
    chips.set(id);
    setAc(ac, { V: spd ? +spd : undefined }); // speed in the aircraft's own units (ft/s or m/s)
    st.view = v; view.set(v, false);
    upd(); R.scroll('explore');
  };
  setAc(st.ac);
  upd();
})();
