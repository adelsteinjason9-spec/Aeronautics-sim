/* Shared data and models for the Lift & Drag Lab.
   - Standard atmosphere: the ASEN 2502 Supplemental Data Package tables (English and SI), linearly interpolated.
   - Airfoil section models: smooth fits to the NACA charts in the data package (Abbott & von Doenhoff).
     Lift uses a Kirchhoff/Beddoes-Leishman separation point f(alpha) so the stall comes out naturally.
   - Aircraft drag polars: the "Design Perspective: Drag Polar Examples" table from the Finite Wings lecture. */
(function () {
  'use strict';
  const ASL = window.ASL;
  const AERO = (ASL.aero = ASL.aero || {});
  const DEG = Math.PI / 180;

  // Two digit slips in the source table are corrected here (mu at 13,000 ft, rho at 69,000 ft).
  // [h, T, P, rho, a, mu]  English: ft, R, lb/ft^2, slug/ft^3, ft/s, slug/(ft s);  SI: km, K, N/m^2, kg/m^3, m/s, kg/(m s)
  const ATM_ENG = [[0.0,518.69,2116.2,0.002377,1116.4,3.737e-07],[1000.0,515.1,2041.0,0.002308,1112.6,3.717e-07],[2000.0,511.6,1968.0,0.002241,1108.7,3.697e-07],[3000.0,508.0,1897.0,0.002175,1104.9,3.677e-07],[4000.0,504.4,1828.0,0.002111,1101.0,3.657e-07],[5000.0,500.9,1761.0,0.002048,1097.1,3.637e-07],[6000.0,497.3,1696.0,0.001987,1093.2,3.616e-07],[7000.0,493.7,1633.0,0.001927,1089.3,3.596e-07],[8000.0,490.2,1572.0,0.001869,1085.3,3.576e-07],[9000.0,486.6,1513.0,0.001811,1081.4,3.555e-07],[10000.0,483.1,1456.0,0.001756,1077.4,3.534e-07],[11000.0,479.5,1400.0,0.001701,1073.4,3.514e-07],[12000.0,475.9,1346.0,0.001648,1069.4,3.493e-07],[13000.0,472.4,1294.0,0.001596,1065.4,3.472e-07],[14000.0,468.8,1244.0,0.001546,1061.4,3.451e-07],[15000.0,465.2,1195.0,0.001496,1057.4,3.43e-07],[16000.0,461.7,1148.0,0.001448,1053.3,3.409e-07],[17000.0,458.1,1102.0,0.001401,1049.2,3.388e-07],[18000.0,454.6,1058.0,0.001355,1045.1,3.367e-07],[19000.0,451.0,1015.0,0.001311,1041.0,3.346e-07],[20000.0,447.4,973.3,0.001267,1036.9,3.325e-07],[21000.0,443.9,933.3,0.001225,1032.8,3.303e-07],[22000.0,440.3,894.6,0.001184,1028.6,3.282e-07],[23000.0,436.8,857.2,0.001144,1024.5,3.26e-07],[24000.0,433.2,821.2,0.001104,1020.3,3.238e-07],[25000.0,429.6,786.3,0.001066,1016.1,3.217e-07],[26000.0,426.1,752.7,0.001029,1011.9,3.195e-07],[27000.0,422.5,720.3,0.000993,1007.7,3.173e-07],[28000.0,419.0,689.0,0.000958,1003.4,3.151e-07],[29000.0,415.4,658.8,0.000924,999.1,3.129e-07],[30000.0,411.9,629.7,0.000891,994.8,3.107e-07],[31000.0,408.3,601.6,0.000858,990.5,3.085e-07],[32000.0,404.8,574.6,0.000827,986.2,3.063e-07],[33000.0,401.2,548.5,0.000797,981.9,3.04e-07],[34000.0,397.6,523.5,0.000767,977.5,3.018e-07],[35000.0,394.1,499.3,0.000738,973.1,2.995e-07],[36000.0,390.5,476.1,0.00071,968.7,2.973e-07],[36152.0,390.0,472.7,0.000706,968.1,2.969e-07],[37000.0,390.0,453.9,0.000678,968.1,2.969e-07],[38000.0,390.0,432.6,0.000646,968.1,2.969e-07],[39000.0,390.0,412.4,0.000616,968.1,2.969e-07],[40000.0,390.0,393.1,0.000587,968.1,2.969e-07],[41000.0,390.0,374.8,0.00056,968.1,2.969e-07],[42000.0,390.0,357.2,0.000534,968.1,2.969e-07],[43000.0,390.0,340.5,0.000509,968.1,2.969e-07],[44000.0,390.0,324.6,0.000485,968.1,2.969e-07],[45000.0,390.0,309.5,0.000462,968.1,2.969e-07],[46000.0,390.0,295.0,0.000441,968.1,2.969e-07],[47000.0,390.0,281.2,0.00042,968.1,2.969e-07],[48000.0,390.0,268.1,0.000401,968.1,2.969e-07],[49000.0,390.0,255.6,0.000382,968.1,2.969e-07],[50000.0,390.0,243.6,0.000364,968.1,2.969e-07],[51000.0,390.0,232.2,0.000347,968.1,2.969e-07],[52000.0,390.0,221.4,0.000331,968.1,2.969e-07],[53000.0,390.0,211.1,0.000315,968.1,2.969e-07],[54000.0,390.0,201.2,0.000301,968.1,2.969e-07],[55000.0,390.0,191.8,0.000287,968.1,2.969e-07],[56000.0,390.0,182.8,0.000273,968.1,2.969e-07],[57000.0,390.0,174.3,0.00026,968.1,2.969e-07],[58000.0,390.0,166.2,0.000248,968.1,2.969e-07],[59000.0,390.0,158.4,0.000237,968.1,2.969e-07],[60000.0,390.0,151.0,0.000226,968.1,2.969e-07],[61000.0,390.0,144.0,0.000215,968.1,2.969e-07],[62000.0,390.0,137.3,0.000205,968.1,2.969e-07],[63000.0,390.0,130.9,0.000195,968.1,2.969e-07],[64000.0,390.0,124.8,0.000186,968.1,2.969e-07],[65000.0,390.0,118.9,0.000178,968.1,2.969e-07],[66000.0,390.0,113.4,0.000169,968.1,2.969e-07],[67000.0,390.0,108.1,0.000161,968.1,2.969e-07],[68000.0,390.0,103.1,0.000154,968.1,2.969e-07],[69000.0,390.0,98.25,0.0001468,968.1,2.969e-07],[70000.0,390.0,93.67,0.00014,968.1,2.969e-07],[71000.0,390.0,89.31,0.000133,968.1,2.969e-07],[72000.0,390.0,85.14,0.000127,968.1,2.969e-07],[73000.0,390.0,81.17,0.000121,968.1,2.969e-07],[74000.0,390.0,77.4,0.000116,968.1,2.969e-07],[75000.0,390.0,73.78,0.00011,968.1,2.969e-07],[80000.0,390.0,58.13,8.683e-05,968.1,2.969e-07],[82346.0,390.0,51.93,7.764e-05,968.1,2.969e-07],[85000.0,394.3,45.83,6.77e-05,973.4,2.997e-07],[90000.0,402.5,36.29,5.25e-05,983.5,3.048e-07],[95000.0,410.6,28.88,4.1e-05,993.4,3.048e-07],[100000.0,418.8,23.09,3.21e-05,1003.2,3.048e-07]];
  const ATM_SI = [[0.0,288.16,101325.0,1.225,340.3,1.79e-05],[0.5,284.91,95461.0,1.1673,338.4,1.77e-05],[1.0,281.66,89876.0,1.1117,336.4,1.76e-05],[1.5,278.41,84560.0,1.0581,334.5,1.74e-05],[2.0,275.16,79501.0,1.0066,332.5,1.73e-05],[2.5,271.92,74692.0,0.95696,330.6,1.71e-05],[3.0,268.67,70121.0,0.90926,328.6,1.69e-05],[3.5,265.42,65780.0,0.86341,326.6,1.68e-05],[4.0,262.18,61660.0,0.81935,324.6,1.66e-05],[4.5,258.93,57752.0,0.77704,322.6,1.65e-05],[5.0,255.69,54048.0,0.73643,320.5,1.63e-05],[5.5,252.44,50539.0,0.69747,318.5,1.61e-05],[6.0,249.2,47217.0,0.66011,316.5,1.6e-05],[6.5,245.95,44075.0,0.62431,314.4,1.58e-05],[7.0,242.71,41105.0,0.59002,312.3,1.56e-05],[7.5,239.47,38299.0,0.55719,310.2,1.54e-05],[8.0,236.23,35651.0,0.52578,308.1,1.53e-05],[8.5,232.98,33154.0,0.49575,306.0,1.51e-05],[9.0,229.74,30800.0,0.46706,303.9,1.49e-05],[9.5,226.5,28584.0,0.43966,301.7,1.48e-05],[10.0,223.26,26500.0,0.41351,299.6,1.46e-05],[10.5,220.02,24540.0,0.38857,297.4,1.44e-05],[11.0,216.78,22700.0,0.3648,295.2,1.42e-05],[11.5,216.66,20985.0,0.33743,295.1,1.42e-05],[12.0,216.66,19399.0,0.31194,295.1,1.42e-05],[12.5,216.66,17934.0,0.28837,295.1,1.42e-05],[13.0,216.66,16579.0,0.26659,295.1,1.42e-05],[13.5,216.66,15327.0,0.24646,295.1,1.42e-05],[14.0,216.66,14170.0,0.22785,295.1,1.42e-05],[14.5,216.66,13101.0,0.21065,295.1,1.42e-05],[15.0,216.66,12112.0,0.19475,295.1,1.42e-05],[16.0,216.66,10353.0,0.16647,295.1,1.42e-05],[17.0,216.66,8849.6,0.1423,295.1,1.42e-05],[18.0,216.66,7565.2,0.12165,295.1,1.42e-05],[19.0,216.66,6467.4,0.10399,295.1,1.42e-05],[20.0,216.66,5529.3,0.08891,295.1,1.42e-05],[21.0,216.66,4728.9,0.07572,295.1,1.42e-05],[22.0,216.66,4047.5,0.06451,295.1,1.42e-05],[23.0,216.66,3466.9,0.05558,295.1,1.42e-05],[24.0,216.66,2955.4,0.04752,295.1,1.42e-05],[25.0,216.66,2527.3,0.04064,295.1,1.42e-05],[30.0,231.24,1185.5,0.01786,295.1,1.49e-05]];
  function interp(table, h) {
    if (h <= table[0][0]) return table[0].slice();
    for (let i = 1; i < table.length; i++) {
      if (h <= table[i][0]) {
        const a = table[i - 1], b = table[i], t = (h - a[0]) / (b[0] - a[0]);
        return a.map((v, k) => v + (b[k] - v) * t);
      }
    }
    return table[table.length - 1].slice();
  }
  AERO.atmEng = (hft) => { const r = interp(ATM_ENG, hft); return { h: r[0], T: r[1], P: r[2], rho: r[3], a: r[4], mu: r[5] }; };
  AERO.atmSI = (hkm) => { const r = interp(ATM_SI, hkm); return { h: r[0], T: r[1], P: r[2], rho: r[3], a: r[4], mu: r[5] }; };
  AERO.KT = 1.69; // ft/s per knot (data package)
  AERO.MPH = 1.467; // ft/s per mph
  AERO.RE_CR = 5e5; // flat-plate critical Reynolds number commonly used in Anderson / Brandt

  /* ---------- NACA geometry (4-digit formulas; other series drawn with a close 4-digit shape) ---------- */
  AERO.nacaShape = function (m, p, t, n = 60) {
    const up = [], lo = [];
    for (let i = 0; i <= n; i++) {
      const beta = (i / n) * Math.PI;
      const x = (1 - Math.cos(beta)) / 2; // cosine spacing
      const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
      let yc = 0, dyc = 0;
      if (m > 0 && p > 0) {
        if (x < p) { yc = (m / (p * p)) * (2 * p * x - x * x); dyc = ((2 * m) / (p * p)) * (p - x); }
        else { yc = (m / ((1 - p) ** 2)) * (1 - 2 * p + 2 * p * x - x * x); dyc = ((2 * m) / ((1 - p) ** 2)) * (p - x); }
      }
      const th = Math.atan(dyc);
      up.push([x - yt * Math.sin(th), yc + yt * Math.cos(th)]);
      lo.push([x + yt * Math.sin(th), yc - yt * Math.cos(th)]);
    }
    return { up, lo, outline: up.concat(lo.slice().reverse()) };
  };

  /* ---------- airfoil section models (Re = 6e6 baseline, smooth surface) ---------- */
  // aL0 deg, a0 per deg, a1 = stall-break angle (deg) at Re 6e6, cdmin, clb = drag-bucket center, w = bucket half-width,
  // kb = drag rise outside the bucket, cmac, xac, shape = [m, p, t] for drawing, pages = data package pages
  AERO.AIRFOILS = [
    { id: '0009', name: 'NACA 0009', aL0: 0, a0: 0.105, a1: 14.5, cdmin: 0.0052, clb: 0, w: 0.05, kb: 0.006, cmac: 0, xac: 0.25, shape: [0, 0, 0.09], pages: '27–28', note: 'Symmetric, 9% thick: zero-lift angle 0°, no moment about the a.c.' },
    { id: '2412', name: 'NACA 2412', aL0: -2.1, a0: 0.105, a1: 16.0, cdmin: 0.0060, clb: 0.2, w: 0.1, kb: 0.007, cmac: -0.045, xac: 0.243, shape: [0.02, 0.4, 0.12], pages: '9–10', note: 'Cessna 172 airfoil: 2% camber at 40% chord, 12% thick.' },
    { id: '4412', name: 'NACA 4412', aL0: -4.0, a0: 0.105, a1: 14.6, cdmin: 0.0062, clb: 0.4, w: 0.15, kb: 0.008, cmac: -0.09, xac: 0.246, shape: [0.04, 0.4, 0.12], pages: '13–14', note: 'More camber: zero-lift angle near −4° and a stronger nose-down c_m,ac.' },
    { id: '23012', name: 'NACA 23012', aL0: -1.2, a0: 0.105, a1: 17.8, cdmin: 0.0058, clb: 0.2, w: 0.1, kb: 0.007, cmac: -0.013, xac: 0.247, shape: [0.018, 0.15, 0.12], pages: '17–18', note: 'Five-digit section with forward camber: high c_l,max but an abrupt stall.' },
    { id: '65-210', name: 'NACA 65-210', aL0: -1.5, a0: 0.107, a1: 13.5, cdmin: 0.0037, clb: 0.18, w: 0.18, kb: 0.020, cmac: -0.03, xac: 0.262, shape: [0.011, 0.5, 0.10], pages: '23–24', note: 'Laminar-flow section (Learjet): a low-drag “bucket” between c_l ≈ 0 and 0.35.' },
  ];
  AERO.airfoil = (id) => AERO.AIRFOILS.find((a) => a.id === id) || AERO.AIRFOILS[1];

  // Separation point f (1 = attached to the trailing edge, 0 = fully separated), Beddoes–Leishman form.
  function fsep(x, x1, s1 = 3, s2 = 2) {
    if (x <= x1) return 1 - 0.3 * Math.exp((x - x1) / s1);
    return 0.04 + 0.66 * Math.exp((x1 - x) / s2);
  }
  AERO.section = function (af, Re = 6e6, opts = {}) {
    const rf = Math.log10(Re / 6e6);
    const x1 = af.a1 + 2.5 * rf - af.aL0 + (opts.breakShift || 0);
    const x1n = x1 - 1.5;
    const cdmin = af.cdmin * Math.pow(Re / 6e6, -0.15);
    const f = (a) => { const x = a - af.aL0; return x >= 0 ? fsep(x, x1) : fsep(-x, x1n); };
    const kirch = (a) => ((1 + Math.sqrt(f(a))) / 2) ** 2;
    const cl = (a) => af.a0 * (a - af.aL0) * kirch(a);
    const clAtt = (a) => af.a0 * (a - af.aL0);
    const cdParts = (a) => {
      const ff = f(a);
      const friction = cdmin * 0.88 * (0.35 + 0.65 * ff);
      const bucket = af.kb * Math.max(0, Math.abs(clAtt(a) - af.clb) - af.w) ** 2;
      const sep = 1.8 * Math.sin((a - af.aL0) * DEG) ** 2 * (1 - Math.sqrt(ff));
      const pressure = cdmin * 0.12 + bucket + sep;
      return { friction, pressure, total: friction + pressure };
    };
    const cmc4 = (a) => af.cmac - cl(a) * (af.xac - 0.25) - 0.1 * (1 - f(a)) * Math.sign(a - af.aL0);
    // stall angle: first local maximum of cl
    let amax = af.aL0, clmax = -1;
    for (let a = af.aL0; a < af.aL0 + 40; a += 0.05) { const c = cl(a); if (c > clmax) { clmax = c; amax = a; } else if (c < clmax - 0.02) break; }
    return { af, Re, f, cl, clAtt, cdParts, cd: (a) => cdParts(a).total, cmc4, clmax, astall: amax, cdmin };
  };

  // Theoretical span efficiency of a planar, unswept wing: Nita & Scholz (2012) fit, e = 1 / (1 + f(λ − Δλ)·AR)
  AERO.spanEff = function (lambda, AR) {
    const L = lambda - 0.093; // Δλ for zero sweep
    const f = 0.0524 * L ** 4 - 0.15 * L ** 3 + 0.1659 * L ** 2 - 0.0706 * L + 0.0119;
    const delta = f * AR;
    return { delta, e: 1 / (1 + delta) };
  };

  /* ---------- aircraft drag polars (Brandt, AE315 lecture slides via the Finite Wings lecture) ---------- */
  AERO.AIRCRAFT = [
    { id: 'c172', name: 'Cessna 172', k: 0.058, cd0: 0.032 },
    { id: 't37', name: 'T-37', k: 0.057, cd0: 0.020 },
    { id: 't38', name: 'T-38', k: 0.140, cd0: 0.015 },
    { id: 'f106', name: 'F-106', k: 0.175, cd0: 0.012 },
    { id: 'f4', name: 'F-4', k: 0.169, cd0: 0.024 },
    { id: 'f16', name: 'F-16', k: 0.117, cd0: 0.019 },
    { id: 'b747', name: 'Boeing 747', k: 0.045, cd0: 0.017 },
  ];

  /* ---------- small formatting helpers ---------- */
  AERO.sci = function (x, d = 2) {
    if (!isFinite(x)) return '—';
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -2 && e <= 4) return ASL.fmt(x, Math.max(0, d + 1 - Math.max(0, e)));
    const m = x / 10 ** e;
    return `${ASL.fmt(m, d)}×10<sup>${e}</sup>`;
  };
  AERO.sciTxt = function (x, d = 2) { // canvas-safe
    if (!isFinite(x)) return '—';
    const e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -2 && e <= 4) return ASL.fmt(x, Math.max(0, d + 1 - Math.max(0, e)));
    return `${ASL.fmt(x / 10 ** e, d)}e${e}`;
  };
})();
