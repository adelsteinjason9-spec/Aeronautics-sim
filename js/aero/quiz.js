/* Concept quiz for the Lift & Drag Lab, plus the "Open in…" buttons on the worked problems. */
(function () {
  'use strict';
  const A = window.ASL.aero;

  /* ---------- worked-problem buttons: data-load="kind:id" ---------- */
  const LOADERS = { bl: 'loadBL', sim: 'loadSim', chart: 'loadChart', wing: 'loadWing', polar: 'loadPolar' };
  for (const b of document.querySelectorAll('[data-load]')) {
    b.addEventListener('click', () => {
      const [kind, id] = b.dataset.load.split(':');
      const fn = A[LOADERS[kind]];
      if (fn) fn(id);
    });
  }

  const list = document.getElementById('quiz-list');
  const scoreEl = document.getElementById('quiz-score');
  if (!list) return;

  const Q = [
    {
      q: 'An airplane slows down in steady level flight at the same weight. What happens to the lift L and the lift coefficient C_L?',
      o: ['Both drop', 'L stays equal to W; C_L rises because the pilot raises α', 'L drops; C_L stays the same', 'Both rise'],
      a: 1,
      why: 'Level flight needs L = W at every speed. L = qSC_L with q = ½ρV², so when q falls the pilot raises α to raise C_L. The force stays the same and the coefficient changes. Try the “C_L needed” chart in section 03.',
    },
    {
      q: 'A 1/10-scale model is tested at the same α as the full-size airplane. When will its C_L and C_D match the full-scale values?',
      o: ['Always, because coefficients do not depend on size', 'When Re and Mach both match (dynamic similarity)', 'When the tunnel speed equals the flight speed', 'When the dynamic pressure q matches'],
      a: 1,
      why: 'For a given shape, C_L = f(α, Re, M). Geometric similarity plus matched Re and Mach gives the same coefficients. Matching Re at 1/10 scale in the same air needs 10× the speed, which pushes the Mach number far too high. That is Problem 5.',
    },
    {
      q: 'At high α, what is the correct order of events for the boundary layer on an airfoil’s upper surface?',
      o: ['Separation, then transition, then stall', 'Laminar flow, transition to turbulent, then separation in the adverse pressure gradient; widespread separation is stall', 'Stall comes first and causes transition', 'Transition and separation are two names for the same thing'],
      a: 1,
      why: 'Transition is the boundary layer changing from laminar to turbulent while it stays attached. Separation is the boundary layer leaving the surface, driven by rising pressure (dp/dx > 0). Stall is the loss of lift when separation spreads over much of the upper surface.',
    },
    {
      q: 'A turbulent boundary layer has more skin friction than a laminar one. Why do golf-ball dimples and vortex generators trip one on purpose?',
      o: ['To reduce skin friction', 'Its fuller velocity profile carries more momentum near the wall, so it resists the adverse pressure gradient and separates later: a smaller wake and much less pressure drag', 'To make the ball spin faster', 'Turbulent flow has lower pressure everywhere'],
      a: 1,
      why: 'Skin friction does rise, but on a bluff body pressure drag dominates. Delaying separation shrinks the low-pressure wake, so total drag falls. The golf-ball chart in section 06 shows this “drag crisis”.',
    },
    {
      q: 'Where along an airfoil does flow separation start?',
      o: ['Where the pressure falls along the surface (favorable gradient)', 'Where the pressure rises along the surface (adverse gradient, dp/dx > 0)', 'Always at the leading edge', 'Exactly at the transition point'],
      a: 1,
      why: 'In an adverse pressure gradient the slow air near the wall is pushed back by the rising pressure. Once the wall shear reaches zero (∂u/∂y = 0 at the wall) the flow reverses and leaves the surface. A favorable gradient keeps the boundary layer attached, and laminar for longer.',
    },
    {
      q: 'You double a wing’s chord at the same V, ρ and μ. What happens to the flat-plate transition distance x_cr?',
      o: ['It doubles', 'It halves', 'It stays the same, so the laminar fraction of the chord halves', 'It quadruples'],
      a: 2,
      why: 'x_cr = Re_cr μ/(ρV) has no chord in it. Transition stays at the same distance behind the leading edge, so on a longer chord it is a smaller fraction. Re based on chord doubles.',
    },
    {
      q: 'Compared with its airfoil’s 2-D lift curve, an untwisted finite wing’s C_L vs α curve has…',
      o: ['A steeper slope and the same α_{L=0}', 'A shallower slope and the same α_{L=0}', 'The same slope and a shifted α_{L=0}', 'A shallower slope and a more negative α_{L=0}'],
      a: 1,
      why: 'Downwash tilts the local flow down by α_i, so the wing needs more geometric α for the same lift: a = a_0/(1 + 57.3a_0/(πeAR)). At zero lift there is no downwash, so an untwisted wing keeps the airfoil’s α_{L=0}.',
    },
    {
      q: 'At fixed weight and airspeed, induced drag is D_i = W²/(qπeb²). Which change reduces it the most directly?',
      o: ['More wing area at the same span', 'More span', 'A larger C_D0', 'Flying slower'],
      a: 1,
      why: 'Wing area cancels: at fixed lift and q, induced drag depends on span (span loading W/b), not area. Flying slower lowers q and raises induced drag; C_D0 is parasite drag and does not enter D_i.',
    },
    {
      q: 'Problem 8 compares adding 2 m of span with winglets that raise e by 41%. Why does the span win, and why do airliners use winglets anyway?',
      o: ['Winglets always win; the problem is a trick', 'D_i ∝ 1/(eb²), and (b + 2)²/b² = 1.44 beats 1.41; winglets are used when gate width, root bending moment or weight limit the span', 'Winglets reduce parasite drag instead', 'More span raises induced drag'],
      a: 1,
      why: 'What matters is the product e·b². A span increase also adds wing-root bending moment and structure weight, and airports limit wingspan, so winglets add effective span within those limits.',
    },
    {
      q: 'Why is the Oswald efficiency e_0 smaller than the wing’s span efficiency e?',
      o: ['e_0 is measured at a higher Mach number', 'e_0 also covers the lift-dependent drag of the fuselage and tail and the viscous pressure drag that grows with lift, so k = 1/(πe_0AR) is larger', 'e_0 ignores the wing', 'They are equal on real aircraft'],
      a: 1,
      why: 'e is about the wing’s spanwise lift distribution only (1 for elliptical). The whole-aircraft polar lumps every lift-dependent drag into kC_L², so its efficiency factor is lower. In the Cessna 172 lecture example the wing alone has e = 0.74 and the whole airplane e_0 = 0.73.',
    },
    {
      q: 'On a positively cambered airfoil (c_{m,ac} < 0), what does the center of pressure do as α and c_l increase?',
      o: ['It moves aft toward the trailing edge', 'It moves forward toward the aerodynamic center', 'It stays fixed at c/4', 'It jumps to the leading edge and stays there'],
      a: 1,
      why: 'x_cp = x_ac − c_{m,ac}/c_l. With c_{m,ac} < 0 the CP is behind the AC and closes in on it as c_l grows; as c_l → 0 it runs off far aft. That wandering point is why we use the AC, where the moment does not change with α.',
    },
    {
      q: 'Problem 6 asks for c_d at α = 6°. How do you read the NACA drag chart?',
      o: ['Find 6° on the drag chart’s horizontal axis', 'Read c_l at 6° from the lift curve first, then read c_d at that c_l on the curve for the right Re', 'Read c_d at c_l = 6', 'Use c_{d,min} at every angle'],
      a: 1,
      why: 'The drag chart is plotted against c_l, not α. Get c_l from the lift curve, then go to the drag polar at that c_l and pick the curve for the matching Reynolds number (smooth unless the problem says standard roughness).',
    },
    {
      q: 'For C_D = C_D0 + kC_L², which is true at (L/D)max?',
      o: ['Lift-dependent drag is zero', 'Parasite drag equals lift-dependent drag (C_D0 = kC_L²), so C_D = 2C_D0', 'C_L = C_{L,max}', 'Parasite drag is twice the lift-dependent drag'],
      a: 1,
      why: 'Minimizing C_D/C_L gives C_L* = √(C_D0/k), which makes kC_L*² = C_D0, and (L/D)max = 1/(2√(kC_D0)). In the drag-vs-V chart it is the bottom of the total-drag bucket, where the two dashed curves cross.',
    },
    {
      q: 'c_d in the wing drag polar and C_D0 in the whole-aircraft polar can look alike. What is the key difference?',
      o: ['There is none', 'c_d includes the airfoil’s pressure drag that varies with lift; C_D0 holds only lift-independent drag of every component, and the lift-varying part moves into kC_L²', 'C_D0 includes induced drag', 'c_d includes interference drag'],
      a: 1,
      why: 'Lowercase is 2-D: the section’s profile drag at its c_l. Uppercase is 3-D and whole-aircraft: C_D0 is zero-lift drag of the wing, fuselage, tail, gear and interference; everything that changes with lift is in kC_L².',
    },
    {
      q: 'In inviscid potential flow around an airfoil (the “ideal” mode in the tunnel), what is the drag?',
      o: ['Large, because of separation', 'Zero (d’Alembert’s paradox), while lift is not zero because the Kutta condition sets the circulation', 'Equal to the induced drag', 'Equal to the skin friction'],
      a: 1,
      why: 'With no viscosity there is no skin friction and no separation, and the 2-D pressure distribution has no net streamwise part. Lift survives because the circulation Γ fixed by the Kutta condition gives L′ = ρVΓ. Real drag needs viscosity.',
    },
    {
      q: 'Where does a highly tapered (λ ≈ 0.2), untwisted wing tend to stall first, and what is the usual fix?',
      o: ['At the root, and no fix is needed', 'Near the tips, which costs aileron control; add washout (tips twisted nose-down)', 'Everywhere at once', 'At the tips; add more taper'],
      a: 1,
      why: 'Strong taper loads the outer wing, so the local c_l peaks near the tip. Washout lowers the tip angle so the root stalls first and the ailerons keep working. A rectangular wing is the opposite: it stalls at the root (try the planform presets in section 07).',
    },
  ];

  // Move the correct answer around so it is not always in the same slot (deterministic).
  Q.forEach((x, i) => {
    const n = x.o.length, r = (i * 3 + 1) % n;
    const o = new Array(n);
    x.o.forEach((t, j) => { o[(j + r) % n] = t; });
    x.o = o; x.a = (x.a + r) % n;
  });

  // light formatting: C_L -> C<sub>L</sub>, α_{L=0} -> α<sub>L=0</sub>
  const fmt = (t) => t
    .replace(/([A-Za-zαε∂])_\{([^}]+)\}/g, '$1<sub>$2</sub>')
    .replace(/([A-Za-zαε∂])_([A-Za-z0-9]+)/g, '$1<sub>$2</sub>');
  for (const x of Q) { x.q = fmt(x.q); x.o = x.o.map(fmt); x.why = fmt(x.why); }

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
        const ok = +b.dataset.j === Q[i].a;
        opts.forEach((o, k) => { o.disabled = true; if (k === Q[i].a) o.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        why.hidden = false;
        why.innerHTML = `<b class="${ok ? 'c-stable' : 'c-unstable'}">${ok ? 'Correct.' : 'Not quite.'}</b> ${Q[i].why}`;
        answered++; if (ok) right++;
        scoreEl.textContent = `Score: ${right} / ${answered}${answered === Q.length ? '  ·  done' : ''}`;
      });
    }
  }
})();
