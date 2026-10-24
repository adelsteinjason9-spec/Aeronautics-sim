/* Engine types: animated schematic, fact card, momentum/propulsive efficiency, and design Mach ranges. */
(function () {
  'use strict';
  const ASL = window.ASL;
  const cvs = document.getElementById('en-canvas');
  if (!cvs) return;

  const STW = ['Low', 'Low', 'Medium', 'Medium-high', 'High', 'Very high'];
  const SFW = ['Low', 'Low', 'Medium-low', 'Medium-high', 'Very high', 'Extreme'];
  const E = [
    { id: 'piston', name: 'Piston prop', bpr: 'Effectively infinite: there is no jet at all', st: 0, sfc: 0, mach: 'Up to about M 0.5',
      thrust: 'All from the propeller, turned by a piston engine', uses: 'Light aircraft, trainers, small utility aircraft',
      pro: 'Cheap, and the most fuel-efficient choice at low speed', con: 'Power falls with altitude; prop tip speed limits top speed', bars: ['PISTON-PROP'] },
    { id: 'turboprop', name: 'Turboprop', bpr: 'Very high: most of the air goes through the propeller', st: 1, sfc: 1, mach: 'Up to about M 0.7',
      thrust: 'Mostly the propeller, with a small push from the core exhaust. A gearbox lets the prop turn slower than the turbine. All the jet engine does is turn the propeller.', uses: 'Commuters and cargo (C-130J, A400M, C-295), turboprop trainers (PC-21)',
      pro: 'Efficient at higher speeds and altitudes than a piston prop', con: 'More complex, bigger and heavier than a piston prop', bars: ['TURBOPROP'] },
    { id: 'hbtf', name: 'High-bypass turbofan', bpr: 'More than about 5 (the 777’s GE90 is about 8–9)', st: 2, sfc: 2, mach: 'Up to about M 0.9',
      thrust: 'Most from the fan; only about 15–20% from the core', uses: 'Airliners, cargo aircraft, tankers',
      pro: 'Low TSFC at high subsonic speed; the inlet slows the air before it reaches the fan', con: 'Big, heavy fan; thrust limited by fan tip speed at high speed', bars: ['HIGH-BYPASS TURBOFAN'] },
    { id: 'lbtf', name: 'Low-bypass turbofan', bpr: 'Less than 5, usually much less (fighter engines are often below 1)', st: 3, sfc: 3, mach: 'Up to about M 2.5 with afterburner',
      thrust: 'Mostly from the jet. On fighters the bypass air mainly cools the engine and the airframe around it, and gives the afterburner fresh, unburned air.', uses: 'Almost all modern fighters (F-35, F-22, F-16)',
      pro: 'Supersonic thrust with better efficiency than a turbojet', con: 'High TSFC, and much higher with the afterburner lit', bars: ['DRY LOW-BYPASS TURBOFAN', 'AFTERBURNING LOW-BYPASS TURBOFAN'] },
    { id: 'tj', name: 'Turbojet', bpr: '0: just the core, no fan', st: 4, sfc: 4, mach: 'Up to about M 3 with afterburner',
      thrust: 'All from the core jet', uses: 'Older jets (Me 262, the original 737-200, the T-38’s J85s), some missiles',
      pro: 'Simple, high specific thrust, small frontal area', con: 'Very high TSFC; few new designs use it', bars: ['AFTERBURNING TURBOJET'] },
    { id: 'ram', name: 'Ramjet / scramjet', bpr: '0: no fan and no compressor', st: 5, sfc: 5, mach: 'Ramjet M 3+, scramjet M 5–7+',
      thrust: 'All from the jet. Shock waves in the inlet compress the air, so there are no moving parts and no turbine. A scramjet keeps the flow supersonic all the way through.', uses: 'Missiles and test vehicles (D-21 drone, X-43A)',
      pro: 'Very high specific thrust; works where turbines can’t', con: 'Extreme TSFC, and it has to be going fast before it works at all', bars: ['RAMJET', '? SCRAMJET'] },
  ];
  const st = { e: E[2] };
  const chipsEl = document.getElementById('en-type');
  chipsEl.innerHTML = E.map((e) => `<button type="button" class="chip" data-id="${e.id}" aria-pressed="${e === st.e}">${e.name}</button>`).join('');
  for (const b of chipsEl.querySelectorAll('.chip')) b.addEventListener('click', () => {
    st.e = E.find((e) => e.id === b.dataset.id);
    for (const c of chipsEl.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c === b));
    parts = []; info(); vm.invalidate();
  });
  const infoEl = document.getElementById('en-info');
  const meter = (n) => `<span class="meter">${[0, 1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  function info() {
    const e = st.e;
    infoEl.innerHTML = `
      <dt>Bypass ratio</dt><dd>${e.bpr}</dd>
      <dt>Specific thrust</dt><dd>${meter(e.st)}${STW[e.st]}</dd>
      <dt>TSFC</dt><dd>${meter(e.sfc)}${SFW[e.sfc]}</dd>
      <dt>Thrust from</dt><dd>${e.thrust}</dd>
      <dt>Speed range</dt><dd>${e.mach}</dd>
      <dt>Used on</dt><dd>${e.uses}</dd>
      <dt>Advantage</dt><dd>${e.pro}</dd>
      <dt>Drawback</dt><dd>${e.con}</dd>`;
  }

  /* ---------- schematic ---------- */
  let parts = [];
  const vw = ASL.view(cvs, drawEngine);
  vw.animating = !ASL.reducedMotion;
  vw.tick = (dt) => { for (const p of parts) p.x += speedAt(p) * dt; };
  // geometry per type, in fractions of width (x) and height (r, half-height units)
  function geo(id) {
    switch (id) {
      case 'piston': return { prop: { x: 0.2, r: 0.85 }, block: [0.23, 0.42, 0.32], streams: [{ r0: 0.05, r1: 0.8, vin: 70, vout: 95, x1: 0.95, col: '--jet' }] };
      case 'turboprop': return { prop: { x: 0.17, r: 0.85 }, gear: [0.2, 0.26, 0.2], core: { x0: 0.27, x1: 0.78, r: 0.22, comp: [0.3, 0.46], burn: [0.46, 0.56], turb: [0.56, 0.64] },
        streams: [{ r0: 0.3, r1: 0.8, vin: 70, vout: 100, x1: 0.95, col: '--jet' }, { r0: 0.02, r1: 0.16, vin: 70, vout: 150, x1: 0.95, col: '--par', core: true }] };
      case 'hbtf': return { nacelle: { x0: 0.12, x1: 0.6, r: 0.84 }, fan: { x: 0.17, r: 0.78 }, core: { x0: 0.24, x1: 0.8, r: 0.28, comp: [0.27, 0.43], burn: [0.43, 0.52], turb: [0.52, 0.64] },
        streams: [{ r0: 0.34, r1: 0.74, vin: 70, vout: 120, x1: 0.95, col: '--jet' }, { r0: 0.02, r1: 0.22, vin: 70, vout: 190, x1: 0.95, col: '--par', core: true }] };
      case 'lbtf': return { nacelle: { x0: 0.1, x1: 0.88, r: 0.5, cd: true }, fan: { x: 0.14, r: 0.46 }, core: { x0: 0.2, x1: 0.6, r: 0.3, comp: [0.22, 0.4], burn: [0.4, 0.48], turb: [0.48, 0.58] }, ab: [0.62, 0.84],
        streams: [{ r0: 0.34, r1: 0.44, vin: 80, vout: 230, x1: 0.95, col: '--jet' }, { r0: 0.02, r1: 0.24, vin: 80, vout: 260, x1: 0.95, col: '--par', core: true }] };
      case 'tj': return { nacelle: { x0: 0.13, x1: 0.84, r: 0.4, tight: true }, core: { x0: 0.13, x1: 0.84, r: 0.36, comp: [0.18, 0.44], burn: [0.44, 0.56], turb: [0.56, 0.64] },
        streams: [{ r0: 0.02, r1: 0.3, vin: 80, vout: 250, x1: 0.95, col: '--par', core: true }] };
      default: return { ram: { x0: 0.12, x1: 0.88, r: 0.42 }, streams: [{ r0: 0.08, r1: 0.36, vin: 170, vout: 290, x1: 0.95, col: '--par', core: true }] };
    }
  }
  function speedAt(p) {
    const s = p.s, f = ASL.clamp((p.x / vw.w - 0.15) / 0.7, 0, 1);
    return s.vin + (s.vout - s.vin) * f;
  }
  function spawn(g) {
    for (const s of g.streams) {
      const n = Math.round((s.r1 - s.r0) * 26 * (s.core ? 1.6 : 1));
      if (Math.random() < n * 0.016) parts.push({ s, x: 0, r: s.r0 + Math.random() * (s.r1 - s.r0), side: Math.random() < 0.5 ? -1 : 1 });
    }
    parts = parts.filter((p) => p.x < vw.w * p.s.x1);
  }

  function drawEngine(ctx, w, h) {
    const g = geo(st.e.id), cy = h / 2, H = h * 0.45, X = (f) => f * w, R = (f) => f * H;
    if (vw.animating) spawn(g);
    else if (!parts.length) for (let i = 0; i < 200; i++) { spawn(g); for (const p of parts) p.x += speedAt(p) * 0.03; }
    const line = ASL.tok('--plane-edge'), fill = ASL.tok('--plane-wing'), ink3 = ASL.tok('--ink-3');
    ctx.lineWidth = 1.4; ctx.strokeStyle = line;
    const sym = (fn) => { fn(1); fn(-1); };
    const blades = (x0, x1, r0, r1a, r1b, n) => {
      ctx.strokeStyle = ink3; ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) {
        const x = X(x0 + ((x1 - x0) * (i + 0.5)) / n), rr = r1a + ((r1b - r1a) * i) / Math.max(1, n - 1);
        sym((s) => { ctx.beginPath(); ctx.moveTo(x, cy + s * R(r0)); ctx.lineTo(x, cy + s * R(rr)); ctx.stroke(); });
      }
    };
    // particles behind the hardware
    for (const p of parts) {
      ctx.fillStyle = ASL.rgba(p.s.col, p.s.core && p.x > w * 0.5 ? 0.95 : 0.7);
      ctx.beginPath(); ctx.arc(p.x, cy + p.side * R(p.r), 1.8, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.strokeStyle = ASL.rgba('--ink-3', 0.5); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(X(0.04), cy); ctx.lineTo(X(0.96), cy); ctx.stroke(); ctx.setLineDash([]);
    if (g.prop) {
      ctx.fillStyle = fill; ctx.strokeStyle = line;
      ctx.beginPath(); ctx.ellipse(X(g.prop.x), cy, X(0.012), R(g.prop.r), 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(X(g.prop.x - 0.015), cy, X(0.03), R(0.12), 0, Math.PI / 2, 1.5 * Math.PI); ctx.fill(); ctx.stroke();
    }
    if (g.block) {
      const [x0, x1, r] = g.block;
      ctx.fillStyle = fill; ctx.fillRect(X(x0), cy - R(r), X(x1 - x0), R(2 * r)); ctx.strokeRect(X(x0), cy - R(r), X(x1 - x0), R(2 * r));
      for (let i = 0; i < 3; i++) { const x = X(x0 + 0.03 + i * 0.055); ctx.strokeRect(x, cy - R(r) - R(0.14), X(0.035), R(0.14)); }
      ctx.fillStyle = ASL.tok('--ink-2'); ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'center'; ctx.fillText('piston engine', X((x0 + x1) / 2), cy + 4);
    }
    if (g.gear) {
      const [x0, x1, r] = g.gear;
      ctx.fillStyle = ASL.rgba('--ind', 0.5); ctx.fillRect(X(x0), cy - R(r), X(x1 - x0), R(2 * r)); ctx.strokeRect(X(x0), cy - R(r), X(x1 - x0), R(2 * r));
    }
    if (g.nacelle) {
      const n = g.nacelle;
      ctx.fillStyle = fill;
      sym((s) => {
        ctx.beginPath();
        ctx.moveTo(X(n.x0), cy + s * R(n.r * 0.92));
        ctx.quadraticCurveTo(X(n.x0 + 0.04), cy + s * R(n.r * 1.06), X(n.x0 + 0.12), cy + s * R(n.r * 1.04));
        ctx.lineTo(X(n.x1), cy + s * R(n.cd ? n.r * 0.86 : n.r * 0.9));
        ctx.lineTo(X(n.x1), cy + s * R(n.cd ? n.r * 0.78 : n.r * 0.8));
        if (n.cd) ctx.lineTo(X(n.x1 - 0.05), cy + s * R(n.r * 0.68));
        ctx.lineTo(X(n.x0 + 0.1), cy + s * R(n.r * 0.92));
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
    }
    if (g.fan) {
      blades(g.fan.x - 0.012, g.fan.x + 0.012, 0.1, g.fan.r, g.fan.r, 2);
      ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(X(g.fan.x - 0.01), cy, X(0.03), R(0.12), 0, Math.PI / 2, 1.5 * Math.PI); ctx.fill(); ctx.stroke();
    }
    if (g.core) {
      const c = g.core;
      ctx.fillStyle = fill; ctx.strokeStyle = line;
      if (!(g.nacelle && g.nacelle.tight)) {
        sym((s) => {
          ctx.beginPath();
          ctx.moveTo(X(c.x0), cy + s * R(c.r * 0.7));
          ctx.quadraticCurveTo(X(c.x0 + 0.03), cy + s * R(c.r * 1.02), X(c.x0 + 0.08), cy + s * R(c.r));
          ctx.lineTo(X(c.x1 - 0.06), cy + s * R(c.r * 0.9));
          ctx.lineTo(X(c.x1), cy + s * R(c.r * 0.62));
          ctx.lineTo(X(c.x1), cy + s * R(c.r * 0.55));
          ctx.lineTo(X(c.x0 + 0.06), cy + s * R(c.r * 0.82));
          ctx.closePath(); ctx.fill(); ctx.stroke();
        });
      }
      blades(c.comp[0], c.comp[1], 0.06, c.r * 0.74, c.r * 0.42, 7);
      blades(c.turb[0], c.turb[1], 0.06, c.r * 0.46, c.r * 0.6, 3);
      // combustor flame
      const fx0 = X(c.burn[0]), fx1 = X(c.burn[1]);
      const grd = ctx.createLinearGradient(fx0, 0, fx1, 0);
      grd.addColorStop(0, ASL.rgba('--ab', 0.15)); grd.addColorStop(0.5, ASL.rgba('--ab', 0.55)); grd.addColorStop(1, ASL.rgba('--par', 0.2));
      ctx.fillStyle = grd;
      sym((s) => { ctx.fillRect(fx0, cy + (s > 0 ? R(0.08) : -R(c.r * 0.5)), fx1 - fx0, R(c.r * 0.5) - R(0.08)); });
      // shaft
      ctx.strokeStyle = ink3; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(g.fan ? g.fan.x : g.prop ? g.prop.x : c.comp[0]), cy); ctx.lineTo(X(c.turb[1]), cy); ctx.stroke();
      ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(X(c.turb[1]), cy - R(0.07)); ctx.lineTo(X(c.turb[1] + 0.08), cy); ctx.lineTo(X(c.turb[1]), cy + R(0.07)); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (g.ab) {
      const [x0, x1] = g.ab;
      const grd = ctx.createLinearGradient(X(x0), 0, X(x1 + 0.06), 0);
      grd.addColorStop(0, ASL.rgba('--ab', 0.1)); grd.addColorStop(0.5, ASL.rgba('--ab', 0.5)); grd.addColorStop(1, ASL.rgba('--par', 0.25));
      ctx.fillStyle = grd; ctx.fillRect(X(x0), cy - R(0.36), X(x1 + 0.06 - x0), R(0.72));
      ctx.strokeStyle = ink3; ctx.lineWidth = 1.2;
      sym((s) => { ctx.beginPath(); ctx.moveTo(X(x0 + 0.01), cy + s * R(0.12)); ctx.lineTo(X(x0 + 0.03), cy + s * R(0.2)); ctx.lineTo(X(x0 + 0.01), cy + s * R(0.28)); ctx.stroke(); });
    }
    if (g.ram) {
      const r = g.ram;
      ctx.fillStyle = fill; ctx.strokeStyle = line;
      sym((s) => {
        ctx.beginPath(); ctx.moveTo(X(r.x0 + 0.06), cy + s * R(r.r)); ctx.lineTo(X(r.x1 - 0.08), cy + s * R(r.r)); ctx.lineTo(X(r.x1), cy + s * R(r.r * 0.8));
        ctx.lineTo(X(r.x1), cy + s * R(r.r * 0.7)); ctx.lineTo(X(r.x1 - 0.1), cy + s * R(r.r * 0.86)); ctx.lineTo(X(r.x0 + 0.08), cy + s * R(r.r * 0.86)); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(X(r.x0), cy); ctx.lineTo(X(r.x0 + 0.2), cy - R(0.14)); ctx.lineTo(X(r.x0 + 0.26), cy); ctx.lineTo(X(r.x0 + 0.2), cy + R(0.14)); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = ASL.rgba('--ink-2', 0.6); ctx.setLineDash([3, 3]);
      sym((s) => { ctx.beginPath(); ctx.moveTo(X(r.x0), cy); ctx.lineTo(X(r.x0 + 0.075), cy + s * R(r.r * 0.98)); ctx.stroke(); });
      ctx.setLineDash([]);
      const grd = ctx.createLinearGradient(X(0.5), 0, X(0.86), 0);
      grd.addColorStop(0, ASL.rgba('--ab', 0.15)); grd.addColorStop(0.6, ASL.rgba('--ab', 0.5)); grd.addColorStop(1, ASL.rgba('--par', 0.2));
      ctx.fillStyle = grd; ctx.fillRect(X(0.5), cy - R(0.34), X(0.36), R(0.68));
      ctx.strokeStyle = ink3; sym((s) => { ctx.beginPath(); ctx.moveTo(X(0.5), cy + s * R(0.1)); ctx.lineTo(X(0.52), cy + s * R(0.2)); ctx.lineTo(X(0.5), cy + s * R(0.3)); ctx.stroke(); });
    }
    // labels
    ctx.font = ASL.font(10, 'mono', 700); ctx.textAlign = 'center'; ctx.fillStyle = ASL.tok('--ink-2');
    const lab = (txt, fx, fy) => ctx.fillText(txt, X(fx), cy + R(fy));
    const id = st.e.id;
    if (id === 'turboprop') { lab('prop', 0.17, -0.92); lab('gearbox', 0.23, 0.36); lab('core', 0.52, -0.32); }
    if (id === 'piston') lab('propeller', 0.2, -0.92);
    if (g.core && id !== 'turboprop') { lab('compressor', (g.core.comp[0] + g.core.comp[1]) / 2, g.core.r + 0.16 + (g.nacelle && !g.nacelle.tight ? 0 : 0.1)); lab('burner', (g.core.burn[0] + g.core.burn[1]) / 2, -(g.core.r + 0.08)); lab('turbine', (g.core.turb[0] + g.core.turb[1]) / 2 + 0.01, g.core.r + 0.3); }
    if (g.fan) lab('fan', g.fan.x, -(g.fan.r + 0.12));
    if (id === 'hbtf') lab('bypass duct', 0.42, -0.6);
    if (g.ab) lab('afterburner', 0.73, -0.6);
    if (g.ram) { lab('inlet spike', 0.2, 0.3); lab('flame holders', 0.52, -0.56); lab('no moving parts', 0.68, 0.62); }
    ctx.fillStyle = ASL.tok('--ink-3'); ctx.font = ASL.font(10, 'mono'); ctx.textAlign = 'left'; ctx.fillText('air in →', 8, 16);
    ctx.textAlign = 'right'; ctx.fillText('schematic, not to scale', w - 8, h - 8);
  }

  /* ---------- momentum: same thrust, different mass flow ---------- */
  const T = 100000; // N
  const mo = { t: 0.55, v0: 230 };
  const mdot = (t) => 50 * Math.pow(80, t); // 50 .. 4000 kg/s
  const tFor = (md) => Math.log(md / 50) / Math.log(80);
  const moR = ASL.range('mo-mdot', (x) => `${Math.round(mdot(x)).toLocaleString()} kg/s`, (x) => { mo.t = x; moUpd(); });
  ASL.range('mo-v0', (x) => `${x} m/s`, (x) => { mo.v0 = x; moUpd(); });
  const pre = document.getElementById('mo-presets');
  const PRE = [['Turbojet', 150], ['Low-bypass', 260], ['High-bypass', 1000], ['Propeller', 3200]];
  pre.innerHTML = PRE.map(([n, v]) => `<button type="button" class="chip" data-m="${v}" aria-pressed="false">${n}</button>`).join('');
  for (const b of pre.querySelectorAll('.chip')) b.addEventListener('click', () => { mo.t = tFor(+b.dataset.m); moR.set(mo.t); moUpd(); });
  const bars = document.getElementById('mo-bars'), moRead = document.getElementById('mo-read');
  function moUpd() {
    const md = mdot(mo.t), dv = T / md, ve = mo.v0 + dv, eta = 2 / (1 + ve / mo.v0);
    const useful = T * mo.v0 / 1e6, waste = 0.5 * md * dv * dv / 1e6;
    const maxP = Math.max(useful + waste, 1);
    for (const b of pre.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.m - md) / md < 0.02));
    bars.innerHTML = `
      <span>Velocity added, V<sub>e</sub> − V<sub>∞</sub></span><span class="bar"><span style="width:${Math.min(100, dv / 20)}%;background:var(--par)"></span></span><span class="v">${dv.toFixed(0)} m/s</span>
      <span>Useful power, TV<sub>∞</sub></span><span class="bar"><span style="width:${(useful / maxP) * 100}%;background:var(--avail)"></span></span><span class="v">${useful.toFixed(1)} MW</span>
      <span>Wasted in the exhaust</span><span class="bar"><span style="width:${(waste / maxP) * 100}%;background:var(--ab)"></span></span><span class="v">${waste.toFixed(1)} MW</span>`;
    moRead.innerHTML = `T = ṁ(V<sub>e</sub> − V<sub>∞</sub>) = ${Math.round(md).toLocaleString()} × ${dv.toFixed(0)} = 100 kN &nbsp;·&nbsp; V<sub>e</sub> = ${ve.toFixed(0)} m/s &nbsp;·&nbsp; η<sub>prop</sub> = 2/(1 + V<sub>e</sub>/V<sub>∞</sub>) = <b>${(eta * 100).toFixed(0)}%</b>`;
  }

  /* ---------- design Mach ranges ---------- */
  const BARS = [
    ['PISTON-PROP', 0, 0.5, '--prop'], ['TURBOPROP', 0, 0.7, '--prop'], ['PROPFAN', 0, 0.85, '--prop'], ['HIGH-BYPASS TURBOFAN', 0, 0.95, '--jet'],
    ['DRY LOW-BYPASS TURBOFAN', 0, 1.6, '--jet'], ['AFTERBURNING LOW-BYPASS TURBOFAN', 0, 2.5, '--ab'], ['AFTERBURNING TURBOJET', 0, 3.2, '--ab'],
    ['RAMJET', 1.5, 5, '--ab'], ['? SCRAMJET', 4.5, 7, '--ab'], ['ROCKET', 0, 7, '--ink-2'],
  ];
  const vm = ASL.view(document.getElementById('en-mach'), (ctx, w, h) => {
    const narrow = w < 520;
    const px = narrow ? 8 : 200, py = 10, pw = w - px - 14, ph = h - py - 30;
    const n = BARS.length, bh = ph / n;
    ASL.chart(ctx, {
      x: px, y: py, w: pw, h: ph, xr: [0, 7], yr: [0, n], xTicks: [0, 1, 2, 3, 4, 5, 6, 7], yTicks: [], xLabel: 'design Mach number', xFmt: (v) => String(v),
      after: (c, X) => {
        BARS.forEach(([name, lo, hi, tok], i) => {
          const y = py + ph - (i + 1) * bh + bh * 0.2, hgt = bh * 0.6;
          const on = st.e.bars.includes(name);
          c.fillStyle = ASL.rgba(tok, on ? 0.85 : 0.32);
          c.beginPath();
          c.moveTo(X(lo), y); c.lineTo(X(hi) - (name === 'ROCKET' ? 0 : 6), y); c.lineTo(X(hi), y + hgt / 2); c.lineTo(X(hi) - (name === 'ROCKET' ? 0 : 6), y + hgt); c.lineTo(X(lo), y + hgt); c.closePath(); c.fill();
          if (name === 'ROCKET') ASL.arrow(c, X(6.4), y + hgt / 2, X(7), y + hgt / 2, ASL.tok('--ink-2'), 1.5, 7);
        });
      },
    });
    // labels sit outside the plot box, so draw them after the chart (which clips to it)
    const X = (v) => px + (v / 7) * pw;
    BARS.forEach(([name, lo, hi], i) => {
      const y = py + ph - (i + 1) * bh + bh * 0.2, hgt = bh * 0.6, on = st.e.bars.includes(name);
      const txt = name.toLowerCase().replace('afterburning', 'AB');
      ctx.font = ASL.font(narrow ? 9 : 10, 'mono', on ? 700 : 400); ctx.fillStyle = on ? ASL.tok('--ink') : ASL.tok('--ink-2');
      if (narrow) { ctx.textAlign = 'left'; ctx.fillText(txt, X(hi) + 6 > px + pw - 130 ? X(lo) + 4 : X(hi) + 6, y + hgt / 2 + 3); }
      else { ctx.textAlign = 'right'; ctx.fillText(txt, px - 8, y + hgt / 2 + 3); }
    });
  });
  moR.set(mo.t); info(); moUpd();
})();
