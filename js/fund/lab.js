/* Fundamentals Lab: shared helpers, the density-altitude explorer and the stream tube
   (continuity + Bernoulli) explorer. Atmosphere values are the Supplemental Data Package tables in js/aero/data.js. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const F = (ASL.fund = {});
  const $ = (id) => document.getElementById(id);
  const R_ENG = 1716, GAMMA = 1.4; // ft·lb/(slug·°R)
  const n0 = (x) => Math.round(x).toLocaleString('en-US');

  F.html = (t) => t
    .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
    .replace(/([A-Za-zαβδηρσθμΛ∞)ṁẆ])_\{([^}]+)\}/g, '$1<sub>$2</sub>')
    .replace(/([A-Za-zαβδηρσθμΛ∞)ṁẆ])_([A-Za-z0-9]+(?:,[A-Za-z0-9]+)?)/g, '$1<sub>$2</sub>');
  F.readouts = (el, rows) => { el.innerHTML = rows.map(([k, v, cls]) => `<div class="readout${cls ? ' ' + cls : ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join(''); };
  F.scroll = (id) => $(id).scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  const pill = (el, cls, txt) => { el.className = 'pill ' + cls; el.innerHTML = txt; };

  /* altitude on the standard day that has this density (ft); null if denser than sea level */
  F.densityAlt = (rho) => {
    if (rho > A.atmEng(0).rho) return null;
    let lo = 0, hi = 60000;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (A.atmEng(m).rho > rho) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };

  /* ---------------- density-altitude explorer ---------------- */
  (function () {
    const cvs = $('at-canvas');
    if (!cvs) return;
    const st = { h: 6000, t: 105 };
    const hEl = $('at-h'), tEl = $('at-t');
    const stdF = (h) => A.atmEng(h).T - 459.67;
    const calc = () => {
      const s = A.atmEng(st.h), T = st.t + 459.67, rho = s.P / (R_ENG * T);
      return { s, T, rho, hd: F.densityAlt(rho), a: Math.sqrt(GAMMA * R_ENG * T) };
    };
    const vw = ASL.view(cvs, (ctx, w, h) => {
      const c = calc(), px = 58, py = 12, pw = w - px - 14, ph = h - py - 34, pts = [];
      for (let x = 0; x <= 17000; x += 500) pts.push([x, A.atmEng(x).rho * 1000]);
      ASL.chart(ctx, {
        x: px, y: py, w: pw, h: ph, xr: [0, 17000], yr: [1.3, 2.9], xTicks: [0, 4000, 8000, 12000, 16000], xFmt: (v) => n0(v), yFmt: (v) => v.toFixed(1),
        xLabel: 'altitude on a standard day (ft)', yLabel: 'density (×10⁻³ slug/ft³)',
        series: [{ pts, color: ASL.tok('--ink'), width: 2.6 }],
        after: (g, X, Y) => {
          const acc = ASL.tok('--accent'), r = ASL.clamp(c.rho * 1000, 1.3, 2.9), hd = c.hd == null ? 0 : Math.min(c.hd, 17000);
          g.save();
          g.setLineDash([5, 4]); g.lineWidth = 1.6; g.strokeStyle = acc;
          g.beginPath(); g.moveTo(X(st.h), Y(r)); g.lineTo(X(hd), Y(r)); if (c.hd != null) g.lineTo(X(hd), py + ph); g.stroke();
          g.setLineDash([]);
          // standard-day point at this altitude
          g.fillStyle = ASL.tok('--surface'); g.strokeStyle = ASL.tok('--ink'); g.lineWidth = 2;
          g.beginPath(); g.arc(X(st.h), Y(c.s.rho * 1000), 4.5, 0, 2 * Math.PI); g.fill(); g.stroke();
          // today's air
          g.fillStyle = acc; g.beginPath(); g.arc(X(st.h), Y(r), 5.5, 0, 2 * Math.PI); g.fill();
          if (c.hd != null) { g.beginPath(); g.arc(X(hd), Y(r), 4, 0, 2 * Math.PI); g.fill(); }
          g.font = ASL.font(10.5, 'mono', 700); g.fillStyle = acc;
          const below = c.rho < c.s.rho;
          g.textAlign = X(st.h) > px + pw * 0.6 ? 'right' : 'left';
          g.fillText('today', X(st.h) + (g.textAlign === 'right' ? -9 : 9), Y(r) + (below ? 14 : -8));
          // keep the "standard day" label on the clear side of the curve: above-right, or below-left
          g.fillStyle = ASL.tok('--ink-2'); g.font = ASL.font(10.5);
          const rightSide = below ? X(st.h) < px + pw * 0.75 : X(st.h) < px + 95;
          g.textAlign = rightSide ? 'left' : 'right';
          g.fillText('standard day', X(st.h) + (rightSide ? 9 : -9), Y(c.s.rho * 1000) + (below ? -8 : 15));
          g.restore();
        },
      });
    });
    function upd() {
      const c = calc(), dStd = (c.rho / c.s.rho - 1) * 100, vUp = (Math.sqrt(c.s.rho / c.rho) - 1) * 100, vSL = (Math.sqrt(A.atmEng(0).rho / c.rho) - 1) * 100;
      hEl.value = st.h; tEl.value = st.t;
      $('at-h-out').textContent = `${n0(st.h)} ft`;
      $('at-t-out').textContent = `${st.t}°F (standard here: ${Math.round(stdF(st.h))}°F)`;
      const hdTxt = c.hd == null ? 'below sea level' : `${n0(Math.round(c.hd / 100) * 100)} ft`;
      F.readouts($('at-read'), [
        ['Pressure (from the table)', `${n0(c.s.P)} lb/ft²`],
        ['Temperature', `${c.T.toFixed(1)} °R`],
        ['Density ρ = P/(RT)', `${c.rho.toFixed(6)} slug/ft³`, 'acc'],
        ['Compared with a standard day here', `${dStd >= 0 ? '+' : '−'}${Math.abs(dStd).toFixed(1)}%`, dStd < -0.5 ? 'bad' : ''],
        ['Density altitude', hdTxt, 'acc'],
        ['Liftoff true airspeed vs standard day here', `${vUp >= 0 ? '+' : '−'}${Math.abs(vUp).toFixed(1)}%`],
        ['Liftoff true airspeed vs sea level', `${vSL >= 0 ? '+' : '−'}${Math.abs(vSL).toFixed(1)}%`],
        ['Speed of sound √(γRT)', `${n0(c.a)} ft/s`],
      ]);
      const d = c.hd == null ? null : c.hd - st.h;
      $('at-note').innerHTML = d == null ? 'Colder than standard by enough that the air is denser than sea-level standard air. The airplane performs better than the book sea-level numbers.'
        : Math.abs(d) < 150 ? 'This is the standard-day temperature for this altitude, so density altitude equals pressure altitude.'
        : d > 0 ? `Hotter than standard: the air is thinner than a standard day at ${n0(st.h)} ft. The airplane behaves as if the runway were at <b>${hdTxt}</b>: longer takeoff roll, slower climb.`
        : `Colder than standard: the air is denser than a standard day at ${n0(st.h)} ft. The airplane behaves as if the runway were lower, at <b>${hdTxt}</b>.`;
      vw.invalidate();
    }
    hEl.addEventListener('input', () => { st.h = +hEl.value; upd(); });
    tEl.addEventListener('input', () => { st.t = +tEl.value; upd(); });
    $('at-std').addEventListener('click', () => { st.t = Math.round(stdF(st.h)); upd(); });
    F.loadAtm = (spec) => { const [h, t] = spec.split(':').map(Number); st.h = h; st.t = t; upd(); F.scroll('atmos'); };
    for (const b of document.querySelectorAll('[data-atm]')) b.addEventListener('click', () => { const [h, t] = b.dataset.atm.split(':').map(Number); st.h = h; st.t = t; upd(); });
    upd();
  })();

  /* ---------------- stream tube: continuity + Bernoulli ---------------- */
  (function () {
    const cvs = $('st-canvas'), bars = $('st-bars');
    if (!cvs || !bars) return;
    const st = { ar: 0.25, v1: 12, h: 0 };
    const arEl = $('st-ar'), vEl = $('st-v'), hEl = $('st-h');
    const calc = () => {
      const s = A.atmSI(st.h), v2 = st.v1 / st.ar, q1 = 0.5 * s.rho * st.v1 ** 2, q2 = 0.5 * s.rho * v2 ** 2, p0 = s.P + q1;
      return { s, v2, q1, q2, p0, p1: s.P, p2: p0 - q2, m2: v2 / s.a, m1: st.v1 / s.a };
    };
    const duct = ASL.view(cvs, (ctx, w, h) => {
      const c = calc(), x0 = 34, x1 = w - 34, cy = h / 2 + 8, H = h / 2 - 34;
      const h1 = st.ar <= 1 ? H : H / st.ar, h2 = st.ar <= 1 ? H * st.ar : H;
      const hh = (t) => (t < 0.3 ? h1 : t > 0.7 ? h2 : h1 + (h2 - h1) * (0.5 - 0.5 * Math.cos(((t - 0.3) / 0.4) * Math.PI)));
      const X = (t) => x0 + (x1 - x0) * t;
      const line = (f, color, width) => { ctx.beginPath(); for (let t = 0; t <= 1.0001; t += 0.02) { const y = cy + f * hh(t); t === 0 ? ctx.moveTo(X(t), y) : ctx.lineTo(X(t), y); } ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); };
      // fill
      ctx.beginPath(); for (let t = 0; t <= 1.0001; t += 0.02) ctx.lineTo(X(t), cy - hh(t)); for (let t = 1; t >= -0.0001; t -= 0.02) ctx.lineTo(X(t), cy + hh(t)); ctx.closePath();
      ctx.fillStyle = ASL.rgba('--accent', 0.07); ctx.fill();
      for (const f of [-0.66, -0.33, 0, 0.33, 0.66]) line(f, ASL.rgba('--accent', 0.45), 1.3);
      line(-1, ASL.tok('--ink'), 3.5); line(1, ASL.tok('--ink'), 3.5);
      // station markers and velocity arrows
      const vmax = Math.max(st.v1, c.v2), L = (x1 - x0) * 0.2;
      ctx.font = ASL.font(11, 'mono', 700); ctx.textAlign = 'center';
      for (const [t, v, name] of [[0.15, st.v1, 'Station 1'], [0.85, c.v2, 'Station 2']]) {
        const len = Math.max(10, (L * v) / vmax), x = X(t);
        ctx.setLineDash([3, 3]); ctx.strokeStyle = ASL.tok('--ink-3'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, cy - hh(t)); ctx.lineTo(x, cy + hh(t)); ctx.stroke(); ctx.setLineDash([]);
        ASL.arrow(ctx, x - len / 2, cy, x + len / 2, cy, ASL.tok('--accent'), 3.2, 9);
        ctx.fillStyle = ASL.tok('--ink'); ctx.fillText(name, x, 14);
        ctx.fillStyle = ASL.tok('--accent'); ctx.fillText(`V = ${v.toFixed(1)} m/s`, x, h - 6);
      }
    });
    const bar = ASL.view(bars, (ctx, w, h) => {
      const c = calc(), top = 30, bot = h - 48, Hh = bot - top, span = 1.35 * Math.max(c.q1, c.q2, 1);
      const bw = Math.min(84, w * 0.17), xs = [w * 0.19, w * 0.5, w * 0.81];
      const Y = (p) => bot - ((p - (c.p0 - span)) / span) * Hh;
      const ind = ASL.tok('--ind'), par = ASL.tok('--par');
      const rows = [['Station 1', c.p1, c.q1], ['Station 2', c.p2, c.q2], ['Stagnation, V = 0', c.p0, 0]];
      ctx.textAlign = 'center';
      rows.forEach(([name, p, q], i) => {
        const x = xs[i] - bw / 2, yp = Y(p);
        ctx.fillStyle = ind; ctx.fillRect(x, yp, bw, bot - yp);
        if (q > 0) { ctx.fillStyle = par; ctx.fillRect(x, top, bw, Math.max(1.5, yp - top)); }
        // broken-axis mark at the foot of each bar
        ctx.strokeStyle = ASL.tok('--surface'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 2, bot - 9); ctx.lineTo(x + bw * 0.25, bot - 14); ctx.lineTo(x + bw * 0.5, bot - 9); ctx.lineTo(x + bw * 0.75, bot - 14); ctx.lineTo(x + bw + 2, bot - 9); ctx.stroke();
        ctx.font = ASL.font(10.5, 'mono', 700); ctx.fillStyle = ASL.tok('--ink'); ctx.fillText(name, xs[i], bot + 13);
        ctx.font = ASL.font(10.5); ctx.fillStyle = ind; ctx.fillText(`static ${n0(p)}`, xs[i], bot + 27);
        ctx.fillStyle = par; ctx.fillText(`dynamic ${n0(q)}`, xs[i], bot + 41);
      });
      ctx.setLineDash([6, 4]); ctx.strokeStyle = ASL.tok('--ink'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(8, top); ctx.lineTo(w - 8, top); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = ASL.font(10.5, 'mono', 700); ctx.fillStyle = ASL.tok('--ink'); ctx.textAlign = 'left';
      ctx.fillText(`total pressure P₀ = ${n0(c.p0)} Pa at every station`, 8, top - 9);
    });
    function upd() {
      const c = calc();
      arEl.value = st.ar; vEl.value = st.v1; hEl.value = st.h;
      $('st-ar-out').textContent = `A₂ = ${st.ar.toFixed(st.ar * 100 % 1 ? 3 : 2)} × A₁`;
      $('st-v-out').textContent = `${st.v1.toFixed(st.v1 % 1 ? 2 : 0)} m/s`;
      $('st-h-out').textContent = `${st.h} km · ρ = ${c.s.rho.toFixed(4)} kg/m³`;
      F.readouts($('st-read'), [
        ['Velocity at 2 (continuity)', `${c.v2.toFixed(1)} m/s`, 'acc'],
        ['Static pressure at 1', `${n0(c.p1)} Pa`],
        ['Static pressure at 2 (Bernoulli)', `${n0(c.p2)} Pa`, 'acc'],
        ['Change in static pressure', `${c.p2 - c.p1 >= 0 ? '+' : '−'}${n0(Math.abs(c.p2 - c.p1))} Pa`],
        ['Dynamic pressure at 1', `${n0(c.q1)} Pa`],
        ['Dynamic pressure at 2', `${n0(c.q2)} Pa`],
        ['Mass flow per m² of A₁', `${(c.s.rho * st.v1).toFixed(2)} kg/s (same at 2)`],
        ['Mach number at 2', c.m2.toFixed(2), Math.max(c.m1, c.m2) > 0.3 ? 'bad' : ''],
      ]);
      const mm = Math.max(c.m1, c.m2);
      pill($('st-pill'), mm > 0.3 ? 'unstable' : 'stable', mm > 0.3 ? `Mach ${mm.toFixed(2)}: above 0.3, so “incompressible” no longer holds` : `Mach ${mm.toFixed(2)}: incompressible is a fair assumption`);
      const k = 1 / st.ar;
      $('st-note').innerHTML = st.ar === 1 ? 'Same area, same velocity, same pressure.'
        : `Area × ${st.ar.toFixed(2)} → velocity × ${k.toFixed(2)} (continuity) → dynamic pressure × ${(k * k).toFixed(2)}. Total pressure cannot change, so static pressure ${k > 1 ? 'falls' : 'rises'} by the amount dynamic pressure ${k > 1 ? 'rises' : 'falls'} (Bernoulli).`
        + (mm > 0.3 ? ' <b>These numbers are now wrong:</b> above Mach 0.3 the density changes and you cannot cancel ρ.' : '');
      duct.invalidate(); bar.invalidate();
    }
    arEl.addEventListener('input', () => { st.ar = +arEl.value; upd(); });
    vEl.addEventListener('input', () => { st.v1 = +vEl.value; upd(); });
    hEl.addEventListener('input', () => { st.h = +hEl.value; upd(); });
    F.loadTube = (spec) => { const [ar, v, h] = spec.split(':').map(Number); st.ar = ar; st.v1 = v; st.h = h; upd(); F.scroll('continuity'); };
    upd();
  })();
})();
