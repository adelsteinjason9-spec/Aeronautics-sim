/* Hero: smoke tunnel around a Joukowski airfoil (exact potential flow with the Kutta condition),
   surface pressure arrows, and the resultant force split into wind-frame or body-frame components. */
(function () {
  'use strict';
  const ASL = window.ASL, DEG = ASL.DEG;
  const cvs = document.getElementById('tun-canvas');
  if (!cvs) return;

  // ---- complex helpers
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const csqrt = (a) => {
    const r = Math.hypot(a[0], a[1]);
    return [Math.sqrt(Math.max(0, (r + a[0]) / 2)), (a[1] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - a[0]) / 2))];
  };
  const cexp = (t) => [Math.cos(t), Math.sin(t)];

  // ---- Joukowski geometry: circle center MU through zeta = 1 (sharp trailing edge at z = 2)
  const MU = [-0.09, 0.07];
  const R = Math.hypot(1 - MU[0], MU[1]);
  const BETA = Math.atan2(MU[1], 1 - MU[0]);
  const toZ = (zeta) => { const inv = cdiv([1, 0], zeta); return [zeta[0] + inv[0], zeta[1] + inv[1]]; };
  const toZeta = (z) => {
    const s = csqrt([z[0] * z[0] - z[1] * z[1] - 4, 2 * z[0] * z[1]]);
    const a = [(z[0] + s[0]) / 2, (z[1] + s[1]) / 2], b = [(z[0] - s[0]) / 2, (z[1] - s[1]) / 2];
    const da = Math.hypot(a[0] - MU[0], a[1] - MU[1]), db = Math.hypot(b[0] - MU[0], b[1] - MU[1]);
    return da >= db ? a : b;
  };
  // surface samples
  const NS = 240;
  const surf = [];
  for (let i = 0; i < NS; i++) {
    const th = -BETA + (i / NS) * 2 * Math.PI;
    const zeta = [MU[0] + R * Math.cos(th), MU[1] + R * Math.sin(th)];
    surf.push({ th, zeta, z: toZ(zeta) });
  }
  const xLE = Math.min(...surf.map((p) => p.z[0]));
  const CHORD = 2 - xLE;

  const state = { alpha: 6 * DEG, mode: 'real', frame: 'wind', parts: [], t: 0 };

  function gamma() { return 4 * Math.PI * R * Math.sin(state.alpha + BETA); }
  // conjugate velocity dw/dz = u - i v at a zeta point (V = 1)
  function velZeta(zeta) {
    const d = [zeta[0] - MU[0], zeta[1] - MU[1]];
    const ea = cexp(state.alpha), ema = cexp(-state.alpha);
    const t2 = cdiv(cmul([R * R, 0], ea), cmul(d, d));
    const G = gamma();
    const t3 = cdiv([0, G / (2 * Math.PI)], d);
    const W = [ema[0] - t2[0] + t3[0], ema[1] - t2[1] + t3[1]];
    const z2 = cmul(zeta, zeta);
    const dz = [1 - cdiv([1, 0], z2)[0], -cdiv([1, 0], z2)[1]];
    const q = cdiv(W, dz);
    return [q[0], -q[1]];
  }
  function velAt(z) {
    const zeta = toZeta(z);
    if (Math.hypot(zeta[0] - MU[0], zeta[1] - MU[1]) < R * 1.002) return null;
    return velZeta(zeta);
  }
  const coeffs = () => {
    const cl = (2 * gamma()) / CHORD;
    const cd = state.mode === 'ideal' ? 0 : 0.0062 + 0.008 * Math.max(0, Math.abs(cl - 0.25) - 0.15) ** 2;
    const a = state.alpha;
    return { cl, cd, cn: cl * Math.cos(a) + cd * Math.sin(a), ca: -cl * Math.sin(a) + cd * Math.cos(a) };
  };

  // ---- view mapping
  const view = { s: 1, cx: 0, cy: 0, x0: -4.2, x1: 5.0, y0: -2.5, y1: 2.5 };
  function layout(w, h) {
    view.s = w / (view.x1 - view.x0);
    const halfH = h / 2 / view.s;
    view.y0 = -halfH - 0.15; view.y1 = halfH - 0.15;
    view.cx = -view.x0 * view.s; view.cy = h / 2 - 0.15 * view.s;
  }
  const SX = (x) => view.cx + x * view.s;
  const SY = (y) => view.cy - y * view.s;

  // ---- particles
  function spawn(p, anywhere) {
    const span = view.x1 - view.x0;
    const lift = Math.tan(state.alpha) * span;
    p.x = anywhere ? view.x0 + Math.random() * span : view.x0 - Math.random() * 0.4;
    p.y = view.y0 - Math.max(0, lift) - 0.2 + Math.random() * (view.y1 - view.y0 + Math.abs(lift) + 0.4);
    p.age = 0; p.life = 3 + Math.random() * 4;
    const v = velAt([p.x, p.y]);
    if (!v) spawn(p, anywhere);
  }
  function step(dt) {
    const SPEED = 1.7;
    for (const p of state.parts) {
      const v1 = velAt([p.x, p.y]);
      if (!v1) { spawn(p); continue; }
      const mx = p.x + v1[0] * dt * SPEED * 0.5, my = p.y + v1[1] * dt * SPEED * 0.5;
      const v2 = velAt([mx, my]);
      if (!v2) { spawn(p); continue; }
      p.x += v2[0] * dt * SPEED; p.y += v2[1] * dt * SPEED;
      p.vx = v2[0]; p.vy = v2[1];
      p.age += dt;
      if (p.x > view.x1 + 0.3 || p.y < view.y0 - 3 || p.y > view.y1 + 1 || p.age > p.life + 6) spawn(p);
    }
  }

  const v = ASL.view(cvs, draw);
  let lastW = 0;
  v.tick = (dt) => { if (!ASL.reducedMotion) step(Math.min(dt, 0.04)); };
  v.animating = true;

  function resetParticles() {
    const n = Math.round(ASL.clamp(v.w * v.h / 420, 300, 900));
    state.parts = [];
    for (let i = 0; i < n; i++) { const p = {}; spawn(p, true); state.parts.push(p); }
    if (ASL.reducedMotion) for (let k = 0; k < 60; k++) step(0.05);
  }

  ASL.range('tun-a', (x) => `${ASL.fmt(x, 1, true)}°`, (x) => { state.alpha = x * DEG; read(); v.invalidate(); });
  ASL.seg(document.getElementById('tun-mode'), (m) => { state.mode = m; read(); v.invalidate(); });
  ASL.seg(document.getElementById('tun-frame'), (m) => { state.frame = m; v.invalidate(); });

  const readEl = document.getElementById('tun-read');
  function read() {
    const c = coeffs(), a = state.alpha / DEG;
    readEl.innerHTML = `α = <b>${ASL.fmt(a, 1, true)}°</b> · c<sub>l</sub> = <b>${ASL.fmt(c.cl, 3)}</b> · c<sub>d</sub> = <b>${state.mode === 'ideal' ? '0 (d’Alembert)' : ASL.fmt(c.cd, 4)}</b><br>` +
      `c<sub>n</sub> = c<sub>l</sub>cos α + c<sub>d</sub>sin α = <b>${ASL.fmt(c.cn, 3)}</b> · c<sub>a</sub> = −c<sub>l</sub>sin α + c<sub>d</sub>cos α = <b>${ASL.fmt(c.ca, 4, true)}</b><br>` +
      `check: c<sub>n</sub>cos α − c<sub>a</sub>sin α = <b>${ASL.fmt(c.cn * Math.cos(state.alpha) - c.ca * Math.sin(state.alpha), 3)}</b> = c<sub>l</sub>`;
  }

  function arrowW(ctx, x1, y1, x2, y2, col, w, head) { ASL.arrow(ctx, SX(x1), SY(y1), SX(x2), SY(y2), col, w, head); }

  function draw(ctx, w, h) {
    layout(w, h);
    if (Math.abs(w - lastW) > 1 || !state.parts.length) { lastW = w; resetParticles(); }
    ctx.fillStyle = '#0b1218'; ctx.fillRect(0, 0, w, h);
    // faint grid like a tunnel window
    ctx.strokeStyle = 'rgba(160,190,200,0.06)'; ctx.lineWidth = 1;
    for (let x = Math.ceil(view.x0); x <= view.x1; x++) { ctx.beginPath(); ctx.moveTo(SX(x), 0); ctx.lineTo(SX(x), h); ctx.stroke(); }
    for (let y = Math.ceil(view.y0); y <= view.y1; y++) { ctx.beginPath(); ctx.moveTo(0, SY(y)); ctx.lineTo(w, SY(y)); ctx.stroke(); }

    // smoke streaks
    ctx.lineCap = 'round';
    for (const p of state.parts) {
      if (p.vx === undefined) continue;
      const sp = Math.hypot(p.vx, p.vy);
      const fade = Math.min(1, p.age / 0.6, (p.life + 6 - p.age) / 1);
      const a = ASL.clamp(0.18 + 0.32 * (sp - 0.6), 0.12, 0.9) * fade;
      ctx.strokeStyle = `rgba(232,241,244,${a.toFixed(3)})`;
      ctx.lineWidth = 1.2;
      const L = 0.09 * sp + 0.02;
      ctx.beginPath(); ctx.moveTo(SX(p.x), SY(p.y)); ctx.lineTo(SX(p.x - (p.vx / sp) * L), SY(p.y - (p.vy / sp) * L)); ctx.stroke();
    }

    // airfoil body
    ctx.beginPath();
    surf.forEach((p, i) => (i ? ctx.lineTo(SX(p.z[0]), SY(p.z[1])) : ctx.moveTo(SX(p.z[0]), SY(p.z[1]))));
    ctx.closePath();
    ctx.fillStyle = '#26323a'; ctx.fill();
    ctx.strokeStyle = 'rgba(232,241,244,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();

    // surface pressure arrows
    for (let i = 3; i < NS; i += 6) {
      const p = surf[i];
      if (Math.abs(p.th + BETA) < 0.06 || Math.abs(p.th + BETA - 2 * Math.PI) < 0.06) continue;
      const vq = velZeta(p.zeta);
      const cp = 1 - (vq[0] * vq[0] + vq[1] * vq[1]);
      // tangent dz/dtheta
      const dzz = cmul([1 - cdiv([1, 0], cmul(p.zeta, p.zeta))[0], -cdiv([1, 0], cmul(p.zeta, p.zeta))[1]], [-R * Math.sin(p.th), R * Math.cos(p.th)]);
      const tl = Math.hypot(dzz[0], dzz[1]) || 1;
      const n = [dzz[1] / tl, -dzz[0] / tl]; // outward
      const L = ASL.clamp(Math.abs(cp), 0, 3.5) * 0.16;
      if (L < 0.015) continue;
      const col = cp < 0 ? 'rgba(127,176,255,0.95)' : 'rgba(255,138,166,0.95)';
      if (cp < 0) arrowW(ctx, p.z[0], p.z[1], p.z[0] + n[0] * L, p.z[1] + n[1] * L, col, 1.6, 6);
      else arrowW(ctx, p.z[0] + n[0] * L, p.z[1] + n[1] * L, p.z[0], p.z[1], col, 1.6, 6);
    }

    // freestream arrow and alpha
    const a = state.alpha;
    const fx = view.x0 + 0.3, fy = view.y0 + 0.55;
    arrowW(ctx, fx, fy, fx + 1.1 * Math.cos(a), fy + 1.1 * Math.sin(a), '#9fe3e8', 2, 8);
    ctx.font = ASL.font(12, 'mono', 700); ctx.fillStyle = '#9fe3e8'; ctx.textAlign = 'left';
    ctx.fillText(`V∞  α = ${ASL.fmt(a / DEG, 1, true)}°`, SX(fx), SY(fy) + 18);

    // forces from the quarter chord
    const c = coeffs();
    const ox = xLE + CHORD * 0.25, oy = 0.05;
    const K = Math.min(1.6, (view.y1 - 0.4) / 1.3);
    const dragMag = 10;
    const dL = [-Math.sin(a), Math.cos(a)], dD = [Math.cos(a), Math.sin(a)];
    const Rv = [c.cl * dL[0] * K + c.cd * dragMag * dD[0] * K, c.cl * dL[1] * K + c.cd * dragMag * dD[1] * K];
    const Lv = [c.cl * dL[0] * K, c.cl * dL[1] * K], Dv = [c.cd * dragMag * dD[0] * K, c.cd * dragMag * dD[1] * K];
    const Nv = [0, Rv[1]], Av = [Rv[0], 0];
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    if (state.frame === 'wind') {
      ctx.beginPath(); ctx.moveTo(SX(ox + Lv[0]), SY(oy + Lv[1])); ctx.lineTo(SX(ox + Rv[0]), SY(oy + Rv[1])); ctx.lineTo(SX(ox + Dv[0]), SY(oy + Dv[1])); ctx.stroke();
    } else if (state.frame === 'body') {
      ctx.beginPath(); ctx.moveTo(SX(ox + Nv[0]), SY(oy + Nv[1])); ctx.lineTo(SX(ox + Rv[0]), SY(oy + Rv[1])); ctx.lineTo(SX(ox + Av[0]), SY(oy + Av[1])); ctx.stroke();
      // chord reference
      ctx.beginPath(); ctx.moveTo(SX(xLE - 0.3), SY(0.05)); ctx.lineTo(SX(2.4), SY(0.05)); ctx.stroke();
    }
    ctx.setLineDash([]);
    const lab = (vx, vy, txt, col, dx = 8, dy = 0) => { ctx.font = ASL.font(12, 'mono', 700); ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(txt, SX(ox + vx) + dx, SY(oy + vy) + dy); };
    if (state.frame === 'wind') {
      arrowW(ctx, ox, oy, ox + Lv[0], oy + Lv[1], '#7fb0ff', 3, 10); lab(Lv[0], Lv[1], 'L', '#7fb0ff', -18, 4);
      if (c.cd > 0) { arrowW(ctx, ox, oy, ox + Dv[0], oy + Dv[1], '#ffb27a', 3, 9); lab(Dv[0], Dv[1], 'D ×10', '#ffb27a', 6, 14); }
    } else if (state.frame === 'body') {
      arrowW(ctx, ox, oy, ox + Nv[0], oy + Nv[1], '#b9a2ff', 3, 10); lab(Nv[0], Nv[1], 'N', '#b9a2ff', -18, 4);
      if (Math.abs(Av[0]) * view.s > 3) { arrowW(ctx, ox, oy, ox + Av[0], oy + Av[1], '#ffd166', 3, 9); lab(Av[0], 0, 'A', '#ffd166', Av[0] < 0 ? -18 : 6, -8); }
    }
    arrowW(ctx, ox, oy, ox + Rv[0], oy + Rv[1], '#ffffff', 2.5, 10); lab(Rv[0], Rv[1], 'R', '#ffffff', 6, -4);
    ctx.font = ASL.font(10.5, 'mono'); ctx.fillStyle = '#8aa3ad'; ctx.textAlign = 'right';
    // top right on narrow screens so it clears the freestream label at the bottom left
    ctx.fillText(state.mode === 'ideal' ? 'ideal flow: pressure only, D = 0' : 'real flow: + shear and separation drag', w - 10, w < 520 ? 18 : h - 10);
  }

  read();
})();
