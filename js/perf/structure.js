/* Structures: fuselage construction types, wing box cross-section with load cases, spanwise beam and load path. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;

  /* ================= fuselage construction ================= */
  (function () {
    const cv = document.getElementById('fu-canvas');
    if (!cv) return;
    const TYPES = [
      { id: 'truss', name: 'Truss', legend: [['--ink', 'longerons'], ['--shear', 'diagonal and vertical web members']],
        carries: 'Longerons and diagonal web members carry all the loads; there is no load-carrying skin (fabric or a light fairing gives the shape).',
        pro: 'Very strong and light; easy to build and repair', con: 'Diagonals fill the inside; not aerodynamic without a fairing', ex: 'Early aircraft, Piper Cub, many homebuilts (welded steel tube)' },
      { id: 'mono', name: 'Monocoque', legend: [['--accent', 'skin (carries everything)'], ['--tors', 'formers'], ['--metal', 'bulkhead']],
        carries: 'The skin carries essentially all the stresses; formers and bulkheads only hold the shape.',
        pro: 'Most internal space and a clean aerodynamic shape', con: 'The skin must be thick, so it is heavy; dents and cutouts weaken it badly', ex: 'Some early wooden racers, rocket and missile bodies' },
      { id: 'semi', name: 'Semi-monocoque', legend: [['--accent', 'skin (airloads, shear)'], ['--ind', 'stringers (bending)'], ['--ink', 'longerons (heavy bending members)'], ['--tors', 'frames / formers (shape, torsion)']],
        carries: 'Skin holds the airloads and shear; stringers (and sometimes longerons) take the bending; formers and frames keep the shape and take torsion, as the lecture notes put it.',
        pro: 'Light and roomy: each part does one job, so the skin can be thin', con: 'Many parts and fasteners; cutouts (doors, windows) need reinforcing', ex: 'Nearly every modern airplane, from a Cessna 172 to a 787' },
    ];
    const st = { t: TYPES[2] };
    const chipsEl = document.getElementById('fu-type');
    chipsEl.innerHTML = TYPES.map((t) => `<button type="button" class="chip" data-id="${t.id}" aria-pressed="${t === st.t}">${t.name}</button>`).join('');
    for (const b of chipsEl.querySelectorAll('.chip')) b.addEventListener('click', () => {
      st.t = TYPES.find((t) => t.id === b.dataset.id);
      for (const x of chipsEl.querySelectorAll('.chip')) x.setAttribute('aria-pressed', String(x === b));
      info(); vw.invalidate();
    });
    const legEl = document.getElementById('fu-legend'), infoEl = document.getElementById('fu-info');
    function info() {
      legEl.innerHTML = st.t.legend.map(([tok, n]) => `<span><i class="line" style="background:var(${tok})"></i><span class="t">${n}</span></span>`).join('');
      infoEl.innerHTML = `<dt>Who carries what</dt><dd>${st.t.carries}</dd><dt>Advantage</dt><dd>${st.t.pro}</dd><dt>Drawback</dt><dd>${st.t.con}</dd><dt>Examples</dt><dd>${st.t.ex}</dd>`;
    }
    const vw = ASL.view(cv, (ctx, w, h) => {
      const x0 = w * 0.1, x1 = w * 0.9, cy = h * 0.52, ry = h * 0.34, rx = w * 0.055;
      const pt = (x, phi) => [x + rx * Math.sin(phi), cy - ry * Math.cos(phi)];
      const near = (phi) => Math.sin(phi) >= -0.05;
      const ellipse = (x, tok, lw, alpha = 1) => {
        ctx.lineWidth = lw;
        ctx.strokeStyle = ASL.rgba(tok, alpha * 0.35); ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, Math.PI / 2, 1.5 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = ASL.rgba(tok, alpha); ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      };
      const longi = (phi, tok, lw) => {
        const [a1, b1] = pt(x0, phi), [a2, b2] = pt(x1, phi);
        ctx.strokeStyle = ASL.rgba(tok, near(phi) ? 1 : 0.3); ctx.lineWidth = lw; ctx.setLineDash(near(phi) ? [] : [3, 3]);
        ctx.beginPath(); ctx.moveTo(a1, b1); ctx.lineTo(a2, b2); ctx.stroke(); ctx.setLineDash([]);
      };
      const skin = (alpha) => {
        ctx.fillStyle = ASL.rgba('--accent', alpha);
        ctx.beginPath(); ctx.moveTo(x0, cy - ry); ctx.lineTo(x1, cy - ry); ctx.ellipse(x1, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x0, cy + ry); ctx.ellipse(x0, cy, rx, ry, 0, Math.PI / 2, 1.5 * Math.PI, true); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ASL.rgba('--accent', 0.8); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x0, cy - ry); ctx.lineTo(x1, cy - ry); ctx.moveTo(x0, cy + ry); ctx.lineTo(x1, cy + ry); ctx.stroke();
      };
      const id = st.t.id;
      if (id === 'truss') {
        const corners = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
        const n = 7, xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
        for (const phi of corners) longi(phi, '--ink', 3);
        ctx.lineWidth = 1.6;
        xs.forEach((x, i) => {
          const q = corners.map((phi) => pt(x, phi));
          ctx.strokeStyle = ASL.tok('--shear');
          ctx.beginPath(); ctx.moveTo(...q[0]); ctx.lineTo(...q[1]); ctx.stroke(); // near vertical
          ctx.strokeStyle = ASL.rgba('--shear', 0.3); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(...q[2]); ctx.lineTo(...q[3]); ctx.moveTo(...q[1]); ctx.lineTo(...q[2]); ctx.moveTo(...q[3]); ctx.lineTo(...q[0]); ctx.stroke(); ctx.setLineDash([]);
          if (i < n) {
            const qn = corners.map((phi) => pt(xs[i + 1], phi));
            ctx.strokeStyle = ASL.tok('--shear');
            ctx.beginPath(); if (i % 2) { ctx.moveTo(...q[0]); ctx.lineTo(...qn[1]); } else { ctx.moveTo(...q[1]); ctx.lineTo(...qn[0]); } ctx.stroke();
          }
        });
      } else if (id === 'mono') {
        skin(0.22);
        for (const x of [x0 + (x1 - x0) * 0.33, x0 + (x1 - x0) * 0.66]) ellipse(x, '--tors', 3);
        ctx.fillStyle = ASL.rgba('--metal', 0.35); ctx.beginPath(); ctx.ellipse(x1, cy, rx, ry, 0, 0, 2 * Math.PI); ctx.fill();
        ellipse(x1, '--metal', 3); ellipse(x0, '--accent', 1.5, 0.8);
      } else {
        skin(0.1);
        for (let i = 0; i < 12; i++) { const phi = (i / 12) * 2 * Math.PI + Math.PI / 12; if (i % 3 !== 1) longi(phi, '--ind', 1.2); }
        for (const phi of [Math.PI / 3, (2 * Math.PI) / 3, (4 * Math.PI) / 3, (5 * Math.PI) / 3]) longi(phi, '--ink', 3);
        for (let i = 0; i <= 8; i++) ellipse(x0 + ((x1 - x0) * i) / 8, '--tors', i === 0 || i === 8 ? 1.5 : 2.2);
      }
      ctx.font = ASL.font(10, 'mono'); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'right';
      ctx.fillText('dashed: far side', w - 8, h - 8);
    });
    info();
  })();

  /* ================= wing box ================= */
  const sec = document.getElementById('wb-section');
  if (!sec) return;
  const PARTS = [
    { id: 'caps', name: 'Spar caps', what: 'The flanges at the top and bottom of each spar.', carries: 'Spanwise bending, as tension and compression. Under positive lift the upper cap is squeezed and the lower cap is stretched.', fails: 'The compression cap can buckle (crippling); the tension cap collects fatigue cracks from repeated loads.' },
    { id: 'webs', name: 'Shear webs', what: 'The vertical plate joining the two caps of a spar.', carries: 'Vertical shear force. With the skins they close the torsion box.', fails: 'Shear buckling of the thin web, seen as diagonal wrinkles.' },
    { id: 'stiff', name: 'Web stiffeners', what: 'Vertical angles riveted to the web.', carries: 'They keep the thin web from buckling, and the ribs attach to them.', fails: 'If too slender, the stiffener itself buckles and the web goes with it.' },
    { id: 'ribs', name: 'Ribs', what: 'Airfoil-shaped plates (with lightening holes) or trusses, spaced along the span. The section you see is a rib.', carries: 'Keep the airfoil shape, take chordwise bending and shear, collect the air loads from skin and stringers and hand them to the spars, and break the skin into short panels.', fails: 'Crushing from the box squeezing together under bending.' },
    { id: 'skin', name: 'Skin', what: 'The outer surface. Between the spars it is the top and bottom of the box.', carries: 'Air pressure loads, passed on to stringers and ribs. Torsion, as shear flow around the closed box. Part of the bending.', fails: 'Panel buckling under compression or shear.' },
    { id: 'str', name: 'Stringers', what: 'Spanwise stiffeners riveted to the skin, or machined into it (integrally stiffened skin).', carries: 'Stiffen the skin against buckling and carry part of the bending load.', fails: 'Column buckling between two ribs.' },
  ];
  const st = { part: 'caps', load: 'none', n: 2.5, step: -1 };
  const partEl = document.getElementById('wb-part');
  partEl.innerHTML = PARTS.map((p) => `<button type="button" class="chip" data-id="${p.id}" aria-pressed="${p.id === st.part}">${p.name}</button>`).join('');
  const setPart = (id) => { st.part = id; for (const b of partEl.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.id === id)); info(); inv(); };
  for (const b of partEl.querySelectorAll('.chip')) b.addEventListener('click', () => { stopPath(); setPart(b.dataset.id); });
  const loadSeg = ASL.seg(document.getElementById('wb-load'), (v) => { stopPath(); st.load = v; inv(); });
  ASL.range('wb-n', (x) => `${ASL.fmt(x, 1, true)}g`, (x) => { st.n = x; inv(); });
  const infoEl = document.getElementById('wb-info'), stepsEl = document.getElementById('wb-steps');
  const vs = ASL.view(sec, drawSection), vb = ASL.view(document.getElementById('wb-beam'), drawBeam);
  const inv = () => { vs.invalidate(); vb.invalidate(); };
  function info() {
    const p = PARTS.find((x) => x.id === st.part);
    infoEl.innerHTML = `<dt>${p.name}</dt><dd>${p.what}</dd><dt>Carries</dt><dd>${p.carries}</dd><dt>Watch for</dt><dd>${p.fails}</dd>`;
  }

  /* load path stepper */
  const STEPS = [
    ['skin', 'Air pressure acts on the skin'],
    ['str', 'Skin panels push on the stringers'],
    ['ribs', 'Skin and stringers load the ribs'],
    ['webcaps', 'Ribs hand the load to the spars: webs take shear, caps take bending'],
    ['root', 'Spars carry it in to the carry-through and the fuselage'],
  ];
  let timer = null;
  function renderSteps() {
    stepsEl.innerHTML = STEPS.map(([, t], i) => `<span class="step${i === st.step ? ' on' : ''}">${i + 1}. ${t}</span>`).join('');
  }
  function stopPath() { if (timer) clearInterval(timer); timer = null; if (st.step >= 0) { st.step = -1; renderSteps(); } }
  document.getElementById('wb-path').addEventListener('click', () => {
    stopPath(); st.load = 'pressure'; loadSeg.set('pressure', false); st.step = 0; renderSteps(); inv();
    timer = setInterval(() => {
      st.step++;
      if (st.step >= STEPS.length) { clearInterval(timer); timer = null; st.step = STEPS.length - 1; }
      renderSteps(); inv();
    }, ASL.reducedMotion ? 2200 : 1500);
  });
  const lit = (id) => {
    if (st.step >= 0) { const s = STEPS[st.step][0]; return s === id || (s === 'webcaps' && (id === 'webs' || id === 'caps')); }
    return st.part === id;
  };

  const shape = A.nacaShape(0.02, 0.4, 0.12, 80);
  const yAt = (arr, x) => {
    for (let i = 1; i < arr.length; i++) if (arr[i][0] >= x) { const a = arr[i - 1], b = arr[i], t = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * t; }
    return arr[arr.length - 1][1];
  };
  const FS = 0.25, RS = 0.65, STR = [0.31, 0.37, 0.43, 0.49, 0.55, 0.6];

  function drawSection(ctx, w, h) {
    const c = w * 0.86, x0 = w * 0.07, yc = h * 0.6, TK = 2.4; // thickness drawn ×2.4
    const X = (x) => x0 + x * c, Y = (y) => yc - y * c * TK;
    const up = (x) => Y(yAt(shape.up, x)), lo = (x) => Y(yAt(shape.lo, x));
    const acc = ASL.tok('--accent'), edge = ASL.tok('--plane-edge');
    const L = st.load, sgn = st.n >= 0 ? 1 : -1;
    // rib plate
    ctx.beginPath(); shape.outline.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.closePath();
    ctx.fillStyle = lit('ribs') ? ASL.rgba('--accent', 0.25) : ASL.rgba('--plane-wing', 0.55); ctx.fill();
    // lightening holes
    ctx.fillStyle = ASL.tok('--surface-2');
    for (const [hx, r] of [[0.12, 0.4], [0.38, 0.55], [0.52, 0.55], [0.76, 0.35]]) {
      const mid = (up(hx) + lo(hx)) / 2, rr = ((lo(hx) - up(hx)) / 2) * r;
      ctx.beginPath(); ctx.ellipse(X(hx), mid, rr * 1.5, rr, 0, 0, 2 * Math.PI); ctx.fill();
      ctx.strokeStyle = ASL.rgba('--ink-3', 0.5); ctx.lineWidth = 1; ctx.stroke();
    }
    // LE / TE separation lines (high-lift devices)
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.7); ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
    for (const xs of [0.1, 0.74]) { ctx.beginPath(); ctx.moveTo(X(xs), up(xs)); ctx.lineTo(X(xs), lo(xs)); ctx.stroke(); }
    ctx.setLineDash([]);
    // skin
    const skinCol = (upper, inBox) => {
      if (L === 'bend' && inBox) return (upper ? sgn > 0 : sgn < 0) ? ASL.tok('--comp') : ASL.tok('--tens');
      if (L === 'torsion' && inBox) return ASL.tok('--tors');
      return lit('skin') ? acc : edge;
    };
    const skinPath = (arr, a, b) => { ctx.beginPath(); let first = true; for (const [x, y] of arr) { if (x < a || x > b) continue; first ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y)); first = false; } ctx.stroke(); };
    for (const [arr, upper] of [[shape.up, true], [shape.lo, false]]) {
      ctx.lineWidth = lit('skin') ? 3.4 : 2.2;
      ctx.strokeStyle = skinCol(upper, false); skinPath(arr, -1, FS); skinPath(arr, RS, 2);
      ctx.lineWidth = lit('skin') || L === 'bend' || L === 'torsion' ? 3.4 : 2.2;
      ctx.strokeStyle = skinCol(upper, true); skinPath(arr, FS, RS);
    }
    // stringers (small T's pointing into the box)
    for (const x of STR) for (const upper of [true, false]) {
      const ys = upper ? up(x) : lo(x), d = upper ? 1 : -1;
      ctx.strokeStyle = L === 'bend' ? ((upper ? sgn > 0 : sgn < 0) ? ASL.tok('--comp') : ASL.tok('--tens')) : lit('str') ? acc : ASL.tok('--ink-2');
      ctx.lineWidth = lit('str') ? 3 : 2;
      ctx.beginPath(); ctx.moveTo(X(x), ys + d * 2); ctx.lineTo(X(x), ys + d * 9); ctx.moveTo(X(x) - 4, ys + d * 9); ctx.lineTo(X(x) + 4, ys + d * 9); ctx.stroke();
    }
    // spars: web, stiffener, caps
    for (const xs of [FS, RS]) {
      const yt = up(xs) + 3, yb = lo(xs) - 3;
      ctx.lineWidth = lit('webs') ? 4 : 3;
      ctx.strokeStyle = L === 'shear' ? ASL.tok('--shear') : L === 'torsion' ? ASL.tok('--tors') : lit('webs') ? acc : edge;
      ctx.beginPath(); ctx.moveTo(X(xs), yt); ctx.lineTo(X(xs), yb); ctx.stroke();
      ctx.strokeStyle = lit('stiff') ? acc : ASL.rgba('--ink-2', 0.7); ctx.lineWidth = lit('stiff') ? 3 : 1.5;
      const dx = xs === FS ? 5 : -5;
      ctx.beginPath(); ctx.moveTo(X(xs) + dx, yt + 6); ctx.lineTo(X(xs) + dx, yb - 6); ctx.stroke();
      const capW = c * 0.045;
      for (const [y, upper] of [[yt, true], [yb, false]]) {
        ctx.fillStyle = L === 'bend' ? ((upper ? sgn > 0 : sgn < 0) ? ASL.tok('--comp') : ASL.tok('--tens')) : lit('caps') ? acc : edge;
        ctx.fillRect(X(xs) - capW / 2, upper ? y : y - 5, capW, 5);
      }
    }
    ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'center';
    // load overlays
    if (L === 'bend') {
      ctx.fillStyle = ASL.tok(sgn > 0 ? '--comp' : '--tens'); ctx.fillText(sgn > 0 ? 'compression (C)' : 'tension (T)', X(0.45), up(0.45) - 10);
      ctx.fillStyle = ASL.tok(sgn > 0 ? '--tens' : '--comp'); ctx.fillText(sgn > 0 ? 'tension (T)' : 'compression (C)', X(0.45), lo(0.45) + 18);
    } else if (L === 'shear') {
      for (const xs of [FS, RS]) {
        const ym = (up(xs) + lo(xs)) / 2;
        ASL.arrow(ctx, X(xs) + 12, ym + 12 * sgn, X(xs) + 12, ym - 12 * sgn, ASL.tok('--shear'), 2, 7);
      }
      ctx.fillStyle = ASL.tok('--shear'); ctx.fillText('webs carry the vertical shear V', X(0.45), lo(0.45) + 18);
    } else if (L === 'torsion') {
      // circulating shear flow around the closed box
      const pts = [[FS + 0.08, up(FS + 0.08) + 8, 1, 0], [RS - 0.08, lo(RS - 0.08) - 8, -1, 0]];
      for (const [x, y, d] of pts) ASL.arrow(ctx, X(x) - d * 14, y, X(x) + d * 14, y, ASL.tok('--tors'), 2, 7);
      ASL.arrow(ctx, X(RS) - 10, up(RS) + 14, X(RS) - 10, lo(RS) - 14, ASL.tok('--tors'), 2, 7);
      ASL.arrow(ctx, X(FS) + 14, lo(FS) - 14, X(FS) + 14, up(FS) + 14, ASL.tok('--tors'), 2, 7);
      ctx.fillStyle = ASL.tok('--tors'); ctx.fillText('torque T = 2Aq: shear flow q around the closed box', X(0.45), lo(0.45) + 18);
    } else if (L === 'pressure') {
      ctx.lineWidth = 1.5;
      for (let x = 0.04; x < 0.96; x += 0.06) {
        const s = Math.max(0.25, 1.15 - x) * sgn; // more suction near the leading edge
        ASL.arrow(ctx, X(x), up(x) - 2, X(x), up(x) - 2 - 16 * s, ASL.rgba('--ind', 0.9), 1.4, 5);
        if (x > 0.08) { // pressure pushes up on the lower skin (down when the net load is negative)
          const far = lo(x) + 14, near = lo(x) + 2;
          if (sgn > 0) ASL.arrow(ctx, X(x), far, X(x), near, ASL.rgba('--par', 0.9), 1.4, 5);
          else ASL.arrow(ctx, X(x), near, X(x), far, ASL.rgba('--par', 0.9), 1.4, 5);
        }
      }
      ctx.fillStyle = ASL.tok('--ind'); ctx.fillText(sgn > 0 ? 'suction pulls the upper skin up' : 'net load pushes down', X(0.45), Y(0.16));
    }
    // labels
    ctx.font = ASL.font(10, 'mono'); ctx.fillStyle = ASL.tok('--ink-3');
    ctx.fillText('front spar 20–30% c', X(FS), lo(FS) + (L === 'none' ? 18 : 32));
    ctx.fillText('rear spar 60–70% c', X(RS), lo(RS) + (L === 'none' ? 18 : 32));
    if (L === 'none') ctx.fillText('fuel inside the box', X(0.45), (up(0.45) + lo(0.45)) / 2 + 4);
    ctx.textAlign = 'left'; ctx.fillText('slat / LE devices', X(0), Y(0.12) - 14);
    ctx.textAlign = 'right'; ctx.fillText('flap / aileron', X(1), Y(0.07) - 14);
    ctx.fillText('thickness ×2.4', w - 6, h - 6);
  }

  function drawBeam(ctx, w, h) {
    const x0 = w * 0.1, x1 = w * 0.96, yc = h * 0.55, d0 = h * 0.22, d1 = h * 0.08;
    const Lp = x1 - x0, wt = ASL.clamp(st.n, -1.5, 3.8) * h * 0.075;
    const defl = (f) => -wt * (f * f * (6 - 4 * f + f * f)) / 3; // uniform-load cantilever shape, f = x/L
    const depth = (f) => d0 + (d1 - d0) * f;
    const sgn = st.n >= 0 ? 1 : -1, L = st.load;
    // fuselage stub
    const rootLit = st.step === 4;
    ctx.fillStyle = rootLit ? ASL.rgba('--accent', 0.3) : ASL.rgba('--plane-body', 0.9); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(x0 - w * 0.02, yc, w * 0.07, h * 0.3, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    // web fill
    const N = 80;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) { const f = i / N; ctx.lineTo(x0 + f * Lp, yc + defl(f) - depth(f) / 2); }
    for (let i = N; i >= 0; i--) { const f = i / N; ctx.lineTo(x0 + f * Lp, yc + defl(f) + depth(f) / 2); }
    ctx.closePath();
    ctx.fillStyle = L === 'shear' ? ASL.rgba('--shear', 0.18) : L === 'torsion' ? ASL.rgba('--tors', 0.15) : lit('webs') || st.step === 3 ? ASL.rgba('--accent', 0.18) : ASL.rgba('--plane-wing', 0.45);
    ctx.fill();
    if (L === 'shear') { // shear grows toward the root
      for (let i = 0; i < N; i++) { const f = i / N; ctx.fillStyle = ASL.rgba('--shear', 0.5 * (1 - f)); ctx.fillRect(x0 + f * Lp, yc + defl(f) - depth(f) / 2, Lp / N + 1, depth(f)); }
    }
    // ribs
    for (let i = 1; i < 10; i++) {
      const f = i / 10, x = x0 + f * Lp;
      ctx.strokeStyle = lit('ribs') ? ASL.tok('--accent') : ASL.rgba('--ink-3', 0.7); ctx.lineWidth = lit('ribs') ? 2.2 : 1;
      ctx.beginPath(); ctx.moveTo(x, yc + defl(f) - depth(f) / 2); ctx.lineTo(x, yc + defl(f) + depth(f) / 2); ctx.stroke();
    }
    // caps, colored by bending stress (largest at the root)
    for (const upper of [true, false]) {
      for (let i = 0; i < N; i++) {
        const f = i / N, f2 = (i + 1) / N, m = (1 - f) ** 2;
        let col;
        if (L === 'bend') col = ASL.rgba((upper ? sgn > 0 : sgn < 0) ? '--comp' : '--tens', 0.25 + 0.75 * m);
        else col = lit('caps') || st.step === 3 ? ASL.tok('--accent') : ASL.tok('--plane-edge');
        ctx.strokeStyle = col; ctx.lineWidth = L === 'bend' ? 2 + 4 * m : lit('caps') ? 3.5 : 2.4;
        const s = upper ? -1 : 1;
        ctx.beginPath(); ctx.moveTo(x0 + f * Lp, yc + defl(f) + (s * depth(f)) / 2); ctx.lineTo(x0 + f2 * Lp, yc + defl(f2) + (s * depth(f2)) / 2); ctx.stroke();
      }
    }
    ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'left';
    if (L === 'pressure' || st.step >= 0) {
      for (let i = 1; i < 12; i++) {
        const f = i / 12, l = Math.sqrt(1 - f * f) * 22 * sgn, x = x0 + f * Lp, y = yc + defl(f) - depth(f) / 2 - 3;
        ASL.arrow(ctx, x, y, x, y - l, ASL.rgba('--ind', 0.85), 1.4, 5);
      }
    }
    if (L === 'torsion') {
      for (const f of [0.3, 0.6, 0.85]) { const x = x0 + f * Lp, y = yc + defl(f); ASL.arcArrow(ctx, x, y, depth(f) * 0.42 + 6 * (1 - f), -2.2, 4.4, 1, ASL.tok('--tors'), 1.6); }
      ctx.fillStyle = ASL.tok('--tors'); ctx.fillText('torque builds up toward the root', x0 + 8, yc + defl(0) + d0 / 2 + 18);
    } else if (L === 'bend') {
      ctx.fillStyle = ASL.tok(sgn > 0 ? '--comp' : '--tens'); ctx.fillText(sgn > 0 ? 'upper cap: compression' : 'upper cap: tension', x0 + 8, yc + defl(0.05) - d0 / 2 - 8);
      ctx.fillStyle = ASL.tok(sgn > 0 ? '--tens' : '--comp'); ctx.fillText(sgn > 0 ? 'lower cap: tension' : 'lower cap: compression', x0 + 8, yc + defl(0.05) + d0 / 2 + 16);
    } else if (L === 'shear') {
      ctx.fillStyle = ASL.tok('--shear'); ctx.fillText('shear force grows toward the root', x0 + 8, yc + d0 / 2 + 18);
    }
    ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(10, 'mono'); ctx.textAlign = 'right';
    ctx.fillText(`front view, half span · ${ASL.fmt(st.n, 1, true)}g · deflection exaggerated`, w - 8, h - 8);
    ctx.textAlign = 'left'; ctx.fillText('fuselage', 6, 14);
  }

  renderSteps(); info();
})();
