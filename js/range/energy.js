/* Energy explorer: a redrawn F-16C specific-excess-power chart (Practice Set 2, problem 9).
   The P_s contours, the maximum-lift line, the 800 KCAS placard and points A–J were traced from the
   practice-set figure (courtesy Dr. Steve Brandt, USAF Academy), so values read here are estimates,
   the same way they are when you read the printed chart. Energy-height lines are computed:
   He = h + V²/(2g) with V = M·a(h) from the data package atmosphere. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, R = ASL.range;
  const cvs = document.getElementById('en-canvas');
  if (!cvs) return;
  const $ = (id) => document.getElementById(id);
  const G = 32.2, MMAX = 2.4, HMAX = 80000;

  const C = {
    0: [[0.18, 0], [0.209, 7550], [0.224, 13250], [0.256, 19400], [0.307, 25650], [0.351, 30750], [0.392, 34950], [0.451, 39350], [0.509, 42800], [0.585, 46550], [0.661, 49900], [0.737, 52850], [0.789, 54850], [0.869, 57200], [0.957, 59550], [1.058, 55550], [1.16, 56750], [1.258, 57500], [1.355, 57450], [1.417, 57150], [1.469, 55900], [1.545, 54050], [1.641, 52500], [1.719, 50800], [1.797, 48500], [1.862, 45350], [1.905, 41950], [1.922, 39750], [1.926, 37350]],
    200: [[0.226, 0], [0.265, 5900], [0.311, 11350], [0.369, 15750], [0.422, 20700], [0.492, 25150], [0.587, 30150], [0.686, 34500], [0.798, 38600], [0.872, 41100], [0.95, 43000], [1.002, 41200], [1.055, 40500], [1.123, 41900], [1.201, 43550], [1.279, 44150], [1.357, 44400], [1.415, 44350], [1.456, 44000], [1.547, 42300], [1.643, 40100], [1.696, 38600], [1.712, 37200], [1.705, 35100], [1.67, 31850], [1.601, 26400], [1.529, 20450], [1.467, 15600], [1.414, 11250]],
    400: [[0.387, 0], [0.437, 5150], [0.51, 10750], [0.584, 15350], [0.678, 20450], [0.773, 25050], [0.855, 28450], [0.921, 30250], [0.943, 30150], [0.965, 29150], [0.995, 26250], [1.048, 23400], [1.106, 25850], [1.18, 28650], [1.232, 30050], [1.301, 30350], [1.348, 29900], [1.386, 28400], [1.396, 25700], [1.386, 23100], [1.357, 19750], [1.31, 15950], [1.225, 11650], [1.124, 6200], [1.033, 0]],
    600: [[0.553, 0], [0.613, 5050], [0.688, 9800], [0.784, 14400], [0.858, 17650], [0.917, 19200], [0.942, 18800], [0.956, 16800], [0.964, 11200], [0.977, 4700], [0.978, 0]],
    800: [[0.752, 0], [0.797, 3250], [0.842, 5950], [0.886, 7550], [0.909, 7000], [0.926, 5300], [0.945, 0]],
  };
  const PLACARD = [[1.926, 37350], [1.894, 35200], [1.803, 30350], [1.757, 27450], [1.657, 22300], [1.553, 16850], [1.414, 11250], [1.326, 7450], [1.248, 3500], [1.203, 0]];
  const LEVELS = [0, 200, 400, 600, 800];
  const PTS = { A: [0.963, 11100], B: [0.393, 34850], C: [1.18, 28600], D: [0.368, 15700], E: [0.791, 54800], F: [1.08, 63550], G: [2.106, 45250], H: [1.756, 27550], I: [1.862, 45350], J: [1.455, 43950] };
  // closed regions: each contour, closed along the placard and/or the M axis
  const POLY = { 0: C[0].concat(PLACARD.slice(1)), 200: C[200].concat(PLACARD.slice(7)), 400: C[400], 600: C[600], 800: C[800] };

  /* ---------- geometry in a normalized, roughly square-pixel space ---------- */
  const nx = (M) => (M / MMAX) * 1.6, ny = (h) => h / HMAX;
  function inPoly(poly, M, h) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > h) !== (yj > h) && M < ((xj - xi) * (h - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function distTo(line, M, h) {
    const px = nx(M), py = ny(h);
    let best = Infinity;
    for (let i = 1; i < line.length; i++) {
      const ax = nx(line[i - 1][0]), ay = ny(line[i - 1][1]), bx = nx(line[i][0]), by = ny(line[i][1]);
      const dx = bx - ax, dy = by - ay, t = ASL.clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1e-12), 0, 1);
      best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
    }
    return best;
  }
  const speed = (M, h) => M * A.atmEng(h).a;
  const He = (M, h) => h + speed(M, h) ** 2 / (2 * G);
  // altitude on a constant-He line at Mach M (NaN if the line is below the ground there)
  function hOnHe(E, M) {
    if (He(M, 0) > E) return NaN;
    let lo = 0, hi = E;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; He(M, mid) > E ? (hi = mid) : (lo = mid); }
    return (lo + hi) / 2;
  }
  // largest energy height anywhere on the envelope
  const HEMAX = (() => {
    let best = { He: 0 };
    const edge = C[0].concat(PLACARD.slice(1));
    for (let i = 1; i < edge.length; i++) for (let t = 0; t <= 1; t += 0.05) {
      const M = ASL.lerp(edge[i - 1][0], edge[i][0], t), h = ASL.lerp(edge[i - 1][1], edge[i][1], t), e = He(M, h);
      if (e > best.He) best = { He: e, M, h };
    }
    return best;
  })();

  /* Read the chart at (M, h): which band, an interpolated P_s, and which side of the envelope. */
  function read(M, h) {
    const o = { M, h, a: A.atmEng(h).a, V: speed(M, h), He: He(M, h) };
    o.KE = o.V * o.V / (2 * G);
    o.inside = inPoly(POLY[0], M, h);
    const TOL = 0.006;
    if (o.inside) {
      let lvl = 0;
      for (const L of LEVELS) if (inPoly(POLY[L], M, h)) lvl = L;
      const dOut = distTo(C[lvl], M, h);
      if (lvl === 800) { o.ps = 800; o.psTxt = dOut < TOL ? '≈ 800 ft/s (on the contour)' : 'above 800 ft/s'; o.band = [800, null]; }
      else {
        const dIn = distTo(C[lvl + 200], M, h);
        o.ps = lvl + (200 * dOut) / (dOut + dIn);
        o.band = [lvl, lvl + 200];
        o.psTxt = dOut < TOL ? `≈ ${lvl} ft/s (on the contour)` : dIn < TOL ? `≈ ${lvl + 200} ft/s (on the contour)` : `≈ ${Math.round(o.ps / 10) * 10} ft/s (between ${lvl} and ${lvl + 200})`;
        if (dOut < TOL) o.ps = lvl; else if (dIn < TOL) o.ps = lvl + 200;
      }
      o.region = 'in';
    } else {
      const dEdge = distTo(C[0], M, h), dPl = distTo(PLACARD, M, h);
      if (Math.min(dEdge, dPl) < TOL) { // treat points on the drawn boundary as on it
        o.inside = true; o.region = 'in';
        if (dEdge <= dPl) { o.ps = 0; o.psTxt = '≈ 0 ft/s (on the contour)'; o.band = [0, 200]; }
        else { const d2 = distTo(C[200], M, h), d0 = distTo(C[0], M, h); o.ps = (200 * d0) / (d0 + d2); o.psTxt = `≈ ${Math.round(o.ps / 10) * 10} ft/s (on the placard, between 0 and 200)`; o.band = [0, 200]; o.onPlacard = true; }
      } else {
        o.ps = NaN; o.psTxt = 'negative (outside the P_s = 0 line)';
        // which side? left of the low-speed branch, beyond the placard, or above the top
        let mLeft = NaN, mPl = NaN;
        for (let i = 1; i <= 14; i++) if ((C[0][i - 1][1] <= h) !== (C[0][i][1] <= h)) mLeft = ASL.lerp(C[0][i - 1][0], C[0][i][0], (h - C[0][i - 1][1]) / (C[0][i][1] - C[0][i - 1][1]));
        for (let i = 1; i < PLACARD.length; i++) if ((PLACARD[i - 1][1] >= h) !== (PLACARD[i][1] >= h)) mPl = ASL.lerp(PLACARD[i - 1][0], PLACARD[i][0], (PLACARD[i - 1][1] - h) / (PLACARD[i - 1][1] - PLACARD[i][1]));
        o.region = isFinite(mLeft) && M < mLeft ? 'left' : isFinite(mPl) && M > mPl ? 'placard' : 'top';
        if (o.region === 'placard') o.psTxt = 'not charted (beyond the placard)';
      }
    }
    o.sustain = o.inside;
    o.reach = o.He <= HEMAX.He * 1.004 && o.region !== 'placard';
    return o;
  }
  R.f16 = { read, HEMAX, PTS, He };

  /* ---------- state + controls ---------- */
  const st = { M: PTS.C[0], h: PTS.C[1], he: true, ans: false, pick: 'C' };
  const sl = {
    M: ASL.range('en-m', (x) => `M ${x.toFixed(2)}`, (x) => { st.M = x; st.pick = null; upd(); }),
    h: ASL.range('en-alt', (x) => `${x.toLocaleString()} ft`, (x) => { st.h = x; st.pick = null; upd(); }),
  };
  $('en-he').addEventListener('change', (e) => { st.he = e.target.checked; vw.invalidate(); });
  $('en-ans').addEventListener('change', (e) => { st.ans = e.target.checked; vw.invalidate(); });
  const ptsEl = $('en-pts');
  ptsEl.innerHTML = Object.keys(PTS).map((k) => `<button type="button" class="chip letter" data-k="${k}" aria-pressed="${k === st.pick}">${k}</button>`).join('');
  const go = (k) => { st.M = PTS[k][0]; st.h = PTS[k][1]; st.pick = k; upd(); };
  for (const b of ptsEl.querySelectorAll('.chip')) b.addEventListener('click', () => go(b.dataset.k));
  const vw = ASL.view(cvs, draw);
  let box = null; // plot rectangle from the last draw, for pointer mapping
  let dragging = false;
  const fromPointer = (e) => {
    if (!box) return;
    const r = cvs.getBoundingClientRect();
    st.M = ASL.clamp(((e.clientX - r.left - box.x) / box.w) * MMAX, 0.05, MMAX);
    st.h = ASL.clamp((1 - (e.clientY - r.top - box.y) / box.h) * HMAX, 0, HMAX);
    st.M = Math.round(st.M * 200) / 200; st.h = Math.round(st.h / 250) * 250;
    st.pick = null; upd();
  };
  cvs.addEventListener('pointerdown', (e) => { dragging = true; cvs.setPointerCapture(e.pointerId); fromPointer(e); });
  cvs.addEventListener('pointermove', (e) => { if (dragging) fromPointer(e); });
  const end = () => { dragging = false; };
  cvs.addEventListener('pointerup', end); cvs.addEventListener('pointercancel', end);

  function upd() {
    sl.M.set(st.M); sl.h.set(st.h);
    for (const b of ptsEl.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.k === st.pick));
    const o = read(st.M, st.h), n = (x) => Math.round(x).toLocaleString();
    R.readouts($('en-read'), [
      ['Point', `${st.pick ? st.pick + ': ' : ''}M ${o.M.toFixed(2)}, ${n(o.h)} ft`],
      ['V = M·a', `${n(o.V)} ft/s (a = ${o.a.toFixed(0)} ft/s)`],
      ['Kinetic part V²/2g', `${n(o.KE)} ft`],
      ['Energy height He = h + V²/2g', `${n(Math.round(o.He / 100) * 100)} ft`],
      ['P<sub>s</sub> read from the contours', R.html(o.psTxt), o.inside ? '' : 'bad'],
      o.inside && o.ps > 0
        ? ['If speed is held: climb rate = P<sub>s</sub>', `${n(Math.round(o.ps / 10) * 10)} ft/s (${n(Math.round(o.ps / 10) * 600)} ft/min)`]
        : ['Steady climb rate', o.inside ? '0: level flight only' : 'none: it is losing energy'],
      o.inside && o.ps > 0
        ? ['If altitude is held: dV/dt = P<sub>s</sub>g/V', `${((o.ps * G) / o.V).toFixed(1)} ft/s² (${((o.ps / o.V)).toFixed(2)} g)`]
        : ['Level acceleration', o.inside ? '0' : 'slowing down'],
    ]);
    const pill = (ok, yes, no) => `<span class="pill ${ok ? 'stable' : 'unstable'}">${ok ? yes : no}</span>`;
    let why;
    if (o.region === 'in' && o.ps === 0 && !o.onPlacard) why = 'It sits on the P<sub>s</sub> = 0 line: thrust exactly equals drag at full power. The airplane can hold this speed and altitude in 1-g flight, with nothing left over to climb or accelerate. Any point on this line is a sustained (absolute) ceiling for its Mach number.';
    else if (o.region === 'in') why = `P<sub>s</sub> is positive, so at full power the airplane has energy to spare here: it can hold this point (by throttling back until T = D), climb, or accelerate. ${o.onPlacard ? 'It is on the 800 KCAS placard, the fastest the structure is cleared for at this altitude.' : ''}`;
    else if (o.region === 'placard') why = 'This is to the right of the 800 KCAS placard, a structural (dynamic pressure) limit. Thrust still exceeds drag along the lower part of the placard, so the engine could push the airplane here, but it is not allowed to go. The chart does not plot P<sub>s</sub> out here.';
    else if (o.reach) why = `P<sub>s</sub> is negative here${o.region === 'left' ? ' (too slow: the wing would need more than its maximum lift, or more thrust than the engine has, to hold 1 g)' : ' (drag exceeds thrust even at full power)'}, so the airplane cannot stay. But its energy height, ${n(Math.round(o.He / 100) * 100)} ft, is below the largest energy height on the envelope (about ${n(Math.round(HEMAX.He / 1000) * 1000)} ft). It can build that much energy inside the envelope and then <b>zoom</b> along a constant-He line to pass through this point, losing energy while it is there.`;
    else why = `P<sub>s</sub> is negative here and the energy height, ${n(Math.round(o.He / 100) * 100)} ft, is more than the airplane can ever have (about ${n(Math.round(HEMAX.He / 1000) * 1000)} ft, where the highest He line touches the envelope near point I). No zoom gets it here.`;
    $('en-verdict').innerHTML = `<div class="pills">${pill(o.sustain, 'Sustainable', 'Not sustainable')}${pill(o.reach, 'Reachable', 'Not reachable')}</div><p>${why}</p>`;
    vw.invalidate();
  }

  function draw(ctx, w, h) {
    const px = 52, py = 12, pw = w - px - 12, ph = h - py - 30;
    box = { x: px, y: py, w: pw, h: ph };
    const X = (M) => px + (M / MMAX) * pw, Y = (alt) => py + ph - (alt / HMAX) * ph;
    const path = (line, close) => { ctx.beginPath(); line.forEach(([M, a], i) => (i ? ctx.lineTo(X(M), Y(a)) : ctx.moveTo(X(M), Y(a)))); if (close) ctx.closePath(); };
    const ink = ASL.tok('--ink'), mono = (s, wt = 700) => ASL.font(s, 'mono', wt);
    // grid
    ctx.font = mono(10, 400); ctx.lineWidth = 1;
    for (let M = 0; M <= MMAX + 1e-9; M += 0.4) {
      ctx.strokeStyle = ASL.rgba('--ink-3', 0.18); ctx.beginPath(); ctx.moveTo(X(M), py); ctx.lineTo(X(M), py + ph); ctx.stroke();
      ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(M.toFixed(1), X(M), py + ph + 4);
    }
    for (let a = 0; a <= HMAX; a += 20000) {
      ctx.strokeStyle = ASL.rgba('--ink-3', 0.18); ctx.beginPath(); ctx.moveTo(px, Y(a)); ctx.lineTo(px + pw, Y(a)); ctx.stroke();
      ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(a ? `${a / 1000}k` : '0', px - 5, Y(a));
    }
    ctx.textBaseline = 'alphabetic';
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    // envelope tint, darker toward higher P_s
    path(POLY[0], true); ctx.fillStyle = ASL.rgba('--avail', 0.07); ctx.fill();
    for (const L of [200, 400, 600, 800]) { path(POLY[L], true); ctx.fillStyle = ASL.rgba('--avail', 0.055); ctx.fill(); }
    // energy-height lines
    if (st.he) {
      ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.strokeStyle = ASL.rgba('--he', 0.7); ctx.fillStyle = ASL.tok('--he'); ctx.font = mono(9, 400);
      for (let E = 10000; E <= 130000; E += 10000) {
        ctx.beginPath(); let pen = false, lab = null;
        for (let M = 0; M <= MMAX + 1e-9; M += 0.02) {
          const a = hOnHe(E, M);
          if (!isFinite(a)) break;
          if (!pen) { ctx.moveTo(X(M), Y(a)); pen = true; } else ctx.lineTo(X(M), Y(a));
          if (a <= HMAX && (!lab || E % 20000 === 0)) lab = lab || [M, a];
        }
        ctx.stroke();
        if (E % 20000 === 0 && E <= 80000) { ctx.textAlign = 'left'; ctx.fillText(`He ${E / 1000}k`, px + 4, Y(E) - 3); }
      }
      ctx.setLineDash([]);
    }
    // contours
    for (const L of LEVELS) { path(C[L]); ctx.strokeStyle = ink; ctx.lineWidth = L === 0 ? 3 : 1.7; ctx.lineJoin = 'round'; ctx.stroke(); }
    path(PLACARD); ctx.strokeStyle = ASL.tok('--par'); ctx.lineWidth = 3; ctx.stroke();
    // labels on the lines
    const halo = (txt, M, a, col, align = 'center') => {
      ctx.font = mono(10); const tw = ctx.measureText(txt).width, x = X(M), y = Y(a);
      const x0 = align === 'center' ? x - tw / 2 : align === 'left' ? x : x - tw;
      ctx.fillStyle = ASL.tok('--surface-2'); ctx.fillRect(x0 - 3, y - 7, tw + 6, 14);
      ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(txt, x0, y + 4);
    };
    halo('Ps = 0', 0.60, 47200, ink); halo('200', 0.64, 32500, ink); halo('400', 0.63, 18000, ink); halo('600', 0.65, 7400, ink); halo('800', 0.80, 3400, ink);
    halo(pw < 400 ? 'placard' : '800 KCAS placard', pw < 400 ? 1.68 : 1.60, 19500, ASL.tok('--par'), 'left');
    if (pw >= 400) { ctx.save(); ctx.translate(X(0.222) - 16, Y(12500)); ctx.rotate(-Math.atan2(ph * (11850 / HMAX), pw * (0.047 / MMAX))); ctx.font = mono(9.5); ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'center'; ctx.fillText('maximum lift', 0, -7); ctx.restore(); }
    // practice-set answers overlay
    if (st.ans) {
      const acc = ASL.tok('--stable');
      ctx.strokeStyle = acc; ctx.lineWidth = 1.6; ctx.setLineDash([7, 4]); ctx.beginPath(); let pen = false;
      for (let M = 0; M <= MMAX; M += 0.02) { const a = hOnHe(HEMAX.He, M); if (!isFinite(a)) break; pen ? ctx.lineTo(X(M), Y(a)) : ctx.moveTo(X(M), Y(a)); pen = true; }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.font = mono(9.5); ctx.fillStyle = acc; ctx.textAlign = 'left';
      ctx.fillText(`highest He that touches the envelope ≈ ${Math.round(HEMAX.He / 1000)}k ft = zoom ceiling`, X(0.06), Y(HEMAX.He) + 13 > py + 12 ? Y(HEMAX.He) + 13 : py + 12);
      const flag = (M, a, txt, dy = -8, al = 'center') => { ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(X(M), Y(a)); ctx.lineTo(X(M) - 5, Y(a) - 8); ctx.lineTo(X(M) + 5, Y(a) - 8); ctx.closePath(); ctx.fill(); ctx.textAlign = al; ctx.fillText(txt, X(M), Y(a) + dy - 4); };
      flag(0.957, 59550, 'subsonic ceiling ≈ 59.5k', -8, 'right');
      flag(1.30, 57500, 'supersonic ceiling ≈ 57.5k', -8, 'left');
      const ring = (M, a, txt) => { ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(M), Y(a), 6, 0, 2 * Math.PI); ctx.stroke(); ctx.fillStyle = acc; ctx.textAlign = 'left'; ctx.fillText(txt, X(M) + 9, Y(a) + 4); };
      ring(0.88, 0, 'max climb at sea level: M ≈ 0.9');
      ring(1.36, 40000, 'max climb at 40k: M ≈ 1.35');
    }
    // probe: its own constant-He line, then the crosshair
    const acc = ASL.tok('--accent'), o = read(st.M, st.h);
    ctx.strokeStyle = acc; ctx.lineWidth = 1.5; ctx.setLineDash([2, 3]); ctx.beginPath(); let pen = false;
    for (let M = 0; M <= MMAX; M += 0.02) { const a = hOnHe(o.He, M); if (!isFinite(a)) break; pen ? ctx.lineTo(X(M), Y(a)) : ctx.moveTo(X(M), Y(a)); pen = true; }
    ctx.stroke(); ctx.setLineDash([]);
    // lettered points
    ctx.font = mono(11);
    for (const [k, [M, a]] of Object.entries(PTS)) {
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(X(M), Y(a), 3.6, 0, 2 * Math.PI); ctx.fill();
      const right = !['B', 'D', 'H'].includes(k);
      ctx.textAlign = right ? 'left' : 'right';
      ctx.fillText(k, X(M) + (right ? 7 : -7), Y(a) + (k === 'H' || k === 'E' ? 15 : -6));
    }
    ctx.restore();
    ctx.strokeStyle = acc; ctx.lineWidth = 2.4; ctx.fillStyle = ASL.rgba('--accent', 0.18);
    ctx.beginPath(); ctx.arc(X(st.M), Y(st.h), 8, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ASL.tok('--ink-2'); ctx.font = mono(10.5, 400);
    ctx.textAlign = 'right'; ctx.fillText('Mach number', px + pw, py + ph - 5);
    ctx.textAlign = 'left'; ctx.fillText('altitude (ft)', px + 5, py + 13);
    ctx.fillStyle = acc; ctx.font = mono(9.5);
    ctx.textAlign = 'right'; ctx.fillText(`${pw < 400 ? '· · ·  probe He' : '· · ·  constant He through the probe:'} ${(Math.round(o.He / 100) * 100).toLocaleString()} ft`, px + pw - 6, py + (pw < 400 ? 27 : 13));
  }

  R.loadEn = (k) => { if (PTS[k]) go(k); R.scroll('energy'); };
  upd();
})();
