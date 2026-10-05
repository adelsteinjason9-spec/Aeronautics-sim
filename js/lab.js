/* Design lab: pick a configuration, disturb it, and read the lateral-directional modes. */
(function () {
  'use strict';
  const ASL = window.ASL, DEG = ASL.DEG, LAT = ASL.lat;
  const cvs = document.getElementById('lab-canvas');
  if (!cvs) return;

  const PRESETS = [
    { id: 'trainer', name: 'Low-wing trainer', d: { gamma: 7, pos: 'low', sweep: 0, fin: 1, yd: false }, dist: 'bank', dur: 60,
      note: 'A Navion or Cherokee-like light airplane. Low wing, 7° dihedral. Spiral barely stable, Dutch roll well damped. After a bank upset the wings come level on their own, slowly.' },
    { id: 'c172', name: 'High-wing trainer', d: { gamma: 1.7, pos: 'high', sweep: 0, fin: 1, yd: false }, dist: 'bank', dur: 60,
      note: 'Cessna 172-like: only 1.7° of geometric dihedral, because the high wing supplies the rest of the dihedral effect.' },
    { id: 'bigfin', name: 'Big fin, flat wing', d: { gamma: 0, pos: 'mid', sweep: 0, fin: 1.8, yd: false }, dist: 'bank', dur: 60,
      note: 'Strong weathercock stability with almost no dihedral effect: classic spiral divergence. The fin keeps yawing the nose into the slip, the outer wing speeds up, and the bank slowly runs away.' },
    { id: 'dutch', name: 'Dihedral overload', d: { gamma: 14, pos: 'high', sweep: 35, fin: 0.4, yd: false }, dist: 'gust', dur: 60,
      note: 'Dihedral, a high wing and sweep all adding dihedral effect, with a small fin. Every yaw swing becomes a big roll that feeds the next swing, so the Dutch roll grows.' },
    { id: 'jet', name: 'Swept jet', d: { gamma: 6, pos: 'low', sweep: 35, fin: 0.6, yd: false }, dist: 'rudder', dur: 20,
      note: 'Sweepback adds dihedral effect, so swept-wing jets need little geometric dihedral. Here, at low altitude, the Dutch roll damping is modest (ζ ≈ 0.12). In the thin air at cruise altitude it drops much lower, which is why jets carry yaw dampers.' },
    { id: 'jetyd', name: 'Swept jet + yaw damper', d: { gamma: 6, pos: 'low', sweep: 35, fin: 0.6, yd: true }, dist: 'rudder', dur: 20,
      note: 'Same airplane with the yaw damper on. It moves the rudder against sideslip rate, which damps the Dutch roll without fighting steady turns.' },
    { id: 'cargo', name: 'High-wing cargo jet', d: { gamma: -4, pos: 'high', sweep: 30, fin: 1, yd: false }, dist: 'bank', dur: 60,
      note: 'A high swept wing already has a large dihedral effect, so airplanes like the C-17 and An-124 use anhedral to bring it back down. A mild spiral divergence is left, which is acceptable.' },
    { id: 'nofin', name: 'No vertical tail', d: { gamma: 7, pos: 'low', sweep: 0, fin: 0, yd: false }, dist: 'gust', dur: 20,
      note: 'Take the fin away and the fuselage makes the airplane directionally unstable: any sideslip grows until it is flying sideways.' },
    { id: 'anhedral', name: 'Anhedral low wing', d: { gamma: -6, pos: 'low', sweep: 0, fin: 1, yd: false }, dist: 'bank', dur: 20,
      note: 'Negative effective dihedral: sideslip rolls the airplane further over. The spiral mode diverges in seconds.' },
  ];
  const DIST_NAMES = { gust: 'sideslip gust (β₀ = 5°)', bank: '15° bank upset', aileron: 'aileron pulse, no rudder', rudder: 'rudder pulse' };

  const state = {
    d: Object.assign({}, PRESETS[0].d), dist: 'bank', dur: 60, speed: 1,
    t: 0, playing: false, sim: null, D: null, modes: null,
    az: -0.32, el: 0.3, mapKey: '', map: null, preset: 'trainer',
  };

  /* ---------- controls ---------- */
  const presetsEl = document.getElementById('lab-presets');
  presetsEl.innerHTML = PRESETS.map((p) => `<button type="button" class="chip" data-id="${p.id}" aria-pressed="false">${p.name}</button>`).join('');
  const presetBtns = [...presetsEl.querySelectorAll('.chip')];
  const presetNote = document.getElementById('lab-preset-note');
  const gammaR = ASL.range('lab-gamma', (x) => `${ASL.fmt(x, 1, true)}°`, (x) => { state.d.gamma = x; changed(); });
  const sweepR = ASL.range('lab-sweep', (x) => `${x}°`, (x) => { state.d.sweep = x; changed(); });
  const finR = ASL.range('lab-fin', (x) => `${Math.round(x * 100)}%`, (x) => { state.d.fin = x; changed(); });
  const posSeg = ASL.seg(document.getElementById('lab-pos'), (p) => { state.d.pos = p; changed(); });
  const ydBox = document.getElementById('lab-yd');
  ydBox.addEventListener('change', () => { state.d.yd = ydBox.checked; changed(); });
  const distSeg = ASL.seg(document.getElementById('lab-dist'), (x) => { state.dist = x; changed(true); });
  const durSeg = ASL.seg(document.getElementById('lab-dur'), (x) => { state.dur = +x; changed(true); });
  const speedSeg = ASL.seg(document.getElementById('lab-speed'), (x) => { state.speed = +x; });
  const pauseBtn = document.getElementById('lab-pause');
  const timeOut = document.getElementById('lab-time');
  document.getElementById('lab-run').addEventListener('click', () => play(true));
  pauseBtn.addEventListener('click', () => {
    if (state.playing) { state.playing = false; } else { if (state.t >= endTime() - 1e-6) state.t = 0; state.playing = true; }
    syncPause();
  });

  function applyPreset(p) {
    state.preset = p.id;
    state.d = Object.assign({}, p.d);
    gammaR.set(p.d.gamma); sweepR.set(p.d.sweep); finR.set(p.d.fin);
    posSeg.set(p.d.pos, false); ydBox.checked = p.d.yd;
    state.dist = p.dist; distSeg.set(p.dist, false);
    state.dur = p.dur; durSeg.set(String(p.dur), false);
    changed(true, true);
  }
  for (const b of presetBtns) b.addEventListener('click', () => applyPreset(PRESETS.find((p) => p.id === b.dataset.id)));
  ASL.labApply = (d, dist = 'gust', dur = 20) => {
    applyPreset({ id: 'custom', d: Object.assign({ yd: false }, d), dist, dur });
    document.getElementById('lab').scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };
  const camel = document.getElementById('load-camel');
  if (camel) camel.addEventListener('click', () => ASL.labApply({ gamma: 3, pos: 'mid', sweep: 0, fin: 0.6 }, 'gust', 20));

  function syncPresetChips(fromPreset) {
    if (!fromPreset) {
      const match = PRESETS.find((p) => ['gamma', 'pos', 'sweep', 'fin', 'yd'].every((k) => p.d[k] === state.d[k]));
      state.preset = match ? match.id : null;
    }
    for (const b of presetBtns) b.setAttribute('aria-pressed', String(b.dataset.id === state.preset));
    const p = PRESETS.find((x) => x.id === state.preset);
    presetNote.textContent = p ? p.note : 'Custom design. Pick a preset to reset.';
  }

  /* ---------- simulation bookkeeping ---------- */
  const V_VIS = 8; // visual ground speed (units/s) for the scrolling grid
  function postProcess(sim) {
    const n = sim.t.length;
    sim.cam = new Array(n); sim.N = new Array(n); sim.E = new Array(n);
    let cp = 0, N = 0, E = 0;
    for (let i = 0; i < n; i++) {
      sim.cam[i] = cp; sim.N[i] = N; sim.E[i] = E;
      const chi = sim.psi[i] + sim.beta[i];
      cp += ((sim.psi[i] - cp) / 2.5) * sim.dt;
      N += V_VIS * Math.cos(chi) * sim.dt; E += V_VIS * Math.sin(chi) * sim.dt;
    }
    return sim;
  }
  const endTime = () => (state.sim.limitAt !== null ? state.sim.limitAt : state.dur);

  function changed(restart = true, fromPreset = false) {
    state.D = LAT.derivs(state.d);
    state.modes = LAT.analyze(state.D);
    state.sim = postProcess(LAT.simulate(state.D, state.dist, state.dur));
    syncPresetChips(fromPreset);
    renderDerivs(); renderModes(); renderDiag();
    const key = `${state.d.sweep}|${state.d.yd}`;
    if (key !== state.mapKey) {
      state.mapKey = key;
      if (!state.map) computeMap();
      else { clearTimeout(state.mapTimer); state.mapTimer = setTimeout(() => { computeMap(); vMap.invalidate(); }, 90); }
    }
    if (restart) play(false);
    vView.invalidate(); vPlot.invalidate(); vMap.invalidate(); vS.invalidate();
  }
  function play(force) {
    state.t = 0;
    state.playing = !ASL.reducedMotion || force;
    syncPause();
  }
  function syncPause() { pauseBtn.textContent = state.playing ? 'Pause' : 'Play'; }

  /* ---------- readouts ---------- */
  const derivsEl = document.getElementById('lab-derivs');
  function renderDerivs() {
    const D = state.D;
    const ratio = D.Cnb > 1e-4 ? Math.abs(D.Clb) / D.Cnb : Infinity;
    derivsEl.innerHTML = [
      ['Effective dihedral', `${ASL.fmt(D.geff, 1, true)}°`],
      ['C<sub>lβ</sub> (roll)', `${ASL.fmt(D.Clb, 3, true)}/rad`],
      ['C<sub>nβ</sub> (yaw)', `${ASL.fmt(D.Cnb, 3, true)}/rad`],
      ['|C<sub>lβ</sub>| / C<sub>nβ</sub>', isFinite(ratio) ? ASL.fmt(ratio, 2) : '∞'],
    ].map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  }

  const modesEl = document.getElementById('lab-modes');
  const pill = (cls, txt) => `<span class="pill ${cls}">${txt}</span>`;
  function modeRows() {
    const m = state.modes, rows = [];
    if (m.roll) {
      const r = m.roll;
      rows.push(['Roll subsidence', `${ASL.fmt(r.lambda, 2)}`, r.stable ? `τ = ${ASL.fmt(r.tau, 2)} s` : `doubles in ${ASL.fmt(r.tdouble, 1)} s`,
        r.stable ? (r.tau <= 1.4 ? pill('stable', 'Stable') : pill('marginal', 'Sluggish')) : pill('unstable', 'Divergent')]);
    }
    if (m.spiral && !m.directionalDivergence) {
      const s = m.spiral;
      const st = s.lambda < -1e-5 ? pill('stable', 'Convergent') : s.tdouble >= 20 ? pill('marginal', 'Mild, OK') : pill('unstable', 'Divergent');
      rows.push(['Spiral', `${ASL.fmt(s.lambda, 4, true)}`, s.lambda < 0 ? `halves in ${s.thalf > 999 ? '> 999' : ASL.fmt(s.thalf, 0)} s` : `doubles in ${ASL.fmt(s.tdouble, 1)} s`, st]);
    }
    if (m.dutch) {
      const d = m.dutch;
      const ok = d.zeta >= 0.08 && d.zeta * d.wn >= 0.15 && d.wn >= 0.4;
      const st = d.sigma > 1e-5 ? pill('unstable', 'Unstable') : ok ? pill('stable', 'Well damped') : pill('marginal', 'Lightly damped');
      rows.push(['Dutch roll', `${ASL.fmt(d.sigma, 3)} ± ${ASL.fmt(d.omega, 2)}j`, `T = ${ASL.fmt(d.period, 1)} s, ζ = ${ASL.fmt(d.zeta, 3)}`, st]);
    }
    if (m.dirOsc) {
      const d = m.dirOsc;
      rows.push(['Directional divergence', `${ASL.fmt(d.sigma, 3, true)} ± ${ASL.fmt(d.omega, 2)}j`, `doubles in ${ASL.fmt(d.tdouble, 1)} s`, pill('diverge', 'Divergent')]);
    }
    if (m.split.length) {
      const [a, b] = m.split;
      const st = m.directionalDivergence ? pill('diverge', 'Divergent') : pill('stable', 'Non-oscillatory');
      rows.push(['Directional (no oscillation)', `${ASL.fmt(a.lambda, 3)}, ${ASL.fmt(b.lambda, 3)}`, m.directionalDivergence ? `doubles in ${ASL.fmt(Math.min(a.tdouble, b.tdouble), 1)} s` : 'overdamped', st]);
    }
    if (m.extra) {
      const e = m.extra;
      rows.push(['Coupled roll–spiral', `${ASL.fmt(e.sigma, 3)} ± ${ASL.fmt(e.omega, 2)}j`, `T = ${ASL.fmt(e.period, 1)} s`, e.sigma > 0 ? pill('unstable', 'Unstable') : pill('stable', 'Stable')]);
    }
    return rows;
  }
  function renderModes() {
    modesEl.innerHTML = '<thead><tr><th>Mode</th><th>Eigenvalue (1/s)</th><th>Behavior</th><th>Status</th></tr></thead><tbody>' +
      modeRows().map((r) => `<tr><td>${r[0]}</td><td class="num">${r[1]}</td><td class="num">${r[2]}</td><td>${r[3]}</td></tr>`).join('') + '</tbody>';
  }

  const diagEl = document.getElementById('lab-diag');
  function renderDiag() {
    const m = state.modes, D = state.D;
    const out = [];
    let head;
    if (m.directionalDivergence) head = ['unstable', 'No weathercock stability'];
    else if (m.region === 4) head = ['unstable', 'Spiral and Dutch roll both unstable'];
    else if (m.region === 2) head = ['unstable', 'Dutch roll grows'];
    else if (m.region === 1 && m.spiral.tdouble < 20) head = ['unstable', 'Spiral divergence'];
    else if (m.region === 1) head = ['marginal', 'Mild spiral divergence'];
    else if (m.dutch && m.dutch.zeta < 0.08) head = ['marginal', 'Stable but lightly damped'];
    else head = ['stable', 'All modes stable'];
    out.push(`<div class="row between"><h3>Diagnosis</h3>${pill(head[0], head[1])}</div>`);

    if (m.directionalDivergence) {
      out.push(`<p><span class="dh">Directional divergence.</span> C<sub>nβ</sub> is negative (${ASL.fmt(D.Cnb, 3, true)}/rad): the fuselage ahead of the CG out-muscles the fin, so a sideslip makes the nose swing further away from the wind. The Dutch roll “spring” is gone, so instead of an oscillation there is a mode that grows (doubling every ${ASL.fmt(m.dirOsc ? m.dirOsc.tdouble : Math.min(...m.split.map((x) => x.tdouble)), 1)} s). Add vertical tail area.</p>`);
    }
    if (m.spiral && !m.directionalDivergence) {
      const s = m.spiral;
      if (s.lambda > 1e-5) {
        out.push(`<p><span class="dh">Spiral: diverges, doubling every ${ASL.fmt(s.tdouble, 1)} s.</span> The fin (C<sub>nβ</sub>) is strong compared with the dihedral effect (C<sub>lβ</sub>). After a small bank the fin keeps yawing the nose into the slip, the outer wing speeds up (C<sub>lr</sub> &gt; 0) and the bank grows into a tightening, descending turn. ${s.tdouble >= 20 ? 'This is slow enough that a pilot corrects it without noticing; many airplanes are like this.' : 'This is fast enough to catch out a pilot without a visible horizon: the “graveyard spiral.”'} More effective dihedral or a smaller fin fixes it.</p>`);
      } else {
        out.push(`<p><span class="dh">Spiral: converges</span> (time to half ${s.thalf > 999 ? 'over 999' : ASL.fmt(s.thalf, 0)} s). The dihedral effect is strong enough to bring the wings level on its own after a bank upset, though slowly.</p>`);
      }
    }
    if (m.dutch) {
      const d = m.dutch;
      if (d.sigma > 1e-5) {
        out.push(`<p><span class="dh">Dutch roll: unstable (ζ = ${ASL.fmt(d.zeta, 3)}).</span> The dihedral effect is large relative to the directional stability (|C<sub>lβ</sub>|/C<sub>nβ</sub> = ${ASL.fmt(Math.abs(D.Clb) / Math.max(1e-6, D.Cnb), 1)}). Each yaw swing makes a big roll, and the adverse yaw from that roll rate pushes the next swing further. A bigger fin, less dihedral effect, or a yaw damper fixes it.</p>`);
      } else if (d.zeta < 0.08) {
        out.push(`<p><span class="dh">Dutch roll: stable but lightly damped (ζ = ${ASL.fmt(d.zeta, 3)}, below the 0.08 guideline).</span> Passengers would feel a persistent wallow. Jets with this problem use a yaw damper.</p>`);
      } else {
        out.push(`<p><span class="dh">Dutch roll: well damped</span> (ζ = ${ASL.fmt(d.zeta, 2)}, period ${ASL.fmt(d.period, 1)} s). The fin provides enough yaw stiffness and damping for the amount of dihedral effect.</p>`);
      }
    }
    if (m.roll) out.push(`<p><span class="dh">Roll subsidence:</span> time constant ${ASL.fmt(m.roll.tau, 2)} s. Roll damping stops a roll almost immediately, whatever the rest of the design.</p>`);
    const w = { gust: 'A 5° sideslip gust mainly excites the Dutch roll, so watch the nose wag and the wings rock.', bank: 'A 15° bank upset mainly excites the spiral mode, so watch whether the bank grows or decays over the next minute.', aileron: 'An aileron pulse without rudder shows adverse yaw: the nose first swings away from the roll.', rudder: 'A rudder pulse excites the Dutch roll and shows the rudder rolling the airplane through the dihedral effect.' }[state.dist];
    out.push(`<p class="hint">${w}</p>`);
    diagEl.innerHTML = out.join('');
  }

  /* ---------- 3D chase view ---------- */
  const vView = ASL.view(cvs, drawView);
  vView.animating = true;
  vView.tick = (dt) => {
    if (!state.playing) return;
    state.t += dt * state.speed;
    const end = endTime();
    if (state.t >= end) { state.t = end; state.playing = false; syncPause(); }
    vPlot.invalidate();
  };
  ASL.orbit(cvs, state, () => vView.invalidate());

  function simIndex(t) { return Math.min(state.sim.t.length - 1, Math.max(0, Math.round(t / state.sim.dt))); }

  function drawView(ctx, w, h) {
    const sim = state.sim;
    const s = LAT.sample(sim, state.t);
    const i = simIndex(state.t);
    const camPsi = sim.cam[i];
    const f = Math.min(w * 1.15, h * 1.75);
    const o = { phi: s.phi, theta: 0, psi: s.psi, az: state.az, el: state.el, camPsi, dist: 26, f, cx: w / 2, cy: h * 0.44 };
    const cam = ASL.plane.camera(o);

    // sky and ground
    const hy = ASL.clamp(cam.horizonY, -10, h + 10);
    ctx.fillStyle = ASL.tok('--sky'); ctx.fillRect(0, 0, w, hy);
    ctx.fillStyle = ASL.tok('--ground'); ctx.fillRect(0, hy, w, h - hy);

    // ground grid (world-fixed, scrolls with the flight path)
    const S = 6, R = 72, GZ = 7;
    const N0 = sim.N[i], E0 = sim.E[i];
    ctx.lineWidth = 1;
    const line = (a, b) => {
      const segs = 14;
      let prev = null;
      for (let k = 0; k <= segs; k++) {
        const u = k / segs;
        const p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, GZ];
        const vv = cam.w2v(p);
        const sc = cam.v2s(vv);
        if (sc[2] < 1.5) { prev = null; continue; }
        if (prev) {
          const al = ASL.clamp(1 - sc[2] / 95, 0, 1) * 0.55;
          ctx.strokeStyle = ASL.rgba('--grid', al);
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(sc[0], sc[1]); ctx.stroke();
        }
        prev = sc;
      }
    };
    const offN = ((N0 % S) + S) % S, offE = ((E0 % S) + S) % S;
    for (let g = -R; g <= R; g += S) {
      line([g - offN, -R - offE], [g - offN, R - offE]);
      line([-R - offN, g - offE], [R - offN, g - offE]);
    }

    // airplane
    const polys = ASL.plane.build({ gamma: state.d.gamma, pos: state.d.pos, sweep: state.d.sweep, fin: state.d.fin, da: (s.da / DEG) * 2.5, dr: (s.dr / DEG) * 2.5 });
    const { att } = ASL.plane.render(ctx, polys, Object.assign({}, o, { colors: { ail: '--roll', rud: '--yaw' } }));

    // flight-path vector (velocity direction in body axes: cos beta, sin beta, 0)
    const P = (p) => ASL.plane.projectBody(p, att, cam);
    const c0 = P([4.4, 0, 0]);
    const vdir = [Math.cos(s.beta), Math.sin(s.beta), 0];
    const c1 = P([4.4 + vdir[0] * 7, vdir[1] * 7, 0]);
    ctx.setLineDash([5, 5]);
    ASL.arrow(ctx, c0[0], c0[1], c1[0], c1[1], ASL.tok('--accent'), 2, 9);
    ctx.setLineDash([]);
    ctx.font = ASL.font(10.5, 'mono', 700); ctx.fillStyle = ASL.tok('--accent'); ctx.textAlign = 'left';
    ctx.fillText('flight path', c1[0] + 6, c1[1] - 4);

    // HUD
    ctx.font = ASL.font(11, 'mono'); ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'left';
    ctx.fillText(DIST_NAMES[state.dist], 12, 18);
    timeOut.textContent = `t = ${ASL.fmt(s.t, 1)} s`;

    const bh = 44, by = h - bh - 8;
    ctx.fillStyle = ASL.rgba('--surface', 0.82);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(8, by, w - 16, bh, 8) : ctx.rect(8, by, w - 16, bh); ctx.fill();
    const cells = [
      ['BANK φ', `${ASL.fmt(s.phi / DEG, 1, true)}°`],
      ['SIDESLIP β', `${ASL.fmt(s.beta / DEG, 1, true)}°`],
      ['HEADING Δψ', `${ASL.fmt(s.psi / DEG, 0, true)}°`],
    ];
    const ballW = Math.min(130, w * 0.26);
    const cw = (w - 16 - ballW - 16) / 3;
    cells.forEach(([k, val], j) => {
      const x = 18 + j * cw;
      ctx.font = ASL.font(9, 'mono'); ctx.fillStyle = ASL.tok('--ink-3'); ctx.fillText(k, x, by + 16);
      ctx.font = ASL.font(14, 'mono', 700); ctx.fillStyle = ASL.tok('--ink'); ctx.fillText(val, x, by + 35);
    });
    // slip-skid ball
    const bx = w - 16 - ballW / 2 - 4, byc = by + bh / 2 + 2;
    ctx.strokeStyle = ASL.tok('--ink-2'); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - ballW / 2, byc - 9, ballW, 18, 9) : ctx.rect(bx - ballW / 2, byc - 9, ballW, 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 9, byc - 11); ctx.lineTo(bx - 9, byc + 11); ctx.moveTo(bx + 9, byc - 11); ctx.lineTo(bx + 9, byc + 11); ctx.stroke();
    const off = ASL.clamp((s.beta / DEG) * 5, -ballW / 2 + 8, ballW / 2 - 8);
    ctx.fillStyle = ASL.tok('--ink'); ctx.beginPath(); ctx.arc(bx + off, byc, 7, 0, 2 * Math.PI); ctx.fill();
    ctx.font = ASL.font(9, 'mono'); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'center';
    ctx.fillText('SLIP BALL', bx, by + 9);

    if (sim.limitAt !== null && state.t >= sim.limitAt - 1e-6) {
      const msg = Math.abs(s.phi) > 70 * DEG ? 'Past 75° of bank: in reality a steep spiral dive.' : 'Past 25° of sideslip: the airplane has departed.';
      ctx.font = ASL.font(12, 'mono', 700);
      const tw = ctx.measureText(msg).width;
      ctx.fillStyle = ASL.rgba('--unstable', 0.92);
      ctx.fillRect(w / 2 - tw / 2 - 10, 30, tw + 20, 24);
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
      ctx.fillText(msg, w / 2, 46);
    }
  }

  /* ---------- time histories ---------- */
  const vPlot = ASL.view(document.getElementById('lab-plot'), drawPlot);
  function drawPlot(ctx, w, h) {
    const sim = state.sim;
    const T = state.dur;
    const tr = sim.t;
    const rows = [
      { key: 'phi', tok: '--roll', unit: 'φ (°)', floor: 5 },
      { key: 'beta', tok: '--yaw', unit: 'β (°)', floor: 2 },
      { key: 'r', tok: '--pitch', unit: 'r (°/s)', floor: 2 },
    ];
    const px = 46, gap = 10, top = 6, bottom = 22;
    const ph = (h - top - bottom - gap * 2) / 3;
    rows.forEach((row, j) => {
      const data = sim[row.key];
      let mx = row.floor;
      for (const val of data) mx = Math.max(mx, Math.abs(val / DEG));
      mx *= 1.12;
      const ticks = ASL.niceTicks(-mx, mx, 3);
      const pts = tr.map((t, k) => [t, data[k] / DEG]);
      const y0 = top + j * (ph + gap);
      ASL.chart(ctx, {
        x: px, y: y0, w: w - px - 12, h: ph, xr: [0, T], yr: [-mx, mx], yTicks: ticks,
        xTicks: T > 30 ? [0, 10, 20, 30, 40, 50, 60] : [0, 5, 10, 15, 20],
        hideXLabels: j < 2, xLabel: j === 2 ? 'time (s)' : '', yLabel: row.unit,
        yFmt: (v) => ASL.fmt(v, Math.abs(v) < 1 && v !== 0 ? 1 : 0),
        series: [{ pts, color: ASL.tok(row.tok), width: 2 }],
        after: (c, X, Y) => {
          c.strokeStyle = ASL.rgba('--ink', 0.55); c.lineWidth = 1;
          c.beginPath(); c.moveTo(X(state.t), y0); c.lineTo(X(state.t), y0 + ph); c.stroke();
          const k = simIndex(state.t);
          c.fillStyle = ASL.tok(row.tok); c.beginPath(); c.arc(X(tr[k]), Y(data[k] / DEG), 3.5, 0, 2 * Math.PI); c.fill();
          if (sim.limitAt !== null) {
            c.fillStyle = ASL.rgba('--unstable', 0.08); c.fillRect(X(sim.limitAt), y0, X(T) - X(sim.limitAt), ph);
          }
        },
      });
    });
    if (sim.limitAt !== null) {
      ctx.font = ASL.font(10.5, 'mono', 700); ctx.fillStyle = ASL.tok('--unstable'); ctx.textAlign = 'right';
      ctx.fillText(`linear model limit at ${ASL.fmt(sim.limitAt, 1)} s`, w - 16, top + 12);
    }
  }

  /* ---------- stability map ---------- */
  const MAP = { nx: 96, ny: 66, fin: [0, 2], geff: [-12, 32] };
  const REGION = {
    0: { name: 'All modes stable', tok: '--stable', a: 0.2 },
    5: { name: 'Mild spiral (doubles in ≥ 20 s)', tok: '--marginal', a: 0.16 },
    1: { name: 'Spiral divergence', tok: '--marginal', a: 0.38 },
    2: { name: 'Dutch roll unstable', tok: '--unstable', a: 0.28 },
    4: { name: 'Spiral + Dutch roll unstable', tok: '--unstable', a: 0.45 },
    3: { name: 'Directional divergence', tok: '--diverge', a: 0.32 },
  };
  function computeMap() {
    const { nx, ny } = MAP;
    const reg = new Int8Array(nx * ny);
    for (let j = 0; j < ny; j++) {
      const ge = MAP.geff[1] - ((j + 0.5) / ny) * (MAP.geff[1] - MAP.geff[0]);
      for (let i = 0; i < nx; i++) {
        const fin = MAP.fin[0] + ((i + 0.5) / nx) * (MAP.fin[1] - MAP.fin[0]);
        const m = LAT.analyze(LAT.derivsFrom(fin, ge, state.d.sweep, state.d.yd));
        let r = m.region;
        if (r === 1 && m.spiral && m.spiral.tdouble >= 20) r = 5;
        reg[j * nx + i] = r;
      }
    }
    state.map = reg;
    const legend = document.getElementById('lab-map-legend');
    const present = new Set(reg);
    legend.innerHTML = [0, 5, 1, 2, 4, 3].filter((k) => present.has(k)).map((k) => `<span><i style="background:var(${REGION[k].tok});opacity:${Math.min(1, REGION[k].a * 2.2)}"></i>${REGION[k].name}</span>`).join('') +
      '<span><i style="background:var(--ink);border-radius:50%"></i>Your design</span>';
  }
  const mapCvs = document.getElementById('lab-map');
  const vMap = ASL.view(mapCvs, drawMap);
  const off = document.createElement('canvas');
  let mapBox = null;
  function drawMap(ctx, w, h) {
    const { nx, ny } = MAP;
    const px = 50, py = 10, pw = w - px - 14, ph = h - py - 30;
    mapBox = { px, py, pw, ph };
    off.width = nx; off.height = ny;
    const octx = off.getContext('2d');
    const img = octx.createImageData(nx, ny);
    const bg = ASL.rgb(ASL.tok('--surface'));
    const cache = {};
    for (let k = 0; k < nx * ny; k++) {
      const r = state.map[k];
      if (!cache[r]) {
        const c = ASL.rgb(ASL.tok(REGION[r].tok)), a = REGION[r].a;
        cache[r] = c.map((v, q) => Math.round(bg[q] * (1 - a) + v * a));
      }
      const col = cache[r];
      img.data[k * 4] = col[0]; img.data[k * 4 + 1] = col[1]; img.data[k * 4 + 2] = col[2]; img.data[k * 4 + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: MAP.fin, yr: MAP.geff,
      xTicks: [0, 0.5, 1, 1.5, 2], yTicks: [-10, 0, 10, 20, 30],
      xFmt: (v) => `${Math.round(v * 100)}%`, yFmt: (v) => `${ASL.fmt(v, 0)}°`,
      xLabel: 'vertical tail size →', yLabel: 'effective dihedral ↑',
      before: (c) => { c.imageSmoothingEnabled = true; c.drawImage(off, px, py, pw, ph); },
      after: (c, X, Y) => {
        // region labels at their centroids
        const acc = {};
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const r = state.map[j * nx + i];
          (acc[r] = acc[r] || [0, 0, 0]);
          acc[r][0] += i; acc[r][1] += j; acc[r][2]++;
        }
        c.font = ASL.font(10.5, 'mono', 700); c.textAlign = 'center';
        for (const r of Object.keys(acc)) {
          const [si, sj, n] = acc[r];
          if (n < nx * ny * 0.03) continue;
          let lx = px + ((si / n + 0.5) / nx) * pw, ly = py + ((sj / n + 0.5) / ny) * ph;
          lx = ASL.clamp(lx, px + 70, px + pw - 70);
          c.fillStyle = ASL.shade(REGION[r].tok, 0.85);
          const nm = REGION[r].name.replace(/ \(.*\)/, '');
          c.fillText(nm, lx, ly);
        }
        // current design
        const D = state.D;
        const x = X(ASL.clamp(state.d.fin, 0, 2)), y = Y(ASL.clamp(D.geff, MAP.geff[0], MAP.geff[1]));
        c.strokeStyle = ASL.rgba('--ink', 0.5); c.setLineDash([3, 3]); c.lineWidth = 1;
        c.beginPath(); c.moveTo(x, py); c.lineTo(x, py + ph); c.moveTo(px, y); c.lineTo(px + pw, y); c.stroke(); c.setLineDash([]);
        c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(x, y, 6, 0, 2 * Math.PI); c.fill();
        c.strokeStyle = ASL.tok('--surface'); c.lineWidth = 2; c.stroke();
      },
    });
  }
  mapCvs.addEventListener('click', (e) => {
    if (!mapBox) return;
    const r = mapCvs.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const { px, py, pw, ph } = mapBox;
    if (x < px || x > px + pw || y < py || y > py + ph) return;
    const fin = Math.round(ASL.clamp(MAP.fin[0] + ((x - px) / pw) * (MAP.fin[1] - MAP.fin[0]), 0, 2) / 0.05) * 0.05;
    const ge = MAP.geff[1] - ((y - py) / ph) * (MAP.geff[1] - MAP.geff[0]);
    const e0 = LAT.effDihedral(Object.assign({}, state.d, { fin, gamma: 0 }));
    const gamma = Math.round(ASL.clamp(ge - e0.total, -10, 15) * 2) / 2;
    state.d.fin = +fin.toFixed(2); state.d.gamma = gamma;
    finR.set(state.d.fin); gammaR.set(gamma);
    changed();
  });

  /* ---------- s-plane ---------- */
  const vS = ASL.view(document.getElementById('lab-splane'), drawS);
  function drawS(ctx, w, h) {
    const k = 0.02;
    const g = (x) => Math.sign(x) * Math.log10(1 + Math.abs(x) / k);
    const xr = [g(-12), g(0.8)], yr = [-4, 4];
    const px = 34, py = 8, pw = w - px - 12, ph = h - py - 24;
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xZero: true,
      xTicks: [-10, -1, -0.1, 0, 0.1].map(g), xFmt: (v) => {
        const x = Math.sign(v) * (Math.pow(10, Math.abs(v)) - 1) * k;
        return Math.abs(x) < 1e-9 ? '0' : ASL.fmt(x, Math.abs(x) < 1 ? 1 : 0);
      },
      yTicks: [-4, -2, 0, 2, 4],
      xLabel: 'real part σ (stretched near 0)', yLabel: 'imag ω',
      before: (c, X) => {
        c.fillStyle = ASL.rgba('--unstable', 0.08); c.fillRect(X(0), py, px + pw - X(0), ph);
        c.font = ASL.font(10, 'mono', 700); c.fillStyle = ASL.rgba('--unstable', 0.8); c.textAlign = 'right';
        c.fillText('unstable', px + pw - 4, py + 12);
        c.fillStyle = ASL.rgba('--stable', 0.9); c.textAlign = 'left';
        c.fillText('stable', px + 28, py + 12);
      },
      after: (c, X, Y) => {
        const m = state.modes;
        const mark = (sig, om, label) => {
          const x = X(ASL.clamp(g(sig), xr[0], xr[1])), y = Y(ASL.clamp(om, -3.9, 3.9));
          const col = sig > 1e-5 ? ASL.tok('--unstable') : ASL.tok('--stable');
          c.strokeStyle = col; c.lineWidth = 2.2;
          c.beginPath(); c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.moveTo(x + 5, y - 5); c.lineTo(x - 5, y + 5); c.stroke();
          if (label) { c.font = ASL.font(10); c.fillStyle = ASL.tok('--ink-2'); c.textAlign = 'center'; c.fillText(label, x, y - 9); }
        };
        if (m.roll) mark(m.roll.lambda, 0, 'roll');
        if (m.spiral) mark(m.spiral.lambda, 0, 'spiral');
        if (m.dutch) { mark(m.dutch.sigma, m.dutch.omega, 'Dutch roll'); mark(m.dutch.sigma, -m.dutch.omega, ''); }
        if (m.extra) { mark(m.extra.sigma, m.extra.omega, 'coupled'); mark(m.extra.sigma, -m.extra.omega, ''); }
        for (const s of m.split) mark(s.lambda, 0, s.lambda > 0 ? 'directional' : '');
        if (m.dirOsc) { mark(m.dirOsc.sigma, m.dirOsc.omega, 'directional'); mark(m.dirOsc.sigma, -m.dirOsc.omega, ''); }
      },
    });
  }

  applyPreset(PRESETS[0]);
})();
