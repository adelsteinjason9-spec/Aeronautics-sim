/* Propeller blade element: why a blade is twisted, and what the tip Mach number does.
   Each station at radius r moves around at rω while the whole propeller moves forward at V∞.
   The air meets the section along the resultant, at the helix angle φ = tan⁻¹(V∞ / (rω)) from the plane of
   rotation. To keep a useful angle of attack α everywhere, the blade pitch must be β = φ + α. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, S = ASL.speed, DEG = ASL.DEG;
  const $ = (id) => document.getElementById(id);
  const cvs = $('pp-canvas');
  if (!cvs) return;
  const R = 3.17, AOA = 4, a0 = A.atmEng(0).a; // 76 in propeller, design angle of attack, sea-level speed of sound
  const st = { rpm: 2400, v: 100, r: 0.75 };
  ASL.range('pp-rpm', (x) => `${x.toLocaleString()} rpm`, (x) => { st.rpm = x; upd(); });
  ASL.range('pp-v', (x) => `${x} kt`, (x) => { st.v = x; upd(); });
  ASL.range('pp-r', (x) => `${Math.round(x * 100)}% of the radius`, (x) => { st.r = x; upd(); });
  const vw = ASL.view(cvs, draw);
  const om = () => (st.rpm * 2 * Math.PI) / 60, V = () => st.v * A.KT;
  const phi = (f) => Math.atan2(V(), f * R * om());
  function upd() {
    const ut = st.r * R * om(), tip = Math.hypot(V(), R * om()) / a0, p = phi(st.r) / DEG;
    S.readouts($('pp-read'), [
      ['Tangential speed rω at this station', `${ut.toFixed(0)} ft/s`],
      ['Forward speed V<sub>∞</sub>', `${V().toFixed(0)} ft/s`],
      ['Helix angle φ = tan⁻¹(V<sub>∞</sub>/rω)', `${p.toFixed(1)}°`],
      ['Pitch needed β = φ + α', `${(p + AOA).toFixed(1)}°`],
      ['Pitch needed at 20% radius / at the tip', `${(phi(0.2) / DEG + AOA).toFixed(0)}° / ${(phi(1) / DEG + AOA).toFixed(0)}°`],
      ['Tip speed, helical tip Mach number', `${(R * om()).toFixed(0)} ft/s, M ${tip.toFixed(2)}`, tip > 0.9 ? 'bad' : ''],
    ]);
    const pill = $('pp-pill');
    if (tip >= 1) S.pill(pill, 'unstable', 'Tip is supersonic: shock waves on the blades, thrust collapses, very loud');
    else if (tip > 0.85) S.pill(pill, 'marginal', 'Tip is transonic: shocks are forming on the outer blade, drag is rising');
    else S.pill(pill, 'stable', 'Tip is comfortably subsonic');
    vw.invalidate();
  }
  function draw(ctx, w, h) {
    const split = w > 520, lw = split ? w * 0.48 : w, acc = ASL.tok('--accent');
    // ---- velocity triangle and the blade section at this station ----
    const ut = st.r * R * om(), v = V(), sc = Math.min((lw - 90) / Math.max(ut, 1), (h - 80) / Math.max(v, 220)), ox = 46, oy = h - 44;
    const p = phi(st.r), b = p + AOA * DEG;
    ASL.arrow(ctx, ox, oy, ox + ut * sc, oy, ASL.tok('--ind'), 2.4, 8);
    ASL.arrow(ctx, ox + ut * sc, oy, ox + ut * sc, oy - v * sc, ASL.tok('--par'), 2.4, 8);
    ASL.arrow(ctx, ox, oy, ox + ut * sc, oy - v * sc, ASL.tok('--ink'), 2.4, 8);
    ctx.font = ASL.font(10, 'mono', 700);
    ctx.fillStyle = ASL.tok('--ind'); ctx.textAlign = 'center'; ctx.fillText(`rω = ${ut.toFixed(0)} ft/s (rotation)`, ox + (ut * sc) / 2, oy + 16);
    ctx.fillStyle = ASL.tok('--par'); ctx.textAlign = 'left'; ctx.fillText('V∞', ox + ut * sc + 6, oy - (v * sc) / 2);
    ctx.fillStyle = ASL.tok('--ink'); ctx.textAlign = 'right'; ctx.fillText('what the blade section sees', ox + ut * sc * 0.62, oy - v * sc * 0.62 - 10);
    ctx.strokeStyle = ASL.tok('--ink-3'); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy, 40, -p, 0); ctx.stroke();
    ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'left'; ctx.fillText(`φ ${(p / DEG).toFixed(0)}°`, ox + 44, oy - 6);
    // blade section set at pitch β from the plane of rotation
    const cx = ox + 24, cy = oy - 96 - Math.min(40, v * sc * 0.2), cl = Math.min(110, lw * 0.3);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-b);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(cl * 0.2, -cl * 0.13, cl * 0.7, -cl * 0.1, cl, 0); ctx.bezierCurveTo(cl * 0.7, cl * 0.02, cl * 0.2, cl * 0.03, 0, 0);
    ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = ASL.tok('--ink-3'); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + cl + 10, cy); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = acc; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, cl * 0.62, -b, 0); ctx.stroke();
    ctx.fillStyle = acc; ctx.textAlign = 'left'; ctx.fillText(`pitch β ${(b / DEG).toFixed(0)}°`, cx + cl * 0.66, cy - 8);
    ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(9.5, 'mono', 400); ctx.fillText('plane of rotation', cx + cl + 14, cy + 4);
    if (!split) return;
    // ---- pitch needed along the blade ----
    const px = lw + 46, py = 14, pw = w - px - 12, ph = h - py - 30, pts = [];
    for (let f = 0.15; f <= 1.0001; f += 0.01) pts.push([f, phi(f) / DEG + AOA]);
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, 1], yr: [0, 90], xTicks: [0, 0.25, 0.5, 0.75, 1], xFmt: (x) => (x === 0 ? 'hub' : x === 1 ? 'tip' : `${x * 100}%`), yFmt: (y) => `${y}°`,
      xLabel: 'position along the blade', yLabel: 'pitch angle β needed',
      series: [{ pts, color: ASL.tok('--ink'), width: 2.6 }],
      after: (c, X, Y) => { c.strokeStyle = acc; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(st.r), py); c.lineTo(X(st.r), py + ph); c.stroke(); c.fillStyle = ASL.tok('--surface'); c.lineWidth = 2; c.beginPath(); c.arc(X(st.r), Y(phi(st.r) / DEG + AOA), 4.5, 0, 2 * Math.PI); c.fill(); c.stroke(); },
    });
  }
  upd();
})();
