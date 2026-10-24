/* Thrust & power demonstrator: required vs available for one aircraft, with frozen comparison curves. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, P = ASL.perf;
  const cvs = document.getElementById('dm-canvas');
  if (!cvs) return;
  const st = { ac: P.ac('c172'), h: 8000, W: 2200, thr: 1, dirty: false, view: 'thrust' };
  let m = null;
  let frozen = []; // { label, thrust: {req, avail}, power: {req, avail}, xr, yr: {thrust, power} }

  const wEl = document.getElementById('dm-w');
  const R = {
    h: ASL.range('dm-h', (x) => `${x.toLocaleString()} ft`, (x) => { st.h = x; upd(); }),
    W: ASL.range('dm-w', (x) => `${x.toLocaleString()} lb`, (x) => { st.W = x; upd(); }),
    thr: ASL.range('dm-thr', (x) => `${x}%`, (x) => { st.thr = x / 100; upd(); }),
  };
  const cfg = ASL.seg(document.getElementById('dm-cfg'), (v) => { st.dirty = v === 'dirty'; upd(); });
  const view = ASL.seg(document.getElementById('dm-view'), (v) => { st.view = v; vw.invalidate(); });
  const chips = P.chips(document.getElementById('dm-ac'), ['c172', 't38', 'crj', 'c295'], (ac) => { setAc(ac); upd(); }, 'c172');
  const readEl = document.getElementById('dm-read'), noteEl = document.getElementById('dm-note'), frozenEl = document.getElementById('dm-frozen');
  const vw = ASL.view(cvs, draw);

  function setAc(ac, W) {
    st.ac = ac;
    const step = ac.Wmax > 20000 ? 250 : 10;
    wEl.min = ac.Wmin; wEl.max = ac.Wmax; wEl.step = step;
    st.W = W ?? ac.W; R.W.set(st.W);
    frozen = []; // curves from another airplane would not compare meaningfully
  }

  /* axis ranges for the current model */
  function ranges(mm) {
    const vTop = Math.max(isFinite(mm.Vmax) ? mm.Vmax * 1.15 : 0, mm.VLD * 2.3, mm.Vstall * 2.5);
    const tTop = Math.max(mm.TRmin * 2.6, (mm.ac.kind === 'jet' ? mm.TA(0) : mm.TA(vTop * 0.45)) * 1.2);
    const pTop = Math.max(mm.PRmin * 3.2, mm.PA(vTop * 0.9) * 1.15) / P.HP;
    return { x: vTop, thrust: tTop, power: pTop };
  }
  function curves(mm, xr) {
    const out = { thrust: { req: [], par: [], ind: [], avail: [] }, power: { req: [], par: [], ind: [], avail: [] } };
    for (let V = Math.max(5, mm.Vstall * 0.45); V <= xr; V += xr / 400) {
      out.thrust.req.push([V, mm.TR(V)]); out.thrust.par.push([V, mm.Tpar(V)]); out.thrust.ind.push([V, mm.Tind(V)]);
      out.power.req.push([V, mm.PR(V) / P.HP]); out.power.par.push([V, mm.Tpar(V) * V / P.HP]); out.power.ind.push([V, mm.Tind(V) * V / P.HP]);
    }
    for (let V = 8; V <= xr; V += xr / 400) { out.thrust.avail.push([V, mm.TA(V)]); out.power.avail.push([V, mm.PA(V) / P.HP]); }
    return out;
  }

  function upd() {
    m = P.model(st.ac, { h: st.h, W: st.W, thr: st.thr, dirty: st.dirty });
    const rows = [];
    const lim = m.vminBy === 'stall' ? 'stall-limited' : 'thrust-limited';
    rows.push(['V<sub>stall</sub> (C<sub>L,max</sub> ' + m.clmax.toFixed(1) + ')', P.vBoth(m.Vstall)]);
    if (m.canFly) {
      rows.push([`V<sub>min</sub> (${lim})`, P.vBoth(m.Vmin)]);
      rows.push(['V<sub>max</sub>', `${P.vBoth(m.Vmax)}, M ${m.mach(m.Vmax).toFixed(2)}`]);
    } else rows.push(['Level flight', '<b class="c-unstable">not possible</b>']);
    rows.push(['L/D<sub>max</sub>: V, T<sub>R,min</sub>', `${P.vBoth(m.VLD)}, ${P.lb(m.TRmin)}`]);
    rows.push(['(L/D)<sub>max</sub>, C<sub>L</sub>', `${m.LDmax.toFixed(1)}, ${m.clLD.toFixed(3)}`]);
    rows.push(['P<sub>R,min</sub>: V, P<sub>R</sub>', `${P.vBoth(m.VPR)}, ${P.hp(m.PRmin)}`]);
    if (m.canFly) {
      rows.push(['Max excess thrust T<sub>A</sub> − T<sub>R</sub>', `${P.lb(m.exT.v)} at ${m.exT.V.toFixed(0)} ft/s`]);
      rows.push(['Max excess power P<sub>A</sub> − P<sub>R</sub>', `${P.hp(m.exP.v)} at ${m.exP.V.toFixed(0)} ft/s`]);
      rows.push(['Best climb rate ≈ (P<sub>A</sub> − P<sub>R</sub>)/W', `${((m.exP.v / st.W) * 60).toFixed(0)} ft/min`]);
    }
    rows.push(st.ac.kind === 'jet' ? ['T<sub>A</sub> = T<sub>A,SL</sub>σ', `${P.lb(m.TA(0))} (σ = ${m.sigma.toFixed(3)})`] : ['P<sub>A</sub> = η<sub>p</sub>P<sub>shaft</sub>σ', `${P.hp(m.PA(0))} (σ = ${m.sigma.toFixed(3)})`]);
    readEl.innerHTML = rows.map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    let note = st.ac.note;
    if (!m.canFly) note = `<b class="c-unstable">The available curve never gets above the required curve between stall and top speed.</b> This weight and throttle are above the airplane’s ceiling at ${st.h.toLocaleString()} ft. ` + note;
    else if (m.mach(m.Vmax) > 0.8) note = `M ${m.mach(m.Vmax).toFixed(2)} at V<sub>max</sub>: compressibility drag (not in this constant-C<sub>D0</sub> model) would lower the real top speed. ` + note;
    noteEl.innerHTML = note;
    frozenEl.textContent = frozen.length ? `${frozen.length} frozen: ${frozen.map((f) => f.label).join(' · ')}` : '';
    vw.invalidate();
  }

  document.getElementById('dm-freeze').addEventListener('click', () => {
    const r = ranges(m);
    const label = `${(st.h / 1000).toFixed(st.h % 1000 ? 1 : 0)}k ft, ${st.W.toLocaleString()} lb, ${Math.round(st.thr * 100)}%${st.dirty ? ', dirty' : ''}`;
    frozen.push({ label, c: curves(m, r.x * 1.6), r });
    if (frozen.length > 3) frozen.shift();
    upd();
  });
  document.getElementById('dm-clear').addEventListener('click', () => { frozen = []; upd(); });

  function draw(ctx, w, h) {
    if (!m) return;
    const isT = st.view === 'thrust';
    const r = ranges(m);
    let xr = r.x, yr = isT ? r.thrust : r.power;
    for (const f of frozen) { xr = Math.max(xr, f.r.x); yr = Math.max(yr, isT ? f.r.thrust : f.r.power); }
    const c = curves(m, xr), cur = isT ? c.thrust : c.power;
    const clip = (pts) => pts.map(([x, y]) => [x, y > yr * 1.05 ? NaN : y]);
    const px = 58, py = 14, pw = w - px - 14, ph = h - py - 30;
    const yv = (V) => (isT ? m.TR(V) : m.PR(V) / P.HP);
    const av = (V) => (isT ? m.TA(V) : m.PA(V) / P.HP);
    const series = [];
    for (const f of frozen) {
      const fc = isT ? f.c.thrust : f.c.power;
      series.push({ pts: clip(fc.req), color: ASL.rgba('--ink', 0.45), width: 1.8, dash: [7, 5] });
      if (st.ac.kind !== 'glider') series.push({ pts: clip(fc.avail), color: ASL.rgba('--avail', 0.6), width: 1.8, dash: [7, 5] });
    }
    series.push({ pts: clip(cur.par), color: ASL.tok('--par'), width: 1.6, dash: [5, 4] });
    series.push({ pts: clip(cur.ind), color: ASL.tok('--ind'), width: 1.6, dash: [5, 4] });
    series.push({ pts: clip(cur.avail), color: ASL.tok('--avail'), width: 2.6 });
    series.push({ pts: clip(cur.req), color: ASL.tok('--ink'), width: 2.6 });
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, xr], yr: [0, yr],
      xLabel: 'airspeed V (ft/s)', yLabel: isT ? 'thrust or drag (lb)' : 'power (hp)', yFmt: (v) => Math.round(v).toLocaleString(),
      before: (cx, X, Y) => {
        cx.fillStyle = ASL.rgba('--unstable', 0.07); cx.fillRect(px, py, X(m.Vstall) - px, ph);
        if (m.canFly) { // excess band
          cx.beginPath();
          const pts = [];
          for (let V = m.Vmin; V <= m.Vmax; V += (m.Vmax - m.Vmin) / 120) pts.push(V);
          pts.push(m.Vmax);
          pts.forEach((V, i) => { const yy = Y(Math.min(av(V), yr)); i ? cx.lineTo(X(V), yy) : cx.moveTo(X(V), yy); });
          for (let i = pts.length - 1; i >= 0; i--) cx.lineTo(X(pts[i]), Y(Math.min(yv(pts[i]), yr)));
          cx.closePath(); cx.fillStyle = ASL.rgba('--avail', 0.12); cx.fill();
        }
      },
      series,
      after: (cx, X, Y) => {
        cx.font = ASL.font(10, 'mono', 700);
        cx.fillStyle = ASL.tok('--unstable'); cx.textAlign = 'left';
        if (X(m.Vstall) - px > 34) { cx.save(); cx.translate(X(m.Vstall) - 6, py + 60); cx.rotate(Math.PI / 2); cx.fillText('stall', 0, 0); cx.restore(); }
        const acc = ASL.tok('--accent');
        const dot = (V, y, r = 5) => { cx.fillStyle = acc; cx.beginPath(); cx.arc(X(V), Y(y), r, 0, 2 * Math.PI); cx.fill(); };
        const vline = (V, y) => { cx.strokeStyle = ASL.rgba('--accent', 0.55); cx.lineWidth = 1; cx.setLineDash([3, 3]); cx.beginPath(); cx.moveTo(X(V), Y(0)); cx.lineTo(X(V), Y(y)); cx.stroke(); cx.setLineDash([]); };
        const label = (txt, V, y, dx, dy, align) => { cx.fillStyle = acc; cx.textAlign = align; cx.fillText(txt, X(V) + dx, Y(y) + dy); };
        if (isT) {
          dot(m.VLD, m.TRmin); vline(m.VLD, m.TRmin);
          label('L/D max (min drag)', m.VLD, m.TRmin, 0, 18, 'center');
        } else {
          // tangent from the origin touches P_R at L/D max
          const slope = m.PR(m.VLD) / P.HP / m.VLD;
          const xe = Math.min(xr, (yr * 0.98) / slope);
          cx.strokeStyle = ASL.rgba('--accent', 0.8); cx.lineWidth = 1.3; cx.setLineDash([6, 4]);
          cx.beginPath(); cx.moveTo(X(0), Y(0)); cx.lineTo(X(xe), Y(xe * slope)); cx.stroke(); cx.setLineDash([]);
          dot(m.VLD, m.PR(m.VLD) / P.HP, 4);
          label('L/D max (tangent)', m.VLD, m.PR(m.VLD) / P.HP, -8, -8, 'right');
          dot(m.VPR, m.PRmin / P.HP); vline(m.VPR, m.PRmin / P.HP);
          label('P_R,min', m.VPR, m.PRmin / P.HP, 0, 18, 'center');
        }
        if (m.canFly) {
          const yMax = yv(m.Vmax);
          if (yMax <= yr) { dot(m.Vmax, yMax); vline(m.Vmax, yMax); label('V_max', m.Vmax, yMax, -8, -8, 'right'); }
          const yMin = Math.min(yv(m.Vmin), yr);
          dot(m.Vmin, yMin, 4); vline(m.Vmin, yMin);
          label(m.vminBy === 'stall' ? 'V_min (stall)' : 'V_min (thrust)', m.Vmin, yMin, 8, -6, 'left');
          // largest excess as a double arrow
          const ex = isT ? m.exT : m.exP;
          const y1 = yv(ex.V), y2 = Math.min(av(ex.V), yr);
          if (Y(y1) - Y(y2) > 18) {
            cx.strokeStyle = ASL.tok('--avail'); cx.lineWidth = 1.6;
            ASL.arrow(cx, X(ex.V), Y(y1) - 2, X(ex.V), Y(y2) + 2, ASL.tok('--avail'), 1.6, 7);
            ASL.arrow(cx, X(ex.V), Y(y2) + 2, X(ex.V), Y(y1) - 2, ASL.tok('--avail'), 1.6, 7);
            cx.fillStyle = ASL.tok('--avail'); cx.textAlign = 'left';
            cx.fillText(isT ? 'max excess thrust' : 'max excess power', X(ex.V) + 7, (Y(y1) + Y(y2)) / 2 + 4);
          }
        }
        cx.font = ASL.font(10, 'mono'); cx.fillStyle = ASL.tok('--ink-3'); cx.textAlign = 'left';
        if (frozen.length) cx.fillText('dashed: frozen curves', px + 5, py + 28);
      },
    });
  }

  P.loadDemo = (id) => {
    const p = { t38: { ac: 't38', h: 10000 }, c172: { ac: 'c172', h: 8000 } }[id];
    if (p) {
      const ac = P.ac(p.ac);
      chips.set(ac.id); setAc(ac); st.h = p.h; R.h.set(p.h); st.thr = 1; R.thr.set(100); st.dirty = false; cfg.set('clean', false);
      st.view = 'thrust'; view.set('thrust', false); upd();
    }
    P.scroll('demo');
  };
  setAc(st.ac);
  upd();
})();
