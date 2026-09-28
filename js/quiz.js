/* Scenario quiz with instant feedback. */
(function () {
  'use strict';
  const list = document.getElementById('quiz-list');
  const scoreEl = document.getElementById('quiz-score');
  if (!list) return;

  const Q = [
    {
      q: 'After a gust, an airplane’s nose pitches back toward trim, overshoots, and each swing is bigger than the last. How would you classify it?',
      o: ['Statically stable, dynamically stable', 'Statically stable, dynamically unstable', 'Statically unstable, dynamically stable', 'Statically unstable, dynamically unstable'],
      a: 1,
      why: 'It initially heads back toward trim, so the restoring moment exists (static stability). The growing oscillation means energy is being added each cycle: dynamically unstable. Static stability is necessary but not sufficient.',
    },
    {
      q: 'You load cargo in the tail until the CG moves behind the neutral point. What happens to Cmα and pitch stability?',
      o: ['Cmα becomes more negative; more stable', 'Cmα becomes positive; statically unstable in pitch', 'Cmα is unchanged; only trim changes', 'Cmα becomes zero; dynamically unstable only'],
      a: 1,
      why: 'Static margin = (x_NP − x_CG)/c̄ goes negative, so Cmα > 0. A nose-up disturbance now makes a nose-up moment, which is a pitch divergence. This is why CG limits matter.',
    },
    {
      q: 'Which sign combination means an airplane is statically stable in both yaw and roll?',
      o: ['Cnβ > 0 and Clβ < 0', 'Cnβ < 0 and Clβ > 0', 'Cnβ > 0 and Clβ > 0', 'Cnβ < 0 and Clβ < 0'],
      a: 0,
      why: 'With wind from the right (β > 0), a stable airplane yaws its nose right into the wind (Cnβ > 0) and rolls its right, upwind wing up (Clβ < 0).',
    },
    {
      q: 'An airplane is banked 10° with zero sideslip. What rolling moment does the dihedral produce at that instant?',
      o: ['A restoring moment proportional to the bank angle', 'None, since dihedral acts through sideslip', 'A moment that increases the bank', 'It depends only on the wing position'],
      a: 1,
      why: 'There is no direct “spring” on bank angle. The bank tilts the lift vector, the airplane starts slipping toward the low wing, and only then does the dihedral effect (Clβ) produce a restoring rolling moment.',
    },
    {
      q: 'A designer doubles the vertical tail but leaves the wing flat (no dihedral). Which mode is most likely to become a problem?',
      o: ['Roll subsidence', 'Dutch roll', 'Spiral mode', 'Short period'],
      a: 2,
      why: 'A strong fin (large Cnβ) with a weak dihedral effect (small |Clβ|) violates Clβ·Cnr > Cnβ·Clr. The fin keeps yawing the nose into the slip, the outer wing speeds up, and the bank grows: spiral divergence. Try the “Big fin, flat wing” preset.',
    },
    {
      q: 'A design has lots of effective dihedral (high wing, sweepback, 10° dihedral) and a small fin. What do you expect?',
      o: ['A divergent spiral', 'A lightly damped or unstable Dutch roll', 'Directional divergence at any speed', 'A faster roll subsidence and nothing else'],
      a: 1,
      why: 'A large |Clβ|/Cnβ ratio means each yaw swing produces a big roll, and adverse yaw from the roll rate pumps the next yaw swing. That is poor Dutch roll damping. The spiral is actually very stable here.',
    },
    {
      q: 'Why do large high-wing, swept-wing transports like the C-17 have anhedral?',
      o: ['To increase roll rate for combat maneuvers', 'To cancel the excess dihedral effect from the high wing and sweep', 'To increase ground clearance for engines', 'To make the airplane spirally divergent on purpose'],
      a: 1,
      why: 'The high wing and sweepback each add dihedral effect. Stacked with geometric dihedral, that would be far too much and would ruin the Dutch roll. Anhedral brings the total back into the acceptable band.',
    },
    {
      q: 'A pilot rolls right using only ailerons, and the nose briefly swings left. What causes this?',
      o: ['P-factor', 'Adverse yaw from the down-going aileron’s extra induced drag (and Cnp)', 'The dihedral effect', 'Spiral instability'],
      a: 1,
      why: 'The left aileron goes down, raising that wing’s lift and induced drag, which pulls the left wing back and yaws the nose left (Cnδa < 0). The rolling motion itself tilts the lift vectors the same way (Cnp < 0). Coordinated rudder cancels it.',
    },
    {
      q: 'True or false: high-wing airplanes are roll-stable mainly because the fuselage hangs below the wing like a pendulum.',
      o: ['True', 'False'],
      a: 1,
      why: 'False. Weight acts at the CG, so it cannot create a moment about the CG. The high wing helps because the fuselage crossflow in a sideslip puts upwash on the upwind wing root, an aerodynamic dihedral effect.',
    },
    {
      q: 'An airplane is yawing to the right (positive r). Which way does Clr make it roll, and why?',
      o: ['Left: the right wing speeds up', 'Right: the left wing moves faster and makes more lift', 'No roll: yaw and roll are independent', 'Left: the fin pushes the tail right'],
      a: 1,
      why: 'Yawing right, the left wing swings forward faster than the right wing, so it makes more lift and the airplane rolls right, into the yaw (Clr > 0). This is the coupling that drives spiral divergence.',
    },
    {
      q: 'Which change would best fix a lightly damped Dutch roll on a swept-wing jet without making the spiral mode worse?',
      o: ['Remove geometric dihedral entirely', 'Add a yaw damper', 'Move the CG aft', 'Make the fin smaller'],
      a: 1,
      why: 'A yaw damper adds yaw damping only for oscillations (washout keeps it out of steady turns), so the Dutch roll improves and the spiral is left alone. Removing dihedral would help Dutch roll but hurt the spiral; a smaller fin would hurt Dutch roll.',
    },
    {
      q: 'The roll subsidence mode is nearly always stable and fast. Which derivative is responsible?',
      o: ['Clβ', 'Cnr', 'Clp', 'Cmα'],
      a: 2,
      why: 'Roll damping Clp < 0: the descending wing sees a higher angle of attack and resists the roll. It damps roll rate, not bank angle, which is why a banked airplane stays banked.',
    },
  ];

  let answered = 0, right = 0;
  list.innerHTML = Q.map((x, i) => `
    <div class="q" data-i="${i}">
      <span class="qn">Question ${i + 1} of ${Q.length}</span>
      <div class="qt">${x.q}</div>
      <div class="opts">${x.o.map((o, j) => `<button type="button" class="opt" data-j="${j}">${o}</button>`).join('')}</div>
      <div class="why" hidden></div>
    </div>`).join('');

  for (const card of list.querySelectorAll('.q')) {
    const i = +card.dataset.i;
    const opts = [...card.querySelectorAll('.opt')];
    const why = card.querySelector('.why');
    for (const b of opts) {
      b.addEventListener('click', () => {
        const j = +b.dataset.j;
        const ok = j === Q[i].a;
        opts.forEach((o, k) => { o.disabled = true; if (k === Q[i].a) o.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        why.hidden = false;
        why.innerHTML = `<b class="${ok ? 'c-stable' : 'c-unstable'}">${ok ? 'Correct.' : 'Not quite.'}</b> ${Q[i].why}`;
        answered++; if (ok) right++;
        scoreEl.textContent = `Score: ${right} / ${answered}${answered === Q.length ? `  ·  done` : ''}`;
      });
    }
  }
})();
