/* Shared helpers: theme tokens, canvas views + animation loop, charts,
   small linear-algebra kit (characteristic polynomial, polynomial roots, RK4). */
(function () {
  'use strict';
  const ASL = (window.ASL = window.ASL || {});
  const DEG = Math.PI / 180;
  ASL.DEG = DEG;
  ASL.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  ASL.lerp = (a, b, t) => a + (b - a) * t;
  ASL.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- number formatting (true minus sign) ---------- */
  ASL.fmt = function (x, d = 1, plus = false) {
    if (!isFinite(x)) return '—';
    const s = Math.abs(x).toFixed(d);
    if (Number(s) === 0) return (0).toFixed(d);
    return (x < 0 ? '−' : plus ? '+' : '') + s;
  };

  /* ---------- theme tokens ---------- */
  const tokCache = new Map();
  ASL.tok = function (name) {
    let v = tokCache.get(name);
    if (v === undefined) {
      v = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888888';
      tokCache.set(name, v);
    }
    return v;
  };
  ASL.rgb = function (hex) {
    let h = String(hex).trim();
    if (h.startsWith('rgb')) {
      const m = h.match(/[\d.]+/g) || [0, 0, 0];
      return [+m[0], +m[1], +m[2]];
    }
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  ASL.rgba = (name, a) => {
    const [r, g, b] = ASL.rgb(ASL.tok(name));
    return `rgba(${r},${g},${b},${a})`;
  };
  ASL.shade = (name, k) => {
    const [r, g, b] = ASL.rgb(ASL.tok(name));
    return `rgb(${Math.round(ASL.clamp(r * k, 0, 255))},${Math.round(ASL.clamp(g * k, 0, 255))},${Math.round(ASL.clamp(b * k, 0, 255))})`;
  };

  /* ---------- canvas views + one shared animation loop ---------- */
  const views = [];
  ASL.view = function (canvas, draw) {
    const v = { canvas, ctx: canvas.getContext('2d'), w: 0, h: 0, dpr: 1, draw, dirty: true, visible: true, animating: false, tick: null };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, r.width), h = Math.max(1, r.height);
      if (w === v.w && h === v.h && dpr === v.dpr) return;
      v.w = w; v.h = h; v.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      v.dirty = true;
    };
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    window.addEventListener('resize', resize);
    resize();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => {
        for (const e of es) v.visible = e.isIntersecting;
        if (v.visible) v.dirty = true;
      }, { rootMargin: '120px' }).observe(canvas);
    }
    v.invalidate = () => { v.dirty = true; };
    views.push(v);
    return v;
  };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    for (const v of views) {
      if (!v.visible || v.w < 2) continue;
      if (v.animating && v.tick) { v.tick(dt); v.dirty = true; }
      if (!v.dirty) continue;
      v.dirty = false;
      const ctx = v.ctx;
      ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
      ctx.clearRect(0, 0, v.w, v.h);
      try { v.draw(ctx, v.w, v.h); } catch (err) { console.error(err); }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function themeChanged() { tokCache.clear(); for (const v of views) v.dirty = true; }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themeChanged);
  new MutationObserver(themeChanged).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(themeChanged);

  /* ---------- drawing helpers ---------- */
  ASL.font = (px, kind = 'mono', weight = 400) => {
    const fam = kind === 'mono' ? '"B612 Mono", ui-monospace, Menlo, monospace'
      : kind === 'display' ? '"B612", system-ui, sans-serif'
        : '"Atkinson Hyperlegible", system-ui, sans-serif';
    return `${weight} ${px}px ${fam}`;
  };

  ASL.arrow = function (ctx, x1, y1, x2, y2, color, width = 2, head = 8) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    if (L < 0.5) return;
    const ux = dx / L, uy = dy / L;
    const hl = Math.min(head, L * 0.6);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - ux * hl * 0.6, y2 - uy * hl * 0.6); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hl * 0.5, y2 - uy * hl + ux * hl * 0.5);
    ctx.lineTo(x2 - ux * hl + uy * hl * 0.5, y2 - uy * hl - ux * hl * 0.5);
    ctx.closePath(); ctx.fill();
  };

  // Circular arc with arrowhead; dir = +1 clockwise on screen, -1 counter-clockwise.
  ASL.arcArrow = function (ctx, cx, cy, r, a0, sweep, dir, color, width = 2.5) {
    const a1 = a0 + dir * sweep;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1, dir < 0); ctx.stroke();
    const ex = cx + r * Math.cos(a1), ey = cy + r * Math.sin(a1);
    const tx = -Math.sin(a1) * dir, ty = Math.cos(a1) * dir; // tangent in direction of travel
    const hl = 9;
    ctx.beginPath();
    ctx.moveTo(ex + tx * hl * 0.7, ey + ty * hl * 0.7);
    ctx.lineTo(ex - tx * hl * 0.5 + ty * hl * 0.55, ey - ty * hl * 0.5 - tx * hl * 0.55);
    ctx.lineTo(ex - tx * hl * 0.5 - ty * hl * 0.55, ey - ty * hl * 0.5 + tx * hl * 0.55);
    ctx.closePath(); ctx.fill();
  };

  ASL.niceTicks = function (min, max, count = 5) {
    const span = max - min;
    if (!(span > 0)) return [min];
    const step0 = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const norm = step0 / mag;
    const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    const out = [];
    for (let t = Math.ceil(min / step - 1e-9) * step; t <= max + 1e-9; t += step) out.push(Math.abs(t) < step * 1e-6 ? 0 : t);
    return out;
  };

  /* Generic x-y chart into a box. series: [{pts:[[x,y],...], color, width, dash, fill}] */
  ASL.chart = function (ctx, o) {
    const { x, y, w, h, xr, yr } = o;
    const X = (v) => x + ((v - xr[0]) / (xr[1] - xr[0])) * w;
    const Y = (v) => y + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
    ctx.save();
    ctx.font = ASL.font(10);
    ctx.fillStyle = ASL.tok('--ink-3');
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.18);
    ctx.lineWidth = 1;
    const xt = o.xTicks || ASL.niceTicks(xr[0], xr[1], o.xCount || 5);
    const yt = o.yTicks || ASL.niceTicks(yr[0], yr[1], o.yCount || 4);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (const t of xt) {
      const px = X(t);
      if (px < x - 0.5 || px > x + w + 0.5) continue;
      ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke();
      if (!o.hideXLabels) ctx.fillText((o.xFmt || ((v) => ASL.fmt(v, Math.abs(v) < 10 && v % 1 ? 1 : 0)))(t), px, y + h + 4);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (const t of yt) {
      const py = Y(t);
      if (py < y - 0.5 || py > y + h + 0.5) continue;
      ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke();
      ctx.fillText((o.yFmt || ((v) => ASL.fmt(v, Math.abs(v) < 1 && v !== 0 ? 2 : 0)))(t), x - 5, py);
    }
    // zero line
    if (yr[0] < 0 && yr[1] > 0) {
      ctx.strokeStyle = ASL.rgba('--ink-2', 0.55);
      ctx.beginPath(); ctx.moveTo(x, Y(0)); ctx.lineTo(x + w, Y(0)); ctx.stroke();
    }
    if (o.xZero && xr[0] < 0 && xr[1] > 0) {
      ctx.strokeStyle = ASL.rgba('--ink-2', 0.55);
      ctx.beginPath(); ctx.moveTo(X(0), y); ctx.lineTo(X(0), y + h); ctx.stroke();
    }
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (o.before) o.before(ctx, X, Y);
    for (const s of o.series || []) {
      if (!s.pts || s.pts.length < 2) continue;
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.setLineDash(s.dash || []);
      ctx.beginPath();
      let pen = false;
      for (const [px, py] of s.pts) {
        if (!isFinite(py)) { pen = false; continue; }
        const sx = X(px), sy = Y(ASL.clamp(py, yr[0] - (yr[1] - yr[0]), yr[1] + (yr[1] - yr[0])));
        if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (o.after) o.after(ctx, X, Y);
    ctx.restore();
    // axis labels
    ctx.save();
    ctx.fillStyle = ASL.tok('--ink-2');
    ctx.font = ASL.font(10.5);
    if (o.xLabel) { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(o.xLabel, x + w, y + h - 3); }
    if (o.yLabel) { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(o.yLabel, x + 5, y + 3); }
    ctx.restore();
    return { X, Y };
  };

  /* ---------- UI helpers ---------- */
  ASL.seg = function (el, onChange) {
    const btns = [...el.querySelectorAll('button')];
    const set = (val, fire = true) => {
      for (const b of btns) b.setAttribute('aria-pressed', String(b.dataset.value === val));
      if (fire) onChange(val);
    };
    for (const b of btns) b.addEventListener('click', () => set(b.dataset.value));
    return { set, get: () => (btns.find((b) => b.getAttribute('aria-pressed') === 'true') || btns[0]).dataset.value };
  };
  ASL.range = function (id, fmt, onInput) {
    const el = document.getElementById(id);
    const out = document.getElementById(id + '-out');
    const upd = () => { if (out) out.textContent = fmt(+el.value); };
    el.addEventListener('input', () => { upd(); onInput(+el.value); });
    upd();
    return {
      el,
      get: () => +el.value,
      set: (v) => { el.value = v; upd(); },
    };
  };

  /* Pointer drag helper for orbiting 3D views. */
  ASL.orbit = function (canvas, state, onChange) {
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, az: state.az, el: state.el, type: e.pointerType };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      state.az = drag.az + (e.clientX - drag.x) * 0.008;
      if (drag.type !== 'touch') state.el = ASL.clamp(drag.el + (e.clientY - drag.y) * 0.006, -0.15, 1.35);
      onChange();
    });
    const end = () => { drag = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  };

  /* ---------- linear algebra ---------- */
  ASL.matmul = function (A, B) {
    const n = A.length, m = B[0].length, k = B.length;
    const C = [];
    for (let i = 0; i < n; i++) {
      const row = new Array(m).fill(0);
      for (let l = 0; l < k; l++) { const a = A[i][l]; if (a) for (let j = 0; j < m; j++) row[j] += a * B[l][j]; }
      C.push(row);
    }
    return C;
  };
  // Faddeev–LeVerrier: returns monic coefficients [1, c1, ..., cn] of det(sI - A)
  ASL.charpoly = function (A) {
    const n = A.length;
    let M = A.map((r) => r.map(() => 0));
    const c = [1];
    for (let k = 1; k <= n; k++) {
      const AM = ASL.matmul(A, M);
      M = AM.map((r, i) => r.map((v, j) => v + (i === j ? c[k - 1] : 0)));
      const AMk = ASL.matmul(A, M);
      let tr = 0; for (let i = 0; i < n; i++) tr += AMk[i][i];
      c.push(-tr / k);
    }
    return c;
  };
  // Durand–Kerner roots of a monic polynomial; returns [[re, im], ...]
  ASL.roots = function (c) {
    const n = c.length - 1;
    let R = 0;
    for (let k = 1; k <= n; k++) R = Math.max(R, Math.pow(Math.abs(c[k]), 1 / k));
    R = Math.max(1, 2 * R);
    let z = [];
    for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n + 0.4; z.push([R * Math.cos(a), R * Math.sin(a)]); }
    for (let it = 0; it < 600; it++) {
      let maxd = 0;
      for (let i = 0; i < n; i++) {
        let pr = 1, pi = 0;
        for (let k = 1; k <= n; k++) { const nr = pr * z[i][0] - pi * z[i][1] + c[k]; pi = pr * z[i][1] + pi * z[i][0]; pr = nr; }
        let qr = 1, qi = 0;
        for (let j = 0; j < n; j++) {
          if (j === i) continue;
          const dr = z[i][0] - z[j][0], di = z[i][1] - z[j][1];
          const nr = qr * dr - qi * di; qi = qr * di + qi * dr; qr = nr;
        }
        const d = qr * qr + qi * qi || 1e-30;
        const wr = (pr * qr + pi * qi) / d, wi = (pi * qr - pr * qi) / d;
        z[i] = [z[i][0] - wr, z[i][1] - wi];
        maxd = Math.max(maxd, Math.hypot(wr, wi));
      }
      if (maxd < 1e-13) break;
    }
    // clean tiny imaginary parts
    return z.map(([r, i]) => [r, Math.abs(i) < 1e-7 * Math.max(1, Math.abs(r)) ? 0 : i]);
  };
  // Classic RK4 step for x' = f(t, x)
  ASL.rk4 = function (f, t, x, h) {
    const add = (a, b, s) => a.map((v, i) => v + b[i] * s);
    const k1 = f(t, x);
    const k2 = f(t + h / 2, add(x, k1, h / 2));
    const k3 = f(t + h / 2, add(x, k2, h / 2));
    const k4 = f(t + h, add(x, k3, h));
    return x.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  };
})();
