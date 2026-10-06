/* Center of pressure vs aerodynamic center. x_cp = x_ac - c_m,ac / c_l */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, DEG = ASL.DEG;
  const cvs = document.getElementById('cp-canvas');
  if (!cvs) return;
  const state = { a: 4, af: A.airfoil('2412') };
  let sec = A.section(state.af);
  let shape = A.nacaShape(...state.af.shape);

  ASL.range('cp-a', (x) => `${ASL.fmt(x, 2, true)}°`, (x) => { state.a = x; v.invalidate(); vp.invalidate(); });
  ASL.seg(document.getElementById('cp-af'), (id) => {
    state.af = A.airfoil(id); sec = A.section(state.af); shape = A.nacaShape(...state.af.shape);
    v.invalidate(); vp.invalidate();
  });
  const xcp = (a) => { const cl = sec.cl(a); return Math.abs(cl) < 1e-6 ? Infinity : state.af.xac - state.af.cmac / cl; };

  const v = ASL.view(cvs, draw);
  const vp = ASL.view(document.getElementById('cp-plot'), drawPlot);

  function foil(ctx, x0, y0, s, col) {
    ctx.beginPath();
    shape.outline.forEach(([x, y], i) => (i ? ctx.lineTo(x0 + x * s, y0 - y * s) : ctx.moveTo(x0 + x * s, y0 - y * s)));
    ctx.closePath();
    ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill();
    ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1; ctx.stroke();
    // chord ticks
    ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(9.5); ctx.textAlign = 'center';
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      ctx.fillRect(x0 + f * s - 0.5, y0 + 0.09 * s, 1, 6);
      ctx.fillText(f === 0.25 ? 'c/4' : `${f}c`, x0 + f * s, y0 + 0.09 * s + 17);
    }
  }

  function draw(ctx, w, h) {
    const s = Math.min(w * 0.5, h * 1.1);
    const x0 = (w - s) / 2 + 0.05 * s;
    const yTop = h * 0.3, yBot = h * 0.76;
    const a = state.a, cl = sec.cl(a);
    const Lpx = ASL.clamp(cl, -0.4, 1.8) * h * 0.14;
    const al = a * DEG;
    const dir = [-Math.sin(al), -Math.cos(al)]; // screen direction of lift (up, tilted back)
    // labels
    ctx.font = ASL.font(11, 'mono', 700); ctx.textAlign = 'left'; ctx.fillStyle = ASL.tok('--ink-2');
    ctx.fillText('Resultant at the center of pressure (moment = 0)', 10, 18);
    ctx.fillText('Same force at the aerodynamic center + constant M_ac', 10, h * 0.5 + 10);

    // ---- top: CP
    foil(ctx, x0, yTop, s);
    const xc = xcp(a);
    const off = !isFinite(xc) || xc < -0.6 || xc > 1.9;
    const xs = x0 + ASL.clamp(isFinite(xc) ? xc : 1.9, -0.6, 1.9) * s;
    if (Math.abs(Lpx) > 2) {
      const col = ASL.tok('--ind');
      ASL.arrow(ctx, xs, yTop, xs + dir[0] * Lpx, yTop + dir[1] * Lpx, col, 2.6, 10);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(xs, yTop, 4, 0, 2 * Math.PI); ctx.fill();
      ctx.font = ASL.font(11, 'mono', 700); ctx.textAlign = 'center';
      ctx.fillText(off ? 'x_cp off the chord →' : `x_cp = ${ASL.fmt(xc, 2)}c`, ASL.clamp(xs, 70, w - 70), yTop + 0.09 * s + 32);
    } else {
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = ASL.tok('--unstable'); ctx.textAlign = 'center';
      ctx.fillText('c_l ≈ 0: only a pure moment is left, x_cp → ∞', w / 2, yTop - 0.12 * s);
    }

    // ---- bottom: AC + moment
    foil(ctx, x0, yBot, s);
    const xa = x0 + state.af.xac * s;
    if (Math.abs(Lpx) > 2) ASL.arrow(ctx, xa, yBot, xa + dir[0] * Lpx, yBot + dir[1] * Lpx, ASL.tok('--ind'), 2.6, 10);
    ctx.fillStyle = ASL.tok('--accent'); ctx.beginPath(); ctx.arc(xa, yBot, 4, 0, 2 * Math.PI); ctx.fill();
    if (Math.abs(state.af.cmac) > 1e-4) {
      // nose-up positive: nose on the left, so nose-down (negative) is counter-clockwise on screen
      const r = 0.07 * s;
      ASL.arcArrow(ctx, xa, yBot, r + 8, -Math.PI * 0.95, Math.PI * 0.75, state.af.cmac < 0 ? -1 : 1, ASL.tok('--pitch'), 2.2);
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = ASL.tok('--pitch'); ctx.textAlign = 'right';
      ctx.fillText(`c_m,ac = ${ASL.fmt(state.af.cmac, 3, true)}`, xa - r - 14, yBot - r - 8);
    } else {
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'right';
      ctx.fillText('symmetric: c_m,ac = 0, so AC = CP', xa - 12, yBot - 0.08 * s - 6);
    }
    ctx.font = ASL.font(10.5, 'mono'); ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'right';
    ctx.fillText(`α = ${ASL.fmt(a, 2, true)}°   c_l = ${ASL.fmt(cl, 3)}`, w - 10, 18);
  }

  function drawPlot(ctx, w, h) {
    const px = 44, py = 10, pw = w - px - 14, ph = h - py - 26;
    const pts = [];
    for (let a = -1; a <= 14; a += 0.05) { const x = xcp(a); pts.push([a, isFinite(x) && Math.abs(x) < 10 ? x : NaN]); }
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [-1, 14], yr: [-0.2, 1.4], yTicks: [0, 0.25, 0.5, 0.75, 1, 1.25],
      xTicks: [0, 2, 4, 6, 8, 10, 12, 14], xLabel: 'α (deg)', yLabel: 'x/c', yFmt: (v2) => ASL.fmt(v2, 2),
      series: [
        { pts: [[-1, state.af.xac], [14, state.af.xac]], color: ASL.tok('--accent'), width: 1.5, dash: [6, 4] },
        { pts, color: ASL.tok('--ind'), width: 2.4 },
      ],
      before: (c, X, Y) => { c.fillStyle = ASL.rgba('--ink-3', 0.08); c.fillRect(px, Y(1), pw, Y(0) - Y(1)); },
      after: (c, X, Y) => {
        const x = xcp(state.a);
        if (isFinite(x) && x > -0.2 && x < 1.4) { c.fillStyle = ASL.tok('--ind'); c.beginPath(); c.arc(X(state.a), Y(x), 4.5, 0, 2 * Math.PI); c.fill(); }
        c.font = ASL.font(10, 'mono', 700); c.textAlign = 'right';
        // the CP sits on or behind the a.c. here, so labels below the dashed line stay clear of the curve
        c.textAlign = 'left'; c.fillStyle = ASL.tok('--accent');
        c.fillText(`a.c. = ${ASL.fmt(state.af.xac, 3)}c, fixed`, X(0) + 4, Y(state.af.xac) + 15);
        const xl = xcp(8.5);
        c.textAlign = 'center'; c.fillStyle = ASL.tok('--ind');
        c.fillText('center of pressure', X(8.5), Y(isFinite(xl) ? Math.min(xl, 1.2) : state.af.xac) - 9);
        c.textAlign = 'right'; c.fillStyle = ASL.tok('--ink-3'); c.font = ASL.font(10, 'mono');
        c.fillText('shaded band = on the chord', px + pw - 4, Y(1) + 14);
      },
    });
  }
})();
