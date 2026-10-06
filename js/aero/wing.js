/* Finite wings: downwash and induced drag, 2-D vs 3-D lift curves, and planform / span efficiency. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, DEG = ASL.DEG;
  const cvs = document.getElementById('fw-tilt');
  if (!cvs) return;

  const st = { a: 6, AR: 7.5, e: 0.8, af: A.airfoil('2412') };
  let sec = A.section(st.af);
  const sel = document.getElementById('fw-af');
  sel.innerHTML = A.AIRFOILS.map((a) => `<option value="${a.id}">${a.name}</option>`).join('');
  sel.value = st.af.id;
  sel.addEventListener('change', () => { st.af = A.airfoil(sel.value); sec = A.section(st.af); upd(); });
  const rA = ASL.range('fw-a', (x) => `${ASL.fmt(x, 2, true)}°`, (x) => { st.a = x; upd(); });
  const rAR = ASL.range('fw-ar', (x) => x.toFixed(1), (x) => { st.AR = x; upd(); });
  const rE = ASL.range('fw-e', (x) => x.toFixed(2), (x) => { st.e = x; upd(); });

  const slope3 = () => st.af.a0 / (1 + (57.3 * st.af.a0) / (Math.PI * st.e * st.AR));
  // 3-D wing: the 2-D curve stretched by a0/a (same zero-lift angle), max about 0.9-0.95 of c_l,max
  const CL3 = (a) => {
    const ae = st.af.aL0 + (a - st.af.aL0) * (slope3() / st.af.a0);
    return sec.cl(ae) * (1 - 0.08 * (1 - sec.f(ae)));
  };
  const calc = () => {
    const a3 = slope3();
    const CL = CL3(st.a);
    const k = Math.PI * st.e * st.AR;
    const ai = CL / k; // rad
    const CDi = CL * CL / k;
    // profile drag from the section at the same lift coefficient
    let aSec = st.af.aL0 + CL / st.af.a0;
    for (let i = 0; i < 6; i++) aSec += (CL - sec.cl(aSec)) / st.af.a0;
    const cd = sec.cd(aSec);
    return { a3, CL, ai, CDi, cd, CD: cd + CDi, aeff: st.a - ai / DEG };
  };
  const readEl = document.getElementById('fw-read');
  const vt = ASL.view(cvs, drawTilt), vc = ASL.view(document.getElementById('fw-curve'), drawCurve);
  function upd() {
    const r = calc();
    readEl.innerHTML = `a = a<sub>0</sub>/(1 + 57.3a<sub>0</sub>/(πeAR)) = ${st.af.a0.toFixed(3)}/(1 + ${(57.3 * st.af.a0 / (Math.PI * st.e * st.AR)).toFixed(3)}) = <b>${r.a3.toFixed(4)}/°</b> · C<sub>L</sub> = <b>${r.CL.toFixed(3)}</b><br>` +
      `α<sub>i</sub> = C<sub>L</sub>/(πeAR) = <b>${(r.ai / DEG).toFixed(2)}°</b> · α<sub>eff</sub> = α − α<sub>i</sub> = <b>${r.aeff.toFixed(2)}°</b><br>` +
      `C<sub>D,i</sub> = C<sub>L</sub>²/(πeAR) = <b>${r.CDi.toFixed(4)}</b> · c<sub>d</sub> ≈ ${r.cd.toFixed(4)} · C<sub>D,wing</sub> = <b>${r.CD.toFixed(4)}</b> (induced ${(100 * r.CDi / r.CD).toFixed(0)}%)`;
    vt.invalidate(); vc.invalidate();
  }

  function drawTilt(ctx, w, h) {
    const r = calc();
    const EX = 4; // exaggerate the induced angle
    const ox = w * 0.48, oy = h * 0.56, s = Math.min(w * 0.5, h * 1.0);
    const a = st.a * DEG, ai = r.ai * EX;
    const shape = A.nacaShape(...st.af.shape, 50);
    const P = (x, y) => [ox + s * ((x - 0.25) * Math.cos(a) + y * Math.sin(a)), oy - s * (-(x - 0.25) * Math.sin(a) + y * Math.cos(a))];
    ctx.beginPath(); shape.outline.forEach(([x, y], i) => { const q = P(x, y); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.closePath(); ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.stroke();
    // velocity triangle, bottom left: freestream (horizontal), downwash w, local wind tilted down by alpha_i
    const L0 = Math.min(w * 0.3, 170), fx = 14, fy = h * 0.8;
    ctx.font = ASL.font(11, 'mono', 700); ctx.textAlign = 'left';
    ASL.arrow(ctx, fx, fy, fx + L0, fy, ASL.tok('--accent'), 2.4, 9);
    ctx.fillStyle = ASL.tok('--accent'); ctx.fillText('V∞', fx, fy - 8);
    const dy = L0 * Math.tan(ai);
    ASL.arrow(ctx, fx, fy, fx + L0, fy + dy, ASL.tok('--ink-2'), 2, 8);
    ctx.fillStyle = ASL.tok('--ink-2'); ctx.fillText('local wind', fx + 4, fy + dy + 18);
    ASL.arrow(ctx, fx + L0, fy, fx + L0, fy + dy, ASL.tok('--ind'), 2, 7);
    ctx.fillStyle = ASL.tok('--ind'); ctx.fillText('w (downwash)', fx + L0 + 8, fy + dy * 0.6 + 4);
    // lift vectors from the quarter chord
    const q = P(0.25, 0.1); // drawn just above the section so the arrows stay readable
    const Lmag = Math.min(ASL.clamp(r.CL, -0.3, 1.6) * h * 0.45, q[1] - 34);
    const dirL = [Math.sin(ai), -Math.cos(ai)]; // perpendicular to the local wind, tilted back
    ctx.setLineDash([5, 4]);
    ASL.arrow(ctx, q[0], q[1], q[0], q[1] - Lmag, ASL.rgba('--ind', 0.6), 1.6, 8);
    ctx.setLineDash([]);
    ASL.arrow(ctx, q[0], q[1], q[0] + dirL[0] * Lmag, q[1] + dirL[1] * Lmag, ASL.tok('--ind'), 3, 10);
    ASL.arrow(ctx, q[0], q[1], q[0] + dirL[0] * Lmag, q[1], ASL.tok('--par'), 3, 9);
    ctx.fillStyle = ASL.tok('--ind'); ctx.textAlign = 'left';
    ctx.fillText('lift ⟂ local wind', q[0] + dirL[0] * Lmag + 8, q[1] + dirL[1] * Lmag + 4);
    ctx.fillStyle = ASL.tok('--par'); ctx.fillText('induced drag D_i', q[0] + dirL[0] * Lmag + 10, q[1] - 8);
    ctx.fillStyle = ASL.rgba('--ind', 0.8); ctx.textAlign = 'right'; ctx.fillText('L ⟂ V∞', q[0] - 8, q[1] - Lmag + 8);
    ctx.font = ASL.font(10.5, 'mono'); ctx.fillStyle = ASL.tok('--ink-2'); ctx.textAlign = 'left';
    ctx.fillText(`α = ${ASL.fmt(st.a, 1, true)}°   α_i = ${(r.ai / DEG).toFixed(2)}°   α_eff = ${r.aeff.toFixed(2)}°`, 10, 18);
    ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'right'; ctx.fillText(`induced angle drawn ×${EX}`, w - 10, h - 10);
  }

  function drawCurve(ctx, w, h) {
    const px = 40, py = 10, pw = w - px - 12, ph = h - py - 26;
    const xr = [-8, 24], yr = [-0.6, 2.0];
    const p2 = [], p3 = [];
    for (let a = xr[0]; a <= xr[1]; a += 0.1) { p2.push([a, sec.cl(a)]); p3.push([a, CL3(a)]); }
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xTicks: [-8, 0, 8, 16, 24], yTicks: [-0.4, 0, 0.4, 0.8, 1.2, 1.6, 2.0], xZero: true,
      xLabel: 'α (deg)', yLabel: 'c_l (2-D) and C_L (3-D)', yFmt: (v) => ASL.fmt(v, 1),
      series: [{ pts: p2, color: ASL.rgba('--ind', 0.55), width: 2, dash: [6, 4] }, { pts: p3, color: ASL.tok('--ind'), width: 2.6 }],
      after: (c, X, Y) => {
        c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(X(st.af.aL0), Y(0), 4, 0, 2 * Math.PI); c.fill();
        c.font = ASL.font(10, 'mono', 700); c.textAlign = 'left'; c.fillStyle = ASL.tok('--ink-2');
        c.fillText('same α_L=0', X(st.af.aL0) + 6, Y(0) + 14);
        c.fillStyle = ASL.rgba('--ind', 0.7); c.fillText(`airfoil a0 = ${st.af.a0.toFixed(3)}/°`, X(1), Y(sec.cl(5)) - 30);
        c.fillStyle = ASL.tok('--ind'); c.fillText(`wing a = ${slope3().toFixed(4)}/°`, X(9), Y(CL3(6)) + 4);
        const CL = CL3(st.a);
        c.beginPath(); c.arc(X(st.a), Y(CL), 5, 0, 2 * Math.PI); c.fill();
      },
    });
  }

  A.loadWing = (id) => {
    if (id === 'p7') { st.af = A.airfoil('65-210'); sec = A.section(st.af, 9e6); st.a = 6; st.AR = 5; st.e = 0.9; }
    if (id === 'c172') { st.af = A.airfoil('2412'); sec = A.section(st.af); st.a = 2.0; st.AR = 7.49; st.e = 0.74; }
    sel.value = st.af.id; rA.set(st.a); rAR.set(st.AR); rE.set(st.e); upd();
    cvs.scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'center' });
  };
  upd();

  /* ---------- planform, lift distribution and span efficiency ---------- */
  const pf = { taper: 1, AR: 7.5, twist: 0, ellip: false, preset: 'rect' };
  const PRE = [
    { id: 'rect', name: 'Rectangular (C172)', taper: 1, AR: 7.5, twist: 0 },
    { id: 'taper', name: 'Tapered λ = 0.4', taper: 0.4, AR: 8, twist: 0 },
    { id: 'wash', name: 'Tapered + 3° washout', taper: 0.4, AR: 8, twist: 3 },
    { id: 'point', name: 'Pointed tip', taper: 0, AR: 8, twist: 0 },
    { id: 'inv', name: 'Inverse taper (XF-91)', taper: 1.5, AR: 5, twist: 0 },
    { id: 'ell', name: 'Elliptical (Spitfire)', taper: 1, AR: 6, twist: 0, ellip: true },
  ];
  const chips = document.getElementById('pf-presets');
  chips.innerHTML = PRE.map((p) => `<button type="button" class="chip" data-id="${p.id}" aria-pressed="false">${p.name}</button>`).join('');
  const rT = ASL.range('pf-taper', (x) => x.toFixed(2), (x) => { pf.taper = x; pf.ellip = false; pf.preset = null; pfUpd(); });
  const rPA = ASL.range('pf-ar', (x) => x.toFixed(1), (x) => { pf.AR = x; pf.preset = null; pfUpd(); });
  const rTw = ASL.range('pf-twist', (x) => `${x.toFixed(1)}°`, (x) => { pf.twist = x; pf.preset = null; pfUpd(); });
  for (const b of chips.querySelectorAll('.chip')) b.addEventListener('click', () => {
    const p = PRE.find((x) => x.id === b.dataset.id);
    Object.assign(pf, { taper: p.taper, AR: p.AR, twist: p.twist, ellip: !!p.ellip, preset: p.id });
    rT.set(p.taper); rPA.set(p.AR); rTw.set(p.twist); pfUpd();
  });
  const pfPill = document.getElementById('pf-pill');
  const vpf = ASL.view(document.getElementById('pf-canvas'), drawPf), vd = ASL.view(document.getElementById('pf-delta'), drawDelta);

  const N = 120;
  function dist() {
    // chord c(eta)/c_mean and Schrenk load l(eta) = c*c_l / (c_mean*C_L), eta = 2y/b
    const chord = (eta) => (pf.ellip ? Math.sqrt(Math.max(0, 1 - eta * eta)) : 1 - (1 - pf.taper) * eta);
    let mean = 0; for (let i = 0; i < N; i++) mean += chord((i + 0.5) / N) / N;
    const ell = (eta) => (4 / Math.PI) * Math.sqrt(Math.max(0, 1 - eta * eta));
    const twist = (eta) => -pf.twist * eta; // deg, linear washout
    let tbar = 0; for (let i = 0; i < N; i++) { const eta = (i + 0.5) / N; tbar += (chord(eta) / mean) * twist(eta) / N; }
    const CLref = 0.5, a0 = 0.105;
    const rows = [];
    for (let i = 0; i <= N; i++) {
      const eta = Math.min(0.999, i / N);
      const cn = chord(eta) / mean;
      const basic = 0.5 * cn * a0 * (twist(eta) - tbar) / CLref;
      const load = pf.ellip ? ell(eta) : 0.5 * (cn + ell(eta)) + basic;
      rows.push({ eta, cn, load, ell: ell(eta), cl: cn > 0.02 ? load / cn : NaN });
    }
    let iMax = 0; rows.forEach((r, i) => { if (eta95(r) && isFinite(r.cl) && (!isFinite(rows[iMax].cl) || r.cl > rows[iMax].cl)) iMax = i; });
    return { rows, iMax };
  }
  const eta95 = (r) => r.eta <= 0.97;
  const eff = () => (pf.ellip ? { delta: 0, e: 1 } : A.spanEff(pf.taper, pf.AR));
  function pfUpd() {
    for (const b of chips.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.id === pf.preset));
    const d = dist(), etaS = d.rows[d.iMax].eta;
    const where = etaS < 0.25 ? ['stable', 'Stalls first near the root: ailerons keep working'] : etaS < 0.6 ? ['marginal', 'Stalls first mid-span'] : ['unstable', 'Stalls first near the tip: aileron control is lost early'];
    const ef = eff();
    pfPill.innerHTML = `<span class="pill ${ef.e > 0.97 ? 'stable' : ef.e > 0.92 ? 'marginal' : 'unstable'}">e = 1/(1 + δ) = ${ef.e.toFixed(3)}</span><span class="pill ${where[0]}">${where[1]}</span>`;
    vpf.invalidate(); vd.invalidate();
  }
  function drawPf(ctx, w, h) {
    const d = dist();
    const x0 = 44, x1 = w - 16;
    const X = (eta) => x0 + eta * (x1 - x0);
    // planform (half wing, leading edge straight-ish: quarter-chord line straight)
    const topH = h * 0.36;
    const maxC = Math.max(...d.rows.map((r) => r.cn), 1);
    const cs = (topH - 16) / maxC * 0.9;
    const yq = 12 + 0.25 * maxC * cs;
    ctx.beginPath();
    d.rows.forEach((r, i) => { const y = yq - 0.25 * r.cn * cs; i ? ctx.lineTo(X(r.eta), y) : ctx.moveTo(X(r.eta), y); });
    for (let i = d.rows.length - 1; i >= 0; i--) { const r = d.rows[i]; ctx.lineTo(X(r.eta), yq + 0.75 * r.cn * cs); }
    ctx.closePath(); ctx.fillStyle = ASL.tok('--plane-wing'); ctx.fill(); ctx.strokeStyle = ASL.tok('--plane-edge'); ctx.stroke();
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'left'; ctx.fillText('root', x0, h - 6); ctx.textAlign = 'right'; ctx.fillText('tip', x1, h - 6);
    // stall-first marker on the planform
    const rs = d.rows[d.iMax];
    ctx.fillStyle = ASL.tok('--unstable'); ctx.beginPath(); ctx.arc(X(rs.eta), yq + 0.25 * rs.cn * cs, 5, 0, 2 * Math.PI); ctx.fill();
    // lift distribution chart
    const py = topH + 10, ph = h - py - 26;
    const ymax = Math.max(1.8, ...d.rows.filter(eta95).map((r) => (isFinite(r.cl) ? Math.min(r.cl, 2.5) : 0)));
    ASL.chart(ctx, {
      x: x0, y: py, w: x1 - x0, h: ph, xr: [0, 1], yr: [0, ymax], xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [0, 0.5, 1, 1.5, 2].filter((t) => t <= ymax),
      xLabel: 'spanwise station 2y/b', yLabel: 'load and local c_l (÷ C_L)', yFmt: (v) => ASL.fmt(v, 1),
      before: (c, X2, Y2) => {
        c.beginPath(); c.moveTo(X2(0), Y2(0)); d.rows.forEach((r) => c.lineTo(X2(r.eta), Y2(r.load))); c.lineTo(X2(1), Y2(0)); c.closePath();
        c.fillStyle = ASL.rgba('--ind', 0.16); c.fill();
      },
      series: [
        { pts: d.rows.map((r) => [r.eta, r.ell]), color: ASL.tok('--ink-3'), width: 1.4, dash: [5, 4] },
        { pts: d.rows.map((r) => [r.eta, r.load]), color: ASL.tok('--ind'), width: 2.2 },
        { pts: d.rows.filter((r) => r.eta < 0.985).map((r) => [r.eta, isFinite(r.cl) ? Math.min(r.cl, ymax * 1.5) : NaN]), color: ASL.tok('--unstable'), width: 2 },
      ],
      after: (c, X2, Y2) => {
        c.font = ASL.font(10, 'mono', 700); c.textAlign = 'left';
        c.fillStyle = ASL.tok('--ind'); c.fillText('lift per span (shaded)', X2(0.03), Y2(d.rows[6].load * 0.4));
        c.fillStyle = ASL.tok('--ink-3'); c.fillText('elliptical', X2(0.62), Y2(d.rows[Math.round(0.62 * N)].ell) - 6);
        c.fillStyle = ASL.tok('--unstable'); c.textAlign = rs.eta > 0.7 ? 'right' : 'left';
        c.fillText('local c_l: stalls first here', X2(rs.eta) + (rs.eta > 0.7 ? -8 : 8), Y2(Math.min(rs.cl, ymax * 0.95)) - 6);
        c.beginPath(); c.arc(X2(rs.eta), Y2(Math.min(rs.cl, ymax * 0.98)), 4.5, 0, 2 * Math.PI); c.fill();
      },
    });
  }
  function drawDelta(ctx, w, h) {
    const px = 40, py = 8, pw = w - px - 12, ph = h - py - 24;
    const series = [];
    for (const ar of [4, 6, 8, 10]) {
      const pts = []; for (let l = 0; l <= 1.5; l += 0.02) pts.push([l, A.spanEff(l, ar).delta]);
      series.push({ pts, color: ASL.rgba('--ink-3', 0.45), width: 1 });
    }
    const cur = []; for (let l = 0; l <= 1.5; l += 0.02) cur.push([l, A.spanEff(l, pf.AR).delta]);
    series.push({ pts: cur, color: ASL.tok('--accent'), width: 2.2 });
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, 1.5], yr: [0, 0.3], xTicks: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5], yTicks: [0, 0.1, 0.2, 0.3],
      xLabel: 'taper ratio λ', yLabel: 'δ (e = 1/(1+δ))', yFmt: (v) => ASL.fmt(v, 1),
      before: (c, X) => { c.fillStyle = ASL.rgba('--ink-3', 0.08); c.fillRect(X(1), py, X(1.5) - X(1), ph); },
      series,
      after: (c, X, Y) => {
        const dd = pf.ellip ? 0 : A.spanEff(pf.taper, pf.AR).delta;
        const xx = pf.ellip ? 0.4 : pf.taper;
        c.fillStyle = ASL.tok('--accent'); c.beginPath(); c.arc(X(xx), Y(dd), 5, 0, 2 * Math.PI); c.fill();
        c.font = ASL.font(9.5, 'mono'); c.fillStyle = ASL.tok('--ink-3'); c.textAlign = 'right'; c.fillText('extrapolated', X(1.5) - 4, py + 12);
        c.textAlign = 'left'; c.fillText(pf.ellip ? 'elliptical: δ = 0' : `AR ${pf.AR.toFixed(1)}`, X(xx) + 8, Y(dd) - 6);
      },
    });
  }
  pfUpd();
})();
