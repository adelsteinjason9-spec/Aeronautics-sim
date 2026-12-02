/* Final Review question bank for the first half of the course: lift and drag, stability, and performance and
   structures, in the exam's formats (the engine is js/drill.js). The other labs' banks are loaded alongside
   this one and merged by js/final/final.js. Topic keys here are the Final Review's own: aero, stab, perf. */
(function () {
  'use strict';
  const ASL = window.ASL, F = ASL.fund;
  const TOPICS = { aero: 'Lift & drag', stab: 'Stability', perf: 'Performance & structures' };
  const T = (why) => ['True', 1, why], Fa = (why) => ['False', 1, why];
  const NT = (why) => ['True', 0, why], NF = (why) => ['False', 0, why];

  /* Drag polar of a finite wing with the profile drag dashed, and three regions to click. */
  function polar() {
    const X = (t) => 52 + 268 * t, wing = (t) => 150 - 112 * t * t, prof = (t) => 150 - 36 * t * t;
    const path = (fn) => { let d = ''; for (let t = 0; t <= 1.001; t += 0.05) d += `${t ? 'L' : 'M'}${X(t).toFixed(1)} ${fn(t).toFixed(1)}`; return d; };
    const reg = (id, y0, y1) => `<rect class="hs reg" data-part="${id}" x="334" y="${y1}" width="44" height="${y0 - y1}" rx="3"/><text class="regl" x="356" y="${(y0 + y1) / 2 + 4}" text-anchor="middle">${id}</text>`;
    return `<svg class="pol" viewBox="0 0 420 250" role="img" aria-label="Drag coefficient against lift coefficient for a finite wing. A solid curve is the wing drag, a dashed curve below it is the profile drag, and a dotted horizontal line marks the profile drag at zero lift. Three stacked regions on the right are labelled A at the bottom, B in the middle and C at the top">
      <path class="ax" d="M52 16V215H392"/>
      <text x="42" y="24" text-anchor="end">C<tspan dy="3" font-size="8">D</tspan></text><text x="392" y="232" text-anchor="end">C<tspan dy="3" font-size="8">L</tspan></text>
      <path class="dot" d="M52 150H322"/>
      <path class="dash" d="${path(prof)}"/>
      <path class="solid" d="${path(wing)}"/>
      ${reg('A', 215, 150)}${reg('B', 150, 114)}${reg('C', 114, 38)}
      <path class="solid" d="M70 232h34"/><text x="110" y="236">wing drag</text>
      <path class="dash" d="M190 232h34"/><text x="230" y="236">profile drag</text>
    </svg>`;
  }
  /* Four small power-against-velocity plots to choose between: A flat, B rising from the origin, C falling, D U-shaped. */
  function pplots() {
    const panel = (id, x, y, curve) => `<g class="hs pl" data-part="${id}"><rect class="bg" x="${x}" y="${y}" width="195" height="135" rx="5"/>
      <path class="ax" d="M${x + 32} ${y + 16}V${y + 110}H${x + 180}"/><text x="${x + 22}" y="${y + 26}" text-anchor="end">P</text><text x="${x + 178}" y="${y + 126}" text-anchor="end">V</text>
      <text class="regl" x="${x + 12}" y="${y + 126}">${id}</text><path class="dash" d="${curve(x, y)}"/></g>`;
    return `<svg class="pol" viewBox="0 0 420 300" role="img" aria-label="Four plots of power against velocity. A is a horizontal line. B is a straight line rising from the origin. C is a straight line falling as velocity increases. D is a U-shaped curve that falls to a minimum and then rises steeply">
      ${panel('A', 10, 10, (x, y) => `M${x + 32} ${y + 52}H${x + 168}`)}
      ${panel('B', 215, 10, (x, y) => `M${x + 32} ${y + 110}L${x + 168} ${y + 28}`)}
      ${panel('C', 10, 155, (x, y) => `M${x + 32} ${y + 36}L${x + 168} ${y + 98}`)}
      ${panel('D', 215, 155, (x, y) => `M${x + 34} ${y + 58}Q${x + 96} ${y + 132} ${x + 168} ${y + 22}`)}
    </svg>`;
  }
  const PA = 'A horizontal line: power that does not change with speed. That is a propeller airplane’s power available in this course’s model, P_A = ηP_shaft(ρ/ρ_SL).';
  const PB = 'A straight line from the origin: power growing in proportion to speed. That is a jet’s power available, P_A = T_{A}V with constant thrust.';
  const PC = 'Power falling as speed rises. None of this course’s available or required curves looks like this. A propeller’s thrust available falls with speed, but that is thrust, not power.';
  const PD = 'A U-shaped curve: high at low speed (drag due to lift), a minimum, then a steep rise (parasite power goes with V³). That is power required.';
  const plot = (id) => [['Plot A', id === 'A' ? 1 : 0, PA, 'A'], ['Plot B', id === 'B' ? 1 : 0, PB, 'B'], ['Plot C', id === 'C' ? 1 : 0, PC, 'C'], ['Plot D', id === 'D' ? 1 : 0, PD, 'D']];

  const region = (id, whyA, whyB, whyC) => [['Region A', id === 'A' ? 1 : 0, whyA, 'A'], ['Region B', id === 'B' ? 1 : 0, whyB, 'B'], ['Region C', id === 'C' ? 1 : 0, whyC, 'C']];
  const RA = 'A is the profile drag at zero lift: skin friction plus pressure drag, the same at every C_L.';
  const RB = 'B is the extra profile drag that appears as the angle of attack rises and the boundary layer thickens and starts to separate. It is still a 2-D, viscous effect.';
  const RC = 'C is the gap between the wing’s drag and its profile drag: the induced drag, C_L²/(πe·AR), which only a finite (3-D) wing has.';

  const Q = [
    /* ---------------- lift and drag ---------------- */
    { t: 'aero', q: 'Flow separation on the upper surface of an airfoil is caused by a combination of which fundamental mechanisms?', o: [
      ['Skin friction and an adverse pressure gradient, together', 1, 'Friction takes momentum out of the air near the wall; the rising pressure then stops and reverses that slow air.'],
      ['An adverse pressure gradient alone', 0, 'Without friction the air would have enough momentum to climb the pressure rise. Inviscid flow never separates.'],
      ['Skin friction alone', 0, 'On a flat plate with no pressure rise the boundary layer just grows; it does not separate.'],
      ['Transition from a laminar to a turbulent boundary layer', 0, 'Transition is not a cause. A turbulent boundary layer actually resists separation better.'],
    ], why: 'Two ingredients, both needed: viscosity slows the boundary layer, and an adverse (rising) pressure gradient pushes back on it.' },
    { t: 'aero', hot: 'polar', q: 'The solid curve is a finite wing’s drag polar and the dashed curve is its profile drag. Click the region that is the wing’s induced drag.', o: region('C', RA, RB, RC), why: 'Induced drag is only the part above the profile-drag curve. Do not add region B to it: B is profile drag that grows with lift.' },
    { t: 'aero', hot: 'polar', q: 'On the same plot, click the region that is the profile drag at zero lift.', o: region('A', RA, RB, RC), why: 'The dotted line is the minimum profile drag.' },
    { t: 'aero', hot: 'polar', q: 'On the same plot, click the region that is profile drag which grows with lift.', o: region('B', RA, RB, RC), why: 'Between the dotted line and the dashed curve.' },
    { t: 'aero', q: 'A 3-D wing is built from a 2-D airfoil. How does the wing’s lift curve compare with the airfoil’s?', o: [
      ['Lower slope, the same zero-lift angle, and a lower maximum reached at a higher angle of attack', 1, 'Downwash reduces the effective angle of attack in proportion to lift, so the curve pivots about the point where lift is zero.'],
      ['The same slope, shifted to the right', 0, 'The loss grows with lift, so it is a change of slope, not a shift.'],
      ['Lower slope, with the two curves crossing at α = 0', 0, 'They cross where the lift is zero (the zero-lift angle), not where the angle is zero. A cambered section is already lifting at α = 0.'],
      ['Higher slope and a higher maximum', 0, 'A finite wing always loses lift-curve slope.'],
    ], why: 'No lift, no downwash, no difference. That is why both curves pass through the same zero-lift angle.' },
    { t: 'aero', multi: true, q: 'A designer wants less induced drag from a nearly rectangular wing (taper ratio 0.9). Wing area must stay the same. Which changes work?', o: [
      ['Reshape the wing into an ellipse', 1, 'An elliptical lift distribution has the highest span efficiency, e = 1.'],
      ['Increase the wingspan', 1, 'Same area with more span is a higher aspect ratio, and C_Di = C_L²/(πe·AR).'],
      ['Decrease the taper ratio', 1, 'Moderate taper (around 0.4) loads the wing almost elliptically, so e goes up.'],
      ['Reshape the wing into a rectangle', 0, 'A rectangle (taper ratio 1) is further from elliptical loading than what it has now.'],
      ['Decrease the wingspan', 0, 'Lower aspect ratio, more induced drag.'],
      ['Increase the taper ratio', 0, 'That moves it toward a rectangle.'],
    ], why: 'Two levers: raise the aspect ratio, or raise e by making the loading more elliptical.' },
    { t: 'aero', q: 'Where does induced drag come from?', o: [
      ['Wingtip vortices create downwash, which tilts the lift vector backward', 1, 'The backward component of the tilted lift is the induced drag.'],
      ['Friction between the air and the wing skin', 0, 'That is skin friction, part of profile drag.'],
      ['Flow separating from the upper surface', 0, 'That is pressure drag.'],
      ['Shock waves on the wing', 0, 'That is wave drag.'],
    ], why: 'It is the price of making lift with a wing of finite span.' },
    { t: 'aero', tf: true, q: 'In level flight, induced drag is largest at high speed.', o: [
      NT('At high speed the lift coefficient is small.'),
      Fa('It is largest at low speed, where C_L is high. Induced drag goes with 1/V² in level flight; parasite drag goes with V².'),
    ], why: 'Slow: induced drag dominates. Fast: parasite drag dominates. They are equal at (L/D)_max.' },
    { t: 'aero', q: 'A wing’s aspect ratio is doubled with everything else the same. At the same lift coefficient, its induced drag coefficient', o: [
      ['halves', 1, 'C_Di = C_L²/(πe·AR).'],
      ['doubles', 0, 'Aspect ratio is in the denominator.'],
      ['drops to one quarter', 0, 'It is AR to the first power.'],
      ['does not change', 0, 'It depends directly on AR.'],
    ], why: 'This is why gliders have long, slender wings.' },
    { t: 'aero', q: 'What is the aerodynamic center of an airfoil?', o: [
      ['The point about which the pitching moment does not change with angle of attack', 1, 'Near the quarter chord in subsonic flow.'],
      ['The point where the pitching moment is zero', 0, 'That is the center of pressure, which moves as the angle of attack changes.'],
      ['The point of maximum thickness', 0, 'A geometric feature, not an aerodynamic one.'],
      ['The center of gravity', 0, 'That belongs to the mass distribution.'],
    ], why: 'Aerodynamic center: moment constant. Center of pressure: moment zero.' },
    { t: 'aero', tf: true, q: 'The center of pressure of a cambered airfoil stays in the same place as the angle of attack changes.', o: [
      NT('It moves, which is why it is awkward to use.'),
      Fa('It moves along the chord with angle of attack. The aerodynamic center is the point that stays put.'),
    ], why: 'This is the reason stability analysis uses the aerodynamic center.' },
    { t: 'aero', q: 'Compared with a laminar boundary layer, a turbulent boundary layer has', o: [
      ['more skin friction, but it resists separation better', 1, 'Mixing brings fast air down to the wall: more shear, but more momentum to get through an adverse pressure gradient.'],
      ['less skin friction and it separates sooner', 0, 'Both halves are backwards.'],
      ['less skin friction and it resists separation better', 0, 'It has more skin friction.'],
      ['more skin friction and it separates sooner', 0, 'It separates later.'],
    ], why: 'This trade is why golf balls have dimples and why some wings have vortex generators.' },
    { t: 'aero', q: 'What does the Reynolds number compare?', o: [
      ['Inertial forces to viscous forces: Re = ρVx/μ', 1, 'High Re: inertia dominates and the boundary layer goes turbulent.'],
      ['Flow speed to the speed of sound', 0, 'That is the Mach number.'],
      ['Lift to drag', 0, 'That is L/D.'],
      ['Static pressure to dynamic pressure', 0, 'Not a named similarity parameter here.'],
    ], why: 'Transition on a flat plate happens near a critical Reynolds number of about 500,000.' },
    { t: 'aero', multi: true, q: 'Which of these make up profile (parasite) drag on a 2-D airfoil at low speed?', o: [
      ['Skin friction drag', 1, 'Shear stress on the surface.'],
      ['Pressure (form) drag', 1, 'From the boundary layer thickening and separating.'],
      ['Induced drag', 0, 'Only a finite wing has it.'],
      ['Wave drag', 0, 'Needs supersonic flow somewhere on the airfoil.'],
    ], why: 'Profile drag = skin friction + pressure drag.' },
    { t: 'aero', q: 'An airplane doubles its speed at the same altitude and the same angle of attack. What happens to its lift and its lift coefficient?', o: [
      ['Lift goes up by four; the lift coefficient is unchanged', 1, 'L = ½ρV²SC_L. The coefficient depends on angle of attack and shape, not on speed.'],
      ['Both double', 0, 'Lift goes with V², and C_L does not change at all.'],
      ['Lift is unchanged; the lift coefficient goes up by four', 0, 'Backwards.'],
      ['Both go up by four', 0, 'C_L is set by the angle of attack.'],
    ], why: 'Lift is not the lift coefficient.' },
    { t: 'aero', tf: true, q: 'Adding camber to an airfoil shifts its lift curve so it makes lift at zero angle of attack, without much change to the slope.', o: [
      T('Camber makes the zero-lift angle negative.'),
      NF('The slope stays near 2π per radian; the whole curve moves.'),
    ], why: 'A symmetric airfoil has zero lift at zero angle of attack.' },
    { t: 'aero', q: 'What is an adverse pressure gradient?', o: [
      ['Pressure increasing in the direction of the flow', 1, 'The air is being slowed, which the boundary layer struggles with.'],
      ['Pressure decreasing in the direction of the flow', 0, 'That is a favorable gradient: the flow is accelerating and stays attached.'],
      ['Pressure that is lower on top of the wing than below', 0, 'That is what makes lift.'],
      ['Pressure that does not change along the surface', 0, 'That is a zero pressure gradient, like a flat plate.'],
    ], why: 'On the upper surface it starts just behind the point of minimum pressure.' },
    { t: 'aero', q: 'For what kind of lift distribution is the span efficiency factor e equal to 1?', o: [
      ['Elliptical', 1, 'The minimum induced drag for a given span and lift.'],
      ['Rectangular', 0, 'A rectangular wing has too much lift near the tips.'],
      ['Triangular', 0, 'Not optimal.'],
      ['Any distribution, if the aspect ratio is high', 0, 'Aspect ratio and e are separate.'],
    ], why: 'Real wings get close with taper and twist.' },

    /* ---------------- stability ---------------- */
    { t: 'stab', multi: true, q: 'Which dynamic stability modes are easy for a pilot to correct, and are therefore usually only lightly damped or even unstable in a piloted aircraft?', o: [
      ['Phugoid', 1, 'Very slow: the pilot corrects it without thinking.'],
      ['Spiral', 1, 'Also slow. Many airplanes are mildly spirally unstable.'],
      ['Short period', 0, 'Too fast to correct by hand, so it must be well damped.'],
      ['Dutch roll', 0, 'Fast and uncomfortable; it needs damping, often from a yaw damper.'],
    ], why: 'The slow modes are the ones designers can afford to leave lightly damped: phugoid (longitudinal) and spiral (lateral-directional).' },
    { t: 'stab', multi: true, q: 'A glider spirals unacceptably in a flight test. Which design changes would reduce the spiral tendency?', o: [
      ['Increase the dihedral angle', 1, 'More dihedral effect rolls the wings level when the glider slips.'],
      ['Increase the sweep angle', 1, 'Aft sweep adds dihedral effect.'],
      ['Move the wing to the top of the fuselage', 1, 'A high wing adds dihedral effect.'],
      ['Decrease the dihedral angle', 0, 'That removes roll stability, which is what it is short of.'],
      ['Decrease the sweep angle', 0, 'Less dihedral effect.'],
      ['Move the wing to the bottom of the fuselage', 0, 'A low wing reduces dihedral effect.'],
    ], why: 'Spiral instability means too much directional stability for the amount of roll (dihedral) stability. Add dihedral effect, or shrink the vertical tail.' },
    { t: 'stab', tf: true, q: 'For a given aircraft configuration, changing the horizontal tail’s incidence angle changes the longitudinal static margin.', o: [
      NT('Static margin depends on where the CG and the neutral point are, not on the tail setting.'),
      Fa('Tail incidence shifts the pitching moment curve up or down (it changes C_M0 and the trim point). The slope, and so the static margin, is unchanged.'),
    ], why: 'To change static margin, move the CG or change the tail’s size or arm.' },
    { t: 'stab', multi: true, q: 'An aircraft has a positive static margin and is trimmed in steady level flight. Which statements are true?', o: [
      ['The slope of the pitching moment curve, ∂C_M/∂α, is negative', 1, 'A nose-up disturbance produces a nose-down moment.'],
      ['The intercept C_M0 is positive', 1, 'A downward-sloping line must start above zero to cross zero at a positive (lifting) angle of attack.'],
      ['The slope ∂C_M/∂α is positive', 0, 'That is unstable.'],
      ['The intercept C_M0 is negative', 0, 'With a negative slope the curve would never reach zero at a positive angle of attack, so it could not be trimmed.'],
    ], why: 'Stable and trimmable: negative slope, positive intercept.' },
    { t: 'stab', q: 'What is the static margin?', o: [
      ['The distance from the CG back to the neutral point, as a fraction of the mean chord', 1, 'Positive when the CG is ahead of the neutral point.'],
      ['The distance from the CG to the wing’s aerodynamic center', 0, 'The neutral point is the aerodynamic center of the whole airplane, tail included.'],
      ['The difference between cruise speed and stall speed', 0, 'That is a speed margin.'],
      ['The tail volume coefficient', 0, 'Tail volume moves the neutral point, but it is not the margin.'],
    ], why: 'CG ahead of the neutral point: stable. At it: neutral. Behind it: unstable.' },
    { t: 'stab', q: 'The CG moves aft, but stays ahead of the neutral point. The airplane becomes', o: [
      ['less stable in pitch and more responsive', 1, 'Smaller static margin, shallower C_M slope.'],
      ['more stable in pitch', 0, 'Stability grows as the CG moves forward.'],
      ['unstable', 0, 'Not until the CG passes the neutral point.'],
      ['unchanged', 0, 'Static margin depends directly on CG position.'],
    ], why: 'Forward CG: stable but heavy to trim. Aft CG: light but twitchy.' },
    { t: 'stab', q: 'What is the difference between static and dynamic stability?', o: [
      ['Static is the initial tendency to return after a disturbance; dynamic is whether the motion over time dies out', 1, 'Static looks at the first instant, dynamic at the time history.'],
      ['Static is for aircraft on the ground; dynamic is in flight', 0, 'Both are about flight.'],
      ['Static is about pitch; dynamic is about roll and yaw', 0, 'Both apply to every axis.'],
      ['They are two names for the same thing', 0, 'An airplane can have one without the other.'],
    ], why: 'Static stability is necessary for dynamic stability, but not sufficient.' },
    { t: 'stab', tf: true, q: 'An aircraft can be statically stable and still be dynamically unstable.', o: [
      T('It starts back toward trim, overshoots, and the oscillation grows.'),
      NF('A growing oscillation is exactly this case.'),
    ], why: 'Static stable + oscillation that grows = dynamically unstable.' },
    { t: 'stab', tf: true, q: 'An aircraft can be dynamically stable without being statically stable.', o: [
      NT('If it does not even start back toward trim, it cannot settle there.'),
      Fa('Static stability is required first.'),
    ], why: 'Necessary, not sufficient.' },
    { t: 'stab', q: 'What mainly gives an airplane directional (weathervane) stability?', o: [
      ['The vertical tail, behind the CG', 1, 'In a sideslip it makes a yawing moment that points the nose back into the wind.'],
      ['Wing dihedral', 0, 'Dihedral gives roll stability.'],
      ['The horizontal tail', 0, 'That is pitch stability.'],
      ['A forward CG', 0, 'It helps, but the vertical tail is the source.'],
    ], why: 'Yaw: vertical tail. Roll: dihedral effect. Pitch: horizontal tail and CG position.' },
    { t: 'stab', multi: true, q: 'Which of these add dihedral effect (roll stability)?', o: [
      ['Dihedral angle', 1, 'The low wing meets the air at a higher angle in a slip.'],
      ['Aft wing sweep', 1, 'The forward-going wing in a slip makes more lift.'],
      ['A high wing', 1, 'The fuselage changes the flow so the low side lifts more.'],
      ['A larger vertical tail', 0, 'That adds directional stability. (It adds a little roll moment too, but it is not what the term means.)'],
      ['Anhedral', 0, 'That removes it.'],
    ], why: 'Three sources to remember: dihedral, sweep, high wing.' },
    { t: 'stab', q: 'An airplane has strong dihedral effect but weak directional stability. Which mode is it prone to?', o: [
      ['Dutch roll', 1, 'It rolls out of a slip faster than it can weathervane, so it wags.'],
      ['Spiral divergence', 0, 'That is the opposite balance: strong directional, weak dihedral effect.'],
      ['Phugoid', 0, 'That is a longitudinal mode.'],
      ['Short period', 0, 'Also longitudinal.'],
    ], why: 'Dutch roll and spiral trade against each other. Fixing one tends to worsen the other.' },
    { t: 'stab', q: 'Which describes the phugoid?', o: [
      ['A slow exchange of airspeed and altitude at nearly constant angle of attack', 1, 'Long period, lightly damped.'],
      ['A fast pitch oscillation at nearly constant airspeed', 0, 'That is the short period.'],
      ['A combined yawing and rolling oscillation', 0, 'That is Dutch roll.'],
      ['A slowly tightening turn', 0, 'That is the spiral mode.'],
    ], why: 'Two longitudinal modes: phugoid (slow) and short period (fast).' },
    { t: 'stab', multi: true, q: 'Which signs mean the airplane is statically stable?', o: [
      ['∂C_M/∂α negative (pitch)', 1, 'Nose up gives a nose-down moment.'],
      ['C_{nβ} positive (yaw)', 1, 'Sideslip gives a yawing moment into the wind.'],
      ['C_{lβ} negative (roll)', 1, 'Sideslip gives a rolling moment away from it.'],
      ['∂C_M/∂α positive (pitch)', 0, 'That is unstable.'],
    ], why: 'Pitch negative, yaw positive, roll negative.' },
    { t: 'stab', q: 'A larger horizontal tail, or the same tail on a longer arm, does what?', o: [
      ['Moves the neutral point aft, increasing the static margin', 1, 'More tail volume.'],
      ['Moves the neutral point forward', 0, 'More tail pulls it aft.'],
      ['Moves the CG aft', 0, 'The neutral point is aerodynamic; the CG is where the mass is.'],
      ['Has no effect on stability, only on trim', 0, 'Tail incidence is the trim-only change. Tail size and arm change stability.'],
    ], why: 'Tail size and arm change the slope. Tail incidence and elevator change the intercept.' },
    { t: 'stab', q: 'Which of these is NOT a lateral-directional mode?', o: [
      ['Phugoid', 1, 'It is one of the two longitudinal modes.'],
      ['Roll subsidence', 0, 'Lateral-directional: the fast, heavily damped roll mode.'],
      ['Spiral', 0, 'Lateral-directional.'],
      ['Dutch roll', 0, 'Lateral-directional.'],
    ], why: 'Longitudinal: phugoid, short period. Lateral-directional: roll, spiral, Dutch roll.' },

    /* ---------------- performance and structures ---------------- */
    { t: 'perf', q: 'What does steady, level, unaccelerated flight (SLUF) reduce the equations of motion to?', o: [
      ['T = D and L = W', 1, 'No acceleration, no climb angle.'],
      ['T = W and L = D', 0, 'The pairs are swapped.'],
      ['T > D and L = W', 0, 'Excess thrust would accelerate or climb the airplane.'],
      ['T = D and L > W', 0, 'Extra lift would curve the flight path upward.'],
    ], why: 'So thrust required is just drag: T_R = W/(L/D).' },
    { t: 'perf', q: 'At what condition is thrust required (drag) a minimum?', o: [
      ['At (L/D)_max, where parasite drag equals drag due to lift', 1, 'C_D0 = kC_L².'],
      ['At the stall speed', 0, 'Drag due to lift is very large there.'],
      ['At the minimum power speed', 0, 'That is slower, at 0.76 of the minimum-drag speed.'],
      ['At maximum speed', 0, 'Parasite drag is very large there.'],
    ], why: 'Minimum drag ↔ (L/D)_max. Minimum power ↔ (C_L^{3/2}/C_D)_max, which is slower.' },
    { t: 'perf', tf: true, q: 'Below the minimum-drag speed, slowing down further increases the total drag.', o: [
      T('Drag due to lift rises faster than parasite drag falls. This is the “back side” of the curve.'),
      NF('Slower means a higher C_L and more drag due to lift.'),
    ], why: 'The drag curve is U-shaped.' },
    { t: 'perf', q: 'In this course’s simple models, how do a jet and a propeller airplane differ in what is available?', o: [
      ['A jet’s thrust is constant with speed; a propeller’s power is constant with speed. Both fall with density', 1, 'T_A = T_SL(ρ/ρ_SL) for the jet; P_A = ηP_shaft(ρ/ρ_SL) for the prop.'],
      ['A jet’s power is constant with speed; a propeller’s thrust is constant with speed', 0, 'Backwards.'],
      ['Both have constant thrust with speed', 0, 'A prop’s thrust falls as speed rises, since T = P/V.'],
      ['Neither changes with altitude', 0, 'Both fall with density.'],
    ], why: 'Jets are thrust producers, props are power producers.' },
    { t: 'perf', hot: 'pplots', q: 'Click the plot that represents the power available curve for a propeller-driven airplane.', o: plot('A'), why: 'Available curves come from the engine and are simple: flat power for a prop, flat thrust for a jet. The U-shaped curve is always a required curve, which comes from drag.' },
    { t: 'perf', hot: 'pplots', q: 'Click the plot that represents the power available curve for a jet.', o: plot('B'), why: 'A jet’s thrust available is flat, so its power available, thrust × velocity, is a straight line through the origin.' },
    { t: 'perf', hot: 'pplots', q: 'Click the plot that represents the power required curve.', o: plot('D'), why: 'Required = drag × velocity, so it has the U shape. Rate of climb is the gap between the available curve and this one.' },
    { t: 'range', q: 'A jet loiters at its maximum-endurance speed for 14 hours. How should you find the fuel it burns?', o: [
      ['Solve the endurance equation for the final weight W_2, then subtract it from W_1', 1, 'E = (1/c_t)(C_L/C_D) ln(W_1/W_2), so W_2 = W_1 e^{−E c_t (C_D/C_L)}. This accounts for the airplane getting lighter.'],
      ['Multiply the fuel flow at the start by 14 hours', 0, 'That overestimates, by about 15% on a flight this long. Drag, thrust and fuel flow all fall as fuel burns off. It is only fair for a short time.'],
      ['Multiply c_t by 14 hours', 0, 'c_t is fuel flow per pound of thrust, so this leaves the thrust out and does not even have units of weight.'],
      ['Multiply c_t by the thrust available and by 14 hours', 0, 'In cruise the engines are throttled back to thrust required (the drag), not thrust available.'],
    ], why: 'If the time is long enough for the weight to change noticeably, use the endurance (or range) equation and solve it for W_2.' },
    { t: 'perf', q: 'Compared with propeller engines, jet engines have', o: [
      ['higher specific thrust and higher fuel consumption', 1, 'They move less air and speed it up a lot.'],
      ['higher specific thrust and lower fuel consumption', 0, 'The two rise together.'],
      ['lower specific thrust and higher fuel consumption', 0, 'Lower specific thrust goes with lower fuel consumption.'],
      ['lower specific thrust and lower fuel consumption', 0, 'That describes props.'],
    ], why: 'Piston prop → turboprop → high-bypass → low-bypass → turbojet → ramjet: specific thrust, fuel consumption and design Mach all rise.' },
    { t: 'perf', tf: true, q: 'In still air, a heavier glider has a shorter maximum glide range than a lighter one of the same shape.', o: [
      NT('Glide range from a given height is h × (L/D), and (L/D)_max does not depend on weight.'),
      Fa('Same (L/D)_max, same range. The heavier one flies the glide faster and comes down sooner.'),
    ], why: 'Weight changes speeds, not the best L/D. That is why racing gliders carry water ballast.' },
    { t: 'perf', q: 'A glider wants to stay up as long as possible, not go as far as possible. It should fly at', o: [
      ['the minimum power required speed, (C_L^{3/2}/C_D)_max', 1, 'Minimum sink rate. Slower than best glide.'],
      ['(L/D)_max', 0, 'That is the flattest glide: maximum range.'],
      ['just above the stall', 0, 'Sink rate is higher there than at minimum power.'],
      ['as fast as possible', 0, 'High sink rate.'],
    ], why: 'Range ↔ (L/D)_max. Time aloft ↔ minimum power.' },
    { t: 'perf', q: 'What is the load factor n?', o: [
      ['Lift divided by weight', 1, 'n = 1 in level flight, more in a pull-up or turn.'],
      ['Weight divided by wing area', 0, 'That is wing loading.'],
      ['Thrust divided by weight', 0, 'That is thrust-to-weight ratio.'],
      ['Lift divided by drag', 0, 'That is L/D.'],
    ], why: 'The structure is sized for a limit load factor, times a safety factor (usually 1.5).' },
    { t: 'perf', q: 'Why are engines and fuel usually carried in or on the wings?', o: [
      ['Their weight acts downward where the lift acts upward, which relieves the wing’s bending moment', 1, 'Called bending (inertia) relief. The wing root can be lighter.'],
      ['To move the CG as far forward as possible', 0, 'Wing fuel sits close to the CG, which keeps it from moving as fuel burns.'],
      ['To increase the wing’s lift', 0, 'They do not add lift.'],
      ['To reduce parasite drag', 0, 'Pods add drag.'],
    ], why: 'Put the weight where the lift is.' },
    { t: 'perf', q: 'In a spar, what do the caps and the web each carry?', o: [
      ['Caps carry the bending as tension and compression; the web carries the shear', 1, 'Like the flanges and web of an I-beam.'],
      ['Caps carry the shear; the web carries the bending', 0, 'Backwards.'],
      ['Both carry torsion', 0, 'Torsion is carried by the closed box formed by the skins and spars.'],
      ['Caps hold the airfoil shape; the web holds the fuel', 0, 'Ribs hold the shape.'],
    ], why: 'Material far from the neutral axis is what resists bending.' },
    { t: 'perf', q: 'What defines a semi-monocoque structure?', o: [
      ['The skin carries part of the load, stiffened by frames, stringers and longerons', 1, 'What almost every metal airplane uses.'],
      ['The skin carries no load; a truss carries everything', 0, 'That is a truss structure.'],
      ['The skin carries all of the load with no internal structure', 0, 'That is a pure monocoque.'],
      ['The structure is made only of composites', 0, 'It is a structural arrangement, not a material.'],
    ], why: 'Truss → monocoque → semi-monocoque.' },
    { t: 'perf', q: 'What is flutter?', o: [
      ['A self-excited oscillation in which aerodynamic, elastic and inertial forces feed each other', 1, 'It can destroy a structure in seconds above the flutter speed.'],
      ['A wing twisting until it fails, with no oscillation', 0, 'That is divergence.'],
      ['A control surface working backwards', 0, 'That is control reversal.'],
      ['Shaking from separated flow', 0, 'That is buffet.'],
    ], why: 'Aeroelasticity: flutter (dynamic), divergence and control reversal (static).' },
    { t: 'perf', q: 'A part runs hot, is highly loaded and must be light. Which material family fits, and what is its drawback?', o: [
      ['Titanium: hard to machine and expensive', 1, 'Steel-like strength at about 60% of the weight, with high temperature capability.'],
      ['Aluminium: it is too heavy', 0, 'Aluminium is light, but it is not the most heat-resistant.'],
      ['Composites: they corrode', 0, 'Composites resist corrosion well; temperature and impact are their weak points.'],
      ['Steel: it is too weak', 0, 'Steel is strong and heat-tolerant, but heavy.'],
    ], why: 'Aluminium: cheap and easy. Steel: tough and heavy. Titanium: hot and light, hard to make. Composites: best per weight, poor under impact.' },
    { t: 'perf', multi: true, q: 'Which are true of carbon-fiber composites compared with aluminium?', o: [
      ['Higher specific strength and stiffness', 1, 'Their main advantage.'],
      ['Properties can be tailored by fiber direction', 1, 'A feature, not a flaw.'],
      ['Better fatigue and corrosion resistance', 1, 'Both excellent.'],
      ['Better toughness under impact', 0, 'Their main weakness: impact damage can hide inside the laminate.'],
      ['Easier to repair', 0, 'Harder.'],
    ], why: 'The 787 is about half composite by weight for the first three reasons.' },
  ];

  ASL.drill({ name: 'final', Q, TOPICS, html: F.html, figures: { polar, pplots } });
})();
