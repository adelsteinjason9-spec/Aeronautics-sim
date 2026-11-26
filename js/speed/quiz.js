/* Exam-style drill for the High-Speed & Takeoff Lab (the engine is js/drill.js).
   Formats follow the course quizzes: multiple choice, multiple answer, true or false and hot spot.
   Content follows the Transonic Flight, Supersonic Flight and Takeoff, Landing and High Lift Devices notetakers,
   plus propeller, performance and structures review questions of the kind the course quizzes mix in. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero, S = ASL.speed;
  if (!document.getElementById('quiz-list')) return;
  const TOPICS = { tran: 'Transonic flight', sup: 'Supersonic flight', field: 'Takeoff & landing', lift: 'High-lift devices', prop: 'Propulsion', mix: 'Performance & structures review' };
  const T = (why) => ['True', 1, why], F = (why) => ['False', 1, why];
  const NT = (why) => ['True', 0, why], NF = (why) => ['False', 0, why];

  /* Wing-box cross-section for the hot-spot questions. Parts: skin, cap, web, stringer, rib. */
  function wingbox() {
    const sh = A.nacaShape(0.02, 0.4, 0.21, 60), X = (x) => 30 + x * 460, Y = (y) => 118 - y * 460;
    const at = (arr, x) => arr.reduce((p, q) => (Math.abs(q[0] - x) < Math.abs(p[0] - x) ? q : p))[1];
    const up = (x) => Y(at(sh.up, x)), lo = (x) => Y(at(sh.lo, x));
    const d = sh.outline.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('') + 'Z';
    let s = `<svg viewBox="14 44 492 142" role="img" aria-label="Cross-section of a wing: outer skin, two vertical spars with flanges top and bottom, small stiffeners along the skins, and a rib with round holes filling the section">`;
    s += `<path class="hs rib" data-part="rib" d="${d}"/>`;
    for (const [x, r] of [[0.1, 9], [0.32, 17], [0.48, 17], [0.75, 11], [0.87, 6]]) s += `<circle class="hole" cx="${X(x)}" cy="${((up(x) + lo(x)) / 2).toFixed(1)}" r="${r}"/>`;
    s += `<path class="hs skin" data-part="skin" d="${d}"/>`;
    for (const x of [0.22, 0.62]) {
      const u = up(x) + 3, l = lo(x) - 3;
      s += `<rect class="hs web" data-part="web" x="${X(x) - 3.5}" y="${u + 9}" width="7" height="${(l - u - 18).toFixed(1)}"/>`;
      s += `<rect class="hs cap" data-part="cap" x="${X(x) - 15}" y="${u.toFixed(1)}" width="30" height="10" rx="1.5"/>`;
      s += `<rect class="hs cap" data-part="cap" x="${X(x) - 15}" y="${(l - 10).toFixed(1)}" width="30" height="10" rx="1.5"/>`;
    }
    for (const x of [0.3, 0.38, 0.46, 0.54]) {
      s += `<path class="hs stringer" data-part="stringer" d="M${X(x) - 7} ${up(x) + 3}h14v4h-5v9h-4v-9h-5z"/>`;
      s += `<path class="hs stringer" data-part="stringer" d="M${X(x) - 7} ${lo(x) - 3}h14v-4h-5v-9h-4v9h-5z"/>`;
    }
    return s + '</svg>';
  }
  const PARTS = {
    cap: 'Spar caps (flanges) are the thick strips at the top and bottom of each spar. They sit as far from the middle of the wing as possible and carry the bending as tension and compression.',
    web: 'The shear web is the thin vertical plate of the spar joining the two caps. It carries the vertical shear, and with the skins it closes the torsion box.',
    stringer: 'Stringers are the small stiffeners attached along the inside of the skin. They keep the skin from buckling and share some of the bending.',
    rib: 'The rib is the chordwise wall that fills the cross-section, usually with lightening holes. It holds the airfoil shape and passes air loads into the spars.',
    skin: 'The skin is the outer surface. It takes the pressure loads of the air and carries torsion as shear flow around the closed box.',
  };
  const hot = (target) => ['cap', 'web', 'stringer', 'rib', 'skin'].map((k) => [{ cap: 'Spar cap', web: 'Shear web', stringer: 'Stringer', rib: 'Rib', skin: 'Skin' }[k], k === target ? 1 : 0, PARTS[k], k]);
  /* Turbojet components for the engine hot-spot questions (figure: S.engineSVG in prop.js). */
  const ENG = {
    inlet: ['Inlet / diffuser', 'The inlet (diffuser) is the widening duct at the front. It slows the incoming air to subsonic speed, starts compressing it and conditions the flow for the compressor.'],
    comp: ['Compressor', 'The compressor is the set of blade rows on the front of the shaft. It adds work (energy) to the flow and raises its total pressure, typically 16:1 to 30:1.'],
    burn: ['Burner / combustor', 'The burner is the open chamber in the middle. Fuel burns there, adding heat (energy) to the flow at constant pressure.'],
    turb: ['Turbine', 'The turbine is the short set of blade rows behind the burner, on the same shaft as the compressor. It extracts work from the hot flow to drive the compressor.'],
    nozz: ['Nozzle', 'The nozzle is the narrowing duct at the back. It accelerates the flow (an expansion), raising the exit velocity that makes the thrust.'],
  };
  const hotEng = (target) => Object.entries(ENG).map(([k, v]) => [v[0], k === target ? 1 : 0, v[1], k]);

  const Q = [
    /* ---------------- transonic flight (TSF1–TSF3) ---------------- */
    { t: 'tran', multi: true, q: 'Which design options raise a wing’s critical Mach number and delay the wave-drag rise? (TSF3)', o: [
      ['Sweep the wing aft', 1, 'Only the velocity component perpendicular to the leading edge, M cos Λ, speeds up over the airfoil, so the wing “feels” a lower Mach number.'],
      ['Sweep the wing forward', 1, 'For M_crit, forward sweep works exactly like aft sweep: it is the angle that matters. (Its problems are elsewhere: spanwise flow, stability, torsional divergence.)'],
      ['Use a supercritical airfoil', 1, 'Its flattened upper surface keeps the flow from accelerating as much, so the shock comes later and is weaker.'],
      ['Use a thinner airfoil', 1, 'Less thickness means the air speeds up less going over the wing.'],
      ['Increase the airfoil’s thickness-to-chord ratio', 0, 'A thicker section accelerates the flow more, so it reaches Mach 1 at a lower flight speed. M_crit goes down.'],
      ['Increase the airfoil’s camber', 0, 'More camber means higher speeds over the top surface, so the local flow goes sonic sooner. M_crit goes down.'],
    ], why: 'Anything that reduces how much the air has to speed up over the wing raises M_crit. The lecture’s two headline answers are a thinner airfoil and a swept wing; the supercritical airfoil is the third.' },
    { t: 'tran', tf: true, q: 'When you constrict a supersonic airflow (go from a larger area to a smaller area), the velocity decreases. (TSF1)', o: [
      T('Supersonically the area–velocity relationship reverses: a smaller area slows the flow and raises its pressure; a larger area speeds it up.'),
      NF('That is the subsonic rule (a smaller area speeds the flow up). Above Mach 1 the density changes so quickly that the opposite happens.'),
    ], why: 'dA/A = (M² − 1) dV/V. The sign of (M² − 1) flips at Mach 1, and with it the whole relationship.' },
    { t: 'tran', tf: true, q: 'When a subsonic airflow passes into a larger area, its velocity increases.', o: [
      NT('Subsonic flow follows continuity with nearly constant density: more area means less velocity.'),
      F('Subsonic flow slows down in a larger area (a diffuser) and speeds up in a smaller one (a venturi).'),
    ], why: 'Subsonic: area up, velocity down. Supersonic: area up, velocity up.' },
    { t: 'tran', q: 'Which Mach number range does the lecture call transonic?', o: [
      ['About 0.75 to 1.2', 1, 'A mixture of subsonic and supersonic flow exists somewhere on the airplane across this range.'],
      ['0.3 to about 0.75', 0, 'That is subsonic: compressible, but below Mach 1 everywhere.'],
      ['Exactly 1.0', 0, 'Transonic is a range. Supersonic pockets appear well below Mach 1 and subsonic ones last past it.'],
      ['1.2 to 5', 0, 'That is supersonic: all of the flow is supersonic.'],
    ], why: 'Incompressible < 0.3, subsonic 0.3 to ~0.75, transonic ~0.75 to 1.2, supersonic > 1.2, hypersonic > 5.' },
    { t: 'tran', multi: true, q: 'Across a shock wave, which of these increase? (TSF2)', o: [
      ['Pressure', 1, 'A shock is a sudden compression.'],
      ['Density', 1, 'The air is squeezed.'],
      ['Temperature', 1, 'Compressing the air heats it.'],
      ['Flow velocity', 0, 'A shock always slows the flow down.'],
      ['Mach number', 0, 'The flow is slower and the air hotter (so the speed of sound is higher): the Mach number drops.'],
    ], why: 'Shock: pressure, density and temperature up, velocity down. An expansion fan does the exact opposite.' },
    { t: 'tran', multi: true, q: 'Which statements about an expansion fan are true? (TSF2)', o: [
      ['Pressure goes down through it', 1, 'The flow expands.'],
      ['Density and temperature go down through it', 1, 'Expansion thins and cools the air.'],
      ['The flow speeds up through it', 1, 'M_2 > M_1.'],
      ['It forms when supersonic flow turns away from itself, around a corner that opens up', 1, 'The flow is given more room, and it is a smooth, continuous series of Mach waves from the corner.'],
      ['It forms when supersonic flow runs into a surface', 0, 'That makes a shock wave. A fan needs the surface to fall away from the flow.'],
    ], why: 'Turned into itself: shock (compression). Turned away: expansion fan.' },
    { t: 'tran', q: 'Behind which kind of shock is the flow subsonic?', o: [
      ['A normal (bow) shock', 1, 'It is the strong kind: big pressure and density jumps, subsonic flow behind it, very high drag and heating.'],
      ['An oblique shock', 0, 'The flow behind an oblique shock is still supersonic, which is why sharp noses that make oblique shocks have much lower drag.'],
      ['Both', 0, 'Only the normal shock slows the flow all the way to subsonic.'],
      ['Neither', 0, 'A normal shock always leaves subsonic flow behind it.'],
    ], why: 'Blunt shapes make bow shocks; sharp corners make oblique shocks. Supersonic airplanes are pointed for that reason.' },
    { t: 'tran', q: 'The critical Mach number of a wing is…', o: [
      ['The flight Mach number at which the flow somewhere on the wing first reaches Mach 1', 1, 'The airplane is still subsonic, but the fastest point (usually on top of the wing) has gone sonic.'],
      ['The flight Mach number at which drag starts rising rapidly', 0, 'That is the drag divergence Mach number, a little higher than M_crit.'],
      ['Mach 1.0', 0, 'M_crit is below 1: around 0.6 to 0.8 for typical wings.'],
      ['The Mach number at which the whole flow is supersonic', 0, 'That is the supersonic regime, above about 1.2.'],
    ], why: 'M_crit marks the first sonic point. Right at M_crit the shock is infinitely weak, so drag has barely changed yet.' },
    { t: 'tran', q: 'The drag divergence Mach number M_dd is…', o: [
      ['Slightly above M_crit, where the drag begins to increase rapidly', 1, 'The shock is now strong enough to matter. Airliners cruise at or near M_dd: faster for only a slight drag penalty.'],
      ['The same as M_crit', 0, 'At M_crit the shock is too weak to add much drag. The steep rise comes a little later.'],
      ['The Mach number where drag is at its maximum', 0, 'It is where the rise starts, not where it peaks (the peak is near Mach 1).'],
      ['The Mach number where induced drag becomes zero', 0, 'It has nothing to do with induced drag. It is about wave drag and shock-induced separation.'],
    ], why: 'Order on the Mach axis: M_crit first, then M_dd, then Mach 1.' },
    { t: 'tran', q: 'What causes the drastic drag increase on an airfoil in transonic flight?', o: [
      ['A shock wave forms at the end of the supersonic region on the wing, and it can separate the boundary layer behind it', 1, 'The shock itself costs energy (wave drag), and the pressure jump through it can make the boundary layer separate.'],
      ['Skin friction rises sharply with Mach number', 0, 'Skin friction changes only gradually. The new drag is from shocks.'],
      ['Induced drag rises because the wingtip vortices get stronger', 0, 'Induced drag depends on lift, not on Mach number.'],
      ['The engines lose thrust near Mach 1', 0, 'The question is about drag on the airfoil.'],
    ], why: 'This is “the transonic problem”: shock plus boundary layer, sometimes seen as a lambda-shaped shock.' },
    { t: 'tran', q: 'Early pilots nearing Mach 1 reported the elevator losing its effectiveness and then getting it back. What caused the loss?', o: [
      ['Shock waves forming and moving on the tail, upsetting the pressures the elevator works with', 1, 'With a shock sitting on the tail, moving the elevator no longer changes the tail’s lift the usual way. It is why supersonic airplanes use all-moving tails.'],
      ['The engine stalling from supersonic intake air', 0, 'An engine problem would not take away pitch control specifically.'],
      ['The air being too thin at high altitude for the wings to work', 0, 'Thin air lowers all forces together. It does not single out the elevator at one Mach number.'],
      ['Mechanical failure of the control cables from the speed', 0, 'The controls still moved. The surface simply stopped producing the usual force.'],
    ], why: 'A transonic effect on the tail: shocks and separated flow in front of the control surface.' },
    { t: 'tran', q: 'A wing swept 35° flies at Mach 0.90. What Mach number does the airfoil section effectively see?', o: [
      ['About 0.74', 1, 'M cos Λ = 0.90 × cos 35° = 0.74.'],
      ['About 0.52', 0, 'That uses sin 35°. The component perpendicular to the leading edge is the cosine.'],
      ['About 1.10', 0, 'That divides by the cosine. Sweep lowers the effective Mach number.'],
      ['0.90', 0, 'That would be an unswept wing.'],
    ], why: 'Sweep leaves one component of the velocity running along the wing, where it does not speed up over the airfoil.' },
    { t: 'tran', q: 'A photo shows a fighter with a cone of condensation around it. What is the airplane’s flow regime?', o: [
      ['Transonic: the airplane is below Mach 1, with regions of supersonic flow on it', 1, 'Vapor condenses where the pressure drops in the local supersonic regions; the shock behind them heats the air and the cloud ends.'],
      ['Supersonic: the cloud is the airplane’s bow shock', 0, 'If the airplane were truly supersonic, the main shock would be ahead of or attached to the nose.'],
      ['Incompressible', 0, 'There would be no supersonic pockets or shocks at all.'],
      ['Hypersonic', 0, 'Nowhere near.'],
    ], why: 'The lecture’s point: the internet’s favorite “sound barrier” photo is a good picture of transonic flow.' },
    { t: 'tran', q: 'An airplane climbs at a constant true airspeed from sea level to 30,000 ft. Its Mach number…', o: [
      ['Increases, because the air is colder and the speed of sound is lower', 1, 'a depends only on temperature (a ∝ √T), and M = V/a.'],
      ['Decreases, because the air is thinner', 0, 'The speed of sound does not depend on density or pressure, only on temperature.'],
      ['Stays the same, because the airspeed did not change', 0, 'Mach number is airspeed divided by the local speed of sound, which fell.'],
      ['Cannot be determined', 0, 'Colder air aloft settles it.'],
    ], why: 'This is how pilots have gone supersonic without meaning to.' },
    { t: 'tran', q: 'What is the Mach angle μ for an airplane flying at Mach 2?', o: [
      ['30°', 1, 'sin μ = 1/M = 0.5.'],
      ['60°', 0, 'That is 90° − μ, the sweep needed to keep a leading edge behind the Mach cone.'],
      ['45°', 0, 'That would be M = 1.41.'],
      ['26.6°', 0, 'That is tan⁻¹(1/2). The Mach angle uses the sine.'],
    ], why: 'The faster the airplane, the narrower the cone.' },

    /* ---------------- supersonic flight (SSF1–SSF5) ---------------- */
    { t: 'sup', q: 'A flat plate (the ideal supersonic airfoil) sits at a positive angle of attack in supersonic flow. What forms at its leading edge? (SSF2)', o: [
      ['An expansion fan above and a shock wave below', 1, 'The top surface falls away from the flow (expansion, low pressure); the bottom surface faces into it (shock, high pressure).'],
      ['A shock wave above and an expansion fan below', 0, 'That is the trailing-edge pattern, where each stream turns back to the freestream direction.'],
      ['Shock waves on both sides', 0, 'A plate has no thickness, so the top surface never faces into the flow at positive α.'],
      ['Nothing: the plate is too thin to disturb the flow', 0, 'It still turns the flow by α on each side.'],
    ], why: 'Leading edge: fan on top, shock below. Trailing edge: shock on top, fan below. Lift is the pressure difference between the two sides.' },
    { t: 'sup', q: 'A diamond-wedge airfoil is at an angle of attack smaller than its half-angle (α < δ/2). What forms at the leading edge? (SSF2)', o: [
      ['Oblique shocks on both the upper and lower surfaces', 1, 'Both front surfaces still face into the flow. The lower one is steeper to the flow, so its shock is stronger.'],
      ['An expansion fan above and a shock below', 0, 'That is the high-angle case, α > δ/2, when the upper front surface has tilted away from the flow.'],
      ['Expansion fans on both surfaces', 0, 'Fans form at the mid-chord corners, where the surfaces fall away.'],
      ['A single normal shock standing ahead of it', 0, 'A sharp wedge at a small angle keeps its shocks attached and oblique.'],
    ], why: 'Compare α with the half-angle δ/2: that decides whether the top front face sees compression or expansion.' },
    { t: 'sup', q: 'The same diamond wedge is pitched up until α > δ/2. What changes at the leading edge?', o: [
      ['The upper surface now gets an expansion fan in place of a shock', 1, 'Its front face is now tilted away from the oncoming flow.'],
      ['Both shocks disappear', 0, 'The lower shock gets stronger, not weaker.'],
      ['The lower surface now gets an expansion fan', 0, 'The lower front face is turned even further into the flow.'],
      ['Nothing changes', 0, 'The sign of the turning on the upper front face has flipped.'],
    ], why: 'Low α: shock, shock. High α: fan on top, stronger shock below.' },
    { t: 'sup', multi: true, q: 'A diamond-wedge airfoil is at a positive angle of attack in supersonic flow. Which statements are true?', o: [
      ['The highest pressure is on the lower front surface', 1, 'It is behind the strongest shock.'],
      ['The lowest pressure is on the upper rear surface', 1, 'The flow reaching it has been expanded the most.'],
      ['Expansion fans form at the mid-chord corners on both surfaces', 1, 'Both surfaces turn away from the flow there.'],
      ['The pressure is the same on all four surfaces', 0, 'Each surface is at a different angle to the flow, so each has a different pressure. That difference is the lift and the wave drag.'],
      ['The highest pressure is on the upper rear surface', 0, 'That is where the pressure is lowest.'],
    ], why: 'Front-lower high, rear-upper low. High pressure on forward-facing surfaces and low on rearward-facing ones is also why there is wave drag even at zero lift.' },
    { t: 'sup', q: 'For a supersonic airfoil, the wave drag at zero lift depends mainly on…', o: [
      ['Thickness: it grows with (t/c)², so supersonic airfoils are very thin', 1, 'C_D = 4(t/c)²/√(M²−1) for a diamond wedge. The F-104’s section is 3.36% thick.'],
      ['Camber', 0, 'Camber does not help supersonically; thin and sharp does.'],
      ['Aspect ratio', 0, 'That is the induced-drag story from subsonic wings.'],
      ['Leading-edge radius: the rounder the better', 0, 'A round nose makes a strong bow shock. Supersonic leading edges are sharp.'],
    ], why: 'You will not be asked to calculate it, but know the trend: thin is everything.' },
    { t: 'sup', tf: true, q: 'For the same thickness, a biconvex airfoil has less supersonic wave drag than a diamond wedge.', o: [
      NT('The biconvex coefficient is 16/3 ≈ 5.33 against 4 for the diamond, so it has more.'),
      F('The diamond wedge is the more efficient of the two. The biconvex is used anyway because its smooth curves behave better subsonically.'),
    ], why: 'Diamond: 4(t/c)²/√(M²−1). Biconvex: (16/3)(t/c)²/√(M²−1).' },
    { t: 'sup', q: 'A supersonic wing has a “subsonic leading edge” when…', o: [
      ['It is swept behind the Mach cone (Λ > 90° − μ), so the flow component normal to the edge is subsonic', 1, 'The airplane is supersonic, but M cos Λ < 1.'],
      ['The airplane is flying below Mach 1', 0, 'The term describes a wing in supersonic flight.'],
      ['The leading edge is sharp', 0, 'A subsonic leading edge is the one that is allowed to be round.'],
      ['It is swept less than 90° − μ', 0, 'That puts the edge ahead of the Mach cone: a supersonic leading edge.'],
    ], why: 'Compare the sweep with 90° − μ. More sweep than that: subsonic edge. Less: supersonic edge.' },
    { t: 'sup', multi: true, q: 'Compared with a supersonic leading edge, a subsonic leading edge… (SSF3)', o: [
      ['Can be rounded, which helps low-speed flight', 1, 'The flow normal to the edge is subsonic, so it behaves like a subsonic airfoil nose.'],
      ['Needs a very large wing, because less air flows across it', 1, 'Hence big deltas like the F-106.'],
      ['Requires a sharp edge and a thin supersonic section', 0, 'That is the supersonic leading edge (F-104).'],
      ['Can be kept at different speeds with a variable-sweep wing', 1, 'Sweep the wing back as the Mach cone narrows (B-1).'],
      ['Is only possible below Mach 1', 0, 'It is a way of flying supersonically.'],
    ], why: 'Subsonic edge: round nose, good manners at low speed, huge wing. Supersonic edge: small straight wing, sharp and poor at low speed.' },
    { t: 'sup', q: 'At Mach 2, how much sweep does a wing need for a subsonic leading edge?', o: [
      ['More than 60°', 1, 'μ = sin⁻¹(1/2) = 30°, and the edge must be swept more than 90° − 30°.'],
      ['More than 30°', 0, '30° is the Mach angle itself. The sweep needed is 90° minus that.'],
      ['More than 45°', 0, 'That would do at Mach 1.41.'],
      ['Any sweep at all', 0, 'A slightly swept wing still sticks out ahead of a 30° Mach cone.'],
    ], why: 'Faster means a narrower cone and more sweep, which is why very fast airplanes are slender deltas.' },
    { t: 'sup', q: 'In supersonic flight, what is wing sweep for?', o: [
      ['Keeping the leading edge behind the Mach cone', 1, 'The airplane is already past M_crit however much it is swept, so the goal has changed.'],
      ['Raising the critical Mach number', 0, 'That is the transonic use of sweep.'],
      ['Increasing the aspect ratio', 0, 'Sweep does not do that.'],
      ['Reducing skin friction', 0, 'Not its purpose.'],
    ], why: 'Transonic sweep: stay below M_dd. Supersonic sweep: choose a subsonic or supersonic leading edge.' },
    { t: 'sup', q: 'The area rule says wave drag is lowest when…', o: [
      ['The airplane’s total cross-sectional area changes smoothly along its length', 1, 'Where the wing adds area, the fuselage is narrowed to compensate: the “Coke-bottle” waist of the T-38.'],
      ['The wing area is as large as possible', 0, 'It is about how the area is distributed along the length.'],
      ['The fuselage has a constant cross-section', 0, 'A constant fuselage plus a wing makes a sudden bump in total area at the wing: exactly what the rule says to avoid.'],
      ['The wing and tail have equal areas', 0, 'Not what the rule is about.'],
    ], why: 'A sudden change in cross-sectional area (a straight wing on a tube fuselage) makes a lot of wave drag.' },
    { t: 'sup', multi: true, q: 'Which statements about area ruling are true? (SSF4)', o: [
      ['It lowers drag at transonic and supersonic speeds', 1, 'That is its purpose.'],
      ['It does nothing to help low-speed flight, which suffers slightly', 1, 'The lecture’s T-38 comparison: lower drag at high speed, but low-speed flight suffers.'],
      ['The fuselage is narrowed where the wing is attached', 1, 'So the total area stays smooth.'],
      ['For supersonic Mach numbers the cross-section cuts are tilted at the Mach angle', 1, 'Strictly, the simple transonic rule (straight cuts) holds at Mach 1.'],
      ['It works by reducing skin friction', 0, 'It reduces wave drag.'],
    ], why: 'Area ruling trades a little low-speed performance for a large high-speed drag saving.' },
    { t: 'sup', q: 'As an airfoil goes from subsonic to supersonic flight, its aerodynamic center…', o: [
      ['Moves aft, from about c/4 to about c/2', 1, 'Supersonically the pressure on each surface is uniform, so the lift acts at mid-chord.'],
      ['Moves forward, from c/2 to c/4', 0, 'It is the other way round.'],
      ['Stays at the quarter chord', 0, 'That is only true subsonically.'],
      ['Moves to the trailing edge', 0, 'Mid-chord.'],
    ], why: 'c/4 subsonic, c/2 supersonic.' },
    { t: 'sup', multi: true, q: 'The aerodynamic center has shifted aft as an airplane goes supersonic. What follows? (SSF5)', o: [
      ['The nose tends to pitch down (Mach tuck)', 1, 'Lift now acts further behind the c.g.'],
      ['The airplane becomes more statically stable', 1, 'The a.c. is further behind the c.g., so the static margin is larger.'],
      ['More up-elevator (tail download) is needed to trim, which adds trim drag', 1, 'The tail has to cancel a bigger nose-down moment.'],
      ['Pumping fuel aft to move the c.g. back reduces the trim drag', 1, 'It brings the c.g. back toward the a.c.'],
      ['The airplane becomes less stable', 0, 'The opposite: it becomes more stable than it needs to be, and pays for it in trim drag.'],
    ], why: 'More stability is not free. Too much static margin means a heavily loaded tail and drag.' },
    { t: 'sup', tf: true, q: 'An airplane flying fast enough can produce a double sonic boom because shocks form at both its leading and trailing ends.', o: [
      T('There are shocks at both the front and the back; at high enough speed you can hear them separately, as on Space Shuttle re-entry.'),
      NF('Both ends make shocks. Most airplanes are not fast enough for the two to be heard apart.'),
    ], why: 'The same nose-and-tail pattern you draw on the diamond wedge.' },

    /* ---------------- takeoff & landing (TOL1–TOL2) ---------------- */
    { t: 'field', q: 'By the FAA rule of thumb used in the lecture, how is the takeoff velocity related to the stall velocity? (TOL1)', o: [
      ['V_TO = 1.2 V_stall', 1, 'A 20% margin above stall at liftoff.'],
      ['V_TO = 1.3 V_stall', 0, 'That is the landing (approach) speed, V_L.'],
      ['V_TO = 1.1 V_stall', 0, 'Too little margin.'],
      ['V_TO = V_stall', 0, 'Lifting off right at the stall leaves no margin at all.'],
    ], why: 'Takeoff 1.2, landing 1.3. The squares of those, 1.44 and 1.69, are the constants in the ground-roll equations.' },
    { t: 'field', q: 'And the landing velocity?', o: [
      ['V_L = 1.3 V_stall', 1, 'A 30% margin on approach.'],
      ['V_L = 1.2 V_stall', 0, 'That is the takeoff speed.'],
      ['V_L = 1.5 V_stall', 0, 'Too fast: landing distance grows with the square of the speed.'],
      ['V_L = V_stall', 0, 'No margin.'],
    ], why: 'Landing 1.3, takeoff 1.2.' },
    { t: 'field', q: 'An airplane takes off 10% heavier than usual, all else equal. Its takeoff ground roll is about…', o: [
      ['21% longer', 1, 'Distance is proportional to W²: 1.1² = 1.21.'],
      ['10% longer', 0, 'That would be proportional to W. It is W².'],
      ['5% longer', 0, 'That is how much the stall speed rises (√1.1), not the distance.'],
      ['The same', 0, 'Weight is the most powerful term in the equation.'],
    ], why: 'Heavier means a higher liftoff speed and slower acceleration at once.' },
    { t: 'field', multi: true, q: 'Which of these shorten the takeoff ground roll? (TOL2)', o: [
      ['A higher C_L,max (flaps)', 1, 'Lower stall speed, so a lower liftoff speed.'],
      ['A higher thrust-to-weight ratio', 1, 'More acceleration.'],
      ['A lower wing loading W/S', 1, 'Lower stall speed.'],
      ['Less drag during the roll', 1, 'More net accelerating force.'],
      ['A higher density altitude (a hot day at a high airport)', 0, 'Thin air raises the true liftoff speed and cuts thrust: the roll gets longer.'],
      ['Long grass instead of concrete', 0, 'Rolling resistance goes from about 0.03 to 0.10, which eats into the accelerating force.'],
    ], why: 'S_TO ∝ W² / (ρ S C_L,max × net accelerating force).' },
    { t: 'field', q: 'How does reducing an airplane’s drag affect takeoff and landing distances?', o: [
      ['Shorter takeoff, longer landing', 1, 'Drag fights you on takeoff and helps you stop on landing.'],
      ['Shorter for both', 0, 'On landing, drag is one of the forces slowing the airplane down.'],
      ['Longer for both', 0, 'Less drag means more acceleration on takeoff.'],
      ['No effect on either', 0, 'Drag is in both equations.'],
    ], why: 'This is why airplanes deploy spoilers, speed brakes and thrust reversers after touchdown.' },
    { t: 'field', q: 'On a hot day at a high-elevation airport (high density altitude), takeoff and landing distances…', o: [
      ['Both get longer', 1, 'Density is in the denominator of both equations, and it affects every force.'],
      ['Both get shorter', 0, 'Thinner air means higher true speeds for the same lift.'],
      ['Takeoff gets longer, landing gets shorter', 0, 'The touchdown true airspeed is higher too, so landing also lengthens.'],
      ['Do not change', 0, 'Density altitude is one of the biggest environmental factors.'],
    ], why: 'Distances are proportional to 1/ρ, before even counting the lost thrust.' },
    { t: 'field', q: 'What is balanced field length?', o: [
      ['The takeoff distance when an engine fails at the critical speed V_1, where stopping and continuing take the same distance', 1, 'Below V_1 you abort; above it you go. At V_1 the two distances are equal.'],
      ['The ground roll plus the distance to climb to 50 ft with all engines running', 0, 'That is the ordinary takeoff distance for a single-engine airplane.'],
      ['The runway length at which takeoff and landing distances are equal', 0, 'It compares continuing with aborting, not takeoff with landing.'],
      ['The runway length where the c.g. is within limits', 0, 'Nothing to do with weight and balance.'],
    ], why: 'It is the multi-engine certification case: lose an engine at the worst moment and still be safe either way.' },
    { t: 'field', q: 'What is the speed V_1?', o: [
      ['The speed beyond which the takeoff can no longer be safely aborted', 1, 'Lose an engine before V_1 and you stop. After it, you must continue.'],
      ['The speed at which the pilot raises the nose wheel', 0, 'That is rotation speed, V_R.'],
      ['The takeoff safety speed for climbing on one engine', 0, 'That is V_2.'],
      ['The stall speed in the takeoff configuration', 0, 'That is V_stall.'],
    ], why: 'V_1 decision, V_R rotation, V_2 safe climb with an engine out.' },
    { t: 'field', q: 'For a single-engine FAA Part 23 airplane, “takeoff distance” means the ground roll plus the distance to clear…', o: [
      ['A 50 ft obstacle', 1, 'Single-engine and low-speed multi-engine airplanes use 50 ft.'],
      ['A 35 ft obstacle', 0, 'That is for high-speed multi-engine and transport-category (Part 25) airplanes.'],
      ['A 100 ft obstacle', 0, 'Not one of the definitions.'],
      ['Nothing: it is the ground roll only', 0, 'The regulatory distance includes the climb over the obstacle. The lecture’s equations give only the ground roll.'],
    ], why: 'Know the difference between ground roll and an obstacle-clearance takeoff distance.' },
    { t: 'field', multi: true, q: 'Which statements about ground effect are true?', o: [
      ['It reduces induced drag when the wing is close to the ground', 1, 'The ground weakens the wingtip vortices, a little like a winglet.'],
      ['The effect gets stronger the closer the wing is to the ground', 1, 'φ = (16h/b)²/(1 + (16h/b)²) falls toward zero as h/b falls.'],
      ['It can make an airplane “float” down the runway on landing', 1, 'Less drag just when you want to slow down. Good on takeoff, not always good on landing.'],
      ['It increases parasite drag', 0, 'It acts on the induced (lift-dependent) part.'],
      ['It only matters above one wingspan of height', 0, 'It is the reverse: by one wingspan up it has almost gone.'],
    ], why: 'C_D = C_D0 + φ·C_L²/(πe_{0}AR), with φ between 0 and 1.' },
    { t: 'field', tf: true, q: 'The ground-roll equations from the lecture include the distance needed to climb over a 50 ft obstacle.', o: [
      NT('They give only the distance on the ground. The climb-out has to be added separately.'),
      F('They model the roll with a constant force taken at 70% of the liftoff or touchdown speed, and nothing after that.'),
    ], why: 'Ground roll and obstacle-clearance distance are different numbers.' },

    /* ---------------- high-lift devices (TOL3–TOL4) ---------------- */
    { t: 'lift', multi: true, q: 'Lowering a trailing-edge flap does what to an airfoil’s lift curve? (TOL4)', o: [
      ['Moves it up and to the left', 1, 'More camber: more lift at every angle of attack.'],
      ['Raises c_l,max', 1, 'The main reason flaps exist.'],
      ['Makes the zero-lift angle α_L=0 more negative', 1, 'A more cambered section still lifts at angles where the clean one would not.'],
      ['Lowers the stall angle of attack somewhat', 1, 'The curve peaks earlier, which is not necessarily a good thing.'],
      ['Raises the stall angle of attack', 0, 'That is what a leading-edge device does.'],
    ], why: 'Flap: up and left. Higher c_l,max, more negative α_L=0, slightly lower α_stall, about the same slope.' },
    { t: 'lift', multi: true, q: 'Deploying a leading-edge slat does what to the lift curve? (TOL4)', o: [
      ['Extends it to a higher stall angle', 1, 'The flow stays attached to larger angles.'],
      ['Raises c_l,max', 1, 'Because the same line keeps going further.'],
      ['Leaves α_L=0 essentially unchanged', 1, 'It is not really a camber device, so the curve does not shift sideways.'],
      ['Shifts the whole curve up and to the left', 0, 'That is a trailing-edge flap.'],
      ['Gives much more lift at a low angle of attack', 0, 'Below the clean stall angle the lift is nearly the same. The gain is all at high angles.'],
    ], why: 'Slat (or boundary-layer control): same curve, stretched. Higher c_l,max and higher α_stall.' },
    { t: 'lift', q: 'How does a leading-edge device delay the stall? (TOL3)', o: [
      ['At high angles it reduces the local curvature the flow has to follow at the nose, which weakens the adverse pressure gradient and prevents separation', 1, 'Turning a sharp corner separates the flow. A slot can also feed extra momentum to the upper-surface boundary layer.'],
      ['It mainly adds camber', 0, 'It adds a little, but that is not its primary purpose.'],
      ['It increases the wing area', 0, 'That is the Fowler flap.'],
      ['It makes the boundary layer laminar', 0, 'Keeping it attached is the goal, and a turbulent, energized layer resists separation better.'],
    ], why: 'Leading-edge devices are all about the boundary layer at the nose.' },
    { t: 'lift', q: 'What does the slot in a slotted flap do?', o: [
      ['Takes high-energy air from under the wing and feeds it into the upper-surface boundary layer, so the flow stays attached over the flap', 1, 'The added momentum prevents separation.'],
      ['Lets air leak through to reduce the lift, so the flap does not overload the wing', 0, 'It increases the lift the flap can make.'],
      ['Reduces the flap’s weight', 0, 'It is an aerodynamic feature.'],
      ['Cools the flap', 0, 'No.'],
    ], why: 'Same physics as the boundary-layer lesson: a boundary layer with more momentum survives a stronger adverse pressure gradient.' },
    { t: 'lift', q: 'What makes a Fowler flap different from a plain flap?', o: [
      ['It moves aft as it deflects, so it increases wing area as well as camber', 1, 'More camber raises C_L,max; more area lowers the C_L needed for the same lift.'],
      ['It is on the leading edge', 0, 'That would be a slat or a Krueger flap.'],
      ['It only deflects upward', 0, 'It deflects down and slides back.'],
      ['It splits away from the lower surface and leaves the top alone', 0, 'That is a split flap.'],
    ], why: 'Plain: hinge. Split: lower surface only. Slotted: hinge plus a gap. Fowler: slides aft, adds area.' },
    { t: 'lift', q: 'Why do airplanes have high-lift devices at all?', o: [
      ['A higher C_L,max lowers the stall speed, which shortens takeoff and landing, while the wing stays small and low-cambered for cruise', 1, 'V_stall = √(2W/(ρSC_L,max)).'],
      ['To reduce drag in cruise', 0, 'They are retracted in cruise because they add drag.'],
      ['To raise the critical Mach number', 0, 'That is sweep and thin or supercritical sections.'],
      ['To increase the lift-curve slope', 0, 'The slope is essentially unchanged.'],
    ], why: 'Low camber is good at high speed; the airplane also has to fly slowly. High-lift devices let one wing do both.' },
    { t: 'lift', tf: true, q: 'Deploying flaps generally reduces an airplane’s drag.', o: [
      NT('Flaps should be thought of as increasing drag. On the airfoil chart the flapped section only looks better at lift coefficients where the clean section has already stalled.'),
      F('More camber and a deflected surface add drag, which is welcome on landing and limits how much flap is used for takeoff.'),
    ], why: 'Takeoff uses partial flap (lift without too much drag); landing uses full flap (lift and drag).' },
    { t: 'lift', q: 'Which device gives more lift at the same, moderate angle of attack?', o: [
      ['A trailing-edge flap', 1, 'It shifts the curve up, so every angle of attack gives more lift.'],
      ['A leading-edge slat', 0, 'Below the clean stall angle a slat changes the lift very little. It lets you go to a higher angle.'],
      ['Both equally', 0, 'They work differently.'],
      ['Neither', 0, 'The flap does.'],
    ], why: 'Crucially, a flap gives a higher C_L at a given angle of attack, so the airplane does not have to pitch up steeply to fly slowly.' },
    { t: 'lift', q: 'A wing uses boundary-layer control (suction or tangential blowing). Its effect on the lift curve is most like…', o: [
      ['A leading-edge device: the curve is extended to a higher angle and c_l,max', 1, 'It prevents separation, exactly what a slat does.'],
      ['A trailing-edge flap: the curve shifts up and to the left', 0, 'It does not change the camber.'],
      ['A steeper lift-curve slope', 0, 'The slope is unchanged.'],
      ['Nothing', 0, 'Delaying separation raises c_l,max.'],
    ], why: 'For lift-curve purposes, leading-edge devices and boundary-layer control can be treated the same way.' },

    /* ---------------- propellers ---------------- */
    { t: 'prop', q: 'Why is a propeller blade twisted so that its pitch angle β increases from the tip toward the hub?', o: [
      ['To make up for the lower tangential velocity (rω) near the hub and keep a useful angle of attack along the whole blade', 1, 'Near the hub the blade moves around slowly while the forward speed is the same, so the oncoming air arrives at a steeper angle. The blade has to be set steeper to meet it.'],
      ['To account for the higher tangential velocity near the hub', 0, 'Tangential velocity is rω: it is lowest at the hub and highest at the tip.'],
      ['To reduce structural weight by thinning the blade at the root', 0, 'Twist is about angles, not thickness, and the root is the thickest part.'],
      ['To keep the lift vector parallel to the airplane’s longitudinal axis at every section', 0, 'That is not what twist does; each section’s force is set by its own local flow direction.'],
    ], why: 'Helix angle φ = tan⁻¹(V_{∞}/(rω)) is large near the hub and small at the tip. Pitch β = φ + α follows it.' },
    { t: 'prop', q: 'Why does a propeller’s performance decay rapidly as its tip speed approaches Mach 1?', o: [
      ['Shock waves form on the blade tips, causing a large increase in drag and a loss of lift', 1, 'The blade is a wing; its tip has its own critical Mach number.'],
      ['The air density at the tips falls to zero', 0, 'Density does not vanish.'],
      ['The propeller starts acting as a turbine and takes energy from the airplane', 0, 'That is windmilling, which happens at low power, not at high tip speed.'],
      ['Centrifugal force throws the air off the tips before it can be compressed', 0, 'Not the mechanism.'],
    ], why: 'This limits propeller airplanes to lower speeds: the tip sees the forward speed and the rotation combined.' },
    { t: 'prop', tf: true, q: 'At a given rpm, the tip of a propeller blade moves through the air faster than a section near the hub.', o: [
      T('Tangential speed is rω, and r is largest at the tip.'),
      NF('Every section turns at the same rpm, but the one further out travels a bigger circle in the same time.'),
    ], why: 'Which is why the tip reaches Mach 1 first.' },
    { t: 'prop', q: 'A fixed-pitch propeller turns at constant rpm while the airplane speeds up. What happens to the blade’s angle of attack?', o: [
      ['It decreases, because the oncoming flow arrives at a steeper helix angle while the blade angle stays fixed', 1, 'α = β − φ, and φ grows with V_{∞}. Thrust falls off with speed.'],
      ['It increases', 0, 'More forward speed tilts the relative wind toward the blade’s chord line, not away from it.'],
      ['It stays the same', 0, 'Only a variable-pitch propeller can hold it constant, by increasing β.'],
      ['It becomes equal to the pitch angle', 0, 'That is the static case, V_{∞} = 0.'],
    ], why: 'It is one reason thrust available from a propeller falls as speed rises, and why faster airplanes use constant-speed propellers.' },
    { t: 'prop', q: 'The Breguet range equation for a propeller airplane contains the propulsive efficiency η. Where does maximum range occur?', o: [
      ['At the maximum lift-to-drag ratio, (L/D)_max', 1, 'R = (η/c)(C_L/C_D) ln(W_1/W_2).'],
      ['At minimum power required', 0, 'That is the propeller airplane’s maximum endurance.'],
      ['Where C_D0 = 3kC_L²', 0, 'That is the jet’s maximum range condition.'],
      ['At the high-speed limit where T_A = T_R', 0, 'That is V_max, the worst place for fuel economy.'],
    ], why: 'Props: range at (L/D)_max, endurance at minimum power. Jets are one step faster for each.' },
    { t: 'prop', tf: true, q: 'To maximize a propeller airplane’s endurance, you should fly at the velocity for maximum lift coefficient.', o: [
      NT('Maximum C_L is the stall. Endurance wants minimum power required, where C_L^{3/2}/C_D is largest.'),
      F('Maximum endurance is at minimum power required: kC_L² = 3C_D0. That is slower than (L/D)_max but well above the stall.'),
    ], why: 'Do not mix up maximum C_L with maximum C_L^{3/2}/C_D.' },
    { t: 'prop', multi: true, q: 'From T = ṁ(V_e − V_{∞}), what are the two fundamental ways to produce more thrust? (JET2)', o: [
      ['Move a larger mass flow of air', 1, 'A bigger ṁ: what propellers and big fans do.'],
      ['Give the air a larger increase in velocity', 1, 'A bigger V_e − V_{∞}: what turbojets and afterburners do.'],
      ['Increase the flight speed V_{∞}', 0, 'For a given exit velocity, a higher V_{∞} makes the velocity change smaller, not larger.'],
      ['Reduce the mass flow so the engine is lighter', 0, 'Less ṁ means less thrust for the same velocity change.'],
    ], why: 'More air or more speed-up. More air is the efficient way; more speed-up is the compact way.' },
    { t: 'prop', q: 'How does a piston engine with a propeller make its thrust, compared with a jet?', o: [
      ['It changes the momentum of a large mass of air through a small increase in velocity', 1, 'The jet does the opposite: a small mass of air through a large increase in velocity.'],
      ['It changes the momentum of a small mass of air through a large increase in velocity', 0, 'That is the jet engine.'],
      ['It uses pressure thrust from a shaped nozzle', 0, 'A propeller has no nozzle.'],
      ['It does not change the air’s momentum at all', 0, 'No momentum change, no thrust: Newton’s second law.'],
    ], why: 'A lot of air sped up a little is the thermodynamically efficient way to make thrust.' },
    { t: 'prop', q: 'Props are called “power producers” and jets “thrust producers”. What is the primary difference that causes this?', o: [
      ['The inlet, which controls the speed of the air entering a jet engine’s fan', 1, 'Air reaches the fan at about the same speed on the ramp and in cruise, so thrust is roughly constant. A propeller meets the air at the airplane’s own speed.'],
      ['Jets burn a different fuel', 0, 'The fuel is not what sets how thrust varies with speed.'],
      ['Propellers have fewer blades than fans', 0, 'Blade count is not the reason.'],
      ['Jets fly at higher altitude', 0, 'Altitude lowers both types’ output through density. It does not explain constant thrust against constant power.'],
    ], why: 'Prop: power ≈ constant with speed, so thrust falls. Jet: thrust ≈ constant, so power rises. It is also why props are rated in hp or kW and jets in lb or kN.' },
    { t: 'prop', q: 'Propeller efficiency η_P is…', o: [
      ['Power available from the propeller divided by the power delivered by the shaft; always less than 1', 1, 'η_P = P_A/P_{shaft} = T_{A}V_{∞}/P_{shaft}.'],
      ['Thrust divided by the airplane’s weight', 0, 'That is the thrust-to-weight ratio.'],
      ['Fuel flow divided by shaft power', 0, 'That is specific fuel consumption, c.'],
      ['Shaft power divided by power available; always greater than 1', 0, 'It is the other way up. An efficiency is useful output over input.'],
    ], why: 'Typical values: about 0.70 at takeoff, 0.80 in climb, 0.85 in cruise.' },
    { t: 'prop', multi: true, q: 'Which of these are sources of propeller losses? (PROP5)', o: [
      ['Turning mechanical energy into kinetic energy of the airflow', 1, 'Energy left in the moving slipstream is not doing useful work.'],
      ['Viscous (frictional) losses', 1, 'Skin friction on the blades.'],
      ['Compressibility and tip effects', 1, 'Think of induced drag and wave drag, on the blades.'],
      ['Heat rejected in the engine’s exhaust', 0, 'That is the engine’s thermal efficiency, already accounted for in its shaft horsepower rating.'],
    ], why: 'Propeller efficiency covers only the shaft-to-thrust conversion.' },
    { t: 'prop', q: 'The advance ratio of a propeller is…', o: [
      ['J = V_{∞}/(nD): forward speed over rotation rate times diameter', 1, 'A non-dimensional number that sets the efficiency of a propeller at a fixed pitch angle.'],
      ['The ratio of tip speed to the speed of sound', 0, 'That is the tip Mach number.'],
      ['Thrust divided by shaft power', 0, 'Not non-dimensional, and not the advance ratio.'],
      ['The number of blades times the pitch angle', 0, 'No.'],
    ], why: 'On the efficiency chart, each blade angle has its own curve against J, peaking at a different advance ratio.' },
    { t: 'prop', q: 'What does a constant-speed propeller do that a fixed-pitch propeller cannot?', o: [
      ['It varies its pitch angle, so it stays near peak efficiency over many airspeeds while the rpm stays constant', 1, 'It moves from one efficiency curve to the next as the advance ratio changes.'],
      ['It holds the airplane at a constant airspeed', 0, '“Constant speed” refers to the propeller’s rpm.'],
      ['It changes its diameter', 0, 'The blades rotate about their own axes; the diameter is fixed.'],
      ['It removes the need for a gearbox', 0, 'Unrelated.'],
    ], why: 'A fixed-pitch propeller is simple, light and cheap, and is at its best at only one flight condition: a climb prop or a cruise prop.' },
    { t: 'prop', tf: true, q: 'A fixed-pitch propeller reaches its peak efficiency at only one flight condition.', o: [
      T('With β fixed, the blade has its best angle of attack at one advance ratio only.'),
      NF('That is exactly the limitation a constant-speed propeller removes.'),
    ], why: 'Hence “climb props” and “cruise props”.' },
    { t: 'prop', q: 'In a turbojet, which component extracts work from the flow to drive the compressor?', o: [
      ['The turbine', 1, 'It sits behind the burner on the same shaft as the compressor.'],
      ['The nozzle', 0, 'The nozzle accelerates the flow to make thrust. It has no moving parts taking work out.'],
      ['The burner', 0, 'The burner adds energy; it does not extract any.'],
      ['The inlet', 0, 'The inlet slows and conditions the incoming air.'],
    ], why: 'Compressor adds work, turbine takes it back out. Their names say which way the energy goes.' },
    { t: 'prop', q: 'What happens in the burner (combustor) of a jet engine?', o: [
      ['Heat is added to the flow at constant pressure', 1, 'Burning fuel raises the temperature and energy of the flow without raising its pressure.'],
      ['The flow is compressed by rotating blades', 0, 'That is the compressor.'],
      ['The flow is slowed to subsonic speed', 0, 'That is the inlet.'],
      ['Work is extracted to turn the shaft', 0, 'That is the turbine.'],
    ], why: 'Inlet slows, compressor adds work, burner adds heat, turbine extracts work, nozzle accelerates.' },
    { t: 'prop', q: 'The bypass ratio of a turbofan is…', o: [
      ['The mass flow passing outside the core divided by the mass flow through the core', 1, 'ṁ_{bypass}/ṁ_{core}.'],
      ['The mass flow through the core divided by the mass flow bypassing it', 0, 'Upside down.'],
      ['Fan diameter divided by core diameter', 0, 'It is a ratio of mass flows, not sizes.'],
      ['The ratio of thrust to fuel flow', 0, 'That is the inverse of TSFC.'],
    ], why: 'A piston prop is the limit of an infinite bypass ratio; a turbojet has a bypass ratio of zero.' },
    { t: 'prop', multi: true, q: 'Which statements about a high-bypass turbofan are true? (PROP2)', o: [
      ['Most of its thrust comes from the fan, only about 15–20% from the core', 1, 'That is what makes it “high bypass”, more than the exact ratio.'],
      ['Its bypass ratio is greater than about 5', 1, 'The lecture’s rule of thumb.'],
      ['Its TSFC is lower than a turbojet’s', 1, 'It moves a huge mass of air through a small velocity change.'],
      ['Its specific thrust is higher than a turbojet’s', 0, 'Lower. A lot of the energy goes into turning the big fan.'],
      ['It is the usual choice for supersonic fighters', 0, 'Fighters use low-bypass turbofans with afterburners.'],
    ], why: 'High bypass: medium specific thrust, medium-low TSFC. Airliners and cargo airplanes.' },
    { t: 'prop', q: 'Which list is in order of increasing specific thrust (and increasing fuel consumption)?', o: [
      ['Piston prop, turboprop, high-bypass turbofan, low-bypass turbofan, turbojet, ramjet', 1, 'From the most air moved slowly to the least air moved fastest.'],
      ['Ramjet, turbojet, low-bypass turbofan, high-bypass turbofan, turboprop, piston prop', 0, 'That is decreasing order.'],
      ['Turbojet, piston prop, ramjet, turboprop, high-bypass turbofan, low-bypass turbofan', 0, 'Props belong at the low end and the ramjet at the high end.'],
      ['High-bypass turbofan, piston prop, turboprop, turbojet, low-bypass turbofan, ramjet', 0, 'Props have lower specific thrust than any turbofan.'],
    ], why: 'Specific thrust and TSFC rise together. Pick the lowest one on the list that still reaches your design Mach number.' },
    { t: 'prop', q: 'Why compare engines by specific thrust (T/ṁ) and not just thrust?', o: [
      ['It compares engines of different size fairly: thrust for the amount of air they take in', 1, 'A small fighter engine and a huge airliner fan can make similar thrust from very different inlet sizes.'],
      ['It is the same thing as fuel efficiency', 0, 'Fuel efficiency is TSFC. High specific thrust usually goes with poor fuel efficiency.'],
      ['It removes the effect of altitude', 0, 'Not its purpose.'],
      ['It is easier to measure than thrust', 0, 'It needs thrust and mass flow both.'],
    ], why: 'High specific thrust: little air, big speed-up. Low specific thrust: lots of air, small speed-up.' },
    { t: 'prop', q: 'On a fighter’s low-bypass turbofan, what is the bypass air mainly for?', o: [
      ['Cooling air to protect the airplane from the engine’s heat, and fresh unburned air for the afterburner', 1, 'On these engines the bypass helps fuel efficiency only a little.'],
      ['Producing most of the thrust', 0, 'That is the high-bypass turbofan. A low-bypass engine gets most of its thrust from the jet.'],
      ['Driving the propeller', 0, 'There is no propeller.'],
      ['Slowing the airplane on landing', 0, 'No.'],
    ], why: 'Bypass ratio under 5, usually near 1.2, on almost all modern fighters.' },
    { t: 'prop', q: 'Why does a ramjet need no compressor and no turbine?', o: [
      ['It flies so fast that the air is compressed naturally by shock waves in the inlet', 1, 'No compressor to turn means no turbine needed. The catch: it has to be going very fast (about Mach 3 and up) before it works.'],
      ['It carries its own oxidizer like a rocket', 0, 'A ramjet breathes air.'],
      ['It uses a propeller to compress the air', 0, 'It has no moving parts.'],
      ['It burns no fuel', 0, 'It burns a lot: extreme TSFC.'],
    ], why: 'Ramjet: subsonic flow in the combustor. Scramjet: supersonic flow through the whole engine.' },
    { t: 'prop', q: 'What is the primary problem with all-electric aircraft today?', o: [
      ['The energy density of batteries: about 200–300 Wh/kg against roughly 12,000 Wh/kg for jet fuel', 1, 'Better efficiency in the electric system helps, but not enough to close a gap that large.'],
      ['Electric motors are less efficient than turbine engines', 0, 'The electric drive chain is more efficient (the lecture’s example: 69% against 39%).'],
      ['Electric motors cannot turn a propeller', 0, 'They do it well.'],
      ['Electric motors lose power at altitude', 0, 'They need no air, so they do not lose power with altitude the way a piston engine does.'],
    ], why: 'Bonus material in the lecture: the battery, not the motor, is the limit.' },
    { t: 'prop', hot: 'engine', q: 'Click on the component that adds work to the flow and raises its pressure.', o: hotEng('comp'), why: 'The compressor: rows of blades at the front of the shaft.' },
    { t: 'prop', hot: 'engine', q: 'Click on the component that extracts work from the flow to drive the compressor.', o: hotEng('turb'), why: 'The turbine: just behind the burner, on the same shaft.' },
    { t: 'prop', hot: 'engine', q: 'Click on the component where heat is added to the flow at constant pressure.', o: hotEng('burn'), why: 'The burner (combustor), between the compressor and the turbine.' },
    { t: 'prop', hot: 'engine', q: 'Click on the component that slows the incoming air to subsonic speed.', o: hotEng('inlet'), why: 'The inlet (diffuser) at the front.' },
    { t: 'prop', hot: 'engine', q: 'Click on the component that accelerates the flow to increase the exit velocity.', o: hotEng('nozz'), why: 'The nozzle at the back. An afterburner, if fitted, sits just ahead of it.' },

    /* ---------------- performance & structures review ---------------- */
    { t: 'mix', q: 'What aeroelastic phenomenon made the B-47 roll opposite to the pilot’s aileron input at high speed?', o: [
      ['Control reversal', 1, 'The aileron’s load twisted the flexible wing enough to cancel and then reverse the aileron’s own lift.'],
      ['Flutter', 0, 'Flutter is a self-excited oscillation, not a steady reversed response.'],
      ['Divergence', 0, 'Divergence is the wing twisting off under its own lift, with no control input.'],
      ['Buffet', 0, 'Buffet is shaking from separated or shocked flow.'],
    ], why: 'A stiffer torsion box raises the reversal speed.' },
    { t: 'mix', q: 'Why is minimizing parasite drag (C_D0) critical for climb performance?', o: [
      ['Climb typically happens at relatively low lift coefficients, where parasite drag dominates', 1, 'Rate of climb is excess power over weight, and at climb speeds most of the power required is parasite power.'],
      ['It directly increases the engine’s thrust-to-weight ratio', 0, 'Drag is an airframe property; it does not change what the engine makes.'],
      ['Parasite drag is the only drag in unaccelerated flight', 0, 'Drag due to lift is always there when the wing is lifting.'],
      ['Reducing C_D0 increases the induced drag at high altitude', 0, 'They are separate terms.'],
    ], why: 'ROC = (P_A − P_R)/W. Lower C_D0 lowers P_R at the speeds where airplanes climb.' },
    { t: 'mix', q: 'An airplane’s weight is increased without changing its shape. What happens to the value of (L/D)_max?', o: [
      ['It stays the same', 1, '(L/D)_max = 1/(2√(kC_D0)) depends only on the drag polar. The speed for it goes up.'],
      ['It decreases', 0, 'The drag at that condition increases, but so does the lift: the ratio is unchanged.'],
      ['It increases', 0, 'Weight is not in the expression.'],
      ['The airplane can no longer reach it because of structural limits', 0, 'It is still reached, at a higher speed.'],
    ], why: 'Weight changes speeds, never the best L/D.' },
    { t: 'mix', tf: true, q: 'A jet airplane gets its maximum range by flying at (L/D)_max.', o: [
      NT('(L/D)_max is the jet’s maximum endurance. Its maximum range is faster, where C_L^{1/2}/C_D is largest.'),
      F('Jet range wants C_D0 = 3kC_L²; (L/D)_max gives a jet its longest endurance, and a propeller airplane its longest range.'),
    ], why: 'Jet: endurance at (L/D)_max, range one step faster.' },
    { t: 'mix', hot: 'wingbox', q: 'Click on a spar cap.', o: hot('cap'), why: 'The caps are the flanges at the top and bottom of each spar, where the vertical web meets the skin.' },
    { t: 'mix', hot: 'wingbox', q: 'Click on the part that carries most of the vertical shear.', o: hot('web'), why: 'Shear goes through the thin vertical webs of the spars.' },
    { t: 'mix', hot: 'wingbox', q: 'Click on a stringer.', o: hot('stringer'), why: 'Stringers are the small stiffeners running spanwise along the inside of the skin.' },
    { t: 'mix', hot: 'wingbox', q: 'Click on the part whose main job is to maintain the airfoil shape.', o: hot('rib'), why: 'Ribs run chordwise and hold the section’s shape.' },
    { t: 'mix', hot: 'wingbox', q: 'Click on the part that takes the pressure loads of the air directly.', o: hot('skin'), why: 'The skin is what the air touches; it passes those loads to the stringers and ribs.' },
  ];

  ASL.drill({ name: 'speed', Q, TOPICS, html: S.html, figures: { wingbox, engine: () => S.engineSVG(false) }, mockSize: 12 });
})();
