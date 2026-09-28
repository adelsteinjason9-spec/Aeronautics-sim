/* Linearized lateral-directional model.
   States: [beta, p, r, phi] (+ psi integrated for display), all in rad / rad/s.
   Baseline dimensional derivatives are loosely based on a Navion-class light airplane
   (Nelson, "Flight Stability and Automatic Control"); the design sliders move them with
   simple rules of thumb so the trends are right while the exact numbers are illustrative. */
(function () {
  'use strict';
  const ASL = window.ASL;
  const DEG = ASL.DEG;

  const POS_DIHEDRAL = { low: -3, mid: 0, high: 3 }; // effective dihedral from wing position, deg
  const SWEEP_PER_DEG = 1 / 7; // deg of effective dihedral per deg of sweepback (cruise CL)
  const FIN_DIHEDRAL = 1.0; // a tall fin above the roll axis adds a little dihedral effect
  const K_CL = 0.00463, K_CN = 0.0156; // map dimensional L_beta, N_beta to Cl_beta, Cn_beta (per rad)

  function effDihedral(d) {
    const parts = {
      geometric: d.gamma,
      position: POS_DIHEDRAL[d.pos],
      sweep: d.sweep * SWEEP_PER_DEG,
      fin: FIN_DIHEDRAL * d.fin,
    };
    return { parts, total: parts.geometric + parts.position + parts.sweep + parts.fin };
  }

  // Derivatives from (fin, effective dihedral, sweep, yaw damper)
  function derivsFrom(fin, geff, sweep, yd) {
    return {
      fin, geff, sweep, yd: !!yd,
      Yb: -(0.17 + 0.09 * fin), // Y_beta / u0  (1/s)
      g: 0.183, // g / u0  (1/s)
      Lb: -2.9 * geff, // 1/s^2
      Lp: -8.4,
      Lr: 2.2,
      NbFin: 6.5 * fin,
      NbFus: -2.0,
      NbSweep: 0.03 * sweep,
      Nb: -2.0 + 6.5 * fin + 0.03 * sweep,
      Np: -0.8,
      Nr: -0.15 - 0.61 * fin,
      Kyd: yd ? 2.5 : 0, // yaw damper: rudder driven by sideslip rate (does not fight steady turns)
      Lda: 28.9, Nda: -1.8, // aileron: right-roll command, with adverse yaw
      Ldr: -2.5, Ndr: 4.6, // rudder: right pedal, small opposite roll from fin height
    };
  }
  function derivs(d) {
    const e = effDihedral(d);
    const D = derivsFrom(d.fin, e.total, d.sweep, d.yd);
    D.parts = e.parts;
    D.Clb = D.Lb * K_CL;
    D.Cnb = D.Nb * K_CN;
    return D;
  }

  function Amat(D) {
    const A = [
      [D.Yb, 0, -1, D.g],
      [D.Lb, D.Lp, D.Lr, 0],
      [D.Nb, D.Np, D.Nr, 0],
      [0, 1, 0, 0],
    ];
    if (D.Kyd) for (let j = 0; j < 4; j++) A[2][j] += D.Kyd * A[0][j];
    return A;
  }

  /* ---------- mode identification ---------- */
  function analyze(D) {
    const roots = ASL.roots(ASL.charpoly(Amat(D)));
    const cx = roots.filter((z) => z[1] !== 0);
    const re = roots.filter((z) => z[1] === 0).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]));
    const out = { roots, roll: null, spiral: null, dutch: null, split: [], extra: null, dirOsc: null };
    if (re.length) out.roll = modeReal(re[re.length - 1][0]);
    if (re.length >= 2) out.spiral = modeReal(re[0][0]);
    if (re.length === 4) out.split = [modeReal(re[1][0]), modeReal(re[2][0])];
    if (cx.length >= 2) {
      // pick the pair with the larger frequency as Dutch roll
      const pos = cx.filter((z) => z[1] > 0).sort((a, b) => b[1] - a[1]);
      out.dutch = modeCx(pos[0][0], pos[0][1]);
      if (pos.length > 1) out.extra = modeCx(pos[1][0], pos[1][1]);
    }
    out.directionalDivergence = out.split.some((m) => m.lambda > 1e-4);
    // Without weathercock stability there is no Dutch roll "spring": any slow oscillatory
    // pair is the airplane swapping ends, not a Dutch roll.
    if (D.Nb < 0 && roots.some((z) => z[0] > 1e-4)) {
      out.directionalDivergence = true;
      if (out.dutch) { out.dirOsc = out.dutch; out.dutch = null; }
    }
    out.region = region(out);
    return out;
  }
  function modeReal(l) {
    return { lambda: l, stable: l < -1e-5, neutral: Math.abs(l) <= 1e-5, tau: l < 0 ? -1 / l : Infinity, thalf: l < 0 ? Math.LN2 / -l : Infinity, tdouble: l > 0 ? Math.LN2 / l : Infinity };
  }
  function modeCx(s, w) {
    const wn = Math.hypot(s, w);
    return { sigma: s, omega: w, wn, zeta: -s / wn, period: (2 * Math.PI) / w, stable: s < -1e-5, thalf: s < 0 ? Math.LN2 / -s : Infinity, tdouble: s > 0 ? Math.LN2 / s : Infinity };
  }
  // 0 stable, 1 spiral divergent, 2 Dutch roll unstable, 3 directional divergence, 4 spiral + Dutch roll
  function region(m) {
    if (m.directionalDivergence) return 3;
    const sp = m.spiral && m.spiral.lambda > 1e-5;
    const dr = (m.dutch && m.dutch.sigma > 1e-5) || (m.extra && m.extra.sigma > 1e-5);
    if (sp && dr) return 4;
    if (dr) return 2;
    if (sp) return 1;
    return 0;
  }

  /* ---------- time simulation ---------- */
  // dist: 'gust' | 'bank' | 'aileron' | 'rudder'
  function simulate(D, dist, T, dt = 0.02) {
    const A = Amat(D);
    const x0 = [0, 0, 0, 0, 0];
    if (dist === 'gust') x0[0] = 5 * DEG;
    if (dist === 'bank') x0[3] = 15 * DEG;
    const inputs = (t) => {
      let da = 0, dr = 0;
      if (dist === 'aileron' && t >= 0.5 && t < 2.0) da = 6 * DEG;
      if (dist === 'rudder' && t >= 0.5 && t < 1.5) dr = 6 * DEG;
      return [da, dr];
    };
    const f = (t, x) => {
      const [da, dr] = inputs(t);
      const b = x[0], p = x[1], r = x[2], ph = x[3];
      const bd = A[0][0] * b + A[0][1] * p + A[0][2] * r + A[0][3] * ph;
      const pd = A[1][0] * b + A[1][1] * p + A[1][2] * r + A[1][3] * ph + D.Lda * da + D.Ldr * dr;
      const rd = A[2][0] * b + A[2][1] * p + A[2][2] * r + A[2][3] * ph + D.Nda * da + D.Ndr * dr;
      return [bd, pd, rd, p, r];
    };
    const n = Math.round(T / dt);
    const out = { dt, t: [], beta: [], p: [], r: [], phi: [], psi: [], da: [], dr: [], limitAt: null, T };
    let x = x0.slice();
    for (let i = 0; i <= n; i++) {
      const t = i * dt;
      const [da, dr] = inputs(t);
      out.t.push(t); out.beta.push(x[0]); out.p.push(x[1]); out.r.push(x[2]); out.phi.push(x[3]); out.psi.push(x[4]);
      out.da.push(da); out.dr.push(dr);
      if (out.limitAt === null && (Math.abs(x[3]) > 75 * DEG || Math.abs(x[0]) > 25 * DEG)) { out.limitAt = t; break; }
      x = ASL.rk4(f, t, x, dt);
    }
    return out;
  }
  // sample a sim at time t (linear interpolation)
  function sample(sim, t) {
    const n = sim.t.length;
    const f = t / sim.dt;
    const i = Math.min(n - 1, Math.max(0, Math.floor(f)));
    const j = Math.min(n - 1, i + 1);
    const a = Math.min(1, Math.max(0, f - i));
    const g = (arr) => arr[i] + (arr[j] - arr[i]) * a;
    return { t: Math.min(t, sim.t[n - 1]), beta: g(sim.beta), p: g(sim.p), r: g(sim.r), phi: g(sim.phi), psi: g(sim.psi), da: sim.da[i], dr: sim.dr[i], ended: t >= sim.t[n - 1] };
  }

  ASL.lat = { effDihedral, derivs, derivsFrom, Amat, analyze, simulate, sample, POS_DIHEDRAL, SWEEP_PER_DEG, FIN_DIHEDRAL, K_CL, K_CN };
})();
