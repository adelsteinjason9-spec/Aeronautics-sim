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

/* Propeller efficiency against advance ratio J = V∞/(nD), for fixed blade angles and for a constant-speed
   propeller that picks the best angle. Curve shapes are a simple model fitted to the look of the classic
   chart in the Propulsion 1 lecture: zero-thrust advance ratio J_z = 0.75π·tan(β + 4°), peak η of 0.80–0.85. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, S = ASL.speed, DEG = ASL.DEG;
  const $ = (id) => document.getElementById(id);
  const cvs = $('pj-canvas');
  if (!cvs) return;
  const ND = (2400 / 60) * 6.33; // rev/s × diameter (ft): a 76 in propeller at 2,400 rpm
  const st = { beta: 20, v: 110 };
  const jz = (b) => 0.75 * Math.PI * Math.tan((b + 4) * DEG);
  const eta = (J, b) => { const s = J / jz(b), e = Math.max(0.007, 0.012 - (b - 15) * 0.00033); return s >= 1 || s <= 0 ? 0 : (s * (1 - s)) / (1 - s + e); };
  const best = (J) => { let m = { eta: 0, b: 15 }; for (let b = 15; b <= 45; b += 0.25) { const e = eta(J, b); if (e > m.eta) m = { eta: e, b }; } return m; };
  ASL.range('pj-beta', (x) => `${x}° at 75% radius`, (x) => { st.beta = x; upd(); });
  ASL.range('pj-v', (x) => `${x} kt`, (x) => { st.v = x; upd(); });
  const vw = ASL.view(cvs, draw);
  const J = () => (st.v * A.KT) / ND;
  function upd() {
    const j = J(), ef = eta(j, st.beta), bs = best(j);
    S.readouts($('pj-read'), [
      ['Advance ratio J = V<sub>∞</sub>/(nD)', j.toFixed(2)],
      ['Fixed-pitch efficiency at this speed', ef > 0 ? ef.toFixed(2) : '0: the blade is making no thrust', ef < 0.5 ? 'bad' : ''],
      ['Constant-speed propeller', `${bs.eta.toFixed(2)} by setting β = ${bs.b.toFixed(0)}°`],
      ['This fixed pitch is best at', `J = ${(jz(st.beta) * 0.91).toFixed(2)} (${Math.round((jz(st.beta) * 0.91 * ND) / A.KT)} kt)`],
    ]);
    const pill = $('pj-pill');
    if (ef >= bs.eta - 0.03) S.pill(pill, 'stable', 'This fixed pitch is near its best speed');
    else if (j > jz(st.beta) * 0.92) S.pill(pill, 'unstable', 'Too fast for this pitch: the blade’s angle of attack has gone');
    else S.pill(pill, 'marginal', 'Too slow for this pitch: a finer (climb) pitch would do better');
    vw.invalidate();
  }
  function draw(ctx, w, h) {
    const px = 44, py = 12, pw = w - px - 12, ph = h - py - 30, series = [];
    const curve = (b) => { const pts = []; for (let j = 0; j <= jz(b); j += 0.01) pts.push([j, eta(j, b)]); pts.push([jz(b), 0]); return pts; };
    for (const b of [15, 20, 25, 30, 35, 40, 45]) series.push({ pts: curve(b), color: ASL.rgba('--ink', 0.3), width: 1.3 });
    const env = []; for (let j = 0.3; j <= 2.75; j += 0.02) env.push([j, best(j).eta]);
    series.push({ pts: env, color: ASL.tok('--avail'), width: 2.2, dash: [7, 4] });
    series.push({ pts: curve(st.beta), color: ASL.tok('--ink'), width: 2.8 });
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, 2.8], yr: [0, 1], xTicks: [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8], yTicks: [0, 0.2, 0.4, 0.6, 0.8, 1], xFmt: (v) => v.toFixed(1), yFmt: (v) => v.toFixed(1),
      xLabel: 'advance ratio J = V∞/(nD)', yLabel: 'propeller efficiency η_p',
      series,
      after: (c, X, Y) => {
        c.font = ASL.font(9.5, 'mono', 400); c.fillStyle = ASL.tok('--ink-3'); c.textAlign = 'center';
        for (const b of [15, 25, 35, 45]) c.fillText(`${b}°`, X(jz(b) * 0.99), Y(0.04));
        const acc = ASL.tok('--accent'), j = J();
        c.strokeStyle = acc; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(j), py); c.lineTo(X(j), py + ph); c.stroke();
        c.fillStyle = ASL.tok('--surface'); c.lineWidth = 2; c.beginPath(); c.arc(X(j), Y(eta(j, st.beta)), 4.5, 0, 2 * Math.PI); c.fill(); c.stroke();
        c.strokeStyle = ASL.tok('--avail'); c.beginPath(); c.arc(X(j), Y(best(j).eta), 4.5, 0, 2 * Math.PI); c.fill(); c.stroke();
        c.font = ASL.font(10, 'mono', 700); c.fillStyle = ASL.tok('--avail'); c.textAlign = 'right'; c.fillText('constant-speed: best pitch at every speed', px + pw - 6, py + 14);
      },
    });
  }
  upd();
})();

/* Turbojet cross-section, used as a labelled diagram and as the engine hot-spot figure.
   Stations follow the Propulsion 1 lecture: 1–2 inlet/diffuser, 2–3 compressor, 3–4 burner, 4–5 turbine, 5–6 nozzle. */
