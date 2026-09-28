/* Cause -> effect matrix for lateral-directional derivatives. */
(function () {
  'use strict';
  const grid = document.getElementById('matrix');
  const detail = document.getElementById('matrix-detail');
  if (!grid) return;

  const ROWS = [
    { key: 'beta', name: 'Sideslip', sym: 'β', note: 'wind from the side' },
    { key: 'p', name: 'Roll rate', sym: 'p', note: 'rotating about x' },
    { key: 'r', name: 'Yaw rate', sym: 'r', note: 'rotating about z' },
    { key: 'da', name: 'Aileron', sym: 'δa', note: 'pilot input' },
    { key: 'dr', name: 'Rudder', sym: 'δr', note: 'pilot input' },
  ];
  const COLS = [
    { key: 'L', name: 'Rolling moment L', cls: 'c-roll' },
    { key: 'N', name: 'Yawing moment N', cls: 'c-yaw' },
  ];
  const CELLS = {
    'beta-L': {
      sym: 'Cl<sub>β</sub>', name: 'Dihedral effect', tag: 'stab', sign: '< 0 for stability',
      why: 'In a sideslip, the upwind wing meets the air at a higher angle of attack (geometric dihedral), gets upwash from the fuselage crossflow (high wing), and is effectively less swept (sweepback). The fin’s side force also acts above the roll axis. All of these roll the airplane away from the sideslip.',
      more: 'Dihedral, high wing, sweepback, a tall fin or T-tail. Anhedral, low wing, forward sweep and ventral fins reduce it.',
      matters: 'This is where “roll stability” comes from. It levels the wings after a bank upset (through the sideslip the bank creates) and lets the rudder roll the airplane. Too much makes Dutch roll worse and makes crosswind landings harder.',
    },
    'beta-N': {
      sym: 'Cn<sub>β</sub>', name: 'Weathercock stability', tag: 'stab', sign: '> 0 for stability',
      why: 'The vertical fin at sideslip angle β makes a side force far behind the CG that swings the nose back into the relative wind. The fuselage ahead of the CG pushes the other way.',
      more: 'Bigger fin, longer tail arm, dorsal and ventral fins, a little from sweepback. A long nose reduces it.',
      matters: 'Keeps the nose pointed into the wind and sets the Dutch roll frequency. Too little gives directional divergence. Too much compared with Cl<sub>β</sub> gives spiral divergence.',
    },
    'p-L': {
      sym: 'Cl<sub>p</sub>', name: 'Roll damping', tag: 'damp', sign: '< 0 (always)',
      why: 'When rolling right, the descending right wing meets air coming up at it, which raises its angle of attack and lift. The rising left wing loses lift. The lift difference opposes the roll.',
      more: 'Wing span and aspect ratio (it scales roughly with span squared).',
      matters: 'Limits the steady roll rate for a given aileron deflection and makes the roll subsidence mode fast and non-oscillatory. It resists roll <em>rate</em>, not roll <em>angle</em>, so a banked airplane stays banked.',
    },
    'p-N': {
      sym: 'Cn<sub>p</sub>', name: 'Yaw due to roll rate', tag: 'cross', sign: 'usually < 0 (adverse)',
      why: 'When rolling right, the descending wing’s local flow comes from below, so its lift vector tilts forward. The rising wing’s lift tilts back. The pair yaws the nose left, opposite the roll.',
      more: 'Lift coefficient: worst at low speed and high angle of attack. The fin can reduce or add to it depending on its height.',
      matters: 'Part of the “adverse yaw” pilots feel when rolling into a turn, and it feeds energy into Dutch roll when the dihedral effect is large.',
    },
    'r-L': {
      sym: 'Cl<sub>r</sub>', name: 'Roll due to yaw rate', tag: 'cross', sign: '> 0',
      why: 'When yawing right, the left wing swings forward faster and the right wing slower. The faster wing makes more lift, so the airplane rolls right, into the yaw.',
      more: 'Lift coefficient (roughly C<sub>L</sub>/4 for the wing); a tall fin adds a little.',
      matters: 'The main reason for spiral divergence. A turn makes the bank grow, which tightens the turn. The dihedral effect has to overpower it: the spiral is stable when Cl<sub>β</sub>Cn<sub>r</sub> &gt; Cn<sub>β</sub>Cl<sub>r</sub>.',
    },
    'r-N': {
      sym: 'Cn<sub>r</sub>', name: 'Yaw damping', tag: 'damp', sign: '< 0 (always)',
      why: 'When yawing right, the fin swings left through the air and sees a crossflow from the left. Its side force pushes the tail back right, opposing the yaw rate.',
      more: 'Fin area times tail arm squared. A yaw damper adds more artificially.',
      matters: 'The main damper of the Dutch roll. Swept-wing jets at altitude don’t have enough, so they carry yaw dampers.',
    },
    'da-L': {
      sym: 'Cl<sub>δa</sub>', name: 'Aileron roll power', tag: 'ctrl', sign: 'primary roll control',
      why: 'Ailerons deflect in opposite directions. The down aileron raises its wing’s lift, and the up aileron lowers the other’s.',
      more: 'Aileron span and chord, placement near the tips.',
      matters: 'Sets roll rate together with roll damping: steady p ≈ −(Cl<sub>δa</sub>/Cl<sub>p</sub>)·δa (in suitable units).',
    },
    'da-N': {
      sym: 'Cn<sub>δa</sub>', name: 'Adverse aileron yaw', tag: 'cross', sign: 'usually < 0 (adverse)',
      why: 'The wing with the down aileron makes more lift and therefore more induced drag. That drag pulls the rising wing back, so the nose yaws away from the intended turn.',
      more: 'High lift coefficient (slow flight), large aileron deflections.',
      matters: 'Why pilots add rudder when rolling into a turn. Designers fight it with differential ailerons (up aileron deflects more), Frise ailerons (the up aileron’s nose pokes into the flow and adds drag on that side), or roll spoilers.',
    },
    'dr-L': {
      sym: 'Cl<sub>δr</sub>', name: 'Roll due to rudder', tag: 'cross', sign: 'small; sign depends on fin height',
      why: 'The rudder’s side force acts on a fin mounted above the roll axis, so it first rolls the airplane slightly <em>opposite</em> to the yaw. Then the yaw makes a sideslip, and the dihedral effect rolls it the <em>same</em> way as the yaw.',
      more: 'Fin height above the roll axis.',
      matters: 'This two-step effect is how polyhedral gliders and rudder-only RC trainers turn without ailerons. It needs a strong dihedral effect.',
    },
    'dr-N': {
      sym: 'Cn<sub>δr</sub>', name: 'Rudder power', tag: 'ctrl', sign: 'primary yaw control',
      why: 'Deflecting the rudder cambers the fin and makes a side force behind the CG.',
      more: 'Rudder area, tail arm.',
      matters: 'Used to keep turns coordinated (zero sideslip), cancel adverse yaw, hold crosswind landings, and counter an engine failure on multi-engine airplanes.',
    },
  };
  const TAGS = { stab: 'stability', damp: 'damping', cross: 'cross-coupling', ctrl: 'control' };

  let html = '<div class="mh">cause ↓ / effect →</div>' + COLS.map((c) => `<div class="mh ${c.cls}">${c.name}</div>`).join('');
  for (const r of ROWS) {
    html += `<div class="rh"><b>${r.sym}</b>${r.name}<span class="hint">${r.note}</span></div>`;
    for (const c of COLS) {
      const id = `${r.key}-${c.key}`, d = CELLS[id];
      html += `<button type="button" class="mcell" data-id="${id}" aria-pressed="false"><span class="sym">${d.sym}</span><span class="nm">${d.name}</span><span class="tag ${d.tag}">${TAGS[d.tag]}</span></button>`;
    }
  }
  grid.innerHTML = html;
  const btns = [...grid.querySelectorAll('.mcell')];

  function show(id) {
    const d = CELLS[id];
    const [rk, ck] = id.split('-');
    const r = ROWS.find((x) => x.key === rk), c = COLS.find((x) => x.key === ck);
    for (const b of btns) b.setAttribute('aria-pressed', String(b.dataset.id === id));
    detail.innerHTML = `
      <span class="eyebrow">${r.name} (${r.sym}) → ${c.name}</span>
      <h3><span class="mono">${d.sym}</span> · ${d.name}</h3>
      <div class="row"><span class="tag ${d.tag} mono">${TAGS[d.tag]}</span><span class="pill neutral">${d.sign.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span></div>
      <dl>
        <dt>Why it happens</dt><dd>${d.why}</dd>
        <dt>Increased by</dt><dd>${d.more}</dd>
        <dt>Why it matters</dt><dd>${d.matters}</dd>
      </dl>`;
  }
  for (const b of btns) b.addEventListener('click', () => show(b.dataset.id));
  show('beta-L');
})();
