/* Airfoil chart reader: lift curve (with c_m,c/4) and drag polar (skin friction vs pressure drag). */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const cl0 = document.getElementById('ch-lift');
  if (!cl0) return;
  const st = { af: A.airfoil('2412'), Re: 6e6, a: 6 };
  let sec = A.section(st.af, st.Re);

  const chips = document.getElementById('ch-af');
  chips.innerHTML = A.AIRFOILS.map((a) => `<button type="button" class="chip" data-id="${a.id}" aria-pressed="false">${a.name}</button>`).join('');
  const syncChips = () => { for (const b of chips.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.id === st.af.id)); };
  for (const b of chips.querySelectorAll('.chip')) b.addEventListener('click', () => { st.af = A.airfoil(b.dataset.id); refresh(); });
  const reSeg = ASL.seg(document.getElementById('ch-re'), (r) => { st.Re = +r; refresh(); });
  const aR = ASL.range('ch-a', (x) => `${ASL.fmt(x, 2, true)}°`, (x) => { st.a = x; upd(); });
  const readEl = document.getElementById('ch-read'), noteEl = document.getElementById('ch-note');

  const vl = ASL.view(cl0, drawLift);
  const vd = ASL.view(document.getElementById('ch-drag'), drawDrag);

  function refresh() { sec = A.section(st.af, st.Re); syncChips(); upd(); }
  function upd() {
    const a = st.a, cl = sec.cl(a), parts = sec.cdParts(a);
    const rows = [
      ['α → c<sub>l</sub>', `${ASL.fmt(a, 2, true)}° → ${cl.toFixed(3)}`],
      ['c<sub>d</sub> (friction + pressure)', `${parts.total.toFixed(4)}`],
      ['split', `<span class="c-fric">${Math.round((parts.friction / parts.total) * 100)}%</span> / <span class="c-pdrag">${Math.round((parts.pressure / parts.total) * 100)}%</span>`],
      ['l/d = c<sub>l</sub>/c<sub>d</sub>', `${(cl / parts.total).toFixed(0)}`],
      ['α<sub>L=0</sub>', `${ASL.fmt(st.af.aL0, 1, true)}°`],
      ['a<sub>0</sub>', `${st.af.a0.toFixed(3)} /° (${(st.af.a0 * 57.3).toFixed(2)} /rad)`],
      ['c<sub>l,max</sub> at α<sub>stall</sub>', `${sec.clmax.toFixed(2)} at ${sec.astall.toFixed(1)}°`],
      ['c<sub>d,min</sub>', `${sec.cdmin.toFixed(4)}`],
      ['c<sub>m,c/4</sub>', `${ASL.fmt(sec.cmc4(a), 3, true)}`],
      ['c<sub>m,a.c.</sub>, x<sub>ac</sub>/c', `${ASL.fmt(st.af.cmac, 3, true)}, ${st.af.xac.toFixed(3)}`],
    ];
    readEl.innerHTML = rows.map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    noteEl.innerHTML = `${st.af.note} Data package pages ${st.af.pages}.`;
    vl.invalidate(); vd.invalidate();
  }

  function drawLift(ctx, w, h) {
    const px = 44, py = 12, pw = w - px - 46, ph = h - py - 28;
    const xr = [-12, 24], yr = [-1.2, 2.0];
    const pts = [];
    for (let a = xr[0]; a <= xr[1]; a += 0.1) pts.push([a, sec.cl(a)]);
    // secondary scale for c_m,c/4: [-0.4, 0.4] mapped onto the plot height
    const cmr = [-0.4, 0.4];
    const { X, Y } = ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xTicks: [-8, 0, 8, 16, 24], yTicks: [-0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6, 2.0],
      xZero: true, xLabel: 'section angle of attack α (deg)', yLabel: 'c_l', yFmt: (v) => ASL.fmt(v, 1),
      series: [{ pts, color: ASL.tok('--ind'), width: 2.6 }],
      after: (c, Xf, Yf) => {
        // zero-lift angle
        c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(Xf(st.af.aL0), Yf(0), 4, 0, 2 * Math.PI); c.fill();
        c.font = ASL.font(10, 'mono', 700); c.textAlign = 'left'; c.fillStyle = ASL.tok('--ink-2');
        c.fillText(`α_L=0 = ${ASL.fmt(st.af.aL0, 1, true)}°`, Xf(st.af.aL0) + 6, Yf(0) + 14);
        // slope triangle
        const a1 = st.af.aL0 + 2, a2 = a1 + 6;
        c.strokeStyle = ASL.tok('--accent'); c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(Xf(a1), Yf(sec.cl(a1))); c.lineTo(Xf(a2), Yf(sec.cl(a1))); c.lineTo(Xf(a2), Yf(sec.cl(a2))); c.stroke();
        c.fillStyle = ASL.tok('--accent'); c.fillText(`${pw < 420 ? 'a0' : 'a0 = Δc_l/Δα'} ≈ ${((sec.cl(a2) - sec.cl(a1)) / 6).toFixed(3)}/°`, Xf(a2) + 6, Yf((sec.cl(a1) + sec.cl(a2)) / 2) + 4);
        // clmax
        c.setLineDash([5, 4]); c.strokeStyle = ASL.rgba('--unstable', 0.8);
        c.beginPath(); c.moveTo(Xf(xr[0]), Yf(sec.clmax)); c.lineTo(Xf(sec.astall), Yf(sec.clmax)); c.lineTo(Xf(sec.astall), Yf(yr[0])); c.stroke(); c.setLineDash([]);
        c.fillStyle = ASL.tok('--unstable'); c.textAlign = 'left';
        c.fillText(`c_l,max ${sec.clmax.toFixed(2)}`, Xf(xr[0]) + 4, Yf(sec.clmax) - 5);
        const stl = `α_stall ${sec.astall.toFixed(1)}°`, fits = Xf(sec.astall) + 4 + c.measureText(stl).width < px + pw;
        c.textAlign = fits ? 'left' : 'right';
        c.fillText(stl, Xf(sec.astall) + (fits ? 4 : -4), Yf(-0.9)); c.textAlign = 'left';
        // c_m,c/4 on secondary scale
        const Ym = (m) => py + ph - ((m - cmr[0]) / (cmr[1] - cmr[0])) * ph;
        c.strokeStyle = ASL.tok('--pitch'); c.lineWidth = 1.6; c.setLineDash([4, 3]);
        c.beginPath();
        for (let a = xr[0], i = 0; a <= xr[1]; a += 0.2, i++) { const yy = Ym(sec.cmc4(a)); i ? c.lineTo(Xf(a), yy) : c.moveTo(Xf(a), yy); }
        c.stroke(); c.setLineDash([]);
        c.fillStyle = ASL.tok('--pitch'); c.fillText('c_m,c/4 (right scale)', Xf(-11), Ym(sec.cmc4(-11)) - 8);
        // cursor
        const cl = sec.cl(st.a);
        c.strokeStyle = ASL.rgba('--ink', 0.45); c.lineWidth = 1; c.setLineDash([3, 3]);
        c.beginPath(); c.moveTo(Xf(st.a), Yf(yr[0])); c.lineTo(Xf(st.a), Yf(cl)); c.lineTo(Xf(xr[0]), Yf(cl)); c.stroke(); c.setLineDash([]);
        c.fillStyle = ASL.tok('--ind'); c.beginPath(); c.arc(Xf(st.a), Yf(cl), 5, 0, 2 * Math.PI); c.fill();
      },
    });
    // right axis labels
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--pitch'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (const m of [-0.4, -0.2, 0, 0.2, 0.4]) ctx.fillText(ASL.fmt(m, 1), px + pw + 5, py + ph - ((m - cmr[0]) / (cmr[1] - cmr[0])) * ph);
    ctx.textBaseline = 'alphabetic';
  }

  function drawDrag(ctx, w, h) {
    const px = 50, py = 12, pw = w - px - 14, ph = h - py - 28;
    const xr = [-0.8, 1.8], yr = [0, 0.03];
    const curve = [], fr = [];
    const aStart = st.af.aL0 - 9, aEnd = sec.astall + 4;
    for (let a = aStart; a <= aEnd; a += 0.1) { const p = sec.cdParts(a); curve.push([sec.cl(a), p.total]); }
    for (let a = aStart; a <= sec.astall; a += 0.1) { const p = sec.cdParts(a); fr.push([sec.cl(a), p.friction, p.total]); }
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xTicks: [-0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6], yTicks: [0, 0.006, 0.012, 0.018, 0.024, 0.03],
      xZero: true, xLabel: 'section lift coefficient c_l', yLabel: 'c_d', yFmt: (v) => v.toFixed(3),
      before: (c, X, Y) => {
        // friction band
        c.beginPath(); c.moveTo(X(fr[0][0]), Y(0));
        for (const [x, f] of fr) c.lineTo(X(x), Y(f));
        c.lineTo(X(fr[fr.length - 1][0]), Y(0)); c.closePath(); c.fillStyle = ASL.rgba('--fric', 0.22); c.fill();
        // pressure band
        c.beginPath();
        fr.forEach(([x, f], i) => (i ? c.lineTo(X(x), Y(f)) : c.moveTo(X(x), Y(f))));
        for (let i = fr.length - 1; i >= 0; i--) c.lineTo(X(fr[i][0]), Y(Math.min(fr[i][2], yr[1] * 1.2)));
        c.closePath(); c.fillStyle = ASL.rgba('--pdrag', 0.25); c.fill();
      },
      series: [{ pts: curve, color: ASL.tok('--ink'), width: 2.4 }],
      after: (c, X, Y) => {
        c.font = ASL.font(10, 'mono', 700); c.textAlign = 'left';
        c.fillStyle = ASL.tok('--fric'); c.fillText('skin friction', X(-0.75), Y(0.0015));
        c.fillStyle = ASL.tok('--pdrag'); c.fillText('pressure drag', X(1.0), Y(0.0125));
        const cl = sec.cl(st.a), cd = sec.cd(st.a);
        c.strokeStyle = ASL.rgba('--ink', 0.45); c.lineWidth = 1; c.setLineDash([3, 3]);
        c.beginPath(); c.moveTo(X(cl), Y(0)); c.lineTo(X(cl), Y(Math.min(cd, 0.0295))); c.lineTo(X(xr[0]), Y(Math.min(cd, 0.0295))); c.stroke(); c.setLineDash([]);
        c.fillStyle = ASL.tok('--ind'); c.beginPath(); c.arc(X(cl), Y(Math.min(cd, 0.0295)), 5, 0, 2 * Math.PI); c.fill();
        if (cd > 0.03) { c.fillStyle = ASL.tok('--unstable'); c.textAlign = 'right'; c.fillText(`c_d = ${cd.toFixed(3)} (off scale, stalled)`, X(xr[1]) - 4, Y(0.0285)); }
        c.fillStyle = ASL.tok('--ink-2'); c.textAlign = 'left';
        c.fillText(`read c_d at c_l = ${cl.toFixed(2)}, not at α`, X(xr[0]) + 6, Y(yr[1]) + 28);
      },
    });
  }

  A.loadChart = (preset) => {
    if (preset === 'p6') { st.af = A.airfoil('65-210'); st.Re = 9e6; reSeg.set('9e6', false); st.a = 6; aR.set(6); refresh(); }
    document.getElementById('charts').scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };
  refresh();
})();
