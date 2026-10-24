/* Materials: specific strength vs specific stiffness (log-log), property table, and the 747/777/787 material shift. */
(function () {
  'use strict';
  const ASL = window.ASL;
  const cv = document.getElementById('mt-ashby');
  if (!cv) return;
  // ρ g/cm³, E GPa, σ_ult MPa (typical room-temperature values)
  const MAT = [
    { name: 'Aluminium 2024-T3', short: 'Al 2024', fam: 'metal', rho: 2.78, E: 73, s: 483 },
    { name: 'Aluminium 7075-T6', short: 'Al 7075', fam: 'metal', rho: 2.81, E: 72, s: 572 },
    { name: 'Steel 4340 (heat-treated)', short: 'Steel 4340', fam: 'metal', rho: 7.85, E: 205, s: 1280 },
    { name: 'Titanium Ti-6Al-4V', short: 'Ti-6Al-4V', fam: 'metal', rho: 4.43, E: 114, s: 950 },
    { name: 'Carbon/epoxy, quasi-isotropic', short: 'CFRP quasi-iso', fam: 'comp', rho: 1.6, E: 60, s: 600 },
    { name: 'Carbon/epoxy, unidirectional (along fibers)', short: 'CFRP 0°', fam: 'comp', rho: 1.6, E: 135, s: 1800 },
    { name: 'Glass/epoxy, woven', short: 'GFRP', fam: 'comp', rho: 1.9, E: 20, s: 300 },
    { name: 'Sitka spruce (along grain)', short: 'Spruce', fam: 'wood', rho: 0.43, E: 10.5, s: 70 },
    { name: 'Balsa, medium (along grain)', short: 'Balsa', fam: 'wood', rho: 0.16, E: 3.5, s: 20 },
  ];
  const TOK = { metal: '--metal', comp: '--accent', wood: '--wood' };
  document.getElementById('mt-table').innerHTML = MAT.map((m) => `<tr><td>${m.name}</td><td class="sym">${m.rho.toFixed(2)}</td><td class="sym">${m.E}</td><td class="sym">${m.s.toLocaleString()}</td><td class="sym">${(m.E / m.rho).toFixed(0)}</td><td class="sym">${(m.s / m.rho).toFixed(0)}</td></tr>`).join('') +
    '<tr><td colspan="6" class="hint">E/ρ in MN·m/kg (GPa per g/cm³); σ/ρ in kN·m/kg (MPa per g/cm³).</td></tr>';

  ASL.view(cv, (ctx, w, h) => {
    const lx = [Math.log10(5), Math.log10(150)], ly = [Math.log10(40), Math.log10(2000)];
    const px = 52, py = 12, pw = w - px - 14, ph = h - py - 30;
    const X = (v) => px + ((Math.log10(v) - lx[0]) / (lx[1] - lx[0])) * pw;
    const Y = (v) => py + ph - ((Math.log10(v) - ly[0]) / (ly[1] - ly[0])) * ph;
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.strokeStyle = ASL.rgba('--ink-3', 0.18); ctx.lineWidth = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (const t of [5, 10, 20, 50, 100, 150]) { ctx.beginPath(); ctx.moveTo(X(t), py); ctx.lineTo(X(t), py + ph); ctx.stroke(); ctx.fillText(String(t), X(t), py + ph + 4); }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (const t of [50, 100, 200, 500, 1000, 2000]) { ctx.beginPath(); ctx.moveTo(px, Y(t)); ctx.lineTo(px + pw, Y(t)); ctx.stroke(); ctx.fillText(t.toLocaleString(), px - 5, Y(t)); }
    ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.6); ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = ASL.tok('--ink-2'); ctx.font = ASL.font(10, 'mono'); ctx.textAlign = 'right';
    ctx.fillText('specific stiffness E/ρ (MN·m/kg)', px + pw - 4, py + ph - 6);
    ctx.textAlign = 'left'; ctx.fillText('specific strength σ/ρ (kN·m/kg)', px + 5, py + 12);
    // the metals' common specific stiffness
    ctx.strokeStyle = ASL.rgba('--metal', 0.6); ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(X(26), py + 32); ctx.lineTo(X(26), py + ph); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = ASL.tok('--metal'); ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = w > 520 ? 'left' : 'center';
    ctx.fillText(w > 520 ? 'Al, Ti, steel: E/ρ ≈ 26 for all three' : 'Al, Ti, steel: E/ρ ≈ 26', w > 520 ? X(26) - 4 : px + pw / 2, py + 28);
    // the metals and spruce sit almost on top of each other, so their labels fan out on leader lines;
    // the three right-hand metal labels are stacked in rows measured from titanium's point
    const pos = (m) => [X(m.E / m.rho), Y(m.s / m.rho)];
    const ti = pos(MAT.find((m) => m.short === 'Ti-6Al-4V'));
    const ROW = { 'Ti-6Al-4V': -10, 'Al 7075': 6, 'Al 2024': 22 };
    const OFF = { 'Steel 4340': [30, 38], Spruce: [-46, -14, 'right'], Balsa: [-9, 4, 'right'], GFRP: [9, 4], 'CFRP quasi-iso': [9, -8], 'CFRP 0°': [-9, 16, 'right'] };
    const anchor = (m) => {
      const [x, y] = pos(m);
      if (m.short in ROW) return [ti[0] + 66, ti[1] + ROW[m.short], 'left'];
      const o = OFF[m.short] || [9, 4];
      return [x + o[0], y + o[1], o[2] || 'left'];
    };
    for (const m of MAT) {
      const [x, y] = pos(m), [ax, ay, al] = anchor(m);
      if (Math.hypot(ax - x, ay - y) > 18) {
        ctx.strokeStyle = ASL.rgba(TOK[m.fam], 0.7); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ax + (al === 'right' ? 3 : -3), ay - 4); ctx.stroke();
      }
    }
    for (const m of MAT) {
      const [x, y] = pos(m), [ax, ay, al] = anchor(m);
      ctx.fillStyle = ASL.tok(TOK[m.fam]); ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 2 * Math.PI); ctx.fill();
      ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = al; ctx.fillText(m.short, ax, ay);
    }
    if (w > 520) { ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(10, 'mono'); ctx.textAlign = 'right'; ctx.fillText('better ↗', px + pw - 6, py + 44); }
  });

  /* ---------- 747 / 777 / 787 structural material share ---------- */
  const SHARE = [
    { ac: '747 (1960s)', v: { aluminium: 81, steel: 13, titanium: 4, composites: 1, other: 1 } },
    { ac: '777 (1980s–90s)', v: { aluminium: 70, steel: 11, titanium: 7, composites: 11, other: 1 } },
    { ac: '787 (2000s)', v: { aluminium: 20, steel: 10, titanium: 15, composites: 50, other: 5 } },
  ];
  const KEYS = [['aluminium', '--metal'], ['steel', '--ink-2'], ['titanium', '--jet'], ['composites', '--accent'], ['other', '--wood']];
  document.getElementById('mt-share-legend').innerHTML = KEYS.map(([k, t]) => `<span><i style="background:var(${t})"></i><span class="t">${k}</span></span>`).join('');
  ASL.view(document.getElementById('mt-share'), (ctx, w, h) => {
    const narrow = w < 480;
    const px = narrow ? 8 : 118, py = 12, pw = w - px - 12, rowH = (h - py - 34) / SHARE.length;
    ctx.font = ASL.font(10); ctx.fillStyle = ASL.tok('--ink-3'); ctx.textAlign = 'center';
    for (const t of [0, 25, 50, 75, 100]) {
      const x = px + (t / 100) * pw;
      ctx.strokeStyle = ASL.rgba('--ink-3', 0.18); ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x, h - 28); ctx.stroke();
      ctx.fillText(`${t}%`, x, h - 14);
    }
    SHARE.forEach((s, i) => {
      const y = py + i * rowH + (narrow ? rowH * 0.32 : rowH * 0.18), bh = rowH * (narrow ? 0.5 : 0.64);
      let x = px;
      ctx.font = ASL.font(narrow ? 10 : 11, 'mono', 700); ctx.fillStyle = ASL.tok('--ink'); ctx.textAlign = narrow ? 'left' : 'right';
      ctx.fillText(s.ac, narrow ? px : px - 8, narrow ? y - 5 : y + bh / 2 + 4);
      for (const [k, tok] of KEYS) {
        const ww = (s.v[k] / 100) * pw;
        ctx.fillStyle = ASL.tok(tok); ctx.fillRect(x, y, Math.max(0, ww - 1), bh);
        if (ww > 30) { ctx.fillStyle = ASL.tok('--surface'); ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'center'; ctx.fillText(`${s.v[k]}%`, x + ww / 2, y + bh / 2 + 4); }
        x += ww;
      }
    });
  });
})();
