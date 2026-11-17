/* Critical Mach number and drag divergence explorer.
   M_dd from Korn's equation (κ = 0.87 conventional, 0.95 supercritical) with simple-sweep theory;
   M_crit = M_dd − 0.108 and wave drag C_Dw = 20(M − M_crit)⁴ (Lock). Illustrative numbers, correct trends. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, S = ASL.speed;
  const $ = (id) => document.getElementById(id);
  const cvs = $('ts-canvas');
  if (!cvs) return;
  const BASE = { tc: 0.12, sw: 0, cl: 0.4, af: 'conv' };
  const st = { M: 0.66, ...BASE };
  const calc = (d) => {
    const c = Math.cos(Math.abs(d.sw) * ASL.DEG), k = d.af === 'super' ? 0.95 : 0.87;
    const Mdd = k / c - d.tc / (c * c) - d.cl / (10 * c * c * c);
    return { Mdd, Mcr: Mdd - 0.108, cdw: (M) => { const x = M - (Mdd - 0.108); return x > 0 ? Math.min(0.2, 20 * x ** 4) : 0; } };
  };
  ASL.range('ts-m', (x) => `M ${x.toFixed(2)}`, (x) => { st.M = x; upd(); });
  ASL.range('ts-tc', (x) => `${x.toFixed(0)}% thick`, (x) => { st.tc = x / 100; upd(); });
  ASL.range('ts-sw', (x) => (x === 0 ? 'unswept' : `${Math.abs(x)}° ${x > 0 ? 'aft' : 'forward'}`), (x) => { st.sw = x; upd(); });
  ASL.range('ts-cl', (x) => `C_L ${x.toFixed(2)}`, (x) => { st.cl = x; upd(); });
  ASL.seg($('ts-af'), (v) => { st.af = v; upd(); });
  const v1 = ASL.view(cvs, drawCurve), v2 = ASL.view($('ts-foil'), drawFoil);
  let c = calc(st);
  const base = calc(BASE);

  function upd() {
    c = calc(st);
    const d = c.Mcr - base.Mcr, Mn = st.M * Math.cos(Math.abs(st.sw) * ASL.DEG);
    S.readouts($('ts-read'), [
      ['Critical Mach number M_crit'.replace('M_crit', 'M<sub>crit</sub>'), `${c.Mcr.toFixed(3)} <span class="${d > 0.0005 ? 'c-up' : d < -0.0005 ? 'c-down' : ''}">(${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(3)} vs baseline)</span>`],
      ['Drag divergence M<sub>dd</sub>', c.Mdd.toFixed(3)],
      ['Mach normal to the leading edge, M cos Λ', Mn.toFixed(3)],
      ['Wave drag coefficient at this Mach', c.cdw(st.M) > 0 ? c.cdw(st.M).toFixed(4) : '0 (no shock yet)'],
    ]);
    const pill = $('ts-pill');
    if (st.M < c.Mcr) S.pill(pill, 'stable', 'Below M<sub>crit</sub>: subsonic everywhere on the wing');
    else if (st.M < c.Mdd) S.pill(pill, 'marginal', 'Between M<sub>crit</sub> and M<sub>dd</sub>: a small supersonic pocket, weak shock');
    else if (st.M < 1) S.pill(pill, 'unstable', 'Past drag divergence: strong shock, separation, drag climbing fast');
    else S.pill(pill, 'unstable', 'Supersonic freestream: bow shock ahead, wave drag everywhere');
    v1.invalidate(); v2.invalidate();
  }

  function drawCurve(ctx, w, h) {
    const cd0 = 0.02, px = 52, py = 12, pw = w - px - 12, ph = h - py - 30;
    const pts = (cc) => { const out = []; for (let M = 0.4; M <= 1.06; M += 0.004) out.push([M, cd0 + cc.cdw(M)]); return out; };
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0.4, 1.06], yr: [0, 0.1], xTicks: [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0], xFmt: (v) => v.toFixed(1), yFmt: (v) => v.toFixed(2),
      xLabel: 'freestream Mach number', yLabel: 'drag coefficient C_D',
      series: [{ pts: pts(base), color: ASL.rgba('--ink', 0.4), width: 1.8, dash: [6, 5] }, { pts: pts(c), color: ASL.tok('--ink'), width: 2.6 }],
      after: (cx, X, Y) => {
        cx.font = ASL.font(10, 'mono', 700);
        const mark = (M, col, txt, dy) => {
          cx.strokeStyle = col; cx.lineWidth = 1.2; cx.setLineDash([4, 3]); cx.beginPath(); cx.moveTo(X(M), py); cx.lineTo(X(M), py + ph); cx.stroke(); cx.setLineDash([]);
          cx.fillStyle = col; cx.textAlign = X(M) > px + pw - 70 ? 'right' : 'left'; cx.fillText(txt, X(M) + (cx.textAlign === 'left' ? 5 : -5), py + dy);
        };
        mark(c.Mcr, ASL.tok('--marginal'), `M_crit ${c.Mcr.toFixed(2)}`, 26);
        mark(c.Mdd, ASL.tok('--unstable'), `M_dd ${c.Mdd.toFixed(2)}`, 40);
        const acc = ASL.tok('--accent'), y = Math.min(cd0 + c.cdw(st.M), 0.1);
        cx.strokeStyle = acc; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(X(st.M), py); cx.lineTo(X(st.M), py + ph); cx.stroke();
        cx.fillStyle = ASL.tok('--surface'); cx.lineWidth = 2; cx.beginPath(); cx.arc(X(st.M), Y(y), 4.5, 0, 2 * Math.PI); cx.fill(); cx.stroke();
        cx.fillStyle = ASL.tok('--ink-3'); cx.font = ASL.font(10, 'mono', 400); cx.textAlign = 'left';
        cx.fillText('dashed: 12% thick, unswept, conventional', px + 6, py + ph - 20);
      },
    });
  }

  function drawFoil(ctx, w, h) {
    const sup = st.af === 'super', sh = A.nacaShape(sup ? 0.012 : 0.02, sup ? 0.72 : 0.4, st.tc, 50);
    const cL = w * 0.56, x0 = w * 0.2, y0 = h * 0.62, X = (x) => x0 + x * cL, Y = (y) => y0 - y * cL;
    const f = ASL.clamp((st.M - c.Mcr) / Math.max(0.02, 1 - c.Mcr), 0, 1), past = st.M > c.Mdd;
    const top = (x) => { const p = sh.up.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)); return p[1]; };
    if (st.M >= 1) { // bow shock standing off the nose
      const off = 0.05 + 0.25 * Math.exp(-(st.M - 1) * 14);
      ctx.strokeStyle = ASL.tok('--unstable'); ctx.lineWidth = 2.6; ctx.beginPath();
      for (let t = -1; t <= 1.001; t += 0.05) { const xx = -off + 0.55 * t * t, yy = 0.62 * t; t === -1 ? ctx.moveTo(X(xx), Y(yy)) : ctx.lineTo(X(xx), Y(yy)); }
      ctx.stroke();
      ctx.fillStyle = ASL.tok('--unstable'); ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'left'; ctx.fillText('bow shock', X(-off) - 4, Y(0.66));
    } else if (f > 0) { // supersonic pocket on the upper surface, ended by a shock
      const xa = 0.1, xs = 0.3 + 0.62 * f, ht = 0.05 + 0.3 * f;
      ctx.beginPath(); ctx.moveTo(X(xa), Y(top(xa)));
      ctx.bezierCurveTo(X(xa + 0.05), Y(top(xa) + ht * 1.25), X(xs - 0.04), Y(top(xs) + ht * 1.25), X(xs), Y(top(xs) + ht));
      ctx.lineTo(X(xs), Y(top(xs)));
      for (let x = xs; x >= xa; x -= 0.02) ctx.lineTo(X(x), Y(top(x)));
      ctx.closePath(); ctx.fillStyle = ASL.rgba('--par', 0.22); ctx.fill();
      ctx.strokeStyle = ASL.tok('--unstable'); ctx.lineWidth = 2 + 2 * f; ctx.beginPath(); ctx.moveTo(X(xs), Y(top(xs))); ctx.lineTo(X(xs), Y(top(xs) + ht)); ctx.stroke();
      ctx.font = ASL.font(10, 'mono', 700); ctx.fillStyle = ASL.tok('--par'); ctx.textAlign = 'center';
      ctx.fillText('M > 1', X((xa + xs) / 2), Y(top(0.4) + ht * 0.55));
      ctx.fillStyle = ASL.tok('--unstable'); ctx.textAlign = 'left'; ctx.fillText('shock', X(xs) + 6, Y(top(xs) + ht) + 4);
      if (past) { // separation behind the shock
        ctx.strokeStyle = ASL.rgba('--ink-2', 0.7); ctx.lineWidth = 1.2;
        for (let k = 0; k < 4; k++) { ctx.beginPath(); for (let x = xs + 0.02; x <= 1.3; x += 0.02) { const yy = top(Math.min(x, 1)) + 0.025 + k * 0.022 + 0.012 * Math.sin((x * 40) + k * 2) * (x - xs) * 4; x === xs + 0.02 ? ctx.moveTo(X(x), Y(yy)) : ctx.lineTo(X(x), Y(yy)); } ctx.stroke(); }
        ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'left'; ctx.fillText('separated flow', X(Math.min(xs + 0.12, 0.98)), Y(top(1) + 0.16));
      }
    }
    ctx.beginPath(); sh.outline.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.closePath();
    ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1.2; ctx.stroke();
    ASL.arrow(ctx, 8, y0 - 6, x0 - 20, y0 - 6, ASL.tok('--accent'), 2, 7);
    ctx.fillStyle = ASL.tok('--accent'); ctx.font = ASL.font(10.5, 'mono', 700); ctx.textAlign = 'left'; ctx.fillText(`M∞ ${st.M.toFixed(2)}`, 8, y0 - 14);
    ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(10, 'mono', 400); ctx.textAlign = 'right';
    ctx.fillText(sup ? 'supercritical: flatter top, camber moved aft' : `conventional section, ${(st.tc * 100).toFixed(0)}% thick`, w - 8, h - 8);
    if (st.M < c.Mcr) { ctx.textAlign = 'center'; ctx.fillStyle = ASL.tok('--ink-2'); ctx.font = ASL.font(10, 'mono', 700); ctx.fillText('fastest flow is over the top, still below Mach 1', X(0.45), Y(top(0.3) + 0.12)); }
  }
  upd();
})();
