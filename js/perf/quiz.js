/* Concept quiz for the Performance & Structures Lab, plus the "Open in…" buttons on the worked problems. */
(function () {
  'use strict';
  const P = window.ASL.perf;

  /* ---------- worked-problem buttons: data-load="kind:id" ---------- */
  const LOADERS = { demo: 'loadDemo', avail: 'loadAvail', glide: 'loadGlide' };
  for (const b of document.querySelectorAll('[data-load]')) {
    b.addEventListener('click', () => {
      const [kind, id] = b.dataset.load.split(':');
      const fn = P[LOADERS[kind]];
      if (fn) fn(id);
    });
  }

  const list = document.getElementById('quiz-list');
  const scoreEl = document.getElementById('quiz-score');
  if (!list) return;

  const Q = [
    {
      q: 'In SLUF, the thrust-required curve plotted against airspeed is the same thing as…',
      o: ['The drag polar', 'The airplane’s drag at each airspeed', 'The thrust-available curve', 'The lift curve'],
      a: 1,
      why: 'SLUF means T = D, so the thrust needed is just the drag: T_R = ½ρV²SC_D0 + 2kW²/(ρV²S). The drag polar is C_L against C_D, a different picture of the same physics.',
    },
    {
      q: 'At the speed for L/D_max, how do parasite drag and drag due to lift compare?',
      o: ['Parasite drag is three times bigger', 'They are equal (C_D0 = kC_L²)', 'Drag due to lift is zero', 'Drag due to lift is three times bigger'],
      a: 1,
      why: 'Minimizing T_R = W·C_D/C_L gives C_D0 = kC_L², so C_L = √(C_D0/k). This is also the bottom of the thrust-required curve.',
    },
    {
      q: 'Where is minimum power required compared with L/D_max?',
      o: ['At the same speed', 'At a higher speed, where 3kC_L² = C_D0', 'At a lower speed (about 0.76 V_L/D), where 3C_D0 = kC_L²', 'At the stall speed, always'],
      a: 2,
      why: 'P_R = T_R·V, and the V³ in the parasite term pushes the minimum to a lower speed. There C_L is √3 times bigger, so V is smaller by 3^(1/4) ≈ 1.32.',
    },
    {
      q: 'An airplane is flying slower than its minimum-power speed (on the backside of the power curve). The pilot raises the nose to slow down further. What happens?',
      o: ['It needs less power, so it climbs', 'It needs more power; without more throttle it starts to sink', 'Nothing changes, since power is constant', 'It speeds up'],
      a: 1,
      why: 'Below V_PR,min, drag due to lift rises faster than parasite drag falls, so slowing down needs more power. With the throttle fixed, the airplane sinks. Slow final approaches live here.',
    },
    {
      q: 'On a thrust-and-power chart, what does the point of maximum excess power (P_A − P_R) give you?',
      o: ['The steepest climb angle', 'The fastest climb rate', 'The top speed', 'The longest range'],
      a: 1,
      why: 'Excess power divided by weight is the rate of climb. Maximum excess thrust (T_A − T_R) gives the steepest climb angle instead.',
    },
    {
      q: 'In the course’s simple models, how do thrust available and power available change with airspeed for a propeller airplane?',
      o: ['Thrust constant, power grows linearly', 'Power roughly constant, thrust falls as 1/V', 'Both grow with speed', 'Both are constant'],
      a: 1,
      why: 'P_A = η_p·P_shaft is roughly constant, so T_A = P_A/V drops as speed rises. A jet is the opposite: T_A roughly constant, so P_A = T_AV grows linearly.',
    },
    {
      q: 'A turbofan makes 17,460 lb of thrust at sea level. Using T_A = T_A,SL(ρ/ρ_SL), about how much does it make at 30,000 ft (σ ≈ 0.375)?',
      o: ['17,460 lb', 'About 13,000 lb', 'About 6,500 lb', 'About 2,400 lb'],
      a: 2,
      why: '17,460 × 0.375 ≈ 6,550 lb. Thrust scales with density because the engine swallows less mass of air per second.',
    },
    {
      q: 'The airplane gets heavier (more fuel and cargo). How does its thrust-required curve move?',
      o: ['Down and to the left', 'Up and to the right', 'Straight up only', 'It doesn’t move; only the available curve changes'],
      a: 1,
      why: 'T_R,min = W/(L/D)_max grows with W, and every speed scales with √W because V = √(2W/(ρSC_L)). Higher altitude moves the curve right without raising its minimum.',
    },
    {
      q: 'Why does a high-bypass turbofan burn less fuel than a turbojet for the same thrust?',
      o: ['Its combustor runs hotter', 'It accelerates much more air by a smaller amount, wasting less kinetic energy in the exhaust', 'It has no turbine', 'Its exhaust is faster'],
      a: 1,
      why: 'Thrust is ṁ(V_e − V∞), but the energy left in the exhaust is ½ṁ(V_e − V∞)². For the same thrust, a big ṁ and a small velocity change wastes far less energy, so the propulsive efficiency 2/(1 + V_e/V∞) is higher.',
    },
    {
      q: 'Which list is in order of increasing specific thrust (and increasing TSFC)?',
      o: ['Turbojet, turboprop, high-bypass turbofan, ramjet', 'Piston prop, high-bypass turbofan, low-bypass turbofan, turbojet, ramjet', 'Ramjet, turbojet, turbofan, prop', 'High-bypass turbofan, piston prop, ramjet, turbojet'],
      a: 1,
      why: 'Props and big fans move lots of air slowly (low specific thrust, low TSFC). Turbojets and ramjets move less air very fast (high specific thrust, high TSFC). Pick the lowest one that reaches your design Mach number.',
    },
    {
      q: 'In a two-spar wing box under positive lift, which part carries the bending, and how?',
      o: ['The ribs, in shear', 'The spar caps: the upper cap in compression, the lower cap in tension', 'The shear webs, in tension', 'The skin ahead of the front spar'],
      a: 1,
      why: 'The caps sit far from the middle of the box, so they take bending as axial loads. The webs carry the vertical shear, and the closed box (skins + webs) carries torsion.',
    },
    {
      q: 'Why do airliners hang their engines on the wings, and what is the catch?',
      o: ['To shorten the landing gear; no catch', 'The engine weight offsets lift and reduces in-flight wing bending, but on the ground (taxi) it bends the wing down, so the root must be reinforced', 'To cool the engines; it adds drag', 'To raise the CG; it hurts stability'],
      a: 1,
      why: 'Weight hung where the lift is produced means less load has to be carried in to the root. On the ground there is no lift, so the same weight droops the wing and bumps multiply it.',
    },
    {
      q: 'What is a semi-monocoque structure?',
      o: ['A welded tube truss with fabric covering', 'A shell where the skin carries everything', 'A thin skin stiffened by stringers/longerons and frames, each carrying part of the load', 'A solid composite fuselage with no internal parts'],
      a: 2,
      why: 'The skin carries airloads and shear, stringers and longerons carry bending, and frames keep the shape. Sharing the work lets the skin be thin, which is why nearly every modern airframe is built this way.',
    },
    {
      q: 'Above a certain speed, B-47 pilots had to use opposite aileron to roll. What caused this?',
      o: ['Adverse yaw from the rudder', 'The aileron’s nose-down pitching moment twisted the flexible wing enough to cancel and then reverse the aileron’s lift', 'Flutter of the aileron', 'Compressibility made the ailerons stall'],
      a: 1,
      why: 'That is aileron reversal. Twist grows with dynamic pressure; at the reversal speed the lift lost to twist equals the aileron’s lift. A stiffer torsion box raises the reversal speed.',
    },
    {
      q: 'A control surface flutters in flight tests. Which change is the classic fix?',
      o: ['Move its mass center aft of the hinge line', 'Add a mass balance ahead of the hinge line (and remove free play)', 'Make the surface more flexible', 'Fly faster through the problem'],
      a: 1,
      why: 'Flutter generally happens when the mass center is behind the hinge (or elastic) axis. Moving it forward with a mass balance removes the inertial coupling that pumps energy in each cycle.',
    },
    {
      q: 'Which statement about composites is true?',
      o: ['They are heavier than aluminium for the same strength', 'They have excellent specific strength and fatigue life, but poor impact toughness and are harder to repair', 'They are always more heat-resistant than titanium', 'They have the same stiffness in every direction'],
      a: 1,
      why: 'Carbon/epoxy has great strength and stiffness per pound and resists fatigue and corrosion, but an impact can hide damage inside the laminate, and resins absorb fluids and soften with heat. The directional (tailorable) properties are a feature.',
    },
    {
      q: 'On the V-n diagram, why can’t you overstress the airplane below the maneuvering speed V_A?',
      o: ['The engine can’t make enough power', 'The wing stalls before it can make enough lift to reach the limit load factor', 'The controls are locked', 'The limit load factor is higher at low speed'],
      a: 1,
      why: 'At low speed the most lift the wing can make is qSC_L,max, which is less than n_limit·W. V_A = V_stall√n_limit is where the stall line meets the limit load line; above it a full pull can break the airplane.',
    },
  ];

  // Move the correct answer around so it is not always in the same slot (deterministic).
  Q.forEach((x, i) => {
    const n = x.o.length, r = (i * 3 + 2) % n;
    const o = new Array(n);
    x.o.forEach((t, j) => { o[(j + r) % n] = t; });
    x.o = o; x.a = (x.a + r) % n;
  });

  // light formatting: C_L -> C<sub>L</sub>, V_{L/D} -> V<sub>L/D</sub>
  const fmt = (t) => t
    .replace(/([A-Za-zαηρε∂∞)])_\{([^}]+)\}/g, '$1<sub>$2</sub>')
    .replace(/([A-Za-zαηρε∂∞)])_([A-Za-z0-9/]+(?:,[A-Za-z]+)?)/g, '$1<sub>$2</sub>');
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
