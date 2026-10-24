/* Thrust required (with the matching point on the drag polar) and power required (with the backside). */
(function () {
  'use strict';
  const ASL = window.ASL, P = ASL.perf;
  const ALT = { c172: 8000, t38: 10000, crj: 30000, c295: 15000 };
  const IDS = ['c172', 't38', 'crj', 'c295'];
  const row = (k, v) => `<div class="readout"><span class="k">${k}</span><span class="v">${v}</span></div>`;

  /* map a 0..1 slider onto [V_lo, V_hi] for the current model */
  const span = (m) => [m.Vstall * 0.9, Math.max(m.VLD * 2.3, m.Vstall * 2.6)];

  /* ---------------- thrust required ---------------- */
  (function () {
    const c1 = document.getElementById('tr-curve');
    if (!c1) return;
    const st = { ac: P.ac('c172'), t: 0.4 };
    let m = P.model(st.ac, { h: ALT[st.ac.id] });
    const V = (t = st.t) => { const [a, b] = span(m); return a + (b - a) * t; };
    const vSl = ASL.range('tr-v', (x) => P.vBoth(V(x)), (x) => { st.t = x; upd(); });
    P.chips(document.getElementById('tr-ac'), IDS, (ac) => { st.ac = ac; m = P.model(ac, { h: ALT[ac.id] }); vSl.set(st.t); upd(); }, 'c172');
    const pill = document.getElementById('tr-pill'), readEl = document.getElementById('tr-read');
    const v1 = ASL.view(c1, drawCurve), v2 = ASL.view(document.getElementById('tr-polar'), drawPolar);
    // start the cursor at L/D max
    { const [a, b] = span(m); st.t = (m.VLD - a) / (b - a); vSl.set(st.t); }

    function upd() {
      const v = V(), cl = m.cl(v), cd = m.cd0 + m.k * cl * cl, tp = m.Tpar(v), ti = m.Tind(v);
      readEl.innerHTML = [
        row('Condition', `${st.ac.name}, ${ALT[st.ac.id].toLocaleString()} ft, ${st.ac.W.toLocaleString()} lb`),
        row('q = ½ρV²', `${m.q(v).toFixed(1)} lb/ft²`),
        row('C<sub>L</sub> = W/(qS)', cl.toFixed(3)),
        row('C<sub>D</sub> = C<sub>D0</sub> + kC<sub>L</sub>²', `${m.cd0.toFixed(3)} + ${(cd - m.cd0).toFixed(4)} = ${cd.toFixed(4)}`),
        row('T<sub>R</sub> = D', `<span class="c-par">${P.lb(tp)}</span> + <span class="c-ind">${P.lb(ti)}</span> = <b>${P.lb(tp + ti)}</b>`),
        row('L/D = C<sub>L</sub>/C<sub>D</sub>', `${(cl / cd).toFixed(2)} (max ${m.LDmax.toFixed(2)})`),
      ].join('');
      let cls = 'neutral', txt;
      if (v < m.Vstall) { cls = 'unstable'; txt = 'Below stall speed: C_L above C_L,max'; }
      else if (Math.abs(v / m.VLD - 1) < 0.02) { cls = 'stable'; txt = 'At L/D max: parasite = drag due to lift'; }
      else if (v < m.VLD) txt = 'Slower than L/D max: drag due to lift is bigger';
      else txt = 'Faster than L/D max: parasite drag is bigger';
      pill.className = `pill ${cls}`; pill.textContent = txt;
      v1.invalidate(); v2.invalidate();
    }

    function drawCurve(ctx, w, h) {
      const [lo, hi] = span(m), v = V();
      const xr = [0, hi * 1.02], ymax = m.TRmin * 3;
      const tot = [], par = [], ind = [];
      for (let x = lo * 0.75; x <= xr[1]; x += xr[1] / 300) {
        const cut = (y) => (y > ymax * 1.05 ? NaN : y);
        tot.push([x, cut(m.TR(x))]); par.push([x, cut(m.Tpar(x))]); ind.push([x, cut(m.Tind(x))]);
      }
      const px = 56, py = 12, pw = w - px - 12, ph = h - py - 28;
      ASL.chart(ctx, {
        x: px, y: py, w: pw, h: ph, xr, yr: [0, ymax], xLabel: 'airspeed V (ft/s)', yLabel: 'T_R or D (lb)', yFmt: (y) => Math.round(y).toLocaleString(),
        before: (c, X) => { c.fillStyle = ASL.rgba('--unstable', 0.07); c.fillRect(px, py, X(m.Vstall) - px, ph); },
        series: [
          { pts: par, color: ASL.tok('--par'), width: 2, dash: [6, 4] },
          { pts: ind, color: ASL.tok('--ind'), width: 2, dash: [6, 4] },
          { pts: tot, color: ASL.tok('--ink'), width: 2.6 },
        ],
        after: (c, X, Y) => {
          c.font = ASL.font(10, 'mono', 700);
          c.fillStyle = ASL.tok('--par'); c.textAlign = 'right';
          const xp = xr[1] * 0.97; if (m.Tpar(xp) < ymax) c.fillText('parasite ∝ V²', X(xp), Y(m.Tpar(xp)) + 16);
          c.fillStyle = ASL.tok('--ind'); c.textAlign = 'left';
          const xi = m.VLD * 1.55; c.fillText('drag due to lift ∝ 1/V²', X(xi), Y(m.Tind(xi)) - 8);
          // L/D max: parasite = induced
          c.strokeStyle = ASL.rgba('--accent', 0.6); c.setLineDash([3, 3]); c.lineWidth = 1;
          c.beginPath(); c.moveTo(X(m.VLD), Y(0)); c.lineTo(X(m.VLD), Y(m.TRmin)); c.stroke(); c.setLineDash([]);
          c.fillStyle = ASL.tok('--accent'); c.beginPath(); c.arc(X(m.VLD), Y(m.TRmin), 5, 0, 2 * Math.PI); c.fill();
          c.beginPath(); c.arc(X(m.VLD), Y(m.TRmin / 2), 3.5, 0, 2 * Math.PI); c.fill();
          c.textAlign = 'center'; c.fillText('L/D max', X(m.VLD), Y(m.TRmin) - 10);
          // cursor
          if (v <= xr[1]) {
            c.strokeStyle = ASL.rgba('--ink', 0.45); c.setLineDash([3, 3]);
            c.beginPath(); c.moveTo(X(v), Y(0)); c.lineTo(X(v), Y(Math.min(m.TR(v), ymax))); c.stroke(); c.setLineDash([]);
            for (const [y, tok] of [[m.Tpar(v), '--par'], [m.Tind(v), '--ind'], [m.TR(v), '--ink']]) if (y <= ymax) { c.fillStyle = ASL.tok(tok); c.beginPath(); c.arc(X(v), Y(y), tok === '--ink' ? 5 : 3.5, 0, 2 * Math.PI); c.fill(); }
          }
        },
      });
    }

    function drawPolar(ctx, w, h) {
      const v = V(), cl = m.cl(v), cd = m.cd0 + m.k * cl * cl;
      const clTop = Math.max(m.clmax, Math.min(cl, 2)) * 1.05, cdTop = (m.cd0 + m.k * clTop * clTop) * 1.05;
      const pts = [];
      for (let c = 0; c <= clTop; c += clTop / 200) pts.push([m.cd0 + m.k * c * c, c]);
      const px = 50, py = 12, pw = w - px - 12, ph = h - py - 28;
      const xt = ASL.niceTicks(0, cdTop, 5), step = xt[1] - xt[0], dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
      ASL.chart(ctx, {
        x: px, y: py, w: pw, h: ph, xr: [0, cdTop], yr: [0, clTop], xTicks: xt, xFmt: (x) => x.toFixed(dec), yFmt: (y) => y.toFixed(1),
        xLabel: 'drag coefficient C_D', yLabel: 'C_L (drag polar)',
        series: [{ pts, color: ASL.tok('--ink'), width: 2.4 }],
        after: (c, X, Y) => {
          const ld = m.LDmax, xe = Math.min(cdTop, clTop / ld);
          c.strokeStyle = ASL.tok('--accent'); c.lineWidth = 1.4; c.setLineDash([6, 4]);
          c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(xe), Y(xe * ld)); c.stroke(); c.setLineDash([]);
          c.fillStyle = ASL.tok('--accent'); c.beginPath(); c.arc(X(2 * m.cd0), Y(m.clLD), 5, 0, 2 * Math.PI); c.fill();
          c.font = ASL.font(10, 'mono', 700); c.textAlign = 'left';
          c.fillText(`tangent: (L/D)max = ${ld.toFixed(1)}`, X(2 * m.cd0) + 9, Y(m.clLD) + 14);
          if (cl <= clTop && cd <= cdTop) {
            c.strokeStyle = ASL.rgba('--ink', 0.45); c.lineWidth = 1; c.setLineDash([3, 3]);
            c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(cd), Y(cl)); c.stroke(); c.setLineDash([]);
            c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(X(cd), Y(cl), 5, 0, 2 * Math.PI); c.fill();
            c.textAlign = 'right'; // tangent label sits below-right, so this one goes above-left
            c.fillText(`now: L/D = ${(cl / cd).toFixed(1)}`, X(cd) - 9, Y(cl) - 8);
          }
          c.fillStyle = ASL.tok('--ink-3'); c.textAlign = 'right'; c.font = ASL.font(10, 'mono');
          c.fillText('slope of a line from the origin = C_L/C_D = L/D', px + pw - 4, py + ph - 26);
        },
      });
    }
    upd();
  })();

  /* ---------------- power required ---------------- */
  (function () {
    const cv = document.getElementById('pr-curve');
    if (!cv) return;
    const st = { ac: P.ac('c172'), t: 0.35 };
    let m = P.model(st.ac, { h: ALT[st.ac.id] });
    const V = (t = st.t) => { const [a, b] = span(m); return a + (b - a) * t; };
    const vSl = ASL.range('pr-v', (x) => P.vBoth(V(x)), (x) => { st.t = x; upd(); });
    P.chips(document.getElementById('pr-ac'), IDS, (ac) => { st.ac = ac; m = P.model(ac, { h: ALT[ac.id] }); vSl.set(st.t); upd(); }, 'c172');
    const pill = document.getElementById('pr-pill'), readEl = document.getElementById('pr-read');
    const vw = ASL.view(cv, draw);

    function upd() {
      const v = V(), cl = m.cl(v), ratio = (m.k * cl * cl) / m.cd0;
      readEl.innerHTML = [
        row('P<sub>R</sub> = T<sub>R</sub>V', `${P.hp(m.PR(v))} (${Math.round(m.PR(v)).toLocaleString()} ft·lb/s)`),
        row('T<sub>R</sub>', P.lb(m.TR(v))),
        row('C<sub>L</sub>', cl.toFixed(3)),
        row('kC<sub>L</sub>² / C<sub>D0</sub>', `${ratio.toFixed(2)} (1 at L/D max, 3 at P<sub>R,min</sub>)`),
        row('V<sub>P<sub>R</sub>,min</sub> / V<sub>L/D</sub>', `${P.vBoth(m.VPR)} / ${P.vBoth(m.VLD)} = ${(m.VPR / m.VLD).toFixed(3)}`),
        row('P<sub>R,min</sub>', P.hp(m.PRmin)),
      ].join('');
      let cls = 'stable', txt = 'Front side: slower needs less power';
      if (v < m.Vstall) { cls = 'unstable'; txt = 'Below stall speed'; }
      else if (Math.abs(v / m.VPR - 1) < 0.02) { cls = 'neutral'; txt = 'At minimum power required: induced = 3 × parasite'; }
      else if (v < m.VPR) { cls = 'marginal'; txt = 'Backside: slowing down needs more power'; }
      pill.className = `pill ${cls}`; pill.textContent = txt;
      vw.invalidate();
    }

    function draw(ctx, w, h) {
      const [lo, hi] = span(m), v = V();
      const xr = [0, hi * 1.02], ymax = (m.PRmin * 3.2) / P.HP;
      const tot = [], par = [], ind = [];
      for (let x = lo * 0.7; x <= xr[1]; x += xr[1] / 300) {
        const cut = (y) => (y > ymax * 1.05 ? NaN : y);
        tot.push([x, cut(m.PR(x) / P.HP)]); par.push([x, cut((m.Tpar(x) * x) / P.HP)]); ind.push([x, cut((m.Tind(x) * x) / P.HP)]);
      }
      const px = 52, py = 12, pw = w - px - 12, ph = h - py - 28;
      ASL.chart(ctx, {
        x: px, y: py, w: pw, h: ph, xr, yr: [0, ymax], xLabel: 'airspeed V (ft/s)', yLabel: 'P_R (hp)', yFmt: (y) => Math.round(y).toLocaleString(),
        before: (c, X) => {
          c.fillStyle = ASL.rgba('--marginal', 0.1); c.fillRect(X(m.Vstall), py, X(m.VPR) - X(m.Vstall), ph);
          c.fillStyle = ASL.rgba('--unstable', 0.07); c.fillRect(px, py, X(m.Vstall) - px, ph);
          c.font = ASL.font(10, 'mono', 700); c.fillStyle = ASL.tok('--marginal'); c.textAlign = 'center';
          if (X(m.VPR) - X(m.Vstall) > 60) c.fillText('backside', (X(m.Vstall) + X(m.VPR)) / 2, py + 14);
        },
        series: [
          { pts: par, color: ASL.tok('--par'), width: 2, dash: [6, 4] },
          { pts: ind, color: ASL.tok('--ind'), width: 2, dash: [6, 4] },
          { pts: tot, color: ASL.tok('--ink'), width: 2.6 },
        ],
        after: (c, X, Y) => {
          c.font = ASL.font(10, 'mono', 700);
          const slope = m.PR(m.VLD) / P.HP / m.VLD, xe = Math.min(xr[1], (ymax * 0.98) / slope);
          c.strokeStyle = ASL.tok('--accent'); c.lineWidth = 1.4; c.setLineDash([6, 4]);
          c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(xe), Y(xe * slope)); c.stroke(); c.setLineDash([]);
          c.fillStyle = ASL.tok('--accent');
          c.beginPath(); c.arc(X(m.VLD), Y(m.PR(m.VLD) / P.HP), 4.5, 0, 2 * Math.PI); c.fill();
          c.textAlign = 'right'; c.fillText('L/D max (tangent)', X(m.VLD) - 8, Y(m.PR(m.VLD) / P.HP) - 8);
          c.beginPath(); c.arc(X(m.VPR), Y(m.PRmin / P.HP), 5, 0, 2 * Math.PI); c.fill();
          c.textAlign = 'center'; c.fillText('P_R,min', X(m.VPR), Y(m.PRmin / P.HP) + 18);
          c.fillStyle = ASL.tok('--par'); c.textAlign = 'right';
          const xp = xr[1] * 0.97; if ((m.Tpar(xp) * xp) / P.HP < ymax) c.fillText('parasite ∝ V³', X(xp), Y((m.Tpar(xp) * xp) / P.HP) + 16);
          c.fillStyle = ASL.tok('--ind'); c.textAlign = 'left';
          const xi = m.VLD * 1.5; c.fillText('due to lift ∝ 1/V', X(xi), Y((m.Tind(xi) * xi) / P.HP) - 8);
          if (v <= xr[1] && m.PR(v) / P.HP <= ymax) {
            c.strokeStyle = ASL.rgba('--ink', 0.45); c.lineWidth = 1; c.setLineDash([3, 3]);
            c.beginPath(); c.moveTo(X(v), Y(0)); c.lineTo(X(v), Y(m.PR(v) / P.HP)); c.stroke(); c.setLineDash([]);
            c.fillStyle = ASL.tok('--ink'); c.beginPath(); c.arc(X(v), Y(m.PR(v) / P.HP), 5, 0, 2 * Math.PI); c.fill();
          }
        },
      });
    }
    { const [a, b] = span(m); st.t = (m.VPR * 0.9 - a) / (b - a); vSl.set(st.t); }
    upd();
  })();
})();
