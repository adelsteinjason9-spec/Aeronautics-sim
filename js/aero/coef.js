/* Coefficients: level-flight C_L vs airspeed, and a Reynolds/Mach similarity check. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const cvs = document.getElementById('co-plot');
  if (!cvs) return;
  const CLMAX = 1.6;
  const st = { v: 140, h: 8000, w: 2200, s: 174 };
  ASL.range('co-v', (x) => `${x} mph`, (x) => { st.v = x; upd(); });
  ASL.range('co-h', (x) => `${x.toLocaleString()} ft`, (x) => { st.h = x; upd(); });
  ASL.range('co-w', (x) => `${x.toLocaleString()} lb`, (x) => { st.w = x; upd(); });
  ASL.range('co-s', (x) => `${x} ft²`, (x) => { st.s = x; upd(); });
  const read = document.getElementById('co-read');
  const vw = ASL.view(cvs, draw);
  const clReq = (vmph) => { const atm = A.atmEng(st.h); const V = vmph * A.MPH; return st.w / (0.5 * atm.rho * V * V * st.s); };
  const vStall = () => { const atm = A.atmEng(st.h); return Math.sqrt((2 * st.w) / (atm.rho * st.s * CLMAX)) / A.MPH; };
  function upd() {
    const atm = A.atmEng(st.h), V = st.v * A.MPH, q = 0.5 * atm.rho * V * V, cl = st.w / (q * st.s);
    read.innerHTML = `ρ = ${atm.rho.toFixed(6)} slug/ft³ · q = ½ρV² = <b>${q.toFixed(1)} lb/ft²</b> · L = W = <b>${st.w.toLocaleString()} lb</b> · C<sub>L</sub> = W/(qS) = <b>${cl.toFixed(3)}</b>` +
      (cl > CLMAX ? ' · <b class="c-unstable">above C<sub>L,max</sub>: stalled</b>' : '') + ` · V<sub>stall</sub> ≈ ${vStall().toFixed(0)} mph (C<sub>L,max</sub> ${CLMAX})`;
    vw.invalidate();
  }
  function draw(ctx, w, h) {
    const px = 46, py = 10, pw = w - px - 14, ph = h - py - 26;
    const pts = [];
    for (let vm = 40; vm <= 200; vm += 1) pts.push([vm, clReq(vm)]);
    const cl = clReq(st.v);
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [40, 200], yr: [0, 2.4], xTicks: [40, 80, 120, 160, 200], yTicks: [0, 0.5, 1, 1.5, 2],
      xLabel: 'airspeed (mph)', yLabel: 'C_L needed for L = W', yFmt: (v) => ASL.fmt(v, 1),
      before: (c, X, Y) => { c.fillStyle = ASL.rgba('--unstable', 0.08); c.fillRect(px, py, pw, Y(CLMAX) - py); },
      series: [{ pts: [[40, CLMAX], [200, CLMAX]], color: ASL.tok('--unstable'), width: 1.4, dash: [6, 4] }, { pts, color: ASL.tok('--accent'), width: 2.6 }],
      after: (c, X, Y) => {
        c.font = ASL.font(10, 'mono', 700); c.fillStyle = ASL.tok('--unstable'); c.textAlign = 'right';
        c.fillText(`C_L,max ≈ ${CLMAX}: stall`, px + pw - 4, Y(CLMAX) - 5);
        const y = Math.min(cl, 2.35);
        c.strokeStyle = ASL.rgba('--ink', 0.4); c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(st.v), Y(0)); c.lineTo(X(st.v), Y(y)); c.stroke(); c.setLineDash([]);
        c.fillStyle = ASL.tok('--accent'); c.beginPath(); c.arc(X(st.v), Y(y), 5, 0, 2 * Math.PI); c.fill();
        c.fillStyle = ASL.tok('--ink'); c.textAlign = st.v > 150 ? 'right' : 'left';
        c.fillText(`C_L = ${cl.toFixed(2)}   (lift still ${st.w} lb)`, X(st.v) + (st.v > 150 ? -8 : 8), Y(y) - 8);
      },
    });
  }
  upd();

  /* ---------- similarity ---------- */
  const sim = { hf: 10000, vf: 150, c: 5, sc: 0.1, ht: 5000 };
  const simRead = document.getElementById('sim-read');
  const ranges = {
    hf: ASL.range('sim-hf', (x) => `${x.toLocaleString()} ft`, (x) => { sim.hf = x; simUpd(); }),
    vf: ASL.range('sim-vf', (x) => `${x} kt`, (x) => { sim.vf = x; simUpd(); }),
    c: ASL.range('sim-c', (x) => `${x} ft`, (x) => { sim.c = x; simUpd(); }),
    sc: ASL.range('sim-sc', (x) => `1/${(1 / x).toFixed(x < 0.1 ? 0 : 1).replace(/\.0$/, '')}`, (x) => { sim.sc = x; simUpd(); }),
    ht: ASL.range('sim-ht', (x) => `${x.toLocaleString()} ft`, (x) => { sim.ht = x; simUpd(); }),
  };
  function simUpd() {
    const f = A.atmEng(sim.hf), t = A.atmEng(sim.ht);
    const Vf = sim.vf * A.KT, Ref = (f.rho * Vf * sim.c) / f.mu, Mf = Vf / f.a;
    const cm = sim.c * sim.sc;
    const Vm = (Ref * t.mu) / (t.rho * cm), Mm = Vm / t.a;
    const ok = Math.abs(Mm - Mf) < 0.1 && Mm < 0.7;
    const cls = Mm >= 1 ? 'unstable' : Mm > 0.3 ? 'marginal' : 'stable';
    const txt = Mm >= 1 ? 'Supersonic model: shocks the real airplane never sees' : Mm > 0.3 ? 'Compressibility now matters: Mach no longer matches' : 'Re and Mach both reasonable';
    simRead.innerHTML = `<div class="readouts">
      <div class="readout"><span class="k">Full scale Re</span><span class="v">${A.sci(Ref)}</span></div>
      <div class="readout"><span class="k">Full scale Mach</span><span class="v">${Mf.toFixed(3)}</span></div>
      <div class="readout"><span class="k">Tunnel V for same Re</span><span class="v">${Vm.toFixed(0)} ft/s</span></div>
      <div class="readout"><span class="k">Tunnel Mach</span><span class="v">${Mm.toFixed(2)}</span></div></div>
      <div class="row"><span class="pill ${ok ? 'stable' : cls}">${ok ? 'Re and Mach both match' : txt}</span></div>
      <p class="hint">V<sub>m</sub> = Re·μ<sub>m</sub>/(ρ<sub>m</sub>c<sub>m</sub>) with c<sub>m</sub> = ${cm.toFixed(2)} ft and the data-package atmosphere at ${sim.ht.toLocaleString()} ft.</p>`;
  }
  simUpd();
  A.loadSim = (preset) => {
    if (preset === 'p5') { Object.assign(sim, { hf: 10000, vf: 150, c: 5, sc: 0.1, ht: 5000 }); for (const k in ranges) ranges[k].set(sim[k]); simUpd(); }
    document.getElementById('sim-hf').closest('.panel').scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'center' });
  };
})();
