/* Directional (weathercock) stability: top view in sideslip, fin vs fuselage, Cn–beta. */
(function () {
  'use strict';
  const ASL = window.ASL, DEG = ASL.DEG, K_CN = ASL.lat.K_CN;
  const cvs = document.getElementById('yaw-canvas');
  if (!cvs) return;
  const pill = document.getElementById('yaw-pill');
  const state = { beta: 10 * DEG, fin: 1, long: false, flow: 0, running: false, x: [0, 0], departed: false, simT: 0 };

  const fusNb = () => -2.0 * (state.long ? 1.6 : 1);
  const finNb = () => 6.5 * state.fin;
  const Nb = () => fusNb() + finNb();
  const Nr = () => -0.15 - 0.61 * state.fin;
  const shownBeta = () => (state.running || state.simT > 0 ? state.x[0] : state.beta);

  function updatePill() {
    const n = Nb();
    const [cls, txt] = n > 0.15 ? ['stable', 'Weathercock stable'] : n < -0.15 ? ['unstable', 'Directionally unstable'] : ['neutral', 'Neutral'];
    pill.innerHTML = `<span class="pill ${cls}">${txt}</span><span class="mono hint">C<sub>nβ</sub> = ${ASL.fmt(n * K_CN, 3, true)} /rad</span>`;
  }
  const stop = () => { state.running = false; state.simT = 0; state.departed = false; };
  ASL.range('yaw-beta', (x) => `${ASL.fmt(x, 0, true)}°`, (x) => { state.beta = x * DEG; stop(); v.invalidate(); vc.invalidate(); });
  ASL.range('yaw-fin', (x) => `${Math.round(x * 100)}%`, (x) => { state.fin = x; stop(); updatePill(); v.invalidate(); vc.invalidate(); });
  document.getElementById('yaw-long').addEventListener('change', (e) => { state.long = e.target.checked; stop(); updatePill(); v.invalidate(); vc.invalidate(); });
  document.getElementById('yaw-release').addEventListener('click', () => {
    state.x = [state.beta, 0]; state.simT = 0; state.running = true; state.departed = false;
    if (ASL.reducedMotion) { // jump to a settled/departed state
      for (let i = 0; i < 600 && state.running; i++) step(0.02);
    }
  });

  function step(dt) {
    const f = (t, x) => [x[1], -Nb() * x[0] + Nr() * x[1]];
    const n = 4;
    for (let i = 0; i < n; i++) state.x = ASL.rk4(f, 0, state.x, dt / n);
    state.simT += dt;
    if (Math.abs(state.x[0]) > 90 * DEG) { state.x[0] = Math.sign(state.x[0]) * 90 * DEG; state.departed = true; state.running = false; }
    if (state.simT > 14) state.running = false;
  }

  const v = ASL.view(cvs, draw);
  const vc = ASL.view(document.getElementById('yaw-cn'), drawCn);
  v.animating = !ASL.reducedMotion;
  v.tick = (dt) => {
    state.flow += dt;
    if (state.running) { step(dt); vc.invalidate(); }
  };

  function draw(ctx, w, h) {
    const beta = shownBeta();
    const a = -beta; // nose angle on screen from "up", positive = clockwise
    const s = (Math.min(w * 0.72, h) * 0.8) / 10.8;
    const cx = w * 0.5, cy = h * 0.5;
    const sa = Math.sin(a), ca = Math.cos(a);
    const P = (x, y) => [cx + s * (x * sa + y * ca), cy + s * (-x * ca + y * sa)];

    // flow lines (relative wind comes down the screen)
    ctx.save();
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.35); ctx.lineWidth = 1.2;
    ctx.setLineDash([10, 14]);
    ctx.lineDashOffset = -((state.flow * 70) % 24);
    for (let i = 0; i < 9; i++) {
      const x = w * (0.06 + i * 0.11);
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    ctx.restore();
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'left';
    ctx.fillText('relative wind ↓   flight path ↑', 10, 16);

    // flight path reference + body axis + beta arc
    ctx.strokeStyle = ASL.rgba('--ink-2', 0.6); ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - s * 5.6); ctx.stroke();
    ctx.setLineDash([]);

    const long = state.long ? 1.2 : 0;
    const ST = [[4.35, 0.03], [3.95, 0.3], [3.0, 0.52], [1.6, 0.58], [0, 0.56], [-2, 0.4], [-4.2, 0.2], [-5.25, 0.09]].map(([x, hw]) => [x > 0 ? x + long * (x / 4.35) + (x > 1 ? long * 0.4 : 0) : x, hw]);
    // wings
    const wing = (side) => [P(0.95, side * 0.5), P(0.7625, side * 5.4), P(-0.2375, side * 5.4), P(-0.8, side * 0.5)];
    const htail = (side) => [P(-3.95, 0), P(-4.44, side * 1.95), P(-5.14, side * 1.95), P(-5.1, 0)];
    const poly = (pts, fill) => {
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1; ctx.stroke();
    };
    for (const sd of [1, -1]) { poly(wing(sd), ASL.tok('--plane-wing')); poly(htail(sd), ASL.tok('--plane-tail')); }
    const fus = [];
    for (const [x, hw] of ST) fus.push(P(x, hw));
    for (let i = ST.length - 1; i >= 0; i--) fus.push(P(ST[i][0], -ST[i][1]));
    poly(fus, ASL.tok('--plane-body'));
    // fin seen from above
    if (state.fin > 0.02) {
      const k = Math.sqrt(state.fin);
      const f1 = P(-3.45 - (1.7 * k - 1.7) * 0.25, 0), f2 = P(-5.15 - (1.7 * k - 1.7) * 0.25 * 0 - 0.1 * k, 0);
      ctx.strokeStyle = ASL.tok('--yaw'); ctx.lineWidth = 3 + 3 * k; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(...f1); ctx.lineTo(...f2); ctx.stroke();
    }
    // CG
    ctx.fillStyle = ASL.tok('--ink'); ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 2 * Math.PI); ctx.fill();

    // beta arc between flight path (up) and nose
    if (Math.abs(beta) > 0.5 * DEG) {
      const r = s * 4.2;
      ctx.strokeStyle = ASL.tok('--ink-2'); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + a, a < 0); ctx.stroke();
      ctx.font = ASL.font(12, 'mono', 700); ctx.fillStyle = ASL.tok('--ink');
      const la = -Math.PI / 2 + a / 2;
      ctx.textAlign = a < 0 ? 'right' : 'left';
      ctx.fillText(`β ${ASL.fmt(beta / DEG, 0, true)}°`, cx + (r + 8) * Math.cos(la), cy + (r + 8) * Math.sin(la));
    }

    // side forces: body -y for positive beta (both push toward the leeward side)
    const yDir = [ca, sa]; // screen direction of body +y
    const force = (x, mag, col, label) => {
      const [px, py] = P(x, 0);
      const L = ASL.clamp(mag, -80, 80);
      if (Math.abs(L) < 3) return;
      const ex = px + yDir[0] * L, ey = py + yDir[1] * L;
      ASL.arrow(ctx, px, py, ex, ey, col, 2.5, 9);
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = col;
      ctx.textAlign = L * yDir[0] > 0 ? 'left' : 'right';
      ctx.fillText(label, ex + Math.sign(L * yDir[0] || 1) * 6, ey + 4);
    };
    const bdeg = beta / DEG;
    force(-4.3, -bdeg * 3.2 * state.fin, ASL.tok('--yaw'), 'fin');
    force(2.6 + long * 0.9, -bdeg * 1.6 * (state.long ? 1.6 : 1), ASL.tok('--ink-2'), 'fuselage');

    // net yawing moment
    const N = Nb() * beta;
    if (Math.abs(bdeg) > 0.5 && Math.abs(Nb()) > 0.15) {
      const restoring = N * beta > 0; // nose-right moment for wind from the right
      const col = restoring ? ASL.tok('--stable') : ASL.tok('--unstable');
      ASL.arcArrow(ctx, cx, cy, s * 1.5, Math.PI * 0.15, Math.PI * 0.7, N > 0 ? 1 : -1, col, 3);
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = col; ctx.textAlign = 'center';
      ctx.fillText(restoring ? 'nose into the wind' : 'nose away from the wind', cx, cy + s * 2.3);
    }
    if (state.departed) {
      ctx.font = ASL.font(12, 'mono', 700); ctx.fillStyle = ASL.tok('--unstable'); ctx.textAlign = 'left';
      ctx.fillText('Directional divergence: it swaps ends', 10, h - 12);
    } else if (state.running || state.simT > 0) {
      ctx.font = ASL.font(11, 'mono'); ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'left';
      ctx.fillText(`t = ${ASL.fmt(state.simT, 1)} s`, 10, h - 12);
    }
  }

  function drawCn(ctx, w, h) {
    const px = 50, py = 10, pw = w - px - 14, ph = h - py - 26;
    const xr = [-20, 20], yr = [-0.08, 0.08];
    const line = (nb) => [[xr[0], nb * K_CN * xr[0] * DEG], [xr[1], nb * K_CN * xr[1] * DEG]];
    const b = shownBeta() / DEG;
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xTicks: [-20, -10, 0, 10, 20], yTicks: [-0.06, -0.03, 0, 0.03, 0.06],
      yFmt: (v) => ASL.fmt(v, 2), xZero: true,
      xLabel: 'sideslip β (deg)', yLabel: 'Cn  (+ = nose right)',
      series: [
        { pts: line(fusNb()), color: ASL.tok('--ink-3'), width: 1.5, dash: [5, 4] },
        { pts: line(finNb()), color: ASL.tok('--yaw'), width: 1.8 },
        { pts: line(Nb()), color: ASL.tok('--ink'), width: 2.6 },
      ],
      after: (c, X, Y) => {
        const yb = Nb() * K_CN * b * DEG;
        c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(X(ASL.clamp(b, -20, 20)), Y(yb), 4.5, 0, 2 * Math.PI); c.fill();
        c.font = ASL.font(10); c.textAlign = 'left';
        c.fillStyle = ASL.tok('--yaw'); c.fillText('fin', X(12), Y(finNb() * K_CN * 12 * DEG) - 8);
        c.fillStyle = ASL.tok('--ink-3'); c.fillText('fuselage', X(12), Y(fusNb() * K_CN * 12 * DEG) + 14);
        c.fillStyle = ASL.tok('--ink'); c.textAlign = 'right'; c.fillText('total', X(-12), Y(Nb() * K_CN * -12 * DEG) - 8);
      },
    });
  }

  updatePill();
})();
