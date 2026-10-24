/* SLUF free-body diagram: climb angle θ and thrust angle α_T, solving the SUF equations for T and L. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, P = ASL.perf;
  const box = document.getElementById('eom-fbd');
  if (!box) return;
  const ac = P.ac('c172'), atm = A.atmEng(8000);
  const st = { th: 0, at: 0, v: 105 };
  const readEl = document.getElementById('eom-read'), pill = document.getElementById('eom-pill');
  ASL.range('eom-th', (x) => `${ASL.fmt(x, 1, true)}°`, (x) => { st.th = x; upd(); });
  ASL.range('eom-at', (x) => `${x.toFixed(1)}°`, (x) => { st.at = x; upd(); });
  ASL.range('eom-v', (x) => `${x} mph`, (x) => { st.v = x; upd(); });

  function solve() {
    const th = st.th * ASL.DEG, at = st.at * ASL.DEG, V = st.v * A.MPH, q = 0.5 * atm.rho * V * V;
    const W = ac.W, S = ac.S;
    let T = 0, L = W, D = 0;
    for (let i = 0; i < 40; i++) {
      L = W * Math.cos(th) - T * Math.sin(at);
      D = q * S * (ac.cd0 + ac.k * (L / (q * S)) ** 2);
      T = (D + W * Math.sin(th)) / Math.cos(at);
    }
    const D0 = q * S * (ac.cd0 + ac.k * (W / (q * S)) ** 2);
    return { T, L, D, D0, W, q };
  }

  const NS = 'http://www.w3.org/2000/svg';
  function upd() {
    const r = solve();
    const cx = 300, cy = 168, th = st.th * ASL.DEG, at = st.at * ASL.DEG;
    const s = 0.05, sd = 3 * s; // px per lb; drag and thrust drawn ×3
    const u = [Math.cos(th), -Math.sin(th)], nrm = [-Math.sin(th), -Math.cos(th)];
    const tl = [Math.cos(th + at), -Math.sin(th + at)];
    const P2 = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const ang = -(th + at) / ASL.DEG; // SVG rotation for the airframe (thrust line)
    const line = (x1, y1, x2, y2, cls, mk) => `<line class="${cls}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"${mk ? ` marker-end="url(#${mk})"` : ''}/>`;
    const arc = (a0, a1, rad, cls) => {
      const p0 = [cx + rad * Math.cos(a0), cy - rad * Math.sin(a0)], p1 = [cx + rad * Math.cos(a1), cy - rad * Math.sin(a1)];
      const sweep = a1 > a0 ? 0 : 1;
      return `<path class="${cls}" d="M${P2(...p0)} A${rad} ${rad} 0 0 ${sweep} ${P2(...p1)}" />`;
    };
    const Tlen = Math.abs(r.T) * sd, Tdir = r.T >= 0 ? 1 : -1;
    const svg = `
<svg class="fbd" viewBox="0 0 600 320" role="img" aria-label="Airplane on a flight path at ${st.th} degrees with lift, drag, thrust and weight">
  <defs>
    <marker id="eo-ink" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--ink-2)"/></marker>
    <marker id="eo-acc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--accent)"/></marker>
    <marker id="eo-avail" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--avail)"/></marker>
    <marker id="eo-ind" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--ind)"/></marker>
    <marker id="eo-par" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--par)"/></marker>
  </defs>
  <line class="ref" x1="40" y1="${cy}" x2="560" y2="${cy}"/>
  <text x="44" y="${cy - 6}">horizon</text>
  ${line(cx - 250 * u[0], cy - 250 * u[1], cx + 250 * u[0], cy + 250 * u[1], 'ref fp')}
  <text class="acc" x="${(cx + 215 * u[0] + 10 * nrm[0]).toFixed(1)}" y="${(cy + 215 * u[1] + 10 * nrm[1]).toFixed(1)}" text-anchor="middle">flight path</text>
  ${line(cx + 245 * u[0] - 46 * nrm[0], cy + 245 * u[1] - 46 * nrm[1], cx + 165 * u[0] - 46 * nrm[0], cy + 165 * u[1] - 46 * nrm[1], 'arr acc', 'eo-acc')}
  <text class="acc" x="${(cx + 205 * u[0] - 60 * nrm[0]).toFixed(1)}" y="${(cy + 205 * u[1] - 60 * nrm[1] + 4).toFixed(1)}" text-anchor="middle">V∞ (relative wind)</text>
  <g transform="translate(${cx} ${cy}) rotate(${ang.toFixed(2)})">
    <path class="foil" d="M-118 -4 C-90 -12 40 -14 92 -8 C110 -6 122 -2 124 2 C110 8 40 10 -90 6 Z"/>
    <path class="foil" d="M-30 -2 L18 -2 L10 4 L-34 4 Z" style="opacity:.75"/>
    <path class="foil" d="M-112 -4 L-128 -34 L-108 -34 L-94 -6 Z"/>
    <path class="foil" d="M-118 0 L-134 2 L-104 2 Z"/>
    <path d="M60 -11 C70 -20 88 -18 96 -9 Z" style="fill:var(--plane-glass)"/>
    <line class="ref" x1="-130" y1="0" x2="150" y2="0" style="stroke-dasharray:2 4"/>
  </g>
  <text x="${(cx + 150 * tl[0] - 18 * Math.sin(th + at)).toFixed(1)}" y="${(cy + 150 * tl[1] + 18 * Math.cos(th + at)).toFixed(1)}">thrust line</text>
  ${line(cx, cy, cx + nrm[0] * r.L * s, cy + nrm[1] * r.L * s, 'arr ind', 'eo-ind')}
  <text class="ind" x="${(cx + nrm[0] * r.L * s + 8).toFixed(1)}" y="${(cy + nrm[1] * r.L * s).toFixed(1)}">L = ${Math.round(r.L).toLocaleString()} lb</text>
  ${line(cx, cy, cx, cy + r.W * s, 'arr', 'eo-ink')}
  <text x="${cx + 8}" y="${(cy + r.W * s - 2).toFixed(1)}">W = ${r.W.toLocaleString()} lb</text>
  ${line(cx, cy, cx - u[0] * r.D * sd, cy - u[1] * r.D * sd, 'arr par', 'eo-par')}
  <text class="par" x="${(cx - 40).toFixed(1)}" y="${(cy + 34).toFixed(1)}" text-anchor="end">D = ${Math.round(r.D)} lb</text>
  ${Tlen > 2 ? line(cx, cy, cx + Tdir * tl[0] * Tlen, cy + Tdir * tl[1] * Tlen, 'arr avail', 'eo-avail') : ''}
  <text class="avail" x="${(cx + 40).toFixed(1)}" y="${(cy + 34).toFixed(1)}">T = ${Math.round(r.T)} lb</text>
  ${Math.abs(st.th) >= 1 ? arc(0, th, 70, 'thin') + `<text x="${(cx + 76 * Math.cos(th / 2)).toFixed(1)}" y="${(cy - 76 * Math.sin(th / 2) + 4).toFixed(1)}">θ</text>` : ''}
  ${st.at >= 1 ? arc(th, th + at, 104, 'thin') + `<text class="avail" x="${(cx + 110 * Math.cos(th + at / 2)).toFixed(1)}" y="${(cy - 110 * Math.sin(th + at / 2) + 4).toFixed(1)}">α_T</text>` : ''}
  <circle class="cgw" cx="${cx}" cy="${cy}" r="5"/>
  <text x="590" y="312" text-anchor="end">D and T drawn ×3</text>
</svg>`;
    box.innerHTML = svg;
    const c = (x) => Math.round(x).toLocaleString();
    readEl.innerHTML =
      `T cos α<sub>T</sub> − D − W sin θ = 0  →  <b>T = ${c(r.T)} lb</b> &nbsp;·&nbsp; L + T sin α<sub>T</sub> − W cos θ = 0  →  <b>L = ${c(r.L)} lb</b> &nbsp;·&nbsp; D = ${c(r.D)} lb<br>` +
      `W sin θ = ${c(r.W * Math.sin(st.th * ASL.DEG))} lb of the weight acts along the path. In SLUF at this speed: T = D = ${c(r.D0)} lb and L = W = ${c(r.W)} lb.`;
    let cls = 'stable', txt = 'SLUF: T = D, L = W';
    if (Math.abs(st.th) >= 0.25 || st.at >= 0.25) {
      if (r.T < 0) { cls = 'marginal'; txt = 'Descending faster than idle allows: gravity beats drag'; }
      else if (st.th >= 0.25) { cls = 'neutral'; txt = st.at >= 0.25 ? 'SUF climb, thrust angle not small' : 'SUF climb: T = D + W sin θ'; }
      else if (st.th <= -0.25) { cls = 'neutral'; txt = 'SUF descent: gravity helps thrust'; }
      else { cls = 'neutral'; txt = 'Level, but α_T ≠ 0: thrust helps lift'; }
    }
    pill.className = `pill ${cls}`; pill.textContent = txt;
  }
  upd();
})();
