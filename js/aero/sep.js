/* Separation and profile drag (teaching model), bluff vs streamlined, and the golf-ball drag crisis. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, DEG = ASL.DEG;
  const cvs = document.getElementById('sep-air');
  if (!cvs) return;
  const AF = A.airfoil('2412');
  const SEC = { turb: A.section(AF, 6e6), lam: A.section(AF, 2e5, { breakShift: -5 }) };
  const shape = A.nacaShape(...AF.shape, 80);
  const st = { a: 8, bl: 'turb' };
  const sec = () => SEC[st.bl];

  // upper-surface edge velocity (teaching model): thickness bump + flat-plate load, scaled by the Kirchhoff factor,
  // flat (pressure plateau) behind the separation point
  const tBump = (x) => { const f = (xx) => Math.pow(xx, 0.4) * Math.pow(1 - xx, 1.2); return 0.22 * f(x) / f(0.25); };
  function edge() {
    const s = sec(), a = st.a, f = s.f(a);
    const k = ((1 + Math.sqrt(f)) / 2) ** 2;
    const ae = Math.max(0, (a - AF.aL0) * DEG) * k;
    const N = 200, xs = [], us = [];
    for (let i = 0; i <= N; i++) { const x = i / N; xs.push(x); us.push(1 + tBump(x) + ae * Math.sqrt((1 - x) / (x + 0.02))); }
    let ip = 0; us.forEach((u, i) => { if (u > us[ip]) ip = i; });
    const isep = Math.min(N, Math.max(ip + 1, Math.round(f * N)));
    for (let i = isep; i <= N; i++) us[i] = us[isep];
    const xtr = st.bl === 'turb' ? Math.max(0.04, xs[ip] + 0.03) : null;
    return { xs, us, cp: us.map((u) => 1 - u * u), xsep: f, xpeak: xs[ip], xtr, f };
  }

  ASL.range('sep-a', (x) => `${ASL.fmt(x, 2, true)}°`, (x) => { st.a = x; upd(); });
  ASL.seg(document.getElementById('sep-bl'), (b) => { st.bl = b; upd(); });
  const va = ASL.view(cvs, drawAir), vp = ASL.view(document.getElementById('sep-plots'), drawPlots), vc = ASL.view(document.getElementById('sep-cl'), drawCl);
  const pill = document.getElementById('sep-pill'), split = document.getElementById('sep-split'), legend = document.getElementById('sep-legend'), readEl = document.getElementById('sep-read');

  function upd() {
    const s = sec(), e = edge(), p = s.cdParts(st.a), cl = s.cl(st.a);
    const slope = (s.cl(st.a + 0.2) - s.cl(st.a - 0.2)) / 0.4;
    let cls, txt;
    if (st.a > s.astall + 0.1 || slope < 0) { cls = 'unstable'; txt = 'Stalled: lift falls as α increases'; }
    else if (e.xsep < 0.97) { cls = 'marginal'; txt = `Separated from ${(e.xsep * 100).toFixed(0)}% chord, not yet stalled`; }
    else { cls = 'stable'; txt = 'Attached to the trailing edge'; }
    pill.innerHTML = `<span class="pill ${cls}">${txt}</span>`;
    const fr = (p.friction / p.total) * 100;
    split.innerHTML = `<span class="bg-fric" style="width:${fr}%"></span><span class="bg-pdrag" style="width:${100 - fr}%"></span>`;
    legend.innerHTML = `<span><i class="bg-fric"></i>skin friction ${fr.toFixed(0)}%</span><span><i class="bg-pdrag"></i>pressure drag ${(100 - fr).toFixed(0)}%</span>`;
    readEl.innerHTML = [['c<sub>l</sub>', cl.toFixed(3)], ['c<sub>d</sub>', p.total.toFixed(4)], ['separation point', `${(e.xsep * 100).toFixed(0)}% c`], ['l/d', (cl / p.total).toFixed(0)]]
      .map(([k, v]) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    va.invalidate(); vp.invalidate(); vc.invalidate();
  }

  function drawAir(ctx, w, h) {
    const e = edge();
    const s = Math.min(w * 0.62, h * 1.5);
    const ox = w * 0.2, oy = h * 0.58;
    const a = st.a * DEG, ca = Math.cos(a), sa = Math.sin(a);
    // chord rotated nose-up about the leading edge (nose on the left)
    const P = (x, y) => [ox + s * (x * ca + y * sa), oy - s * (-x * sa + y * ca)];
    // freestream lines
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.35); ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) { const y = h * (0.12 + k * 0.19); ASL.arrow(ctx, 8, y, 36, y, ASL.rgba('--ink-3', 0.6), 1, 5); }
    // separated wake
    if (e.xsep < 0.97) {
      const xs0 = e.xsep;
      const yu = (x) => { const i = Math.round(x * 80); return shape.up[Math.min(80, i)][1]; };
      const sp = P(xs0, yu(xs0));
      const te = P(1, 0);
      const spread = (1 - e.f) * 0.55 + 0.08;
      const end = [te[0] + s * 0.55, te[1] - s * spread * 0.6];
      ctx.beginPath(); ctx.moveTo(sp[0], sp[1]);
      ctx.quadraticCurveTo((sp[0] + end[0]) / 2, Math.min(sp[1], end[1]) - s * spread * 0.35, end[0], end[1]);
      ctx.lineTo(end[0], te[1] + s * 0.05); ctx.lineTo(te[0], te[1]);
      for (let i = 80; i >= Math.round(xs0 * 80); i--) { const q = P(shape.up[i][0], shape.up[i][1]); ctx.lineTo(q[0], q[1]); }
      ctx.closePath();
      ctx.fillStyle = ASL.rgba('--pdrag', 0.18); ctx.fill();
      // recirculation arcs
      ctx.strokeStyle = ASL.rgba('--pdrag', 0.75); ctx.lineWidth = 1.3;
      for (let i = 0; i < 3; i++) {
        const t = 0.25 + i * 0.28;
        const cx = sp[0] + (end[0] - sp[0]) * t, cy = sp[1] + (end[1] - sp[1]) * t * 0.6 + s * 0.03;
        ASL.arcArrow(ctx, cx, cy, Math.max(5, s * 0.025 * (1 + i * 0.4)), 0, Math.PI * 1.4, -1, ASL.rgba('--pdrag', 0.75), 1.3);
      }
    }
    // airfoil
    ctx.beginPath();
    shape.outline.forEach(([x, y], i) => { const q = P(x, y); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.closePath(); ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1; ctx.stroke();
    // boundary layer band on the upper surface (exaggerated)
    const thick = (x) => {
      const lamEnd = e.xtr === null ? 1 : e.xtr;
      if (x <= lamEnd) return 0.006 + 0.012 * Math.sqrt(x);
      return 0.006 + 0.012 * Math.sqrt(lamEnd) + 0.05 * (x - lamEnd);
    };
    const upTo = Math.min(1, e.xsep);
    const band = (from, to, col) => {
      if (to <= from) return;
      ctx.beginPath();
      const i0 = Math.round(from * 80), i1 = Math.round(to * 80);
      for (let i = i0; i <= i1; i++) { const [x, y] = shape.up[i]; const q = P(x, y + thick(x)); i === i0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1]); }
      for (let i = i1; i >= i0; i--) { const [x, y] = shape.up[i]; const q = P(x, y); ctx.lineTo(q[0], q[1]); }
      ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    };
    const lamEnd = e.xtr === null ? upTo : Math.min(e.xtr, upTo);
    band(0, lamEnd, ASL.rgba('--lam', 0.55));
    band(lamEnd, upTo, ASL.rgba('--turb', 0.5));
    ctx.font = ASL.font(10.5, 'mono', 700);
    if (e.xtr !== null && e.xtr < upTo) {
      const q = P(e.xtr, shape.up[Math.round(e.xtr * 80)][1] + 0.05);
      ctx.fillStyle = ASL.tok('--turb'); ctx.textAlign = 'left'; ctx.fillText('transition', q[0], q[1] - 6);
    }
    if (e.xsep < 0.97) {
      const [x, y] = shape.up[Math.round(e.xsep * 80)];
      const q = P(x, y);
      ctx.fillStyle = ASL.tok('--unstable'); ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, 2 * Math.PI); ctx.fill();
      ctx.textAlign = 'left'; ctx.fillText('separation point', q[0] + 8, q[1] - 12);
    }
    ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'right'; ctx.font = ASL.font(10.5, 'mono');
    ctx.fillText(`α = ${ASL.fmt(st.a, 2, true)}°   ${st.bl === 'turb' ? 'turbulent BL (Re 6×10⁶)' : 'laminar BL (Re 2×10⁵)'}   BL drawn thicker`, w - 10, h - 10);
  }

  function drawPlots(ctx, w, h) {
    const e = edge();
    const px = 50, pw = w - px - 14, gap = 22;
    const ph = (h - 14 - gap - 26) / 2;
    const uMax = Math.max(2, Math.ceil(Math.max(...e.us) * 2) / 2);
    const marks = (c, X, y0, hh) => {
      c.strokeStyle = ASL.tok('--unstable'); c.setLineDash([3, 3]); c.lineWidth = 1;
      if (e.xsep < 0.97) { c.beginPath(); c.moveTo(X(e.xsep), y0); c.lineTo(X(e.xsep), y0 + hh); c.stroke(); }
      c.setLineDash([]);
    };
    ASL.chart(ctx, {
      x: px, y: 8, w: pw, h: ph, xr: [0, 1], yr: [0, uMax], hideXLabels: true, xTicks: [0, 0.25, 0.5, 0.75, 1],
      yTicks: ASL.niceTicks(0, uMax, 3), yLabel: 'upper-surface speed u_e / V∞', yFmt: (v) => ASL.fmt(v, 1),
      series: [{ pts: e.xs.map((x, i) => [x, e.us[i]]), color: ASL.tok('--ind'), width: 2.2 }],
      after: (c, X) => marks(c, X, 8, ph),
    });
    const y2 = 8 + ph + gap;
    const cpMin = Math.min(-1, Math.floor(Math.min(...e.cp)));
    ASL.chart(ctx, {
      x: px, y: y2, w: pw, h: ph, xr: [0, 1], yr: [cpMin, 1], xTicks: [0, 0.25, 0.5, 0.75, 1],
      yTicks: ASL.niceTicks(cpMin, 1, 3), xLabel: 'x / c', yLabel: 'upper-surface pressure C_p', yFmt: (v) => ASL.fmt(v, 0),
      before: (c, X, Y) => {
        // adverse pressure gradient region: from suction peak to separation
        c.fillStyle = ASL.rgba('--pdrag', 0.12);
        c.fillRect(X(e.xpeak), y2, X(Math.min(1, e.xsep)) - X(e.xpeak), ph);
        c.font = ASL.font(10, 'mono', 700); c.fillStyle = ASL.tok('--pdrag'); c.textAlign = 'left';
        c.fillText('adverse gradient: pressure rising', X(e.xpeak) + 6, y2 + ph - 8);
        if (e.xsep < 0.97) { // same threshold as the status pill
          const late = e.xsep > 0.72;
          c.fillStyle = ASL.tok('--unstable'); c.textAlign = late ? 'right' : 'left';
          c.fillText('flat: separated', X(e.xsep) + (late ? -4 : 4), Y(e.cp[e.cp.length - 1]) - 8);
        }
      },
      series: [{ pts: e.xs.map((x, i) => [x, e.cp[i]]), color: ASL.tok('--press'), width: 2.2 }],
      after: (c, X) => marks(c, X, y2, ph),
    });
  }

  function drawCl(ctx, w, h) {
    const s = sec();
    const px = 36, py = 8, pw = w - px - 10, ph = h - py - 26;
    const act = [], att = [];
    for (let a = 0; a <= 22; a += 0.1) { act.push([a, s.cl(a)]); att.push([a, s.clAtt(a)]); }
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, 22], yr: [0, 2.6], xTicks: [0, 5, 10, 15, 20], yTicks: [0, 1, 2],
      xLabel: 'α (deg)', yLabel: 'c_l', yFmt: (v) => ASL.fmt(v, 0),
      series: [{ pts: att, color: ASL.rgba('--ink-3', 0.7), width: 1.4, dash: [5, 4] }, { pts: act, color: ASL.tok('--ind'), width: 2.4 }],
      after: (c, X, Y) => {
        c.fillStyle = ASL.tok('--ind'); c.beginPath(); c.arc(X(st.a), Y(s.cl(st.a)), 5, 0, 2 * Math.PI); c.fill();
        c.font = ASL.font(9.5, 'mono'); c.fillStyle = ASL.tok('--ink-3'); c.textAlign = 'left';
        c.fillText('attached-flow line', X(12) , Y(s.clAtt(12)) - 6);
      },
    });
  }
  upd();

  /* ---------- bluff vs streamlined ---------- */
  const bsBars = document.getElementById('bs-bars');
  ASL.range('bs-v', (x) => `${x} mph`, (x) => bs(x));
  function bs(vmph) {
    const q = 0.5 * 0.002377 * (vmph * A.MPH) ** 2;
    const dc = 1.17 * q * (1 / 12), da = 0.0055 * q * 1;
    const row = (name, d, pFrac, max) => `<span>${name}</span><span class="bar"><span class="bg-pdrag" style="width:${(d / max) * pFrac * 100}%"></span><span class="bg-fric" style="width:${(d / max) * (1 - pFrac) * 100}%"></span></span><span class="v">${d.toFixed(d < 1 ? 3 : 2)} lb/ft</span>`;
    bsBars.innerHTML = row('1 in cylinder', dc, 0.95, dc) + row('NACA 0009, 1 ft chord', da, 0.15, dc) +
      `<span class="hint cmp-note">The cylinder makes <b>${(dc / da).toFixed(0)}×</b> the drag. Amber = pressure drag, rose = skin friction (approximate split).</span>`;
  }
  bs(100);

  /* ---------- golf ball drag crisis ---------- */
  const golf = document.getElementById('golf-canvas');
  const golfRead = document.getElementById('golf-read');
  const D = 0.0427, RHO = 1.225, MU = 1.79e-5;
  const cdSmooth = (re) => 0.09 + 0.39 / (1 + Math.exp((re - 3.6e5) / 1.4e4));
  const cdDimple = (re) => 0.24 + 0.25 / (1 + Math.exp((re - 0.62e5) / 0.6e4));
  let gv = 60;
  const vg = ASL.view(golf, drawGolf);
  ASL.range('golf-v', (x) => `${x} m/s (${Math.round(x * 2.237)} mph)`, (x) => { gv = x; golfUpd(); });
  function golfUpd() {
    const re = (RHO * gv * D) / MU, q = 0.5 * RHO * gv * gv, area = (Math.PI * D * D) / 4;
    const ds = cdSmooth(re) * q * area, dd = cdDimple(re) * q * area;
    golfRead.innerHTML = `Re<sub>D</sub> = ${A.sci(re)}: smooth C<sub>D</sub> ≈ ${cdSmooth(re).toFixed(2)} (${ds.toFixed(2)} N), dimpled C<sub>D</sub> ≈ ${cdDimple(re).toFixed(2)} (${dd.toFixed(2)} N). ` +
      (re > 0.75e5 && re < 3.4e5 ? 'Dimples trip the boundary layer to turbulent, which stays attached longer, so the wake is narrower and pressure drag drops, even though skin friction rises.' : re <= 0.75e5 ? 'Too slow for the dimples to help much: both balls have a wide laminar-separation wake.' : 'Fast enough that even the smooth ball’s boundary layer has gone turbulent (the drag crisis).');
    vg.invalidate();
  }
  function drawGolf(ctx, w, h) {
    const px = 40, py = 10, pw = w - px - 12, ph = h - py - 26;
    const s = [], d = [];
    for (let r = 0.1e5; r <= 4.5e5; r += 2000) { s.push([r / 1e5, cdSmooth(r)]); d.push([r / 1e5, cdDimple(r)]); }
    const re = (RHO * gv * D) / MU / 1e5;
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, 4.5], yr: [0, 0.6], xTicks: [0, 1, 2, 3, 4], yTicks: [0, 0.2, 0.4, 0.6],
      xLabel: 'Re_D (×10⁵)', yLabel: 'C_D', yFmt: (v) => ASL.fmt(v, 1),
      before: (c, X) => { c.fillStyle = ASL.rgba('--accent', 0.1); c.fillRect(X(1.0), py, X(2.2) - X(1.0), ph); c.font = ASL.font(9.5, 'mono'); c.fillStyle = ASL.tok('--accent'); c.textAlign = 'center'; c.fillText('typical drives', X(1.35), py + 12); },
      series: [{ pts: s, color: ASL.tok('--ink-2'), width: 2 }, { pts: d, color: ASL.tok('--accent'), width: 2.4 }],
      after: (c, X, Y) => {
        c.strokeStyle = ASL.rgba('--ink', 0.4); c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(re), py); c.lineTo(X(re), py + ph); c.stroke(); c.setLineDash([]);
        for (const [f, col] of [[cdSmooth, '--ink-2'], [cdDimple, '--accent']]) { c.fillStyle = ASL.tok(col); c.beginPath(); c.arc(X(re), Y(f(re * 1e5)), 4.5, 0, 2 * Math.PI); c.fill(); }
        c.font = ASL.font(10, 'mono', 700); c.textAlign = 'left';
        c.fillStyle = ASL.tok('--ink-2'); c.fillText('smooth', X(3.0), Y(0.5));
        c.fillStyle = ASL.tok('--accent'); c.fillText('dimpled', X(2.6), Y(0.28));
      },
    });
  }
  golfUpd();
})();
