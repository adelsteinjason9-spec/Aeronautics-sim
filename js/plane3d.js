/* Tiny flat-shaded 3D renderer for a parametric light airplane.
   Body axes: x forward, y right wing, z down (standard aero convention).
   Attitude uses 3-2-1 Euler angles (yaw psi, pitch theta, roll phi). */
(function () {
  'use strict';
  const ASL = window.ASL;
  const DEG = ASL.DEG;
  const { sin, cos, tan, sqrt } = Math;

  // Fuselage stations: [x, half-width, half-height, z-center]
  const STATIONS = [
    [4.35, 0.03, 0.03, 0.06],
    [3.95, 0.3, 0.32, 0.05],
    [3.0, 0.52, 0.58, 0.02],
    [1.6, 0.58, 0.68, -0.02],
    [0.0, 0.56, 0.62, 0.0],
    [-2.0, 0.4, 0.46, -0.08],
    [-4.2, 0.2, 0.25, -0.2],
    [-5.25, 0.09, 0.13, -0.26],
  ];

  function build(cfg) {
    const c = Object.assign({ gamma: 5, pos: 'low', sweep: 0, fin: 1, da: 0, de: 0, dr: 0 }, cfg);
    const polys = [];
    const add = (pts, role) => polys.push({ pts, role });

    // ---- fuselage (elliptic lofted rings)
    const N = 10;
    const rings = STATIONS.map(([x, hw, hh, zc]) => {
      const r = [];
      for (let k = 0; k < N; k++) {
        const a = (k / N) * 2 * Math.PI;
        r.push([x, hw * cos(a), zc + hh * sin(a)]);
      }
      return r;
    });
    for (let i = 0; i < rings.length - 1; i++) {
      for (let k = 0; k < N; k++) {
        const k2 = (k + 1) % N;
        const a1 = (k / N) * 2 * Math.PI, a2 = (k2 / N) * 2 * Math.PI;
        const top = sin(a1) < -0.5 && sin(a2) < -0.5;
        const role = i === 2 && top ? 'glass' : 'fus';
        add([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]], role);
      }
    }
    add(rings[rings.length - 1].slice(), 'fus');

    // ---- wing
    const s = 5.4, cr = 1.75, ct = 1.0, xLEr = 0.95;
    const yr = c.pos === 'mid' ? 0.5 : 0.0;
    const zr = { high: -0.66, mid: 0.0, low: 0.6 }[c.pos];
    const G = c.gamma * DEG, L = c.sweep * DEG;
    const span = s - yr;
    const qcR = xLEr - 0.25 * cr;
    const qcT = qcR - span * tan(L);
    const wp = (side, eta, xc) => {
      const ch = cr + (ct - cr) * eta;
      const qc = qcR + (qcT - qcR) * eta;
      const xle = qc + 0.25 * ch;
      return [xle - xc * ch, side * (yr + eta * span), zr - eta * span * tan(G)];
    };
    const HINGE = 0.72, AIL0 = 0.55;
    for (const side of [1, -1]) {
      add([wp(side, 0, 0), wp(side, 0.2, 0), wp(side, 0.2, 1), wp(side, 0, 1)], 'wing');
      add([wp(side, 0.2, 0), wp(side, AIL0, 0), wp(side, AIL0, 1), wp(side, 0.2, 1)], 'wing');
      add([wp(side, AIL0, 0), wp(side, 1, 0), wp(side, 1, HINGE), wp(side, AIL0, HINGE)], 'wing');
      // aileron: positive da = right-roll command -> right TE up, left TE down
      const d = (side > 0 ? -c.da : c.da) * DEG;
      const nrm = [0, side * sin(G), cos(G)];
      const defl = (h, t) => {
        const len = h[0] - t[0];
        return [h[0] - len * cos(d), h[1] + nrm[1] * len * sin(d), h[2] + nrm[2] * len * sin(d)];
      };
      const h1 = wp(side, AIL0, HINGE), h2 = wp(side, 1, HINGE);
      add([h1, h2, defl(h2, wp(side, 1, 1)), defl(h1, wp(side, AIL0, 1))], 'ail');
    }

    // ---- vertical fin (area scales with c.fin; chord and height scale with sqrt)
    const k = sqrt(Math.max(0, c.fin));
    const finH = 1.85 * k, fcr = 1.7 * Math.max(0.35, k), fct = 0.85 * Math.max(0.35, k);
    const fz0 = -0.2, fxle = -3.45 - (fcr - 1.7) * 0.25, fsw = 38 * DEG;
    if (c.fin > 0.02) {
      const fp = (eta, xc) => {
        const ch = fcr + (fct - fcr) * eta;
        const xle = fxle - eta * finH * tan(fsw);
        return [xle - xc * ch, 0, fz0 - eta * finH];
      };
      add([fp(0, 0), fp(1, 0), fp(1, 0.62), fp(0, 0.62)], 'fin');
      const d = c.dr * DEG; // right pedal -> rudder TE to the right (+y)
      const defl = (h, t) => { const len = h[0] - t[0]; return [h[0] - len * cos(d), len * sin(d), t[2]]; };
      add([fp(0, 0.62), fp(1, 0.62), defl(fp(1, 0.62), fp(1, 1)), defl(fp(0, 0.62), fp(0, 1))], 'rud');
    }

    // ---- horizontal tail
    const hs = 1.95, hcr = 1.15, hct = 0.7, hxle = -3.95, hsw = 14 * DEG, zt = -0.2;
    const hp = (side, eta, xc) => {
      const ch = hcr + (hct - hcr) * eta;
      const xle = hxle - eta * hs * tan(hsw);
      return [xle - xc * ch, side * eta * hs, zt];
    };
    for (const side of [1, -1]) {
      add([hp(side, 0, 0), hp(side, 1, 0), hp(side, 1, 0.62), hp(side, 0, 0.62)], 'htail');
      const d = c.de * DEG; // positive = TE down
      const defl = (h, t) => { const len = h[0] - t[0]; return [h[0] - len * cos(d), t[1], zt + len * sin(d)]; };
      add([hp(side, 0, 0.62), hp(side, 1, 0.62), defl(hp(side, 1, 0.62), hp(side, 1, 1)), defl(hp(side, 0, 0.62), hp(side, 0, 1))], 'elev');
    }
    return polys;
  }

  /* ---------- transforms ---------- */
  function attitude(phi, theta, psi) {
    return { cph: cos(phi), sph: sin(phi), cth: cos(theta), sth: sin(theta), cps: cos(psi), sps: sin(psi) };
  }
  // body (x fwd, y right, z down) -> world (north, east, down)
  function b2w(p, a) {
    const [x, y, z] = p;
    const y1 = a.cph * y - a.sph * z, z1 = a.sph * y + a.cph * z;
    const x2 = a.cth * x + a.sth * z1, z2 = -a.sth * x + a.cth * z1;
    return [a.cps * x2 - a.sps * y1, a.sps * x2 + a.cps * y1, z2];
  }
  function camera(o) {
    const ca = cos(o.az || 0), sa = sin(o.az || 0), ce = cos(o.el || 0), se = sin(o.el || 0);
    const pc = cos(o.camPsi || 0), ps = sin(o.camPsi || 0);
    const w2v = ([n, e, d]) => {
      const n1 = n * pc + e * ps, e1 = -n * ps + e * pc;
      const xv = e1, yv = -d, zv = n1;
      const x1 = xv * ca - zv * sa, z1 = xv * sa + zv * ca;
      return [x1, yv * ce + z1 * se, -yv * se + z1 * ce];
    };
    const v2s = ([x, y, z]) => {
      const zc = z + o.dist;
      const k = o.f / Math.max(0.2, zc);
      return [o.cx + x * k, o.cy - y * k, zc];
    };
    return { w2v, v2s, horizonY: o.cy - o.f * tan(o.el || 0) };
  }

  const LIGHT = (() => { const v = [-0.35, 0.78, -0.52]; const n = Math.hypot(...v); return v.map((x) => x / n); })();

  function roleColor(role, colors) {
    if (colors && colors[role]) return colors[role];
    switch (role) {
      case 'glass': return '--plane-glass';
      case 'fus': return '--plane-body';
      case 'fin': case 'htail': return '--plane-tail';
      case 'rud': case 'elev': return '--plane-tail';
      default: return '--plane-wing';
    }
  }

  /* Render polys. o: {phi,theta,psi, az, el, camPsi, dist, f, cx, cy, colors, dim} */
  function render(ctx, polys, o) {
    const att = attitude(o.phi || 0, o.theta || 0, o.psi || 0);
    const cam = camera(o);
    const faces = [];
    for (const pl of polys) {
      const vv = pl.pts.map((p) => cam.w2v(b2w(p, att)));
      let cxs = 0, cys = 0, czs = 0;
      for (const v of vv) { cxs += v[0]; cys += v[1]; czs += v[2]; }
      const m = vv.length; cxs /= m; cys /= m; czs /= m;
      const a = vv[0], b = vv[1], c = vv[2];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0];
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      // face the camera (camera sits at z = -dist in view space)
      const tc = [-cxs, -cys, -o.dist - czs];
      if (nx * tc[0] + ny * tc[1] + nz * tc[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const diff = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      faces.push({ s: vv.map(cam.v2s), depth: czs, role: pl.role, k: 0.6 + 0.45 * diff });
    }
    faces.sort((p, q) => q.depth - p.depth);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.8;
    const edge = ASL.rgba('--plane-edge', 0.5);
    for (const f of faces) {
      ctx.beginPath();
      f.s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = ASL.shade(roleColor(f.role, o.colors), f.k);
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
    return { cam, att };
  }

  // Project a body-frame point to the screen
  function projectBody(p, att, cam) { return cam.v2s(cam.w2v(b2w(p, att))); }

  ASL.plane = { build, render, attitude, b2w, camera, projectBody };
})();
