/* Design feature cards with small schematic drawings. */
(function () {
  'use strict';
  const host = document.getElementById('design-cards');
  if (!host) return;

  const ink = 'stroke:var(--ink);fill:none;stroke-width:4;stroke-linecap:round';
  const thin = 'stroke:var(--ink-3);fill:none;stroke-width:1.2;stroke-dasharray:4 4';
  const body = 'fill:var(--plane-body);stroke:var(--ink-2);stroke-width:1.5';
  const acc = 'stroke:var(--accent);fill:none;stroke-width:2';
  const accF = 'fill:var(--accent)';
  const yaw = 'fill:var(--yaw);fill-opacity:.35;stroke:var(--yaw);stroke-width:1.5';
  const txt = "fill:var(--ink-2);font-size:9.5px;font-family:'B612 Mono',monospace";
  const arrowHead = (x, y, dx, dy, st = accF) => {
    const L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, s = 7;
    return `<path style="${st}" d="M${x} ${y} L${x - ux * s - uy * s * 0.5} ${y - uy * s + ux * s * 0.5} L${x - ux * s + uy * s * 0.5} ${y - uy * s - ux * s * 0.5}Z"/>`;
  };
  const sideFuselage = '<path style="' + body + '" d="M18 52 Q24 40 48 40 L120 42 L178 48 L182 52 L178 55 L120 60 L48 62 Q24 62 18 52Z"/>';

  const CARDS = [
    {
      t: 'Dihedral', e: [['up', 'roll stability ↑'], ['up', 'spiral ↑'], ['down', 'Dutch roll ↓ if overdone']],
      p: 'Tips higher than the root. In a sideslip the crossflow hits the upwind wing from below and raises its angle of attack, so it lifts more and rolls the airplane away from the slip.',
      svg: `<line x1="10" y1="60" x2="190" y2="60" style="${thin}"/><path style="${ink}" d="M92 60 L24 42 M108 60 L176 42"/><line x1="100" y1="48" x2="100" y2="26" style="${ink};stroke-width:3"/><circle cx="100" cy="60" r="11" style="${body}"/><path style="${acc}" d="M196 78 L150 78"/>${arrowHead(144, 78, -1, 0)}<text x="150" y="94" style="${txt}">crossflow</text><text x="30" y="34" style="${txt}">Γ</text>`,
    },
    {
      t: 'Anhedral', e: [['down', 'roll stability ↓'], ['down', 'spiral ↓'], ['up', 'Dutch roll ↑']],
      p: 'Tips lower than the root. Used to cancel excess dihedral effect that a high wing, sweepback or a T-tail already supply (Harrier, C-17, F-104).',
      svg: `<line x1="10" y1="46" x2="190" y2="46" style="${thin}"/><circle cx="100" cy="56" r="11" style="${body}"/><path style="${ink}" d="M100 45 L24 64 M100 45 L176 64"/><line x1="100" y1="45" x2="100" y2="22" style="${ink};stroke-width:3"/>`,
    },
    {
      t: 'High vs low wing', e: [['up', 'high: + a few °'], ['down', 'low: − a few °']],
      p: 'In a sideslip, air flows around the fuselage. A high wing’s upwind root sits in the upwash and gains lift; a low wing’s sits in downwash. That is why a Cessna 172 needs 1.7° of dihedral and a low-wing trainer needs 5–7°.',
      svg: `<circle cx="100" cy="58" r="14" style="${body}"/><path style="${ink}" d="M100 44 L24 42 M100 44 L176 42"/><path style="${acc}" d="M190 80 C150 80 125 76 116 56 C113 50 112 46 112 40"/>${arrowHead(112, 36, 0, -1)}<text x="122" y="30" style="${txt}">upwash at upwind root</text><path style="${acc};opacity:.5" d="M190 90 C150 90 110 94 90 80"/><text x="10" y="92" style="${txt}">crossflow from the right</text>`,
    },
    {
      t: 'Sweepback', e: [['up', 'dihedral effect ↑ (∝ C_L)'], ['up', 'weathercock ↑ slightly'], ['down', 'Dutch roll ↓']],
      p: 'In a sideslip the upwind wing becomes effectively less swept, so its flow is more perpendicular to the leading edge and it lifts more. The effect grows with lift coefficient, so it’s strongest slow and at high angle of attack.',
      svg: `<rect x="95" y="10" width="10" height="82" rx="5" style="${body}"/><path style="fill:var(--plane-wing);stroke:var(--ink-2);stroke-width:1.5" d="M104 38 L176 70 L176 80 L104 56Z M96 38 L24 70 L24 80 L96 56Z"/><path style="${acc}" d="M186 8 L160 28"/>${arrowHead(156, 31, -1, 0.77)}<text x="118" y="96" style="${txt}">upwind wing: less swept</text>`,
    },
    {
      t: 'Vertical fin size', e: [['up', 'weathercock ↑↑'], ['up', 'Dutch roll damping ↑'], ['down', 'spiral ↓']],
      p: 'A bigger fin (or a longer tail arm) raises both the yaw “spring” and the yaw damping. Push it too far relative to the dihedral effect and the spiral mode diverges.',
      svg: `${sideFuselage}<path style="fill:var(--plane-tail);stroke:var(--ink-2);stroke-width:1.5" d="M146 44 L164 22 L180 22 L180 48Z"/><path style="${yaw};stroke-dasharray:4 3" d="M132 42 L156 6 L184 6 L182 48Z"/><text x="30" y="84" style="${txt}">dashed: enlarged fin</text>`,
    },
    {
      t: 'Ventral and dorsal fins', e: [['up', 'weathercock ↑ at high α / β'], ['mix', 'ventral: dihedral effect ↓ a little']],
      p: 'A ventral fin under the tail adds directional stability where the main fin is blanketed by the fuselage at high angle of attack, but it sits below the roll axis. A dorsal fillet keeps the fin from stalling at large sideslip and prevents rudder lock.',
      svg: `${sideFuselage}<path style="fill:var(--plane-tail);stroke:var(--ink-2);stroke-width:1.5" d="M146 44 L164 20 L180 20 L180 48Z"/><path style="${yaw}" d="M116 43 L150 36 L146 44Z"/><path style="${yaw}" d="M150 58 L168 76 L180 76 L178 56Z"/><text x="84" y="30" style="${txt}">dorsal</text><text x="112" y="92" style="${txt}">ventral</text>`,
    },
    {
      t: 'T-tail', e: [['up', 'fin more effective'], ['up', 'dihedral effect ↑']],
      p: 'The stabilizer on top acts as an endplate, so the fin makes more side force, and that force acts high above the roll axis. The F-104 used 10° of anhedral to cancel the extra dihedral effect. (In pitch, T-tails bring deep-stall risk.)',
      svg: `${sideFuselage}<path style="fill:var(--plane-tail);stroke:var(--ink-2);stroke-width:1.5" d="M146 44 L166 14 L182 14 L180 48Z"/><path style="${ink};stroke-width:5" d="M150 14 L194 14"/>`,
    },
    {
      t: 'Yaw damper', e: [['up', 'Dutch roll ↑↑'], ['none', 'spiral unchanged']],
      p: 'A rate gyro senses the yaw oscillation and a computer moves the rudder against it. A washout filter keeps it from fighting steady turns. Swept-wing airliners fly with one on; the B-47 was the first.',
      svg: (() => {
        let a = 'M10 50', b = 'M10 50';
        for (let x = 0; x <= 180; x += 3) {
          a += ` L${10 + x} ${50 - 30 * Math.exp(-0.004 * x) * Math.sin(x / 9)}`;
          b += ` L${10 + x} ${50 - 30 * Math.exp(-0.03 * x) * Math.sin(x / 9)}`;
        }
        return `<line x1="10" y1="50" x2="190" y2="50" style="${thin}"/><path d="${a}" style="stroke:var(--unstable);fill:none;stroke-width:1.8;opacity:.8"/><path d="${b}" style="stroke:var(--stable);fill:none;stroke-width:2.4"/><text x="120" y="92" style="${txt}">with damper</text><text x="120" y="16" style="${txt}">without</text>`;
      })(),
    },
  ];

  host.innerHTML = CARDS.map((c) => `
    <article class="dcard">
      <svg viewBox="0 0 200 100" role="img" aria-label="${c.t} schematic">${c.svg}</svg>
      <h3>${c.t}</h3>
      <div class="effs">${c.e.map(([k, s]) => `<span class="eff ${k}">${s.replace('C_L', 'C<sub>L</sub>')}</span>`).join('')}</div>
      <p>${c.p}</p>
    </article>`).join('');
})();
