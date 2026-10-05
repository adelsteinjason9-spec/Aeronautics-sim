/* Longitudinal static stability: CG vs neutral point, Cm–alpha, and a short-period style gust response. */
(function () {
  'use strict';
  const ASL = window.ASL, DEG = ASL.DEG;
  const cvs = document.getElementById('pitch-canvas');
  if (!cvs) return;
  const cmCvs = document.getElementById('pitch-cm');
  const readouts = document.getElementById('pitch-readouts');
  const pill = document.getElementById('pitch-pill');

  const XLE = 0.95, CHORD = 1.75;
  // Course model (ASEN 2502 equation sheet) for a generic light airplane, angles in degrees:
  // dCM/da = a[(h_cg - h_acwb) - (a_t/a) V_H (1 - de/da)],  CM0 = CMac_wb + V_H a_t (i_t + eps0)
  const A = 0.08, AT = 0.06, HAC = 0.25, DEDA = 0.4, CMAC = -0.05, IT = 3, EPS0 = 0;
  const TSIM = 8, DT = 0.02;
  const state = { cg: 0.25, vh: 0.6, t: 0, sim: null, running: false };

  const np = () => HAC + state.vh * (AT / A) * (1 - DEDA);
  const sm = () => np() - state.cg;
  const cma = () => -A * sm(); // per degree, equals a[(h_cg - h_acwb) - (a_t/a)V_H(1 - de/da)]
  const cm0 = () => CMAC + state.vh * AT * (IT + EPS0);

  function simulate() {
    const k = 60 * sm(), c = 0.5 + 3.5 * state.vh;
    const f = (t, x) => [x[1], -k * x[0] - c * x[1]];
    let x = [6 * DEG, 0];
    const pts = [];
    let departed = null;
    for (let i = 0; i <= TSIM / DT; i++) {
      pts.push([i * DT, x[0] / DEG]);
      if (Math.abs(x[0]) > 35 * DEG) { departed = i * DT; break; }
      x = ASL.rk4(f, i * DT, x, DT);
    }
    state.sim = { pts, departed };
  }
  function thetaAt(t) {
    const p = state.sim.pts;
    const i = Math.min(p.length - 1, Math.floor(t / DT));
    return p[i][1] * DEG;
  }

  function update() {
    const S = sm();
    const trim = S > 0.002 && cm0() > 0 ? (cm0() / (A * S)) : null;
    readouts.innerHTML = [
      ['Neutral point', `${ASL.fmt(np() * 100, 0)}% MAC`],
      ['Static margin', `${ASL.fmt(S * 100, 0, true)}% MAC`],
      ['∂C<sub>M,cg</sub>/∂α', `${ASL.fmt(cma(), 4, true)} /deg`],
      ['C<sub>M0</sub> → trim α<sub>e</sub>', `${ASL.fmt(cm0(), 3, true)} → ${trim !== null && trim < 25 ? ASL.fmt(trim, 1) + '°' : 'none'}`],
    ].map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    let cls, txt;
    if (S > 0.05) { cls = 'stable'; txt = 'Statically stable'; }
    else if (S > 0.01) { cls = 'marginal'; txt = 'Barely stable'; }
    else if (S >= -0.01) { cls = 'neutral'; txt = 'Neutral'; }
    else { cls = 'unstable'; txt = 'Unstable: CG behind NP'; }
    pill.innerHTML = `<span class="pill ${cls}">${txt}</span>`;
    simulate();
    v.invalidate(); vc.invalidate();
  }

  ASL.range('pitch-cg', (x) => `${x}% MAC`, (x) => { state.cg = x / 100; state.running = false; state.t = 0; update(); });
  ASL.range('pitch-vh', (x) => ASL.fmt(x, 2), (x) => { state.vh = x; state.running = false; state.t = 0; update(); });
  document.getElementById('pitch-gust').addEventListener('click', () => {
    state.t = 0; state.running = true; v.animating = true;
    if (ASL.reducedMotion) { state.t = TSIM; }
  });

  const v = ASL.view(cvs, draw);
  const vc = ASL.view(cmCvs, drawCm);
  v.tick = (dt) => {
    if (!state.running) { v.animating = false; return; }
    state.t += dt;
    const end = state.sim.departed !== null ? state.sim.departed : TSIM;
    if (state.t >= end) { state.t = end; v.animating = false; }
  };

  function draw(ctx, w, h) {
    const s = (w * 0.66) / 9.6;
    const cxp = w * 0.47, cyp = h * 0.46;
    const xcg = XLE - state.cg * CHORD;
    const th = state.running || state.t > 0 ? thetaAt(state.t) : 0;
    const ct = Math.cos(th), st = Math.sin(th);
    // body (x fwd, z down) -> screen, rotating about the CG
    const P = (x, z) => {
      const dx = x - xcg, dz = z;
      return [cxp + s * (ct * dx + st * dz), cyp + s * (-st * dx + ct * dz)];
    };

    // streamlines (relative wind from the right)
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.3); ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const y = h * (0.12 + i * 0.25);
      ctx.beginPath(); ctx.moveTo(w - 10, y); ctx.lineTo(w * 0.83, y); ctx.stroke();
      ASL.arrow(ctx, w - 10, y, w * 0.83, y, ASL.rgba('--ink-3', 0.45), 1, 6);
    }
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'right';
    ctx.fillText('relative wind', w - 10, h * 0.12 - 6);

    // fuselage profile
    const ST = [[4.35, 0.03, 0.06], [3.95, 0.32, 0.05], [3.0, 0.58, 0.02], [1.6, 0.68, -0.02], [0, 0.62, 0], [-2, 0.46, -0.08], [-4.2, 0.25, -0.2], [-5.25, 0.13, -0.26]];
    ctx.beginPath();
    ST.forEach(([x, hh, zc], i) => { const p = P(x, zc - hh); i ? ctx.lineTo(...p) : ctx.moveTo(...p); });
    for (let i = ST.length - 1; i >= 0; i--) { const [x, hh, zc] = ST[i]; ctx.lineTo(...P(x, zc + hh)); }
    ctx.closePath();
    ctx.fillStyle = ASL.tok('--plane-body'); ctx.fill();
    ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1.2; ctx.stroke();
    // canopy
    ctx.beginPath(); ctx.moveTo(...P(3.0, -0.52)); ctx.lineTo(...P(2.2, -0.74)); ctx.lineTo(...P(1.5, -0.72)); ctx.lineTo(...P(1.4, -0.62)); ctx.closePath();
    ctx.fillStyle = ASL.tok('--plane-glass'); ctx.fill();

    // fin
    const finScale = 1;
    ctx.beginPath();
    ctx.moveTo(...P(-3.45, -0.2)); ctx.lineTo(...P(-3.45 - 1.85 * Math.tan(38 * DEG) * finScale, -2.05));
    ctx.lineTo(...P(-3.45 - 1.85 * Math.tan(38 * DEG) - 0.85, -2.05)); ctx.lineTo(...P(-5.15, -0.2)); ctx.closePath();
    ctx.fillStyle = ASL.tok('--plane-tail'); ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.stroke();

    // airfoil helper
    const airfoil = (xle, c, z, t, col) => {
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const u = i / 20; const x = xle - u * c;
        const yt = 5 * t * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4);
        const p = P(x, z - yt * c); i ? ctx.lineTo(...p) : ctx.moveTo(...p);
      }
      for (let i = 20; i >= 0; i--) {
        const u = i / 20; const x = xle - u * c;
        const yt = 5 * t * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4);
        ctx.lineTo(...P(x, z + yt * c * 0.6));
      }
      ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1; ctx.stroke();
    };
    // horizontal tail, sized with V_H
    const tailC = 0.55 + 1.1 * state.vh;
    airfoil(-3.95 - (tailC - 1.15) * 0.3, tailC, -0.15, 0.1, ASL.tok('--pitch'));
    // wing
    airfoil(XLE, CHORD, 0.55, 0.14, ASL.tok('--plane-wing'));

    // MAC bar with CG and NP markers
    const zb = 1.25;
    const a = P(XLE, zb), b = P(XLE - CHORD, zb);
    ctx.strokeStyle = ASL.tok('--ink-2'); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      const p1 = P(XLE - f * CHORD, zb - 0.07), p2 = P(XLE - f * CHORD, zb + 0.07);
      ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.stroke();
    }
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText('MAC', Math.min(a[0], b[0]) - 8, (a[1] + b[1]) / 2);
    ctx.textBaseline = 'alphabetic';

    // NP triangle (drawn on the bar and projected up to the wing)
    const xnp = XLE - np() * CHORD;
    const npP = P(xnp, zb);
    ctx.fillStyle = ASL.tok('--accent');
    ctx.beginPath(); ctx.moveTo(npP[0], npP[1] + 2); ctx.lineTo(npP[0] - 7, npP[1] + 14); ctx.lineTo(npP[0] + 7, npP[1] + 14); ctx.closePath(); ctx.fill();
    ctx.font = ASL.font(11, 'mono', 700); ctx.textAlign = 'center';
    ctx.fillText('NP', npP[0], npP[1] + 27);
    // CG symbol on bar and at the pivot
    const cgSym = (x, y, r) => {
      ctx.fillStyle = ASL.tok('--surface'); ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = ASL.tok('--ink');
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, 0, Math.PI / 2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, Math.PI, 1.5 * Math.PI); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ASL.tok('--ink'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke();
    };
    const cgBar = P(xcg, zb);
    cgSym(cgBar[0], cgBar[1], 7);
    ctx.fillStyle = ASL.tok('--ink'); ctx.font = ASL.font(11, 'mono', 700);
    ctx.fillText('CG', cgBar[0], cgBar[1] - 12);
    cgSym(cxp, cyp, 8);

    // moment arrow for a nose-up disturbance
    const S = sm();
    const disturbed = state.running || state.t > 0 ? th : 5 * DEG;
    const M = -60 * S * disturbed; // sign of pitching acceleration from stiffness
    if (Math.abs(S) > 0.008 && Math.abs(disturbed) > 0.2 * DEG) {
      const restoring = M * disturbed < 0;
      const col = restoring ? ASL.tok('--stable') : ASL.tok('--unstable');
      // nose-down = clockwise on screen (nose points right)
      ASL.arcArrow(ctx, cxp, cyp, s * 1.35, -Math.PI * 0.75, Math.PI * 0.45, M < 0 ? 1 : -1, col, 2.5);
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = col; ctx.textAlign = 'left';
      ctx.fillText(restoring ? 'restoring' : 'diverging', cxp - s * 1.8, cyp - s * 1.55);
    }

    // inset: pitch response
    const iw = Math.min(230, w * 0.4), ih = Math.min(90, h * 0.3);
    const ix = w - iw - 10, iy = h - ih - 22;
    const pts = state.sim.pts;
    const shown = state.running || state.t > 0 ? pts.filter((p) => p[0] <= state.t) : [];
    ASL.chart(ctx, {
      x: ix, y: iy, w: iw, h: ih, xr: [0, TSIM], yr: [-12, 36],
      xTicks: [0, 2, 4, 6, 8], yTicks: [0, 15, 30],
      series: [{ pts, color: ASL.rgba('--pitch', 0.25), width: 1.5 }, { pts: shown, color: ASL.tok('--pitch'), width: 2 }],
      yLabel: 'pitch after gust (°)',
    });
    if (state.sim.departed !== null && state.t >= state.sim.departed - 1e-6) {
      ctx.font = ASL.font(12, 'mono', 700); ctx.fillStyle = ASL.tok('--unstable'); ctx.textAlign = 'left';
      ctx.fillText('Pitch divergence: nose keeps rising', 12, h - 14);
    }
  }

  function drawCm(ctx, w, h) {
    const px = 50, py = 12, pw = w - px - 14, ph = h - py - 28;
    const xr = [-4, 14], yr = [-0.36, 0.36];
    const S = sm(), slope = cma();
    const CM0 = cm0();
    const line = [[xr[0], CM0 + slope * xr[0]], [xr[1], CM0 + slope * xr[1]]];
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xTicks: [-4, 0, 4, 8, 12], yTicks: [-0.3, -0.15, 0, 0.15, 0.3],
      xLabel: 'angle of attack α (deg)', yLabel: 'C_M,cg  (+ = nose up)', xZero: true,
      yFmt: (v) => ASL.fmt(v, 2),
      before: (c, X, Y) => {
        c.fillStyle = ASL.rgba('--unstable', 0.05); c.fillRect(px, py, pw, Y(0) - py);
        c.fillStyle = ASL.rgba('--stable', 0.05); c.fillRect(px, Y(0), pw, py + ph - Y(0));
        c.font = ASL.font(10); c.fillStyle = ASL.tok('--ink-3'); c.textAlign = 'right';
        c.fillText('nose-down moment', px + pw - 6, Y(-0.3));
      },
      series: [{ pts: line, color: S > 0.01 ? ASL.tok('--stable') : S < -0.01 ? ASL.tok('--unstable') : ASL.tok('--neutral'), width: 2.5 }],
      after: (c, X, Y) => {
        if (Math.abs(slope) > 1e-6) {
          const at = -CM0 / slope;
          if (at > xr[0] && at < xr[1]) {
            c.lineWidth = 2;
            if (slope < 0) { c.fillStyle = ASL.tok('--stable'); c.beginPath(); c.arc(X(at), Y(0), 5, 0, 2 * Math.PI); c.fill(); }
            else { c.strokeStyle = ASL.tok('--unstable'); c.beginPath(); c.arc(X(at), Y(0), 5, 0, 2 * Math.PI); c.stroke(); }
            c.font = ASL.font(10, 'mono', 700); c.fillStyle = ASL.tok('--ink-2'); c.textAlign = 'left';
            c.fillText(slope < 0 ? 'trim (stable)' : 'trim (unstable)', X(at) + 8, Y(0) - 8);
          }
        }
        c.font = ASL.font(10.5, 'mono'); c.fillStyle = ASL.tok('--ink-2'); c.textAlign = 'right';
        c.fillText(`slope Cmα = ${ASL.fmt(slope, 4, true)}/deg`, px + pw - 6, py + 14);
      },
    });
  }

  update();
})();
