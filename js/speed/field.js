/* Takeoff, landing and high-lift devices.
   Ground roll uses the lecture's constant-force model, with the forces taken at 70% of the liftoff or
   touchdown speed:  S_TO = 1.44W² / (gρSC_Lmax[T − D − μ(W − L)]),  S_L = 1.69W² / (gρSC_Lmax[D + μ(W − L)]),
   V_TO = 1.2V_stall, V_L = 1.3V_stall. Ground effect: φ = (16h/b)² / (1 + (16h/b)²) multiplies the induced drag.
   The lift-curve model for flaps and slats is a teaching sketch: a flap shifts the curve up and left,
   a slat (or boundary-layer control) extends it to a higher stall angle. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, S = ASL.speed, DEG = ASL.DEG;
  const $ = (id) => document.getElementById(id);
  const G = 32.2, RHO0 = A.atmEng(0).rho;

  /* ---------------- takeoff and landing ground roll ---------------- */
  (function () {
    const cvs = $('to-canvas');
    if (!cvs) return;
    const AC = {
      c172: { name: 'Cessna 172 (propeller)', W: 2400, S: 174, clmax: 1.6, cd0: 0.045, k: 0.058, clg: 0.4, prop: 0.6 * 160 * 550 },
      jet: { name: '737-size airliner (jet)', W: 155000, S: 1341, clmax: 2.2, cd0: 0.05, k: 0.045, clg: 0.6, tsl: 52000 },
    };
    const SURF = { concrete: [0.03, 'Concrete'], grass: [0.05, 'Short grass'], long: [0.1, 'Long grass'], soft: [0.2, 'Soft ground'] };
    const st = { ac: 'c172', w: 100, h: 0, cl: 1.6, t: 100, cd: 100, surf: 'concrete' };
    const calc = (o) => {
      const ac = AC[o.ac], W = (ac.W * o.w) / 100, rho = A.atmEng(o.h).rho, sig = rho / RHO0, mu = SURF[o.surf][0];
      const Vs = Math.sqrt((2 * W) / (rho * ac.S * o.cl)), Vto = 1.2 * Vs, Vl = 1.3 * Vs;
      const at = (V) => { const q = 0.5 * rho * V * V; return { L: q * ac.S * ac.clg, D: q * ac.S * ((ac.cd0 * o.cd) / 100 + ac.k * ac.clg ** 2) }; };
      const a = at(0.7 * Vto), b = at(0.7 * Vl);
      const T = ((ac.tsl ? ac.tsl * sig : (ac.prop * sig) / (0.7 * Vto)) * o.t) / 100;
      const Fto = T - a.D - mu * (W - a.L), Fl = b.D + 0.4 * (W - b.L); // braking coefficient 0.4 on landing
      const k = G * rho * ac.S * o.cl;
      return { W, Vs, Vto, Vl, T, Fto, Fl, Sto: Fto > 0 ? (1.44 * W * W) / (k * Fto) : Infinity, Sl: (1.69 * W * W) / (k * Fl), mu, sig };
    };
    const base = () => calc({ ac: st.ac, w: 100, h: 0, cl: AC[st.ac].clmax, t: 100, cd: 100, surf: 'concrete' });
    const sl = {
      w: ASL.range('to-w', (x) => `${x}% (${Math.round((AC[st.ac].W * x) / 100).toLocaleString()} lb)`, (x) => { st.w = x; upd(); }),
      h: ASL.range('to-h', (x) => `${x.toLocaleString()} ft`, (x) => { st.h = x; upd(); }),
      cl: ASL.range('to-cl', (x) => x.toFixed(2), (x) => { st.cl = x; upd(); }),
      t: ASL.range('to-t', (x) => `${x}%`, (x) => { st.t = x; upd(); }),
      cd: ASL.range('to-cd', (x) => `${x}%`, (x) => { st.cd = x; upd(); }),
    };
    ASL.seg($('to-surf'), (v) => { st.surf = v; upd(); });
    const chips = $('to-ac');
    chips.innerHTML = Object.entries(AC).map(([k, a]) => `<button type="button" class="chip" data-id="${k}" aria-pressed="${k === st.ac}">${a.name}</button>`).join('');
    for (const b of chips.children) b.addEventListener('click', () => {
      st.ac = b.dataset.id; st.w = 100; st.h = 0; st.t = 100; st.cd = 100; st.cl = AC[st.ac].clmax;
      for (const c of chips.children) c.setAttribute('aria-pressed', String(c === b));
      sl.w.set(100); sl.h.set(0); sl.t.set(100); sl.cd.set(100); sl.cl.set(st.cl); upd();
    });
    const vw = ASL.view(cvs, draw);
    let r = calc(st), r0 = base();
    const ft = (x) => (isFinite(x) ? `${Math.round(x).toLocaleString()} ft` : 'cannot accelerate');
    const rel = (x, x0) => (isFinite(x) ? `<span class="${x > x0 * 1.005 ? 'c-down' : x < x0 * 0.995 ? 'c-up' : ''}">${(x / x0).toFixed(2)}× baseline</span>` : '');
    function upd() {
      sl.w.set(st.w);
      r = calc(st); r0 = base();
      S.readouts($('to-read'), [
        ['V<sub>stall</sub> = √(2W/(ρSC<sub>L,max</sub>))', `${r.Vs.toFixed(0)} ft/s (${(r.Vs / A.KT).toFixed(0)} kt)`],
        ['V<sub>TO</sub> = 1.2 V<sub>stall</sub>', `${r.Vto.toFixed(0)} ft/s (${(r.Vto / A.KT).toFixed(0)} kt)`],
        ['V<sub>L</sub> = 1.3 V<sub>stall</sub>', `${r.Vl.toFixed(0)} ft/s (${(r.Vl / A.KT).toFixed(0)} kt)`],
        ['Takeoff ground roll', `${ft(r.Sto)} ${rel(r.Sto, r0.Sto)}`],
        ['Landing ground roll', `${ft(r.Sl)} ${rel(r.Sl, r0.Sl)}`],
        ['Density ratio σ, rolling μ', `${r.sig.toFixed(3)}, ${r.mu}`],
      ]);
      vw.invalidate();
    }
    function draw(ctx, w, h) {
      const max = Math.max(r0.Sto, r0.Sl, isFinite(r.Sto) ? r.Sto : 0, r.Sl) * 1.12, x0 = 12, pw = w - 24, X = (s) => x0 + (Math.min(s, max) / max) * pw;
      const strip = (y, s, s0, col, name) => {
        ctx.fillStyle = ASL.tok('--surface-3'); ctx.fillRect(x0, y, pw, 26);
        ctx.strokeStyle = ASL.rgba('--ink-3', 0.6); ctx.setLineDash([10, 10]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y + 13); ctx.lineTo(x0 + pw, y + 13); ctx.stroke(); ctx.setLineDash([]);
        if (isFinite(s)) { ctx.fillStyle = col; ctx.fillRect(x0, y + 4, X(s) - x0, 18); }
        ctx.strokeStyle = ASL.tok('--ink'); ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(s0), y - 4); ctx.lineTo(X(s0), y + 30); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = ASL.font(10.5, 'mono', 700); ctx.fillStyle = ASL.tok('--ink'); ctx.textAlign = 'left';
        ctx.fillText(`${name}: ${isFinite(s) ? Math.round(s).toLocaleString() + ' ft' : 'not enough thrust to accelerate'}`, x0, y - 9);
      };
      strip(h * 0.24, r.Sto, r0.Sto, ASL.tok('--avail'), 'Takeoff ground roll');
      strip(h * 0.66, r.Sl, r0.Sl, ASL.tok('--par'), 'Landing ground roll');
      ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(10, 'mono', 400); ctx.textAlign = 'right';
      ctx.fillText('dashed mark: this airplane at full weight, sea level, concrete', w - 12, h - 7);
    }
    upd();
  })();

  /* ---------------- ground effect ---------------- */
  (function () {
    const cvs = $('ge-canvas');
    if (!cvs) return;
    const st = { hb: 0.1 };
    const phi = (x) => (16 * x) ** 2 / (1 + (16 * x) ** 2);
    ASL.range('ge-h', (x) => `h/b = ${x.toFixed(2)}`, (x) => { st.hb = x; upd(); });
    const vw = ASL.view(cvs, (ctx, w, h) => {
      const px = 46, py = 10, pw = w - px - 12, ph = h - py - 28, pts = [];
      for (let x = 0; x <= 0.5; x += 0.005) pts.push([x, phi(x)]);
      ASL.chart(ctx, {
        x: px, y: py, w: pw, h: ph, xr: [0, 0.5], yr: [0, 1.05], yTicks: [0, 0.25, 0.5, 0.75, 1], yFmt: (v) => `${Math.round(v * 100)}%`, xFmt: (v) => v.toFixed(1),
        xLabel: 'height above ground ÷ wingspan (h/b)', yLabel: 'induced drag, % of its out-of-ground value',
        series: [{ pts, color: ASL.tok('--ink'), width: 2.6 }],
        after: (c, X, Y) => { const acc = ASL.tok('--accent'); c.strokeStyle = acc; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(st.hb), py); c.lineTo(X(st.hb), py + ph); c.stroke(); c.fillStyle = ASL.tok('--surface'); c.lineWidth = 2; c.beginPath(); c.arc(X(st.hb), Y(phi(st.hb)), 4.5, 0, 2 * Math.PI); c.fill(); c.stroke(); },
      });
    });
    function upd() { $('ge-read').innerHTML = `At h/b = ${st.hb.toFixed(2)}, φ = <b>${phi(st.hb).toFixed(2)}</b>: the wing has <b>${Math.round(phi(st.hb) * 100)}%</b> of its normal induced drag.`; vw.invalidate(); }
    upd();
  })();

  /* ---------------- high-lift devices: the lift curve ---------------- */
  (function () {
    const cvs = $('hl-canvas');
    if (!cvs) return;
    const FLAP = { none: ['No flap', 0, 1], plain: ['Plain flap', 0.9, 1], split: ['Split flap', 0.9, 1], slotted: ['Slotted flap', 1.3, 1], fowler: ['Fowler flap', 1.3, 1.25] }; // [name, Δc_l,max at 40°, area factor]
    const st = { type: 'none', d: 30, slat: false };
    const A0 = 0.105, AL0 = -2, CLM = 1.5, ROUND = 2; // base section: slope /deg, zero-lift angle, c_l,max, rounding at stall (deg)
    const curve = (o) => {
      const f = FLAP[o.type], dd = o.type === 'none' ? 0 : o.d, fr = dd / 40;
      const a0 = A0 * (1 + (f[2] - 1) * fr); // a Fowler flap adds area, which steepens the curve (referenced to the original area)
      let clmax = CLM + (f[1] * Math.sin(dd * DEG)) / Math.sin(40 * DEG) + (f[2] - 1) * fr * CLM * 0.6;
      let astall = AL0 + CLM / A0 + ROUND - 0.08 * dd; // a flap lowers the stall angle a little
      const al0 = astall - ROUND - clmax / a0; // so the whole curve moves up and to the left
      if (o.slat) { clmax += 0.6; astall = al0 + clmax / a0 + ROUND; } // a slat keeps the same line going to a higher angle
      const cl = (a) => {
        const lin = a0 * (a - al0), a1 = astall - 2 * ROUND;
        if (a <= a1) return lin;
        const y1 = a0 * (a1 - al0), t = (a - a1) / (astall - a1);
        if (a <= astall) return y1 + (clmax - y1) * (2 * t - t * t); // rounded top
        return clmax - 0.035 * (a - astall) - 0.012 * (a - astall) ** 2; // post-stall drop
      };
      return { clmax, astall, al0, cl, a0 };
    };
    const chips = $('hl-type');
    chips.innerHTML = Object.entries(FLAP).map(([k, f]) => `<button type="button" class="chip" data-id="${k}" aria-pressed="${k === st.type}">${f[0]}</button>`).join('');
    for (const b of chips.children) b.addEventListener('click', () => { st.type = b.dataset.id; for (const c of chips.children) c.setAttribute('aria-pressed', String(c === b)); upd(); });
    ASL.range('hl-d', (x) => `${x}°`, (x) => { st.d = x; upd(); });
    $('hl-slat').addEventListener('change', (e) => { st.slat = e.target.checked; upd(); });
    const v1 = ASL.view(cvs, drawCurve), v2 = ASL.view($('hl-foil'), drawFoil);
    const base = curve({ type: 'none', d: 0, slat: false });
    let cur = base;
    function upd() {
      $('hl-d').disabled = st.type === 'none';
      cur = curve(st);
      const d = (x, x0, dp, unit = '') => { const v = x - x0; return Math.abs(v) < 0.005 ? '<span class="trend-same">unchanged</span>' : `<span class="${v > 0 ? 'c-inc' : 'c-dec'}">${v > 0 ? '↑ +' : '↓ −'}${Math.abs(v).toFixed(dp)}${unit}</span>`; };
      S.readouts($('hl-read'), [
        ['c<sub>l,max</sub>', `${cur.clmax.toFixed(2)} ${d(cur.clmax, base.clmax, 2)}`],
        ['Stall angle α<sub>stall</sub>', `${cur.astall.toFixed(1)}° ${d(cur.astall, base.astall, 1, '°')}`],
        ['Zero-lift angle α<sub>L=0</sub>', `${cur.al0.toFixed(1)}° ${d(cur.al0, base.al0, 1, '°')}`],
        ['Stall speed (∝ 1/√c<sub>l,max</sub>)', `${(Math.sqrt(base.clmax / cur.clmax) * 100).toFixed(0)}% of clean`],
        ['c<sub>l</sub> at α = 4°', `${cur.cl(4).toFixed(2)} (clean ${base.cl(4).toFixed(2)})`],
      ]);
      const flap = st.type !== 'none', pill = $('hl-pill');
      if (flap && st.slat) S.pill(pill, 'stable', 'Flap + slat: up and to the left, and stretched to a higher stall angle');
      else if (flap) S.pill(pill, 'stable', 'Trailing-edge flap: the curve shifts up and to the left');
      else if (st.slat) S.pill(pill, 'stable', 'Leading-edge slat: the same curve, extended to a higher stall angle');
      else S.pill(pill, 'neutral', 'Clean wing section');
      v1.invalidate(); v2.invalidate();
    }
    function drawCurve(ctx, w, h) {
      const px = 44, py = 12, pw = w - px - 12, ph = h - py - 30;
      const pts = (c) => { const out = []; for (let a = -16; a <= Math.min(30, c.astall + 5); a += 0.25) out.push([a, c.cl(a)]); return out; };
      ASL.chart(ctx, {
        x: px, y: py, w: pw, h: ph, xr: [-16, 30], yr: [-0.5, 4.1], xZero: true, xTicks: [-10, 0, 10, 20, 30], yTicks: [0, 1, 2, 3, 4],
        xLabel: 'angle of attack α (deg)', yLabel: 'section lift coefficient c_l', yFmt: (v) => v.toFixed(0),
        series: [{ pts: pts(base), color: ASL.rgba('--ink', 0.45), width: 2, dash: [6, 5] }, { pts: pts(cur), color: ASL.tok('--ink'), width: 2.8 }],
        after: (c, X, Y) => {
          c.font = ASL.font(10, 'mono', 700);
          const dot = (a, y, col, txt, dx, dy, al) => { c.fillStyle = col; c.beginPath(); c.arc(X(a), Y(y), 4.5, 0, 2 * Math.PI); c.fill(); c.textAlign = al; c.fillText(txt, X(a) + dx, Y(y) + dy); };
          dot(cur.astall, cur.clmax, ASL.tok('--accent'), `c_l,max ${cur.clmax.toFixed(2)} at ${cur.astall.toFixed(0)}°`, 0, -10, cur.astall > 18 ? 'right' : 'center');
          dot(cur.al0, 0, ASL.tok('--ind'), `α_L=0 ${cur.al0.toFixed(1)}°`, -7, 16, 'right');
          c.fillStyle = ASL.tok('--ink-3'); c.font = ASL.font(10, 'mono', 400); c.textAlign = 'right'; c.fillText('dashed: clean section', px + pw - 6, py + ph - 20);
        },
      });
    }
    function drawFoil(ctx, w, h) {
      const sh = A.nacaShape(0.02, 0.4, 0.12, 50), cL = w * 0.6, x0 = w * 0.16, y0 = h * 0.5, X = (x) => x0 + x * cL, Y = (y) => y0 - y * cL;
      const flap = st.type !== 'none', d = flap ? st.d * DEG : 0, xh = 0.72, fill = ASL.tok('--plane-wing'), edge = ASL.tok('--plane-edge');
      const poly = (pts, f) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.closePath(); ctx.fillStyle = f || fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 1.2; ctx.stroke(); };
      const cutLo = st.slat ? 0.1 : 0, up = sh.up.filter((p) => p[0] >= cutLo && p[0] <= (flap ? xh : 1)), lo = sh.lo.filter((p) => p[0] >= cutLo && p[0] <= (flap ? xh : 1));
      if (st.type === 'split') poly(sh.up.concat(sh.lo.slice().reverse())); // a split flap leaves the upper surface alone
      else poly(up.concat(lo.slice().reverse()));
      if (flap) {
        const shift = st.type === 'fowler' ? 0.12 * (st.d / 40) : st.type === 'slotted' ? 0.03 : 0, drop = st.type === 'fowler' || st.type === 'slotted' ? 0.012 : 0;
        const rot = ([x, y]) => { const dx = x - xh, dy = y; return [xh + shift + dx * Math.cos(d) + dy * Math.sin(d), -drop + dy * Math.cos(d) - dx * Math.sin(d)]; };
        const fu = sh.up.filter((p) => p[0] >= xh), fl = sh.lo.filter((p) => p[0] >= xh);
        if (st.type === 'split') poly([[xh, sh.lo.find((p) => p[0] >= xh)[1]], ...fl.map(rot)].concat([[1, 0]].map(rot)), ASL.tok('--surface-3'));
        else poly(fu.map(rot).concat(fl.slice().reverse().map(rot)));
        if (shift) { // air through the slot energizes the upper-surface boundary layer
          const a = rot([xh - 0.005, -0.03]), b = rot([xh + 0.03, 0.05]);
          ASL.arrow(ctx, X(a[0] - shift - 0.03), Y(a[1] - 0.02), X(b[0] - shift * 0.4), Y(b[1] + 0.02), ASL.tok('--accent'), 2, 7);
        }
      }
      if (st.slat) {
        const su = sh.up.filter((p) => p[0] <= 0.1), slo = sh.lo.filter((p) => p[0] <= 0.1);
        const mv = ([x, y]) => [x - 0.07 + (x - 0.05) * 0.0, y - 0.045];
        poly(su.map(mv).reverse().concat(slo.map(mv)));
        ASL.arrow(ctx, X(0.0), Y(-0.07), X(0.085), Y(0.075), ASL.tok('--accent'), 2, 7);
      }
      ctx.font = ASL.font(10, 'mono', 700); ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'center';
      const lab = [];
      if (st.slat) lab.push('slat: slot feeds fast air to the upper surface at the nose');
      if (flap) lab.push(`${FLAP[st.type][0].toLowerCase()} at ${st.d}°: more camber` + (st.type === 'fowler' ? ' and more wing area' : st.type === 'slotted' ? ', slot re-energizes the boundary layer' : ''));
      if (!lab.length) lab.push('clean section: low camber, good for high speed');
      lab.forEach((t, i) => ctx.fillText(t, w / 2, h - 8 - (lab.length - 1 - i) * 14));
    }
    upd();
  })();
})();
