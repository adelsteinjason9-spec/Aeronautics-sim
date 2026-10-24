/* Aeroelasticity: aileron reversal (typical section) and pitch-plunge flutter (quasi-steady Theodorsen, C(k) = 1). */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const KT = 0.514444; // m/s per knot

  /* ================= control reversal ================= */
  (function () {
    const cv = document.getElementById('ar-curve');
    if (!cv) return;
    const CLA = 2 * Math.PI, CLD = 0.4 * CLA, CMD = -0.6, E = 0.1; // per rad; e = AC ahead of elastic axis (chords)
    const RATIO = -(CLD * E) / CMD; // q_R / q_D
    const st = { k: 100, v: 300 };
    const VR = () => 450 * Math.sqrt(st.k / 100), VD = () => VR() / Math.sqrt(RATIO);
    const eff = (v) => (1 - (v / VR()) ** 2) / (1 - (v / VD()) ** 2);
    const twist = (v) => { const r = (v / VD()) ** 2; return (r * (CLD / CLA + CMD / (E * CLA))) / (1 - r); }; // θ/δ
    ASL.range('ar-k', (x) => `${x}% of baseline`, (x) => { st.k = x; upd(); });
    ASL.range('ar-v', (x) => `${x} kt`, (x) => { st.v = x; upd(); });
    const readEl = document.getElementById('ar-read');
    const vc = ASL.view(cv, drawCurve), vs = ASL.view(document.getElementById('ar-sec'), drawSec);
    function upd() {
      const e = eff(st.v), beyondD = st.v >= VD();
      readEl.innerHTML = [
        ['Reversal speed V<sub>R</sub>', `${VR().toFixed(0)} kt`],
        ['Divergence speed V<sub>D</sub>', `${VD().toFixed(0)} kt`],
        ['Aileron effectiveness', beyondD ? '<b class="c-unstable">diverged</b>' : `${(e * 100).toFixed(0)}%${e < 0 ? ' <b class="c-unstable">reversed</b>' : ''}`],
        ['Wing twist per degree of aileron', beyondD ? '—' : `${ASL.fmt(twist(st.v), 2, true)}°`],
      ].map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
      vc.invalidate(); vs.invalidate();
    }
    function drawCurve(ctx, w, h) {
      const xr = [0, 650], yr = [-1.5, 1.25], pts = [];
      for (let v = 0; v <= xr[1]; v += 2) { const e = eff(v); pts.push([v, v < VD() * 0.985 && e > yr[0] - 0.2 && e < yr[1] + 0.2 ? e : NaN]); }
      const px = 46, py = 12, pw = w - px - 12, ph = h - py - 28;
      ASL.chart(ctx, {
        x: px, y: py, w: pw, h: ph, xr, yr, xZero: true, xTicks: [0, 100, 200, 300, 400, 500, 600], yTicks: [-1, -0.5, 0, 0.5, 1],
        xLabel: 'airspeed (kt)', yLabel: 'aileron effectiveness (rigid = 1)', yFmt: (v) => ASL.fmt(v, 1),
        before: (c, X, Y) => {
          c.fillStyle = ASL.rgba('--unstable', 0.08); c.fillRect(X(VR()), Y(0), X(Math.min(VD(), xr[1])) - X(VR()), Y(yr[0]) - Y(0));
          if (VD() < xr[1]) { c.fillStyle = ASL.rgba('--unstable', 0.16); c.fillRect(X(VD()), py, px + pw - X(VD()), ph); }
        },
        series: [{ pts: [[0, 1], [xr[1], 1]], color: ASL.rgba('--ink-3', 0.6), width: 1, dash: [4, 4] }, { pts, color: ASL.tok('--accent'), width: 2.6 }],
        after: (c, X, Y) => {
          c.font = ASL.font(10, 'mono', 700);
          c.fillStyle = ASL.tok('--unstable'); c.textAlign = 'center';
          c.beginPath(); c.arc(X(VR()), Y(0), 4.5, 0, 2 * Math.PI); c.fill();
          c.fillText('reversal', X(VR()), Y(0) - 10);
          c.textAlign = 'left'; c.fillText('rolls the wrong way', X(VR()) + 6, Y(-0.9));
          if (VD() < xr[1]) { c.textAlign = 'right'; c.fillText('divergence', px + pw - 4, py + 14); }
          const e = eff(st.v);
          if (st.v < VD() * 0.985 && e > yr[0] && e < yr[1]) { c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(X(st.v), Y(e), 5, 0, 2 * Math.PI); c.fill(); }
          c.fillStyle = ASL.tok('--ink-3'); c.textAlign = 'left'; c.font = ASL.font(10, 'mono'); c.fillText('rigid wing', X(10), Y(1) - 5);
        },
      });
    }
    function drawSec(ctx, w, h) {
      const shape = A.nacaShape(0, 0, 0.12, 50), c = Math.min(w * 0.42, h * 2.4), x0 = w * 0.3, y0 = h * 0.6;
      const beyond = st.v >= VD();
      const th = beyond ? -8 * ASL.DEG : twist(st.v) * 10 * ASL.DEG * 0.9; // 10° aileron, twist shown ×0.9 of scale
      const ea = 0.35, hinge = 0.75, dl = 14 * ASL.DEG;
      const rot = (x, y, cx, cy, a) => [cx + (x - cx) * Math.cos(a) + (y - cy) * Math.sin(a), cy - (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
      const tr = (x, y) => {
        let px = x, py = y;
        if (x > hinge) [px, py] = rot(x, y, hinge, 0, -dl);
        const [rx, ry] = rot(px, py, ea, 0, th);
        return [x0 + (rx - ea) * c, y0 - ry * c];
      };
      ctx.strokeStyle = ASL.rgba('--ink-3', 0.6); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x0 - 0.45 * c, y0); ctx.lineTo(x0 + 0.75 * c, y0); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); shape.outline.forEach(([x, y], i) => { const [a, b] = tr(x, y); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.closePath();
      ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1.2; ctx.stroke();
      const [ex, ey] = tr(ea, 0); ctx.fillStyle = ASL.tok('--ink'); ctx.beginPath(); ctx.arc(ex, ey, 3.5, 0, 2 * Math.PI); ctx.fill();
      const e = beyond ? 0 : eff(st.v), sL = h * 0.32;
      const [ax, ay] = tr(0.85, 0.04), [qx, qy] = tr(0.25, 0.06);
      ASL.arrow(ctx, ax, ay - 2, ax, ay - 2 - sL, ASL.tok('--avail'), 2.2, 7);
      const loss = 1 - e;
      if (Math.abs(loss) > 0.03) ASL.arrow(ctx, qx, qy - 4, qx, qy - 4 + sL * loss, ASL.tok('--ab'), 2.2, 7);
      ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'left';
      ctx.fillStyle = ASL.tok('--avail'); ctx.fillText('aileron lift', ax + 6, ay - sL + 8);
      ctx.fillStyle = ASL.tok('--ab'); ctx.textAlign = 'right'; if (Math.abs(loss) > 0.03) ctx.fillText('lift lost to twist', qx - 6, qy + 14);
      ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'left'; ctx.font = ASL.font(10, 'mono');
      ctx.fillText(beyond ? 'past divergence: twist runs away' : `net: ${(e * 100).toFixed(0)}% of the rigid-wing roll`, 8, 14);
      ctx.textAlign = 'right'; ctx.fillText('twist exaggerated · ● elastic axis', w - 8, h - 6);
    }
    upd();
  })();

  /* ================= flutter ================= */
  const cv = document.getElementById('fl-canvas');
  if (!cv) return;
  const rho = 1.225, b = 1, mu = 30, mass = mu * Math.PI * rho * b * b, ra2 = 0.25, wh = 55, wa = 110, a = -0.2, zs = 0.01;
  const Ia = mass * ra2 * b * b, Kh = mass * wh * wh, Ka = Ia * wa * wa;
  const Vdiv = Math.sqrt(Ka / (2 * Math.PI * rho * b * b * (a + 0.5))); // m/s
  const st = { vkt: 200, xpc: 5, y: [0, 0, 0, 0], trace: [], fail: 0 };
  const sysA = (V, xa) => {
    const pi = Math.PI, Sa = mass * xa * b;
    const M = [[mass + pi * rho * b * b, Sa - pi * rho * b ** 3 * a], [Sa - pi * rho * b ** 3 * a, Ia + pi * rho * b ** 4 * (1 / 8 + a * a)]];
    const C = [[2 * pi * rho * V * b + 2 * zs * mass * wh, pi * rho * b * b * V + 2 * pi * rho * V * b * b * (0.5 - a)],
      [-2 * pi * rho * V * b * b * (a + 0.5), pi * rho * b ** 3 * V * (0.5 - a) - 2 * pi * rho * V * b ** 3 * (a + 0.5) * (0.5 - a) + 2 * zs * Ia * wa]];
    const K = [[Kh, 2 * pi * rho * V * V * b], [0, Ka - 2 * pi * rho * V * V * b * b * (a + 0.5)]];
    const det = M[0][0] * M[1][1] - M[0][1] * M[1][0];
    const Mi = [[M[1][1] / det, -M[0][1] / det], [-M[1][0] / det, M[0][0] / det]];
    const mul = (X, Y) => X.map((r, i) => Y[0].map((_, j) => r.reduce((s, _, k) => s + X[i][k] * Y[k][j], 0)));
    const MK = mul(Mi, K), MC = mul(Mi, C);
    return [[0, 0, 1, 0], [0, 0, 0, 1], [-MK[0][0], -MK[0][1], -MC[0][0], -MC[0][1]], [-MK[1][0], -MK[1][1], -MC[1][0], -MC[1][1]]];
  };
  const eig = (V, xa) => ASL.roots(ASL.charpoly(sysA(V, xa)));
  const worst = (V, xa) => eig(V, xa).reduce((m, z) => (z[0] > m[0] ? z : m), [-Infinity, 0]);
  function flutterSpeed(xa) { // first V (m/s) with an oscillatory root in the right half plane, below divergence
    let prev = 2;
    for (let V = 6; V < Vdiv; V += 4) {
      const z = worst(V, xa);
      if (z[0] > 0) {
        if (Math.abs(z[1]) < 1e-3) return NaN; // static divergence comes first
        let lo = prev, hi = V;
        for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; worst(mid, xa)[0] > 0 ? (hi = mid) : (lo = mid); }
        return (lo + hi) / 2;
      }
      prev = V;
    }
    return NaN;
  }
  const MAP = [];
  for (let pc = -10; pc <= 20; pc += 1) MAP.push([pc, flutterSpeed((2 * pc) / 100) / KT]);
  const xa = () => (2 * st.xpc) / 100;
  let Acur = sysA(st.vkt * KT, xa()), Vf = flutterSpeed(xa()) / KT;

  ASL.range('fl-v', (x) => `${x} kt`, (x) => { st.vkt = x; refresh(false); });
  ASL.range('fl-x', (x) => `${ASL.fmt(x, 1, true)}% chord${x < 0 ? ' (ahead)' : ''}`, (x) => { st.xpc = x; refresh(true); });
  const pill = document.getElementById('fl-pill'), readEl = document.getElementById('fl-read');
  const kick = () => { st.y = [0, 2 * ASL.DEG, 0, 0]; st.trace = []; st.fail = 0; };
  document.getElementById('fl-kick').addEventListener('click', kick);
  const vw = ASL.view(cv, draw), vm = ASL.view(document.getElementById('fl-map'), drawMap);

  function refresh(newX) {
    Acur = sysA(st.vkt * KT, xa());
    if (newX) Vf = flutterSpeed(xa()) / KT;
    const z = worst(st.vkt * KT, xa()), zeta = -z[0] / Math.hypot(z[0], z[1]);
    let cls = 'stable', txt = 'Stable: disturbances die out';
    if (st.vkt * KT >= Vdiv) { cls = 'unstable'; txt = 'Divergence: the wing twists off'; }
    else if (z[0] > 0) { cls = 'unstable'; txt = 'Flutter: each cycle grows'; }
    else if (zeta < 0.02) { cls = 'marginal'; txt = 'Barely damped: close to flutter'; }
    pill.className = `pill ${cls}`; pill.textContent = txt;
    readEl.innerHTML = [
      ['Flutter speed', isFinite(Vf) ? `${Vf.toFixed(0)} kt` : 'none before divergence'],
      ['Divergence speed', `${(Vdiv / KT).toFixed(0)} kt`],
      ['Damping of the weakest mode', `${(zeta * 100).toFixed(1)}%`],
      ['Its frequency', `${(Math.abs(z[1]) / (2 * Math.PI)).toFixed(1)} Hz`],
    ].map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    vm.invalidate();
  }

  const f = (t, y) => { const A4 = Acur; return A4.map((r) => r[0] * y[0] + r[1] * y[1] + r[2] * y[2] + r[3] * y[3]); };
  vw.animating = true;
  vw.tick = (dt) => {
    if (st.fail > 0) { st.fail -= dt; if (st.fail <= 0) kick(); return; }
    const simDt = (ASL.reducedMotion ? 0.012 : 0.04) * dt; // slow motion
    const sub = 6, hstep = simDt / sub;
    for (let i = 0; i < sub; i++) st.y = ASL.rk4(f, 0, st.y, hstep);
    st.trace.push([st.y[0], st.y[1]]);
    if (st.trace.length > 360) st.trace.shift();
    if (Math.abs(st.y[1]) > 25 * ASL.DEG || Math.abs(st.y[0]) > 0.6 || !isFinite(st.y[0])) { st.fail = 1.6; }
  };

  const shape = A.nacaShape(0, 0, 0.12, 50);
  function draw(ctx, w, h) {
    const topH = h * 0.6, cy = topH * 0.5, c = Math.min(w * 0.42, topH * 2.2), eaX = w * 0.42;
    const hpx = (st.fail > 0 ? 0 : st.y[0]) * topH * 0.9, al = st.fail > 0 ? 0 : st.y[1];
    const ea = 0.4;
    const tr = (x, y) => { const dx = (x - ea) * c, dy = y * c; return [eaX + dx * Math.cos(al) + dy * Math.sin(al), cy + hpx - (-dx * Math.sin(al) + dy * Math.cos(al))]; };
    // springs (plunge + torsion) from a fixed support
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.7); ctx.lineWidth = 1.2;
    const sx = eaX, sy0 = 8, sy1 = cy + hpx - 6;
    ctx.beginPath(); ctx.moveTo(sx - 16, sy0); ctx.lineTo(sx + 16, sy0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx, sy0);
    for (let i = 1; i <= 10; i++) ctx.lineTo(sx + (i % 2 ? 6 : -6), sy0 + ((sy1 - sy0) * i) / 11);
    ctx.lineTo(sx, sy1); ctx.stroke();
    if (st.fail > 0) {
      ctx.font = ASL.font(14, 'display', 700); ctx.fillStyle = ASL.tok('--unstable'); ctx.textAlign = 'center';
      ctx.fillText('Flutter: the structure failed. Resetting…', w / 2, cy);
    } else {
      ctx.beginPath(); shape.outline.forEach(([x, y], i) => { const [p, q] = tr(x, y); i ? ctx.lineTo(p, q) : ctx.moveTo(p, q); }); ctx.closePath();
      ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1.2; ctx.stroke();
      const [ex, ey] = tr(ea, 0); ctx.fillStyle = ASL.tok('--ink'); ctx.beginPath(); ctx.arc(ex, ey, 4, 0, 2 * Math.PI); ctx.fill();
      const [gx, gy] = tr(ea + st.xpc / 100, 0); ctx.strokeStyle = ASL.tok('--accent'); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx - 5, gy - 5); ctx.lineTo(gx + 5, gy + 5); ctx.moveTo(gx - 5, gy + 5); ctx.lineTo(gx + 5, gy - 5); ctx.stroke();
      ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'left'; ctx.fillStyle = ASL.tok('--accent'); ctx.fillText('× mass center', 8, topH - 22);
      ctx.fillStyle = ASL.tok('--ink'); ctx.fillText('● elastic axis', 8, topH - 8);
    }
    ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(10, 'mono'); ctx.textAlign = 'right';
    ctx.fillText(`${st.vkt} kt · slow motion`, w - 8, 14);
    ctx.fillText('air →', w - 8, topH - 8);
    // time history
    const ty = topH + 6, th = h - ty - 6;
    ctx.fillStyle = ASL.tok('--surface'); ctx.fillRect(6, ty, w - 12, th);
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.4); ctx.beginPath(); ctx.moveTo(6, ty + th / 2); ctx.lineTo(w - 6, ty + th / 2); ctx.stroke();
    const n = st.trace.length, dx = (w - 12) / 360;
    const plot = (idx, scale, tok) => {
      ctx.strokeStyle = ASL.tok(tok); ctx.lineWidth = 1.6; ctx.beginPath();
      st.trace.forEach((p, i) => { const y = ty + th / 2 - ASL.clamp(p[idx] * scale, -1, 1) * (th / 2 - 4); i ? ctx.lineTo(6 + (360 - n + i) * dx, y) : ctx.moveTo(6 + (360 - n + i) * dx, y); });
      ctx.stroke();
    };
    plot(1, 1 / (4 * ASL.DEG), '--tors'); plot(0, -1 / 0.08, '--ind');
    ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'left';
    ctx.fillStyle = ASL.tok('--tors'); ctx.fillText('twist α', 12, ty + 14);
    ctx.fillStyle = ASL.tok('--ind'); ctx.fillText('bending h', 72, ty + 14);
  }

  function drawMap(ctx, w, h) {
    const xr = [-10, 20], yr = [0, 500];
    const px = 46, py = 10, pw = w - px - 12, ph = h - py - 26;
    const pts = MAP.map(([pc, v]) => [pc, isFinite(v) && v < yr[1] * 1.2 ? v : NaN]);
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xTicks: [-10, -5, 0, 5, 10, 15, 20], yTicks: [0, 250, 500],
      xLabel: 'mass center behind elastic axis (% chord)', yLabel: 'flutter speed (kt)', yFmt: (v) => String(v), xFmt: (v) => String(v),
      before: (c, X, Y) => {
        c.fillStyle = ASL.rgba('--unstable', 0.12); c.beginPath(); c.moveTo(X(xr[0]), Y(Math.min(Vdiv / KT, yr[1])));
        let started = false;
        for (const [pc, v] of pts) { if (!isFinite(v)) continue; if (!started) { c.lineTo(X(pc), Y(Math.min(Vdiv / KT, yr[1]))); started = true; } c.lineTo(X(pc), Y(v)); }
        c.lineTo(X(xr[1]), Y(yr[1])); c.lineTo(X(xr[0]), Y(yr[1])); c.closePath(); c.fill();
      },
      series: [{ pts: [[xr[0], Vdiv / KT], [xr[1], Vdiv / KT]], color: ASL.rgba('--unstable', 0.7), width: 1.2, dash: [4, 4] }, { pts, color: ASL.tok('--unstable'), width: 2.2 }],
      after: (c, X, Y) => {
        c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(X(st.xpc), Y(Math.min(st.vkt, yr[1])), 5, 0, 2 * Math.PI); c.fill();
        c.font = ASL.font(10, 'mono', 700); c.fillStyle = ASL.tok('--unstable'); c.textAlign = 'right';
        c.fillText('flutter', X(xr[1]) - 4, Y(yr[1]) + 14);
        c.strokeStyle = ASL.rgba('--ink-3', 0.6); c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(0), Y(yr[1])); c.stroke(); c.setLineDash([]);
      },
    });
  }
  refresh(true);
  kick();
})();
