/* Supersonic section of the High-Speed & Takeoff Lab:
   1. shock / expansion pattern on a flat plate or diamond-wedge airfoil (SSF2). Surface pressures use linear
      (Ackeret) theory, C_p = 2θ/√(M²−1); shock angles come from the θ–β–M relation, fan angles from Mach angles.
   2. Mach cone against leading-edge sweep: subsonic or supersonic leading edge (SSF3).
   3. Aerodynamic-center shift from c/4 to c/2, Mach tuck and trim drag (SSF5). */
(function () {
  'use strict';
  const ASL = window.ASL, S = ASL.speed, DEG = ASL.DEG;
  const $ = (id) => document.getElementById(id);

  // weak oblique-shock angle β for flow turning θ at Mach M (radians); NaN if the shock detaches
  function beta(M, th) {
    const mu = Math.asin(1 / M), f = (b) => Math.atan((2 / Math.tan(b)) * (M * M * Math.sin(b) ** 2 - 1) / (M * M * (1.4 + Math.cos(2 * b)) + 2));
    let prev = 0;
    for (let b = mu + 1e-4; b < Math.PI / 2; b += 0.002) { const t = f(b); if (t >= th) return b; if (t < prev) break; prev = t; }
    return NaN;
  }

  /* ---------------- 1. airfoil in supersonic flow ---------------- */
  (function () {
    const cvs = $('sa-canvas');
    if (!cvs) return;
    const st = { shape: 'diamond', a: 3, d: 6, M: 2.2 };
    ASL.seg($('sa-shape'), (v) => { st.shape = v; upd(); });
    ASL.range('sa-a', (x) => `${x.toFixed(1)}°`, (x) => { st.a = x; upd(); });
    ASL.range('sa-d', (x) => `${x.toFixed(1)}° (t/c ${(Math.tan(x * DEG) * 100).toFixed(1)}%)`, (x) => { st.d = x; upd(); });
    ASL.range('sa-m', (x) => `M ${x.toFixed(2)}`, (x) => { st.M = x; upd(); });
    const vw = ASL.view(cvs, draw);
    const eps = () => (st.shape === 'plate' ? 0 : st.d);
    // surface inclination into the flow (deg, + = compression)
    const surf = () => { const e = eps(), a = st.a; return { uf: e - a, ur: -e - a, lf: e + a, lr: -e + a }; };

    function upd() {
      $('sa-d').disabled = st.shape === 'plate';
      const e = eps(), a = st.a, B = Math.sqrt(st.M * st.M - 1), s = surf();
      const cp = (th) => (2 * th * DEG) / B;
      const cl = (4 * a * DEG) / B, tc = Math.tan(e * DEG), cd = (4 * (a * DEG) ** 2) / B + (4 * tc * tc) / B;
      const names = { uf: st.shape === 'plate' ? 'upper surface' : 'upper front', ur: 'upper rear', lf: st.shape === 'plate' ? 'lower surface' : 'lower front', lr: 'lower rear' };
      const keys = st.shape === 'plate' ? ['uf', 'lf'] : ['uf', 'ur', 'lf', 'lr'];
      const hi = keys.reduce((p, k) => (s[k] > s[p] ? k : p)), lo = keys.reduce((p, k) => (s[k] < s[p] ? k : p));
      S.readouts($('sa-read'), [
        ['Highest pressure', a === 0 && e === 0 ? 'none: no turning' : `${names[hi]} (C<sub>p</sub> ${cp(s[hi]) >= 0 ? '+' : '−'}${Math.abs(cp(s[hi])).toFixed(3)})`],
        ['Lowest pressure', a === 0 && e === 0 ? 'none: no turning' : `${names[lo]} (C<sub>p</sub> ${cp(s[lo]) >= 0 ? '+' : '−'}${Math.abs(cp(s[lo])).toFixed(3)})`],
        ['Lift coefficient 4α/√(M²−1)', cl.toFixed(3)],
        ['Wave drag coefficient', `${cd.toFixed(4)} = ${((4 * (a * DEG) ** 2) / B).toFixed(4)} (lift) + ${((4 * tc * tc) / B).toFixed(4)} (thickness)`],
        ['L/D (wave drag only)', cd > 0 ? (cl / cd).toFixed(1) : '—'],
        ['Mach angle μ', `${(S.mu(st.M) / DEG).toFixed(1)}°`],
      ]);
      const pill = $('sa-pill');
      if (st.shape === 'plate') S.pill(pill, 'neutral', a > 0 ? 'Flat plate: expansion on top, shock below at the leading edge; the reverse at the trailing edge' : 'Flat plate at zero angle: no waves, no lift, no wave drag');
      else if (a < e) S.pill(pill, 'stable', 'α < δ/2: shocks on both sides of the leading edge');
      else if (a > e) S.pill(pill, 'marginal', 'α > δ/2: the top front surface now faces away from the flow, so it gets an expansion fan');
      else S.pill(pill, 'neutral', 'α = δ/2: the top front surface is lined up with the flow, no wave there');
      vw.invalidate();
    }

    function draw(ctx, w, h) {
      const e = eps() * DEG, a = st.a * DEG, M = st.M, mu = S.mu(M);
      const c = w * 0.44, cx = w * 0.5, cy = h * 0.52, t = (c / 2) * Math.tan(e);
      // body points before rotation (x right, y up); rotate nose-up by α about mid-chord
      const rot = ([x, y]) => [cx + x * Math.cos(a) + y * Math.sin(a), cy + x * Math.sin(a) - y * Math.cos(a)];
      const LE = rot([-c / 2, 0]), TE = rot([c / 2, 0]), UP = rot([0, t]), LO = rot([0, -t]);
      const s = { uf: eps() - st.a, ur: -eps() - st.a, lf: eps() + st.a, lr: -eps() + st.a };
      const B = Math.sqrt(M * M - 1), cp = (th) => (2 * th * DEG) / B;
      const colOf = (th) => (th > 0.01 ? ASL.tok('--par') : th < -0.01 ? ASL.tok('--ind') : ASL.tok('--ink-3'));
      const ink = ASL.tok('--ink');
      const far = Math.max(w, h);
      // a wave leaving point P on the upper (side = −1 on screen) or lower (+1) side.
      // dir1/dir2: upstream and downstream flow directions (screen angles, 0 = to the right); turn: + compression
      function wave(P, side, dir1, dir2, turn, label) {
        if (Math.abs(turn) < 0.2 * DEG) return;
        ctx.save();
        if (turn > 0) { // shock
          const b = beta(M, turn);
          ctx.strokeStyle = ASL.tok('--unstable'); ctx.lineWidth = 2.6;
          if (isNaN(b)) { // detached: draw a curved bow shock ahead of the corner
            ctx.beginPath();
            for (let k = 0; k <= 20; k++) { const u = k / 20, x = P[0] - 16 + u * u * far * 0.5, y = P[1] + side * u * far * 0.45; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
            ctx.stroke(); note(P[0] - 10, P[1] + side * 30, 'detached bow shock', ASL.tok('--unstable'), 'right');
          } else {
            const ang = dir1 + side * b;
            ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(P[0] + far * Math.cos(ang), P[1] + far * Math.sin(ang)); ctx.stroke();
            if (label) note(P[0] + 62 * Math.cos(ang) + 8, P[1] + 62 * Math.sin(ang) + (side < 0 ? -4 : 12), 'shock', ASL.tok('--unstable'), 'left');
          }
        } else { // expansion fan between the Mach line of the upstream flow and that of the downstream flow
          const a1 = dir1 + side * mu, a2 = dir2 + side * mu;
          ctx.strokeStyle = ASL.tok('--ind'); ctx.lineWidth = 1.3; ctx.setLineDash([5, 4]);
          for (let k = 0; k <= 4; k++) { const ang = a1 + ((a2 - a1) * k) / 4; ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(P[0] + far * Math.cos(ang), P[1] + far * Math.sin(ang)); ctx.stroke(); }
          if (label) { const ang = (a1 + a2) / 2; note(P[0] + 74 * Math.cos(ang) + 6, P[1] + 74 * Math.sin(ang) + (side < 0 ? -4 : 12), 'expansion fan', ASL.tok('--ind'), 'left'); }
        }
        ctx.restore();
      }
      function note(x, y, txt, col, al) { ctx.save(); ctx.setLineDash([]); ctx.font = ASL.font(10, 'mono', 700); ctx.fillStyle = col; ctx.textAlign = al; ctx.fillText(txt, ASL.clamp(x, 4, w - 4), ASL.clamp(y, 12, h - 6)); ctx.restore(); }
      // surface directions on screen (angle of the flow along each surface)
      const dUF = Math.atan2(UP[1] - LE[1], UP[0] - LE[0]), dUR = Math.atan2(TE[1] - UP[1], TE[0] - UP[0]);
      const dLF = Math.atan2(LO[1] - LE[1], LO[0] - LE[0]), dLR = Math.atan2(TE[1] - LO[1], TE[0] - LO[0]);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
      const plate = st.shape === 'plate';
      // leading edge
      wave(LE, -1, 0, dUF, s.uf * DEG, true);
      wave(LE, +1, 0, dLF, s.lf * DEG, true);
      // shoulders (diamond only): both turn away from the flow by 2ε
      if (!plate) { wave(UP, -1, dUF, dUR, -2 * e, true); wave(LO, +1, dLF, dLR, -2 * e, false); }
      // trailing edge: each side turns back to the freestream direction
      wave(TE, -1, plate ? dUF : dUR, 0, -(plate ? s.uf : s.ur) * DEG, true);
      wave(TE, +1, plate ? dLF : dLR, 0, -(plate ? s.lf : s.lr) * DEG, true);
      ctx.restore();
      // the airfoil, with each surface colored by its pressure
      ctx.lineJoin = 'round';
      if (plate) { ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(LE[0], LE[1]); ctx.lineTo(TE[0], TE[1]); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(LE[0], LE[1]); ctx.lineTo(UP[0], UP[1]); ctx.lineTo(TE[0], TE[1]); ctx.lineTo(LO[0], LO[1]); ctx.closePath(); ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill(); }
      const face = (P, Q, th, off) => {
        ctx.strokeStyle = colOf(th); ctx.lineWidth = 4;
        const nx = -(Q[1] - P[1]), ny = Q[0] - P[0], L = Math.hypot(nx, ny), ox = (nx / L) * off, oy = (ny / L) * off;
        ctx.beginPath(); ctx.moveTo(P[0] + ox, P[1] + oy); ctx.lineTo(Q[0] + ox, Q[1] + oy); ctx.stroke();
        // pressure arrows: toward the surface for compression, away for suction
        const n = 3, len = ASL.clamp(Math.abs(cp(th)) * 260, 6, 34);
        for (let k = 1; k <= n; k++) {
          const x = P[0] + ((Q[0] - P[0]) * k) / (n + 1) + ox * 2.2, y = P[1] + ((Q[1] - P[1]) * k) / (n + 1) + oy * 2.2;
          const ex = x + (nx / L) * len * Math.sign(off), ey = y + (ny / L) * len * Math.sign(off);
          if (Math.abs(th) > 0.2) th > 0 ? ASL.arrow(ctx, ex, ey, x, y, colOf(th), 1.6, 6) : ASL.arrow(ctx, x, y, ex, ey, colOf(th), 1.6, 6);
        }
      };
      if (plate) { face(LE, TE, s.uf, -3); face(LE, TE, s.lf, 3); }
      else { face(LE, UP, s.uf, -2); face(UP, TE, s.ur, -2); face(LE, LO, s.lf, 2); face(LO, TE, s.lr, 2); }
      // freestream
      ASL.arrow(ctx, 10, cy, 70, cy, ASL.tok('--accent'), 2.2, 8);
      ctx.fillStyle = ASL.tok('--accent'); ctx.font = ASL.font(10.5, 'mono', 700); ctx.textAlign = 'left'; ctx.fillText(`M∞ ${M.toFixed(2)}`, 10, cy - 10);
      ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(10, 'mono', 400); ctx.textAlign = 'right';
      ctx.fillText('orange: pressure above freestream · blue: below', w - 8, h - 8);
    }
    upd();
  })();

  /* ---------------- 2. Mach cone vs leading-edge sweep ---------------- */
  (function () {
    const cvs = $('sw-canvas');
    if (!cvs) return;
    const st = { M: 1.8, L: 45 };
    ASL.range('sw-m', (x) => `M ${x.toFixed(2)}`, (x) => { st.M = x; upd(); });
    ASL.range('sw-l', (x) => `${x}°`, (x) => { st.L = x; upd(); });
    const vw = ASL.view(cvs, draw);
    function upd() {
      const Mn = st.M * Math.cos(st.L * DEG), sup = st.M > 1, mu = sup ? S.mu(st.M) / DEG : NaN, subLE = Mn < 1;
      S.readouts($('sw-read'), [
        ['Mach angle μ', sup ? `${mu.toFixed(1)}°` : 'no Mach cone (M < 1)'],
        ['90° − μ (sweep needed for a subsonic leading edge)', sup ? `${(90 - mu).toFixed(1)}°` : '—'],
        ['Mach normal to the leading edge, M cos Λ', Mn.toFixed(2)],
        ['Leading edge', !sup ? 'subsonic flight' : subLE ? 'subsonic: inside the Mach cone' : 'supersonic: ahead of the Mach cone'],
      ]);
      const pill = $('sw-pill');
      if (!sup) S.pill(pill, 'neutral', `Transonic use of sweep: the wing only “feels” M cos Λ = ${Mn.toFixed(2)}`);
      else if (subLE) S.pill(pill, 'stable', 'Subsonic leading edge (Λ > 90° − μ): rounded leading edge allowed');
      else S.pill(pill, 'marginal', 'Supersonic leading edge (Λ < 90° − μ): needs a sharp edge and a thin supersonic section');
      $('sw-note').innerHTML = !sup
        ? 'Below Mach 1 the job of sweep is to raise M<sub>crit</sub>: only the velocity component perpendicular to the leading edge speeds up over the airfoil, so a wing swept 30° at M 0.90 behaves like an unswept one at M 0.78.'
        : subLE ? 'The whole leading edge sits behind the Mach cone from the apex, so the component of the flow normal to it is subsonic. It can keep a round nose that works at low speed (F-106, Concorde). The price: less air flows across the wing, so the wing has to be very large, usually a delta.'
          : 'The leading edge pokes out ahead of the Mach cone, so the normal component is supersonic and a shock attaches to the edge. The wing can be straight and small, but it needs a sharp edge and a thin supersonic section (F-104), which is poor at low speed.';
      vw.invalidate();
    }
    function draw(ctx, w, h) {
      const ax = w * 0.2, cy = h / 2, sup = st.M > 1, L = st.L * DEG, span = Math.min(h * 0.4, (w - ax - 60) / Math.max(0.2, Math.tan(L)));
      // wing: apex at (ax, cy), leading edges swept back by Λ, straight trailing edge
      const tipx = ax + span * Math.tan(L), tex = Math.max(tipx + span * 0.18, ax + span * 0.55);
      ctx.beginPath(); ctx.moveTo(ax, cy); ctx.lineTo(tipx, cy - span); ctx.lineTo(Math.max(tipx + span * 0.2, tex), cy - span); ctx.lineTo(tex, cy); ctx.lineTo(Math.max(tipx + span * 0.2, tex), cy + span); ctx.lineTo(tipx, cy + span); ctx.closePath();
      ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = ASL.tok('--ink'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tipx, cy - span); ctx.lineTo(ax, cy); ctx.lineTo(tipx, cy + span); ctx.stroke();
      ctx.font = ASL.font(10, 'mono', 700);
      if (sup) {
        const mu = S.mu(st.M), far = w;
        ctx.beginPath(); ctx.moveTo(ax, cy); ctx.lineTo(ax + far, cy - far * Math.tan(mu)); ctx.lineTo(ax + far, cy + far * Math.tan(mu)); ctx.closePath();
        ctx.fillStyle = ASL.rgba('--unstable', 0.08); ctx.fill();
        ctx.strokeStyle = ASL.tok('--unstable'); ctx.lineWidth = 2; ctx.setLineDash([7, 4]);
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(ax, cy); ctx.lineTo(ax + far, cy + s * far * Math.tan(mu)); ctx.stroke(); }
        ctx.setLineDash([]);
        ctx.strokeStyle = ASL.tok('--ink-3'); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ax, cy, 62, 0, mu); ctx.stroke();
        ctx.fillStyle = ASL.tok('--unstable'); ctx.textAlign = 'left'; ctx.fillText(`μ ${(mu / DEG).toFixed(0)}°`, ax + 68, cy + 16);
        ctx.fillText('Mach cone from the apex', Math.min(ax + far * 0.35, w - 190), cy + Math.min(far * 0.35 * Math.tan(mu), h * 0.44) + 14);
      }
      // sweep angle marker: between the spanwise direction and the leading edge
      ctx.strokeStyle = ASL.tok('--ink-3'); ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(ax, cy); ctx.lineTo(ax, cy - span); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(ax, cy, 44, -Math.PI / 2, -Math.PI / 2 + L); ctx.stroke();
      ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'left'; ctx.fillText(`Λ ${st.L}°`, ax + 8, cy - 50);
      ASL.arrow(ctx, 8, cy, ax - 16, cy, ASL.tok('--accent'), 2.2, 8);
      ctx.fillStyle = ASL.tok('--accent'); ctx.fillText(`M∞ ${st.M.toFixed(2)}`, 8, cy - 10);
      // normal component arrow at mid leading edge
      const mx = ax + (tipx - ax) * 0.55, my = cy - span * 0.55, nx = Math.cos(L), ny = Math.sin(L), len = 46 * Math.cos(L) + 6;
      ASL.arrow(ctx, mx - nx * len, my - ny * len, mx - nx * 3, my - ny * 3, ASL.tok('--ind'), 2, 7);
      ctx.fillStyle = ASL.tok('--ind'); ctx.textAlign = 'right'; ctx.fillText(`M cos Λ = ${(st.M * Math.cos(L)).toFixed(2)}`, mx - nx * len - 4, my - ny * len - 4);
    }
    upd();
  })();

  /* ---------------- 3. aerodynamic-center shift ---------------- */
  (function () {
    const cvs = $('ac-canvas');
    if (!cvs) return;
    const st = { M: 0.7, aft: false };
    ASL.range('ac-m', (x) => `M ${x.toFixed(2)}`, (x) => { st.M = x; upd(); });
    $('ac-fuel').addEventListener('change', (e) => { st.aft = e.target.checked; upd(); });
    const vw = ASL.view(cvs, draw);
    const xac = (M) => { const t = ASL.clamp((M - 0.8) / 0.4, 0, 1); return 0.25 + 0.25 * t * t * (3 - 2 * t); };
    const xcg = () => (st.aft ? 0.38 : 0.2);
    function upd() {
      const ac = xac(st.M), sm = ac - xcg(), sm0 = 0.25 - 0.2, rel = sm / sm0;
      S.readouts($('ac-read'), [
        ['Aerodynamic center', `${(ac * 100).toFixed(0)}% chord` + (st.M <= 0.8 ? ' (c/4)' : st.M >= 1.2 ? ' (c/2)' : ' (moving aft)')],
        ['Static margin (a.c. − c.g.)', `${(sm * 100).toFixed(0)}% chord`],
        ['Nose-down moment the tail must cancel', `${rel.toFixed(1)}× the subsonic value`],
        ['Trim drag (∝ tail load²)', `${(rel * rel).toFixed(1)}×`],
      ]);
      $('ac-note').innerHTML = st.M <= 0.8 ? 'Subsonic: lift acts at about the quarter chord.'
        : st.M < 1.2 ? '<b>Mach tuck.</b> The center of lift is sliding aft, so the nose wants to pitch down. The pilot (or a Mach trimmer) has to add up-elevator.'
          : (st.aft ? 'Fuel pumped aft has moved the c.g. back toward the new a.c. The static margin and the tail download are close to their subsonic values again, so most of the trim drag is gone. Concorde did exactly this.'
            : 'Supersonic: the a.c. is at mid-chord. The airplane is <em>more</em> stable than it needs to be, and the big tail download that balances it costs trim drag. Tick “pump fuel aft” to fix it.');
      vw.invalidate();
    }
    function draw(ctx, w, h) {
      const x0 = w * 0.12, c = w * 0.5, y = h * 0.56, X = (f) => x0 + f * c, ac = xac(st.M), cg = xcg(), sm = ac - cg;
      // wing chord as a slab, tail behind it
      ctx.fillStyle = ASL.tok('--plane-wing'); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(x0 + c / 2, y, c / 2, 9, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      const tx = w * 0.86; ctx.beginPath(); ctx.ellipse(tx, y, w * 0.05, 5, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = ASL.tok('--ink-3'); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x0 + c, y); ctx.lineTo(tx - w * 0.05, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = ASL.font(10, 'mono', 700);
      for (const [f, txt] of [[0.25, 'c/4'], [0.5, 'c/2']]) { ctx.strokeStyle = ASL.tok('--ink-3'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(f), y + 12); ctx.lineTo(X(f), y + 22); ctx.stroke(); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'center'; ctx.fillText(txt, X(f), y + 34); }
      // lift at the a.c., weight at the c.g., tail download
      const Lh = h * 0.36;
      ASL.arrow(ctx, X(ac), y - 10, X(ac), y - 10 - Lh, ASL.tok('--ind'), 3, 9);
      ctx.fillStyle = ASL.tok('--ind'); ctx.textAlign = 'center'; ctx.fillText('lift at the a.c.', X(ac), y - 16 - Lh);
      ASL.arrow(ctx, X(cg), y + 10, X(cg), y + 10 + Lh * 0.7, ASL.tok('--ink'), 3, 9);
      ctx.fillStyle = ASL.tok('--ink'); ctx.fillText('W at the c.g.', X(cg), Math.min(h - 6, y + 26 + Lh * 0.7));
      const tl = ASL.clamp(sm / 0.3, 0.05, 1) * Lh * 0.75;
      ASL.arrow(ctx, tx, y + 8, tx, y + 8 + tl, ASL.tok('--par'), 3, 9);
      ctx.fillStyle = ASL.tok('--par'); ctx.fillText('tail download', tx, y - 12);
      // nose-down moment
      if (sm > 0.02) { ASL.arcArrow(ctx, X((ac + cg) / 2), y, 26 + sm * 60, -Math.PI * 0.9, Math.PI * 0.5, -1, ASL.tok('--accent'), 2.4); ctx.fillStyle = ASL.tok('--accent'); ctx.textAlign = 'left'; ctx.fillText('nose down', 6, y - 30); }
      ASL.arrow(ctx, 8, y, x0 - 12, y, ASL.tok('--accent'), 2, 7);
    }
    upd();
  })();
})();
