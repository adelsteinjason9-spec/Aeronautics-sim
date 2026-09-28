/* Lateral (roll) static stability: bank -> sideslip -> dihedral effect -> rolling moment. */
(function () {
  'use strict';
  const ASL = window.ASL, DEG = ASL.DEG, LAT = ASL.lat;
  const cvs = document.getElementById('roll-canvas');
  if (!cvs) return;
  const pill = document.getElementById('roll-pill');
  const geffOut = document.getElementById('roll-geff');
  const bar = document.getElementById('roll-bar');
  const legend = document.getElementById('roll-legend');

  const TSIM = 24, DT = 0.02, SPEED = 2;
  const state = { phi: 15 * DEG, gamma: 5, sweep: 0, pos: 'low', t: 0, sim: null, running: false };

  const design = () => ({ gamma: state.gamma, pos: state.pos, sweep: state.sweep, fin: 1 });
  const geff = () => LAT.effDihedral(design());
  // quasi-steady sideslip that a bank would build (for the static picture)
  const betaFor = (phi) => 0.5 * phi;

  function simulate() {
    const D = LAT.derivs(design());
    // roll + sideslip only (yaw held): shows the pure dihedral effect
    const f = (t, x) => [D.Yb * x[0] + D.g * x[2], D.Lb * x[0] + D.Lp * x[1], x[1]];
    let x = [0, 0, state.phi];
    const out = [];
    let departed = null;
    for (let i = 0; i <= TSIM / DT; i++) {
      out.push({ t: i * DT, beta: x[0], p: x[1], phi: x[2] });
      if (Math.abs(x[2]) > 80 * DEG) { departed = i * DT; break; }
      x = ASL.rk4(f, i * DT, x, DT);
    }
    state.sim = { pts: out, departed };
  }
  const cur = () => {
    if (!state.sim || (!state.running && state.t === 0)) return { phi: state.phi, beta: betaFor(state.phi), live: false };
    const p = state.sim.pts;
    const s = p[Math.min(p.length - 1, Math.floor(state.t / DT))];
    return { phi: s.phi, beta: s.beta, live: true };
  };

  function refresh() {
    const e = geff();
    geffOut.textContent = `Γeff ${ASL.fmt(e.total, 1, true)}°  ·  Clβ ${ASL.fmt(LAT.derivs(design()).Clb, 3, true)} /rad`;
    const parts = [
      ['Geometric', e.parts.geometric, '--roll'],
      ['Wing position', e.parts.position, '--pitch'],
      ['Sweep', e.parts.sweep, '--yaw'],
      ['Fin height', e.parts.fin, '--ink-3'],
    ];
    const tot = parts.reduce((s, p) => s + Math.abs(p[1]), 0) || 1;
    bar.innerHTML = parts.map(([n, val, c]) => Math.abs(val) < 0.05 ? '' :
      `<span title="${n}" style="width:${(Math.abs(val) / tot) * 100}%;background:${val >= 0 ? `var(${c})` : `repeating-linear-gradient(135deg, var(${c}) 0 4px, transparent 4px 8px)`}"></span>`).join('');
    bar.style.display = 'flex';
    legend.innerHTML = parts.map(([n, val, c]) => `<span><i style="background:var(${c})"></i>${n} ${ASL.fmt(val, 1, true)}°</span>`).join('') + '<span class="hint">hatched = subtracts</span>';
    const t = e.total;
    const [cls, txt] = t > 0.4 ? ['stable', 'Rolls back toward level'] : t < -0.4 ? ['unstable', 'Rolls further over'] : ['neutral', 'No restoring moment'];
    pill.innerHTML = `<span class="pill ${cls}">${txt}</span>`;
    simulate();
    v.invalidate();
  }

  const stopSim = () => { state.running = false; state.t = 0; };
  ASL.range('roll-phi', (x) => `${ASL.fmt(x, 0, true)}°`, (x) => { state.phi = x * DEG; stopSim(); refresh(); });
  ASL.range('roll-gamma', (x) => `${ASL.fmt(x, 1, true)}°`, (x) => { state.gamma = x; stopSim(); refresh(); });
  ASL.range('roll-sweep', (x) => `${x}°`, (x) => { state.sweep = x; stopSim(); refresh(); });
  ASL.seg(document.getElementById('roll-pos'), (p) => { state.pos = p; stopSim(); refresh(); });
  document.getElementById('roll-release').addEventListener('click', () => {
    simulate(); state.t = 0; state.running = true; v.animating = true;
    if (ASL.reducedMotion) state.t = TSIM;
  });
  document.getElementById('roll-reset').addEventListener('click', () => { stopSim(); v.invalidate(); });

  const v = ASL.view(cvs, draw);
  v.tick = (dt) => {
    if (!state.running) { v.animating = false; return; }
    state.t += dt * SPEED;
    const end = state.sim.departed !== null ? state.sim.departed : TSIM;
    if (state.t >= end) { state.t = end; state.running = false; v.animating = false; }
  };

  function draw(ctx, w, h) {
    const { phi, beta, live } = cur();
    const e = geff();
    const stripH = live || state.t > 0 ? Math.min(90, h * 0.26) : 0;
    const vh = h - stripH;
    const s = Math.min(w / 14.5, vh / 8.6);
    const cx = w / 2, cy = vh * 0.5;
    const c = Math.cos(phi), sn = Math.sin(phi);
    // body (y right, z down) -> screen, rolled by phi (right wing down = clockwise)
    const P = (y, z) => [cx + s * (y * c - z * sn), cy + s * (y * sn + z * c)];

    // horizon reference
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.35); ctx.setLineDash([6, 6]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(10, cy); ctx.lineTo(w - 10, cy); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'left';
    ctx.fillText('horizon', 12, cy - 6);

    const G = state.gamma * DEG;
    const zr = { high: -0.66, mid: 0.0, low: 0.6 }[state.pos];
    const yr = state.pos === 'mid' ? 0.5 : 0;
    const tipY = 5.4, tipZ = zr - (5.4 - yr) * Math.tan(G);

    // sideslip crossflow arrows along body y, coming from the low-wing side
    const bdeg = beta / DEG;
    if (Math.abs(bdeg) > 0.3) {
      const side = Math.sign(bdeg); // +: wind from the right (body)
      const L = ASL.clamp(Math.abs(bdeg) * 5, 14, 60);
      ctx.save();
      for (const zz of [-2.2, 1.9]) {
        const start = P(side * 7.0, zz), end = P(side * 7.0 - side * (L / s), zz);
        ASL.arrow(ctx, start[0], start[1], end[0], end[1], ASL.rgba('--accent', 0.75), 2, 8);
      }
      const lp = P(side * 6.4, 2.6);
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = ASL.tok('--accent'); ctx.textAlign = 'center';
      ctx.fillText(`sideslip β ${ASL.fmt(bdeg, 1, true)}°`, lp[0], lp[1] + 6);
      ctx.restore();
    }

    // wings: angle-of-attack change and lift arrows
    const dAoA = (sideSign) => sideSign * bdeg * Math.sin(e.total * DEG); // deg; upwind wing gains
    const baseAoA = 5;
    for (const sd of [1, -1]) {
      const root = P(sd * yr, zr), tip = P(sd * tipY, tipZ);
      ctx.strokeStyle = ASL.tok('--plane-wing'); ctx.lineWidth = Math.max(5, s * 0.22); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(...root); ctx.lineTo(...tip); ctx.stroke();
      ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(...root); ctx.lineTo(...tip); ctx.stroke();
      // lift arrow at 60% semispan, perpendicular to the panel (upward)
      const my = sd * (yr + 0.6 * (tipY - yr)), mz = zr + 0.6 * (tipZ - zr);
      const da = dAoA(sd);
      const mag = ASL.clamp(1 + da / baseAoA, 0.25, 2.2);
      const nY = sd > 0 ? -Math.sin(G) : Math.sin(G), nZ = -Math.cos(G); // panel "up" normal in body
      const a0 = P(my, mz), a1 = P(my + nY * 1.6 * mag, mz + nZ * 1.6 * mag);
      const col = Math.abs(da) < 0.05 ? ASL.tok('--ink-2') : da > 0 ? ASL.tok('--stable') : ASL.tok('--unstable');
      ASL.arrow(ctx, a0[0], a0[1], a1[0], a1[1], col, 2.4, 9);
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = col; ctx.textAlign = 'center';
      ctx.fillText(`Δα ${ASL.fmt(da, 1, true)}°`, a1[0], a1[1] - 8);
    }
    // horizontal tail (lighter, behind)
    ctx.strokeStyle = ASL.rgba('--plane-tail', 0.9); ctx.lineWidth = Math.max(3, s * 0.12);
    ctx.beginPath(); ctx.moveTo(...P(-1.95, -0.2)); ctx.lineTo(...P(1.95, -0.2)); ctx.stroke();
    // fin
    ctx.strokeStyle = ASL.tok('--plane-tail'); ctx.lineWidth = Math.max(4, s * 0.16);
    ctx.beginPath(); ctx.moveTo(...P(0, -0.5)); ctx.lineTo(...P(0, -2.1)); ctx.stroke();
    // fuselage
    const fc = P(0, 0);
    ctx.fillStyle = ASL.tok('--plane-body'); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(fc[0], fc[1], s * 0.6, s * 0.66, phi, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    // redraw the wing root over the fuselage for a high wing (sits on top)
    if (state.pos === 'high') {
      ctx.strokeStyle = ASL.tok('--plane-wing'); ctx.lineWidth = Math.max(5, s * 0.22);
      for (const sd of [1, -1]) { ctx.beginPath(); ctx.moveTo(...P(0, zr)); ctx.lineTo(...P(sd * 1.2, zr - (1.2) * Math.tan(G))); ctx.stroke(); }
    }
    // canopy hint
    const cp = P(0, -0.55);
    ctx.fillStyle = ASL.tok('--plane-glass'); ctx.beginPath(); ctx.ellipse(cp[0], cp[1], s * 0.32, s * 0.14, phi, Math.PI, 2 * Math.PI); ctx.fill();

    // weight and lift from CG
    const L0 = s * 1.9;
    ASL.arrow(ctx, fc[0], fc[1], fc[0], fc[1] + L0, ASL.tok('--ink-2'), 2, 8);
    ctx.font = ASL.font(10.5, 'mono'); ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'left';
    ctx.fillText('W', fc[0] + 6, fc[1] + L0);
    if (Math.abs(phi) > 1 * DEG) {
      // net side force (lift + weight) points toward the low wing along body y
      const sideDir = Math.sign(phi);
      const t0 = P(sideDir * 0.9, 0.9), t1 = P(sideDir * (0.9 + 2.2 * Math.abs(Math.sin(phi)) * 3), 0.9);
      ASL.arrow(ctx, t0[0], t0[1], t1[0], t1[1], ASL.rgba('--ink-2', 0.8), 1.6, 7);
      ctx.fillText('net side force', Math.min(t0[0], t1[0]), t1[1] + 16);
    }

    // rolling moment arc
    const Lmom = LAT.derivs(design()).Lb * beta; // + = right wing down
    if (Math.abs(bdeg) > 0.3 && Math.abs(e.total) > 0.4) {
      const restoring = Lmom * phi < 0;
      const col = restoring ? ASL.tok('--stable') : ASL.tok('--unstable');
      ASL.arcArrow(ctx, fc[0], fc[1], s * 1.25, Math.PI * 1.15, Math.PI * 0.7, Lmom > 0 ? 1 : -1, col, 3);
    }

    // readout
    ctx.font = ASL.font(12, 'mono', 700); ctx.fillStyle = ASL.tok('--ink'); ctx.textAlign = 'right';
    ctx.fillText(`φ ${ASL.fmt(phi / DEG, 1, true)}°`, w - 12, 20);

    // time strip after "let go"
    if (stripH > 0) {
      const pts = state.sim.pts.map((p) => [p.t, p.phi / DEG]);
      const shown = pts.filter((p) => p[0] <= state.t);
      const bpts = state.sim.pts.filter((p) => p.t <= state.t).map((p) => [p.t, p.beta / DEG]);
      const lim = Math.max(20, Math.abs(state.phi / DEG) * 1.3);
      ASL.chart(ctx, {
        x: 44, y: vh + 4, w: w - 58, h: stripH - 26, xr: [0, TSIM], yr: [-lim, lim],
        xTicks: [0, 6, 12, 18, 24], yTicks: [-Math.round(lim * 0.7 / 5) * 5, 0, Math.round(lim * 0.7 / 5) * 5],
        series: [{ pts, color: ASL.rgba('--roll', 0.2), width: 1.5 }, { pts: shown, color: ASL.tok('--roll'), width: 2 }, { pts: bpts, color: ASL.tok('--accent'), width: 1.2, dash: [3, 3] }],
        yLabel: 'bank φ (°), sideslip dashed', xLabel: 'time (s)',
      });
      if (state.sim.departed !== null && state.t >= state.sim.departed - 1e-6) {
        ctx.font = ASL.font(12, 'mono', 700); ctx.fillStyle = ASL.tok('--unstable'); ctx.textAlign = 'left';
        ctx.fillText('Rolled over: negative dihedral effect', 12, 20);
      }
    }
  }

  refresh();
})();