(function () {
  'use strict';
  const S = window.ASL.speed;
  const X = [40, 130, 250, 340, 392, 490], HH = [44, 62, 42, 52, 58, 30], CY = 112;
  const ZONES = [['inlet', 'Inlet / diffuser'], ['comp', 'Compressor'], ['burn', 'Burner'], ['turb', 'Turbine'], ['nozz', 'Nozzle']];
  S.engineSVG = function (labeled) {
    let s = `<svg class="eng" viewBox="0 ${labeled ? 0 : 28} 530 ${labeled ? 224 : 168}" role="img" aria-label="Cross-section of a turbojet: an inlet that widens, a compressor with rows of blades on a shaft, a burner, a turbine on the same shaft, and a nozzle that narrows">`;
    ZONES.forEach(([id], i) => {
      s += `<polygon class="${labeled ? '' : 'hs '}zone z-${id}"${labeled ? '' : ` data-part="${id}"`} points="${X[i]},${CY - HH[i]} ${X[i + 1]},${CY - HH[i + 1]} ${X[i + 1]},${CY + HH[i + 1]} ${X[i]},${CY + HH[i]}"/>`;
    });
    // casing
    const wall = (sg) => X.map((x, i) => `${i ? 'L' : 'M'}${x} ${CY + sg * HH[i]}`).join('');
    s += `<path class="wall" d="${wall(-1)}"/><path class="wall" d="${wall(1)}"/>`;
    // shaft, spinner, blades, flames (decoration: clicks pass through to the zone underneath)
    s += `<g class="detail"><rect x="140" y="${CY - 5}" width="238" height="10"/><ellipse cx="141" cy="${CY}" rx="9" ry="13"/>`;
    for (let k = 0; k < 6; k++) { const x = 146 + k * 18, hh = 62 - ((x - 130) / 120) * 20 - 4; s += `<line x1="${x}" y1="${CY - hh}" x2="${x}" y2="${CY + hh}"/>`; }
    for (const x of [352, 372]) { const hh = 52 + ((x - 340) / 52) * 6 - 4; s += `<line x1="${x}" y1="${CY - hh}" x2="${x}" y2="${CY + hh}"/>`; }
    for (const sg of [-1, 1]) s += `<path class="flame" d="M262 ${CY + sg * 26} C 285 ${CY + sg * 12}, 312 ${CY + sg * 16}, 330 ${CY + sg * 28} C 312 ${CY + sg * 40}, 285 ${CY + sg * 40}, 262 ${CY + sg * 26}Z"/>`;
    s += '</g>';
    s += `<path class="flowa" d="M4 ${CY}h26"/><polygon class="flowh" points="28,${CY - 4} 38,${CY} 28,${CY + 4}"/><path class="flowa" d="M494 ${CY}h22"/><polygon class="flowh" points="514,${CY - 4} 524,${CY} 514,${CY + 4}"/>`;
    if (labeled) {
      ZONES.forEach(([, name], i) => { s += `<text x="${(X[i] + X[i + 1]) / 2}" y="${i % 2 ? 22 : 36}" text-anchor="middle" class="zl">${name}</text>`; });
      X.forEach((x, i) => { s += `<line class="st" x1="${x}" y1="${CY + HH[i] + 4}" x2="${x}" y2="204"/><text x="${x}" y="218" text-anchor="middle">${i + 1}</text>`; });
      s += `<text x="4" y="${CY - 10}">ṁ, V∞</text><text x="526" y="${CY - 10}" text-anchor="end">V_e</text>`;
    }
    return s + '</svg>';
  };
  const fig = document.getElementById('eng-fig');
  if (fig) fig.innerHTML = S.engineSVG(true);
})();
