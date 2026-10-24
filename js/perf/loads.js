/* Load factor and FAR 23 limits: V-n diagram with a level-turn probe (n = 1/cos φ). */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const cv = document.getElementById('vn-canvas');
  if (!cv) return;
  const W = 2200, S = 174, rho = A.atmEng(0).rho;
  const CATS = [
    { id: 'normal', name: 'Normal', pos: 3.8, neg: -1.5, clmax: 1.6, clmin: -0.8, vd: 180 },
    { id: 'utility', name: 'Utility', pos: 4.5, neg: -2.0, clmax: 1.6, clmin: -0.8, vd: 180 },
    { id: 'aero', name: 'Aerobatic', pos: 6.0, neg: -3.0, clmax: 1.6, clmin: -0.8, vd: 180 },
    { id: 'flaps', name: 'Flaps down', pos: 1.5, neg: 0, clmax: 2.1, clmin: -0.8, vd: 85 },
  ];
  const st = { c: CATS[0], v: 110, phi: 45 };
  const catEl = document.getElementById('vn-cat');
  catEl.innerHTML = CATS.map((c) => `<button type="button" class="chip" data-id="${c.id}" aria-pressed="${c === st.c}">${c.name}</button>`).join('');
  for (const b of catEl.querySelectorAll('.chip')) b.addEventListener('click', () => {
    st.c = CATS.find((c) => c.id === b.dataset.id);
    for (const x of catEl.querySelectorAll('.chip')) x.setAttribute('aria-pressed', String(x === b));
    upd();
  });
  ASL.range('vn-v', (x) => `${x} kt`, (x) => { st.v = x; upd(); });
  ASL.range('vn-phi', (x) => `${x}° → n = ${(1 / Math.cos(x * ASL.DEG)).toFixed(2)}`, (x) => { st.phi = x; upd(); });
  const pill = document.getElementById('vn-pill'), readEl = document.getElementById('vn-read');
  const vw = ASL.view(cv, draw);

  const nPos = (kt) => (0.5 * rho * (kt * A.KT) ** 2 * S * st.c.clmax) / W;
  const nNeg = (kt) => (0.5 * rho * (kt * A.KT) ** 2 * S * st.c.clmin) / W;
  const vs1 = () => Math.sqrt((2 * W) / (rho * S * st.c.clmax)) / A.KT;
  const vA = () => vs1() * Math.sqrt(st.c.pos);

  function status() {
    const n = 1 / Math.cos(st.phi * ASL.DEG), c = st.c;
    if (st.v > c.vd) return ['unstable', c.id === 'flaps' ? 'Faster than the flap speed limit' : 'Faster than the dive speed V_D'];
    if (n > nPos(st.v)) return ['marginal', 'Stalls first: the wing can’t make this much lift at this speed'];
    if (n > 1.5 * c.pos) return ['unstable', 'Beyond the ultimate load: the structure may fail'];
    if (n > c.pos) return ['unstable', 'Over the limit load: possible permanent damage'];
    return ['stable', 'Inside the envelope'];
  }
  function upd() {
    const n = 1 / Math.cos(st.phi * ASL.DEG), c = st.c;
    const [cls, txt] = status();
    pill.className = `pill ${cls}`; pill.textContent = txt;
    const rows = [
      ['Load factor n = 1/cos φ', `${n.toFixed(2)} g`],
      ['Most the wing can make here, qSC<sub>L,max</sub>/W', `${nPos(st.v).toFixed(2)} g`],
      ['V<sub>stall</sub> at 1g', `${vs1().toFixed(0)} kt`],
      ['V<sub>stall</sub> in this turn = V<sub>s</sub>√n', `${(vs1() * Math.sqrt(n)).toFixed(0)} kt`],
      ['Maneuvering speed V<sub>A</sub> = V<sub>s</sub>√n<sub>limit</sub>', `${vA().toFixed(0)} kt`],
      ['Limit / ultimate (×1.5)', `+${c.pos.toFixed(1)} / +${(1.5 * c.pos).toFixed(1)} g`],
    ];
    readEl.innerHTML = rows.map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    vw.invalidate();
  }

  function draw(ctx, w, h) {
    const c = st.c, xr = [0, 200], yr = [Math.min(-2, c.neg - 1.2), Math.max(4.5, 1.5 * c.pos + 0.6)];
    const px = 40, py = 12, pw = w - px - 14, ph = h - py - 30;
    const va = vA(), vneg = Math.sqrt((2 * W * Math.abs(c.neg)) / (rho * S * Math.abs(c.clmin))) / A.KT;
    const posCurve = [], negCurve = [];
    for (let v = 0; v <= xr[1]; v += 1) { posCurve.push([v, nPos(v) <= yr[1] ? nPos(v) : NaN]); negCurve.push([v, nNeg(v) >= yr[0] ? nNeg(v) : NaN]); }
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xTicks: [0, 40, 80, 120, 160, 200], xLabel: 'airspeed (kt)', yLabel: 'load factor n', yFmt: (v) => ASL.fmt(v, 0), xZero: true,
      before: (cx, X, Y) => {
        // envelope fill
        cx.beginPath();
        cx.moveTo(X(vs1()), Y(1));
        for (let v = vs1(); v <= Math.min(va, c.vd); v += 0.5) cx.lineTo(X(v), Y(nPos(v)));
        cx.lineTo(X(Math.min(va, c.vd)), Y(Math.min(c.pos, nPos(Math.min(va, c.vd)))));
        cx.lineTo(X(c.vd), Y(c.pos)); cx.lineTo(X(c.vd), Y(c.neg));
        if (c.neg < 0) { cx.lineTo(X(Math.min(vneg, c.vd)), Y(c.neg)); for (let v = Math.min(vneg, c.vd); v >= 0; v -= 0.5) cx.lineTo(X(v), Y(Math.max(nNeg(v), c.neg))); }
        else cx.lineTo(X(0), Y(0));
        cx.lineTo(X(0), Y(0)); cx.lineTo(X(vs1()), Y(1)); cx.closePath();
        cx.fillStyle = ASL.rgba('--avail', 0.12); cx.fill();
      },
      series: [
        { pts: posCurve, color: ASL.tok('--ink-2'), width: 1.6, dash: [5, 4] },
        { pts: negCurve, color: ASL.tok('--ink-2'), width: 1.6, dash: [5, 4] },
        { pts: [[va, c.pos], [c.vd, c.pos]], color: ASL.tok('--unstable'), width: 2.2 },
        { pts: [[vneg, c.neg], [c.vd, c.neg]], color: ASL.tok('--unstable'), width: 2.2 },
        { pts: [[0, 1.5 * c.pos], [xr[1], 1.5 * c.pos]], color: ASL.rgba('--unstable', 0.55), width: 1.2, dash: [3, 4] },
        { pts: [[c.vd, c.neg], [c.vd, c.pos]], color: ASL.tok('--unstable'), width: 2.2 },
      ],
      after: (cx, X, Y) => {
        cx.font = ASL.font(10, 'mono', 700);
        cx.fillStyle = ASL.tok('--unstable'); cx.textAlign = 'right';
        cx.fillText(`limit +${c.pos}g`, X(c.vd) - 6, Y(c.pos) - 6);
        if (c.neg < 0) cx.fillText(`limit ${ASL.fmt(c.neg, 1)}g`, X(c.vd) - 6, Y(c.neg) - 6);
        cx.fillText(`ultimate +${(1.5 * c.pos).toFixed(1)}g`, X(xr[1]) - 4, Y(1.5 * c.pos) - 5);
        cx.textAlign = 'left';
        cx.fillText(c.id === 'flaps' ? 'V_FE' : 'V_D', X(c.vd) + 4, Y(0) - 6);
        cx.fillStyle = ASL.tok('--ink-2'); cx.textAlign = 'left';
        cx.fillText('stall: n = qSC_L,max/W', X(Math.min(va, 100) * 0.55) + 4, Y(nPos(Math.min(va, 100) * 0.55)) - 18);
        cx.fillStyle = ASL.tok('--accent'); cx.textAlign = 'center';
        cx.beginPath(); cx.arc(X(va), Y(c.pos), 4, 0, 2 * Math.PI); cx.fill(); cx.fillText('V_A', X(va), Y(c.pos) - 9);
        cx.beginPath(); cx.arc(X(vs1()), Y(1), 4, 0, 2 * Math.PI); cx.fill(); cx.fillText('V_s', X(vs1()), Y(1) + 16);
        // probe
        const n = 1 / Math.cos(st.phi * ASL.DEG), [cls] = status();
        cx.fillStyle = ASL.tok(cls === 'stable' ? '--ink' : cls === 'marginal' ? '--marginal' : '--unstable');
        cx.beginPath(); cx.arc(X(st.v), Y(Math.min(n, yr[1])), 6, 0, 2 * Math.PI); cx.fill();
        cx.textAlign = st.v > 150 ? 'right' : 'left';
        cx.fillText(`${st.phi}° bank: ${n.toFixed(2)}g`, X(st.v) + (st.v > 150 ? -10 : 10), Y(Math.min(n, yr[1])) + 4);
      },
    });
  }
  upd();
})();
