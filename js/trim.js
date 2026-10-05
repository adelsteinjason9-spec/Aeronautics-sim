/* Trim diagram explorer: ASEN 2502 longitudinal static stability equations, live.
   C_M,cg = C_M0 + alpha_a * dCM/dalpha, all angles in degrees (absolute angle of attack). */
(function () {
  'use strict';
  const ASL = window.ASL;
  const cvs = document.getElementById('trim-canvas');
  if (!cvs) return;

  const CLMAX = 1.6; // used only to mark an approximate stall angle (linear lift curve)
  const KT = 1.69; // ft/s per knot (data package)
  const PRESETS = [
    { id: 'c172', name: 'Practice Set #10–11 (C172)', p: { hcg: 0.77, hac: 0.65, vh: 0.6, a: 0.078, at: 0.06, deda: 0.4, cmac: -0.05, it: 3, e0: 0, W: 2000, S: 174, alt: 0 } },
    { id: 'notrim', name: 'Stable, not trimmable', p: { hcg: 0.77, hac: 0.65, vh: 0.6, a: 0.078, at: 0.06, deda: 0.4, cmac: -0.05, it: 0, e0: 0, W: 2000, S: 174, alt: 0 } },
    { id: 'aft', name: 'CG behind the NP', p: { hcg: 0.98, hac: 0.65, vh: 0.6, a: 0.078, at: 0.06, deda: 0.4, cmac: -0.05, it: 3, e0: 0, W: 2000, S: 174, alt: 0 } },
    { id: 'wing', name: 'Flying wing (reflexed)', p: { hcg: 0.2, hac: 0.25, vh: 0, a: 0.078, at: 0.06, deda: 0.4, cmac: 0.01, it: 0, e0: 0, W: 2000, S: 174, alt: 0 } },
  ];
  const NUDGES = [
    { label: 'CG forward 5% c̄', f: (p) => { p.hcg -= 0.05; } },
    { label: 'CG aft 5% c̄', f: (p) => { p.hcg += 0.05; } },
    { label: 'Bigger tail (V_H +0.1)', f: (p) => { p.vh += 0.1; } },
    { label: 'Nose-up trim (i_t +1°)', f: (p) => { p.it += 1; } },
    { label: 'Nose-down trim (i_t −1°)', f: (p) => { p.it -= 1; } },
    { label: 'More camber (C_Mac −0.02)', f: (p) => { p.cmac -= 0.02; } },
    { label: 'Less downwash (∂ε/∂α −0.1)', f: (p) => { p.deda -= 0.1; } },
    { label: 'Higher wing AR (a +0.01)', f: (p) => { p.a += 0.01; } },
  ];
  const KEYS = ['hcg', 'hac', 'vh', 'a', 'at', 'deda', 'cmac', 'it', 'e0', 'W', 'S', 'alt'];
  const IDS = { hcg: 'tr-hcg', hac: 'tr-hac', vh: 'tr-vh', a: 'tr-a', at: 'tr-at', deda: 'tr-deda', cmac: 'tr-cmac', it: 'tr-it', e0: 'tr-e0', W: 'tr-w', S: 'tr-s', alt: 'tr-alt' };
  const FMT = {
    hcg: (v) => v.toFixed(2), hac: (v) => v.toFixed(2), vh: (v) => v.toFixed(2),
    a: (v) => `${v.toFixed(3)}/°`, at: (v) => `${v.toFixed(3)}/°`, deda: (v) => v.toFixed(2),
    cmac: (v) => ASL.fmt(v, 3, true), it: (v) => `${ASL.fmt(v, 1, true)}°`, e0: (v) => `${ASL.fmt(v, 1, true)}°`,
    W: (v) => `${Math.round(v)} lb`, S: (v) => `${Math.round(v)} ft²`, alt: (v) => `${Math.round(v).toLocaleString()} ft`,
  };

  const state = { p: Object.assign({}, PRESETS[0].p), ghost: null, probe: null, preset: 'c172' };
  const ranges = {};
  for (const k of KEYS) {
    ranges[k] = ASL.range(IDS[k], FMT[k], (v) => { state.p[k] = v; state.ghost = null; whatifEl.innerHTML = ''; state.preset = null; update(); });
  }

  /* ---------- the model (equation sheet) ---------- */
  function isaRho(h) { // English units, troposphere
    const T = 518.69 - 0.0035662 * h;
    return 0.002377 * Math.pow(T / 518.69, 4.2559);
  }
  function solve(p) {
    const k = 1 - p.deda;
    const wingArm = p.hcg - p.hac;
    const ratio = p.a > 0 ? p.at / p.a : 0;
    const tailTerm = ratio * p.vh * k;
    const slope = p.a * (wingArm - tailTerm);
    const hnp = p.hac + p.vh * ratio * k;
    const sm = hnp - p.hcg;
    const cm0 = p.cmac + p.vh * p.at * (p.it + p.e0);
    const ae = Math.abs(slope) > 1e-7 ? -cm0 / slope : NaN;
    const cl = p.a * ae;
    const rho = isaRho(p.alt);
    const V = ae > 0 && cl > 0 ? Math.sqrt((2 * p.W) / (rho * p.S * cl)) : NaN;
    const astall = CLMAX / p.a;
    const tol = 2e-4;
    const stab = slope < -tol ? 'stable' : slope > tol ? 'unstable' : 'neutral';
    let trim;
    if (stab === 'neutral') trim = Math.abs(cm0) < 1e-4 ? 'any' : 'none';
    else if (!(ae > 0)) trim = 'negative';
    else if (ae > astall) trim = 'stall';
    else trim = 'ok';
    return { k, wingArm, ratio, tailTerm, slope, hnp, sm, cm0, ae, cl, rho, V, astall, stab, trim,
      wb0: p.cmac, wbSlope: p.a * wingArm, t0: p.vh * p.at * (p.it + p.e0), tSlope: -p.at * p.vh * k };
  }

  /* ---------- UI ---------- */
  const pillsEl = document.getElementById('trim-pills');
  const stepsEl = document.getElementById('trim-steps');
  const whatifEl = document.getElementById('trim-whatif');
  const presetEl = document.getElementById('trim-presets');
  const nudgeEl = document.getElementById('trim-nudges');
  presetEl.innerHTML = PRESETS.map((x) => `<button type="button" class="chip" data-id="${x.id}" aria-pressed="false">${x.name}</button>`).join('');
  nudgeEl.innerHTML = NUDGES.map((x, i) => `<button type="button" class="chip" data-i="${i}">${x.label.replace(/_([A-Za-z]+)/g, '<sub>$1</sub>')}</button>`).join('');

  function setParams(p) {
    state.p = Object.assign({}, p);
    for (const k of KEYS) { ranges[k].set(state.p[k]); state.p[k] = ranges[k].get(); }
  }
  function load(id) {
    const pr = PRESETS.find((x) => x.id === id);
    if (!pr) return;
    state.preset = id; state.ghost = null; state.probe = null; whatifEl.innerHTML = '';
    setParams(pr.p);
    update();
  }
  for (const b of presetEl.querySelectorAll('.chip')) b.addEventListener('click', () => load(b.dataset.id));
  for (const b of nudgeEl.querySelectorAll('.chip')) {
    b.addEventListener('click', () => {
      const before = Object.assign({}, state.p);
      const next = Object.assign({}, state.p);
      NUDGES[+b.dataset.i].f(next);
      setParams(next);
      state.ghost = before; state.preset = null;
      update();
      describeChange(before, state.p, NUDGES[+b.dataset.i].label);
    });
  }
  ASL.trimLoad = (id) => { load(id); document.getElementById('trim-lab').scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' }); };
  for (const b of document.querySelectorAll('[data-load-trim]')) b.addEventListener('click', () => ASL.trimLoad(b.dataset.loadTrim));

  const f = (x, d = 3) => ASL.fmt(x, d, false);
  const fs = (x, d = 3) => ASL.fmt(x, d, true);
  const sig = (x) => {
    if (!isFinite(x)) return '—';
    const a = Math.abs(x);
    const d = a >= 100 ? 1 : a >= 1 ? 2 : a >= 0.1 ? 3 : 4;
    return ASL.fmt(x, d);
  };
  const fr = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
  const DCM = fr('∂C<sub>M,cg</sub>', '∂α<sub>a</sub>');

  function describeChange(b, a, label) {
    const s0 = solve(b), s1 = solve(a);
    const arrow = (x0, x1, fmt, unit = '') => `${fmt(x0)}${unit} → <b>${fmt(x1)}${unit}</b>`;
    const dir = (x0, x1, more, less) => (Math.abs(x1 - x0) < 1e-9 ? 'unchanged' : x1 < x0 ? more : less);
    const vt = (s) => (isFinite(s.V) ? `${(s.V / KT).toFixed(1)} kt` : 'no trim');
    const at = (s) => (s.ae > 0 ? `${s.ae.toFixed(2)}°` : 'no usable trim');
    whatifEl.innerHTML = `<b>${label.replace(/_([A-Za-z]+)/g, '<sub>$1</sub>')}:</b>
      <span class="c-slope">slope ${arrow(s0.slope, s1.slope, (x) => sig(x))} /° (${dir(s0.slope, s1.slope, 'more stable', 'less stable')})</span>;
      <span class="c-int">C<sub>M0</sub> ${arrow(s0.cm0, s1.cm0, (x) => fs(x, 3))} (${dir(s0.cm0, s1.cm0, 'shifts down', 'shifts up')})</span>;
      α<sub>e</sub> ${at(s0)} → <b>${at(s1)}</b>; V<sub>trim</sub> ${vt(s0)} → <b>${vt(s1)}</b>. <span class="hint">Gray line = before.</span>`;
  }

  function update() {
    const p = state.p, s = solve(p);
    for (const b of presetEl.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.id === state.preset));
    const stabPill = { stable: ['stable', 'Stable: slope < 0'], unstable: ['unstable', 'Unstable: slope > 0'], neutral: ['neutral', 'Neutral: slope ≈ 0'] }[s.stab];
    const trimPill = {
      ok: ['stable', `Trims at α_e = ${s.ae.toFixed(2)}°`],
      negative: ['marginal', 'Only balances at negative α'],
      stall: ['marginal', 'Trim beyond stall'],
      none: ['neutral', 'No trim point'],
      any: ['neutral', 'Balanced at every α'],
    }[s.trim];
    let extra = '';
    if (s.trim === 'ok' && s.stab === 'unstable') extra = '<span class="pill unstable">Balanced but diverges if disturbed</span>';
    pillsEl.innerHTML = `<span class="pill ${stabPill[0]}">${stabPill[1].replace('<', '&lt;').replace('>', '&gt;')}</span><span class="pill ${trimPill[0]}">${trimPill[1].replace('α_e', 'α<sub>e</sub>')}</span>${extra}` +
      (isFinite(s.V) ? `<span class="pill neutral">V<sub>trim</sub> ${s.V.toFixed(0)} ft/s · ${(s.V / KT).toFixed(1)} kt</span>` : '');

    // equation trace
    const rows = [];
    rows.push(['Slope (stability)', `${DCM} = a[(h<sub>cg</sub> − h<sub>ac,wb</sub>) − ${fr('a<sub>t</sub>', 'a')}V<sub>H</sub>(1 − ${fr('∂ε', '∂α')})]`,
      `= ${f(p.a, 3)}[(${f(p.hcg, 2)} − ${f(p.hac, 2)}) − (${f(s.ratio, 3)})(${f(p.vh, 2)})(${f(s.k, 2)})] = ${f(p.a, 3)}[${fs(s.wingArm, 3)} − ${f(s.tailTerm, 3)}]`,
      `${sig(s.slope)} /°`, s.stab === 'stable' ? 'c-stable' : s.stab === 'unstable' ? 'c-unstable' : '']);
    rows.push(['Neutral point', `h<sub>NP</sub> = h<sub>ac,wb</sub> + V<sub>H</sub>${fr('a<sub>t</sub>', 'a')}(1 − ${fr('∂ε', '∂α')})`, `= ${f(p.hac, 2)} + (${f(p.vh, 2)})(${f(s.ratio, 3)})(${f(s.k, 2)})`, f(s.hnp, 3), '']);
    rows.push(['Static margin', 'SM = h<sub>NP</sub> − h<sub>cg</sub>', `= ${f(s.hnp, 3)} − ${f(p.hcg, 2)};   check: −a·SM = ${sig(-p.a * s.sm)} /° (same as the slope)`, `${fs(s.sm, 3)} (${fs(s.sm * 100, 1)}% c̄)`, s.sm > 0 ? 'c-stable' : 'c-unstable']);
    rows.push(['Intercept (balance)', 'C<sub>M0</sub> = C<sub>Mac,wb</sub> + V<sub>H</sub>a<sub>t</sub>(i<sub>t</sub> + ε<sub>0</sub>)', `= ${fs(p.cmac, 3)} + (${f(p.vh, 2)})(${f(p.at, 3)})(${fs(p.it, 1)} + ${fs(p.e0, 1)})`, fs(s.cm0, 4), s.cm0 > 0 ? 'c-stable' : 'c-marginal']);
    rows.push(['Trim angle', `α<sub>e</sub> = ${fr('−C<sub>M0</sub>', '∂C<sub>M,cg</sub>/∂α<sub>a</sub>')}`, `= ${fr(`−(${fs(s.cm0, 4)})`, sig(s.slope))}`, isFinite(s.ae) ? `${fs(s.ae, 2)}°` : '—', s.trim === 'ok' ? 'c-stable' : 'c-marginal']);
    if (s.ae > 0) {
      rows.push(['Trim lift coefficient', 'C<sub>L</sub> = aα<sub>e</sub>', `= (${f(p.a, 3)})(${f(s.ae, 2)})`, f(s.cl, 3), '']);
      rows.push(['Trim velocity (L = W)', `V = √(${fr('2W', 'ρ S C<sub>L</sub>')})`, `= √(${fr(`2(${Math.round(p.W)})`, `(${s.rho.toFixed(6)})(${Math.round(p.S)})(${f(s.cl, 3)})`)})`, isFinite(s.V) ? `${s.V.toFixed(1)} ft/s = ${(s.V / KT).toFixed(1)} kt` : '—', '']);
    } else {
      rows.push(['Trim velocity', 'No positive trim angle, so there is no level-flight trim speed.', 'Raise C<sub>M0</sub> (more i<sub>t</sub>, less camber) or fix the slope.', '—', 'c-marginal']);
    }
    stepsEl.innerHTML = rows.map(([l, e, n, r, c], i) => `<div class="step"><span class="sl">${i + 1}. ${l}</span><span class="se"><span>${e}</span><span class="num">${n}</span></span><span class="sr ${c}">= ${r}</span></div>`).join('');
    v.invalidate();
  }

  /* ---------- trim diagram ---------- */
  const v = ASL.view(cvs, draw);
  const box = {};
  const probeFromEvent = (e) => {
    const r = cvs.getBoundingClientRect();
    const x = e.clientX - r.left;
    if (!box.X) return;
    state.probe = ASL.clamp(box.xr[0] + ((x - box.px) / box.pw) * (box.xr[1] - box.xr[0]), box.xr[0], box.xr[1]);
    v.invalidate();
  };
  let dragging = false;
  cvs.addEventListener('pointerdown', (e) => { dragging = true; cvs.setPointerCapture(e.pointerId); probeFromEvent(e); });
  cvs.addEventListener('pointermove', (e) => { if (dragging) probeFromEvent(e); });
  cvs.addEventListener('pointerup', () => { dragging = false; });
  cvs.addEventListener('pointercancel', () => { dragging = false; });

  function draw(ctx, w, h) {
    const p = state.p, s = solve(p);
    const xr = [-5, 25];
    const lim = ASL.clamp(Math.max(0.3, Math.abs(s.cm0) * 1.5), 0.3, 0.8);
    const yr = [-lim, lim];
    const px = 52, py = 12, pw = w - px - 16, ph = h - py - 30;
    Object.assign(box, { px, pw, xr });
    const line = (c0, m) => [[xr[0], c0 + m * xr[0]], [xr[1], c0 + m * xr[1]]];
    const stabCol = s.stab === 'stable' ? ASL.tok('--stable') : s.stab === 'unstable' ? ASL.tok('--unstable') : ASL.tok('--neutral');
    const series = [];
    if (state.ghost) { const g = solve(state.ghost); series.push({ pts: line(g.cm0, g.slope), color: ASL.rgba('--ink-3', 0.75), width: 2, dash: [6, 5] }); }
    series.push({ pts: line(s.wb0, s.wbSlope), color: ASL.rgba('--roll', 0.65), width: 1.5, dash: [8, 4] });
    series.push({ pts: line(s.t0, s.tSlope), color: ASL.rgba('--yaw', 0.75), width: 1.5, dash: [2, 4] });
    series.push({ pts: line(s.cm0, s.slope), color: stabCol, width: 3 });
    const { X, Y } = ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr, yr, xZero: true,
      xTicks: [-5, 0, 5, 10, 15, 20, 25], yTicks: ASL.niceTicks(yr[0], yr[1], 4),
      yFmt: (val) => ASL.fmt(val, 2), xLabel: 'absolute angle of attack α_a (deg)', yLabel: 'C_M,cg   (+ = nose up)',
      before: (c, Xf, Yf) => {
        c.fillStyle = ASL.rgba('--pitch', 0.05); c.fillRect(px, py, pw, Yf(0) - py);
        c.fillStyle = ASL.rgba('--roll', 0.04); c.fillRect(px, Yf(0), pw, py + ph - Yf(0));
        c.font = ASL.font(10); c.fillStyle = ASL.tok('--ink-3'); c.textAlign = 'right';
        c.fillText('nose-up moment', px + pw - 6, py + 26);
        c.fillText('nose-down moment', px + pw - 6, py + ph - 20);
        if (s.astall < xr[1]) {
          const xs = Xf(s.astall);
          c.fillStyle = ASL.rgba('--marginal', 0.08); c.fillRect(xs, py, px + pw - xs, ph);
          c.strokeStyle = ASL.rgba('--marginal', 0.8); c.setLineDash([4, 4]); c.beginPath(); c.moveTo(xs, py); c.lineTo(xs, py + ph); c.stroke(); c.setLineDash([]);
          const room = px + pw - xs > 130;
          c.fillStyle = ASL.tok('--marginal'); c.textAlign = room ? 'left' : 'right';
          c.fillText(`≈ stall (C_L,max ${CLMAX})`, room ? xs + 4 : xs - 4, py + 44);
        }
      },
      series,
    });
    ctx.save();
    ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    // component labels at the right edge
    const lab = (txt, c0, m, col, dy) => {
      const xa = 23.5; const ya = ASL.clamp(Y(c0 + m * xa), py + 10, py + ph - 6);
      ctx.font = ASL.font(10, 'mono', 700); ctx.fillStyle = col; ctx.textAlign = 'right'; ctx.fillText(txt, X(xa), ya + dy);
    };
    lab('wing-body', s.wb0, s.wbSlope, ASL.tok('--roll'), -6);
    lab('tail', s.t0, s.tSlope, ASL.tok('--yaw'), 12);
    lab('airplane', s.cm0, s.slope, stabCol, -6);
    // intercept
    ctx.fillStyle = ASL.tok('--pitch');
    ctx.beginPath(); ctx.arc(X(0), Y(ASL.clamp(s.cm0, yr[0], yr[1])), 5, 0, 2 * Math.PI); ctx.fill();
    ctx.font = ASL.font(11, 'mono', 700); ctx.textAlign = 'left';
    ctx.fillText(`C_M0 = ${fs(s.cm0, 3)}`, X(0) + 8, Y(ASL.clamp(s.cm0, yr[0], yr[1])) + (s.cm0 >= 0 ? -8 : 16));
    // slope triangle
    const a0 = isFinite(s.ae) && s.ae > xr[0] && s.ae < 15 ? Math.max(1, s.ae + 2) : 6, a1 = a0 + 5;
    const y0 = s.cm0 + s.slope * a0, y1 = s.cm0 + s.slope * a1;
    if (Math.abs(y1) < lim && Math.abs(y0) < lim) {
      ctx.strokeStyle = ASL.tok('--roll'); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(X(a0), Y(y0)); ctx.lineTo(X(a1), Y(y0)); ctx.lineTo(X(a1), Y(y1)); ctx.stroke();
      ctx.font = ASL.font(10.5, 'mono', 700); ctx.fillStyle = ASL.tok('--roll'); ctx.textAlign = 'left';
      ctx.fillText(`slope ${sig(s.slope)}/°`, X(a1) + 6, (Y(y0) + Y(y1)) / 2 + 4);
    }
    // trim point
    if (isFinite(s.ae) && s.ae > xr[0] && s.ae < xr[1]) {
      const good = s.trim === 'ok';
      ctx.lineWidth = 2.5;
      if (good && s.stab === 'stable') { ctx.fillStyle = ASL.tok('--stable'); ctx.beginPath(); ctx.arc(X(s.ae), Y(0), 6, 0, 2 * Math.PI); ctx.fill(); }
      else { ctx.strokeStyle = s.stab === 'unstable' ? ASL.tok('--unstable') : ASL.tok('--marginal'); ctx.beginPath(); ctx.arc(X(s.ae), Y(0), 6, 0, 2 * Math.PI); ctx.stroke(); }
      ctx.font = ASL.font(11, 'mono', 700); ctx.fillStyle = ASL.tok('--ink'); ctx.textAlign = 'center';
      ctx.fillText(`α_e = ${f(s.ae, 2)}°`, X(s.ae), Y(0) + (s.slope < 0 ? 22 : -12));
    }
    // disturbance probe
    const pa = state.probe !== null ? state.probe : (isFinite(s.ae) && s.ae > 0 && s.ae < 18 ? s.ae + 5 : 10);
    const pc = s.cm0 + s.slope * pa;
    if (Math.abs(pc) < lim) {
      ctx.strokeStyle = ASL.rgba('--ink', 0.35); ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(pa), Y(0)); ctx.lineTo(X(pa), Y(pc)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = ASL.tok('--ink'); ctx.beginPath(); ctx.arc(X(pa), Y(pc), 4, 0, 2 * Math.PI); ctx.fill();
      if (Math.abs(pc) > 0.002) {
        const dirA = pc > 0 ? 1 : -1; // nose-up moment raises alpha
        const toward = isFinite(s.ae) ? Math.sign(s.ae - pa) === dirA : false;
        const col = toward ? ASL.tok('--stable') : ASL.tok('--unstable');
        const xA = X(pa), yA = Y(0) - 14;
        ASL.arrow(ctx, xA, yA, xA + dirA * 46, yA, col, 2.5, 9);
        ctx.font = ASL.font(10.5, 'mono', 700); ctx.fillStyle = col; ctx.textAlign = dirA > 0 ? 'left' : 'right';
        ctx.fillText(`${pc > 0 ? 'nose up' : 'nose down'} → ${toward ? 'back to trim' : 'away from trim'}`, xA + dirA * 52, yA + 4);
      }
    }
    ctx.restore();
  }

  load('c172');
})();
