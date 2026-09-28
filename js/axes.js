/* Hero: body axes, moments and the control surface that drives each rotation. */
(function () {
  'use strict';
  const ASL = window.ASL, DEG = ASL.DEG;
  const cvs = document.getElementById('axes-canvas');
  if (!cvs) return;
  const cap = document.getElementById('axes-caption');
  const state = { mode: 'roll', t: 0, az: -0.62, el: 0.36 };

  const CAPTIONS = {
    roll: 'Ailerons deflect in opposite directions: the wing with the down-going aileron gains lift and rises, so the airplane rotates about the x axis. Rolling moment L.',
    pitch: 'The elevator changes the tail’s lift. Trailing edge up pushes the tail down and the nose up, a rotation about the y axis. Pitching moment M.',
    yaw: 'Right rudder pedal swings the rudder right, the tail is pushed left, and the nose yaws right about the z axis. Yawing moment N.',
    none: 'All three axes pass through the center of gravity. Each rotation has its own moment (L, M, N) and its own stability question.',
  };

  const v = ASL.view(cvs, draw);
  v.tick = (dt) => { state.t += dt; };
  v.animating = !ASL.reducedMotion;

  ASL.seg(document.getElementById('axes-seg'), (m) => {
    state.mode = m; state.t = 0;
    cap.textContent = CAPTIONS[m];
    v.animating = !ASL.reducedMotion && m !== 'none';
    if (ASL.reducedMotion && m !== 'none') state.t = 1; // show a frozen, deflected pose
    v.invalidate();
  });
  ASL.orbit(cvs, state, () => v.invalidate());

  function draw(ctx, w, h) {
    const om = (2 * Math.PI) / 4.2;
    const s = Math.sin(om * state.t), c = Math.cos(om * state.t);
    let phi = 0, theta = 0, psi = 0, da = 0, de = 0, dr = 0;
    if (state.mode === 'roll') { phi = 26 * DEG * s; da = 16 * c; }
    if (state.mode === 'pitch') { theta = 14 * DEG * s; de = -16 * c; }
    if (state.mode === 'yaw') { psi = 24 * DEG * s; dr = 18 * c; }

    const colors = {
      ail: state.mode === 'roll' ? '--roll' : null,
      elev: state.mode === 'pitch' ? '--pitch' : null,
      rud: state.mode === 'yaw' ? '--yaw' : null,
    };
    const polys = ASL.plane.build({ gamma: 5, pos: 'low', sweep: 6, fin: 1, da, de, dr });
    const f = w < 520 ? Math.min(w * 1.55, h * 2.1) : Math.min(w * 1.3, h * 1.95);
    const o = { phi, theta, psi, az: state.az, el: state.el, dist: 24, f, cx: w / 2, cy: h * 0.5, colors };
    const { cam, att } = ASL.plane.render(ctx, polys, o);

    // body axes drawn on top (x-ray), rotating with the airplane
    const axes = [
      { key: 'roll', tip: [7.2, 0, 0], label: 'x · roll · L', color: '--roll', u: [0, 1, 0], v: [0, 0, 1] },
      { key: 'pitch', tip: [0, 6.6, 0], label: 'y · pitch · M', color: '--pitch', u: [0, 0, 1], v: [1, 0, 0] },
      { key: 'yaw', tip: [0, 0, 3.6], label: 'z · yaw · N', color: '--yaw', u: [1, 0, 0], v: [0, 1, 0] },
    ];
    const P = (p) => ASL.plane.projectBody(p, att, cam);
    const O = P([0, 0, 0]);
    for (const ax of axes) {
      const active = state.mode === ax.key || state.mode === 'none';
      const col = active ? ASL.tok(ax.color) : ASL.rgba(ax.color, 0.45);
      const T = P(ax.tip);
      ASL.arrow(ctx, O[0], O[1], T[0], T[1], col, active ? 2.6 : 1.6, 10);
      // rotation arc (right-hand rule) near the tip
      if (active) {
        const len = Math.hypot(...ax.tip);
        const k = (len - 1.1) / len;
        const cen = ax.tip.map((q) => q * k);
        const R = ax.key === 'yaw' ? 0.9 : 1.1;
        const pts = [];
        for (let a = 0.2; a <= 4.9; a += 0.15) {
          pts.push(P([0, 1, 2].map((i) => cen[i] + R * (Math.cos(a) * ax.u[i] + Math.sin(a) * ax.v[i]))));
        }
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.stroke();
        const a = pts[pts.length - 2], b = pts[pts.length - 1];
        ASL.arrow(ctx, a[0], a[1], b[0] + (b[0] - a[0]) * 1.5, b[1] + (b[1] - a[1]) * 1.5, col, 2, 8);
      }
      ctx.font = ASL.font(12, 'mono', 700);
      ctx.fillStyle = col;
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(ax.label).width;
      let lx = T[0] < O[0] ? T[0] - 8 - tw : T[0] + 8;
      lx = ASL.clamp(lx, 6, w - tw - 6);
      ctx.textAlign = 'left';
      ctx.fillText(ax.label, lx, ASL.clamp(T[1] + (ax.key === 'yaw' ? 12 : -10), 12, h - 30));
    }
    // CG marker
    ctx.fillStyle = ASL.tok('--ink');
    ctx.beginPath(); ctx.arc(O[0], O[1], 4, 0, 2 * Math.PI); ctx.fill();
    ctx.font = ASL.font(11, 'mono');
    ctx.fillStyle = ASL.tok('--ink-2');
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('CG', O[0] + 6, O[1] + 4);

    // readout
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = ASL.font(11, 'mono');
    ctx.fillStyle = ASL.tok('--ink-2');
    const lines = [];
    if (state.mode === 'roll') lines.push(`φ ${ASL.fmt(phi / DEG, 0, true)}°   aileron ${ASL.fmt(da, 0, true)}°`);
    if (state.mode === 'pitch') lines.push(`θ ${ASL.fmt(theta / DEG, 0, true)}°   elevator ${ASL.fmt(de, 0, true)}°`);
    if (state.mode === 'yaw') lines.push(`ψ ${ASL.fmt(psi / DEG, 0, true)}°   rudder ${ASL.fmt(dr, 0, true)}°`);
    lines.forEach((l, i) => ctx.fillText(l, 12, h - 12 - i * 15));
  }
})();
