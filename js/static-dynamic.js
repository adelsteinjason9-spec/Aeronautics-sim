/* Static vs dynamic stability: I·x'' + c·x' + k·x = 0 shown as a ball on a track. */
(function () {
  'use strict';
  const ASL = window.ASL;
  const cvs = document.getElementById('sd-canvas');
  if (!cvs) return;
  const T = 20, DT = 0.02, X0 = 1.2, SPEED = 2;
  const state = { k: 1, c: 0.35, t: T, sim: null };

  const pills = document.getElementById('sd-pills');
  const explain = document.getElementById('sd-explain');
  const presetBtns = [...document.querySelectorAll('#sd-presets .chip')];

  function simulate() {
    const f = (t, x) => [x[1], -state.k * x[0] - state.c * x[1]];
    let x = [X0, 0];
    const pts = [];
    for (let i = 0; i <= T / DT; i++) {
      pts.push([i * DT, x[0]]);
      x = ASL.rk4(f, i * DT, x, DT);
    }
    state.sim = pts;
  }

  function classify() {
    const { k, c } = state;
    const eps = 0.025;
    let st, dy, msg;
    if (k > eps) st = ['positive', 'stable'];
    else if (k < -eps) st = ['negative', 'unstable'];
    else st = ['neutral', 'neutral'];
    if (k < -eps) {
      dy = ['unstable', 'unstable'];
      msg = 'The track is a hilltop, so any displacement makes a force pushing further away. The motion diverges without oscillating. Damping only slows the divergence down. This is the CG-behind-the-neutral-point case, and the shape of a divergent spiral.';
    } else if (k <= eps) {
      if (c > eps) { dy = ['neutral', 'neutral']; msg = 'Flat track: no restoring force, so the ball stops wherever friction leaves it. Neutral static stability. Bank angle behaves like this: roll damping stops the rotation, but nothing pulls the wings back level on its own.'; }
      else if (c < -eps) { dy = ['unstable', 'unstable']; msg = 'Flat track with energy being added: the ball speeds away.'; }
      else { dy = ['neutral', 'neutral']; msg = 'Flat and frictionless: the ball just stays where it was put.'; }
    } else if (c > eps) {
      const osc = c * c < 4 * k;
      dy = ['stable', 'stable'];
      const zeta = c / (2 * Math.sqrt(k));
      msg = osc
        ? `The bowl pushes the ball back (static stability) and friction removes energy each swing (dynamic stability). Damping ratio ζ = ${ASL.fmt(zeta, 2)}. The short-period and a healthy Dutch roll look like this.`
        : `So much damping that the ball creeps back without overshooting (ζ = ${ASL.fmt(zeta, 2)} ≥ 1, “deadbeat”). The roll subsidence mode is like this.`;
    } else if (c < -eps) {
      dy = ['unstable', 'unstable'];
      msg = 'Statically stable, dynamically unstable. The bowl always pushes the ball back toward center, but energy is added every swing (like pushing a swing at the right moment), so it overshoots further each time. An unstable Dutch roll looks like this.';
    } else {
      dy = ['neutral', 'neutral'];
      msg = 'Statically stable but no damping: it oscillates forever at the same amplitude. Dynamically neutral.';
    }
    pills.innerHTML = `<span class="pill ${st[1]}">Static: ${st[0]}</span><span class="pill ${dy[1]}">Dynamic: ${dy[0]}</span>`;
    explain.textContent = msg;
  }

  const kR = ASL.range('sd-k', (v) => ASL.fmt(v, 2), (v) => { state.k = v; changed(); });
  const cR = ASL.range('sd-c', (v) => ASL.fmt(v, 2), (v) => { state.c = v; changed(); });
  function syncPresets() {
    for (const b of presetBtns) b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.k - state.k) < 1e-6 && Math.abs(+b.dataset.c - state.c) < 1e-6));
  }
  for (const b of presetBtns) {
    b.addEventListener('click', () => {
      state.k = +b.dataset.k; state.c = +b.dataset.c;
      kR.set(state.k); cR.set(state.c);
      changed(true);
    });
  }
  document.getElementById('sd-replay').addEventListener('click', () => start());

  const v = ASL.view(cvs, draw);
  v.tick = (dt) => {
    state.t += dt * SPEED;
    if (state.t >= T) { state.t = T; v.animating = false; }
  };
  function start() { state.t = ASL.reducedMotion ? T : 0; v.animating = !ASL.reducedMotion; v.invalidate(); }
  function changed(restart = false) {
    simulate(); classify(); syncPresets();
    if (restart) start(); else v.invalidate();
  }

  function xAt(t) {
    const i = Math.min(state.sim.length - 1, Math.floor(t / DT));
    return state.sim[i][1];
  }

  function draw(ctx, w, h) {
    const pad = 14;
    const trackH = h * 0.42;
    const sx = (w - 2 * pad) / 5.4; // px per unit x
    const sy = Math.min(24, trackH / 5);
    const xc = w / 2;
    const yCenter = pad + trackH / 2;
    const base = yCenter + sy * 2 * ASL.clamp(state.k, -1, 2) * 0.55;
    const Yc = (x) => base - sy * 0.32 * state.k * x * x;
    const Xc = (x) => xc + x * sx;

    // track
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, w, trackH + pad * 1.5); ctx.clip();
    ctx.beginPath();
    for (let x = -2.7; x <= 2.7; x += 0.05) { const X = Xc(x), Y = Yc(x); if (x === -2.7) ctx.moveTo(X, Y); else ctx.lineTo(X, Y); }
    ctx.lineTo(Xc(2.7), h); ctx.lineTo(Xc(-2.7), h); ctx.closePath();
    ctx.fillStyle = ASL.tok('--surface-3');
    ctx.fill();
    ctx.beginPath();
    for (let x = -2.7; x <= 2.7; x += 0.05) { const X = Xc(x), Y = Yc(x); if (x === -2.7) ctx.moveTo(X, Y); else ctx.lineTo(X, Y); }
    ctx.strokeStyle = ASL.tok('--ink-2'); ctx.lineWidth = 2; ctx.stroke();
    // equilibrium tick
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.7); ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(xc, Yc(0) - 46); ctx.lineTo(xc, Yc(0) + 8); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'center';
    ctx.fillText('equilibrium', xc, Yc(0) - 50);

    // ball
    const xb = xAt(state.t);
    const off = Math.abs(xb) > 2.6;
    const xd = ASL.clamp(xb, -2.6, 2.6);
    const X = Xc(xd), Y = Yc(xd);
    const dYdX = (Yc(xd + 0.01) - Yc(xd - 0.01)) / (Xc(xd + 0.01) - Xc(xd - 0.01));
    const nl = Math.hypot(dYdX, 1);
    const r = 11;
    const bx = X + (dYdX / nl) * r, by = Y - (1 / nl) * r;
    ctx.fillStyle = off ? ASL.tok('--unstable') : ASL.tok('--accent');
    ctx.beginPath(); ctx.arc(bx, by, r, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = ASL.rgba('--surface', 0.55);
    ctx.beginPath(); ctx.arc(bx - 3.5, by - 3.5, 3.5, 0, 2 * Math.PI); ctx.fill();
    // restoring force arrow at the ball
    const F = -state.k * xd;
    if (Math.abs(F) > 0.03 && !off) {
      const L = ASL.clamp(F * 26, -60, 60);
      ASL.arrow(ctx, bx, by - r - 10, bx + L, by - r - 10, F * xd < 0 ? ASL.tok('--stable') : ASL.tok('--unstable'), 2, 7);
    }
    if (off) {
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = ASL.tok('--unstable'); ctx.textAlign = xb > 0 ? 'right' : 'left';
      ctx.fillText('diverged', xb > 0 ? w - pad : pad, pad + 10);
    }
    ctx.restore();

    // time history
    const px = 44, py = trackH + pad * 2.2, pw = w - px - pad, ph = h - py - 24;
    const yr = [-2.6, 2.6];
    const full = state.sim;
    const upto = full.filter((p) => p[0] <= state.t + 1e-9);
    const series = [
      { pts: full, color: ASL.rgba('--accent', 0.22), width: 2 },
      { pts: upto, color: ASL.tok('--accent'), width: 2.2 },
    ];
    // envelope for under-damped stable/unstable oscillation
    const { k, c } = state;
    if (k > 0.025 && c * c < 4 * k && Math.abs(c) > 0.025) {
      const sig = -c / 2, wd = Math.sqrt(k - c * c / 4);
      const A = X0 * Math.sqrt(1 + (sig / wd) ** 2);
      const env = [], envN = [];
      for (let t = 0; t <= T; t += 0.2) { env.push([t, A * Math.exp(sig * t)]); envN.push([t, -A * Math.exp(sig * t)]); }
      const col = c > 0 ? ASL.rgba('--stable', 0.8) : ASL.rgba('--unstable', 0.8);
      series.unshift({ pts: env, color: col, width: 1.2, dash: [4, 4] }, { pts: envN, color: col, width: 1.2, dash: [4, 4] });
    }
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, T], yr,
      xTicks: [0, 5, 10, 15, 20], yTicks: [-2, -1, 0, 1, 2],
      series, xLabel: 'time (s)', yLabel: 'displacement',
      after: (c2, Xf, Yf) => {
        c2.strokeStyle = ASL.rgba('--ink-2', 0.5); c2.lineWidth = 1;
        c2.beginPath(); c2.moveTo(Xf(state.t), py); c2.lineTo(Xf(state.t), py + ph); c2.stroke();
      },
    });
  }

  changed(true);
})();
