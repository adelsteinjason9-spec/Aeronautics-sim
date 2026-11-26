/* Exam-style drill for the Fundamentals Lab (the engine is js/drill.js).
   Content follows the Physical Quantities, Fundamental Principles 1 and Fundamental Principles 2 notetakers
   (learning objectives PQ1–4, FP1.1–1.5, FP2.1–2.3). Also wires the worked-problem "Open in…" buttons. */
(function () {
  'use strict';
  const ASL = window.ASL, F = ASL.fund;

  const LOADERS = { tube: 'loadTube', atm: 'loadAtm' };
  for (const b of document.querySelectorAll('[data-load]')) {
    b.addEventListener('click', () => {
      const i = b.dataset.load.indexOf(':'), fn = F[LOADERS[b.dataset.load.slice(0, i)]];
      if (fn) fn(b.dataset.load.slice(i + 1));
    });
  }

  const TOPICS = { cont: 'Continuity', bern: 'Bernoulli & the three pressures', atm: 'Standard atmosphere & altitudes', flow: 'Flow field & regimes', pq: 'Point properties & units' };
  const T = (why) => ['True', 1, why], Fa = (why) => ['False', 1, why];
  const NT = (why) => ['True', 0, why], NF = (why) => ['False', 0, why];

  const Q = [
    /* ---------------- continuity ---------------- */
    { t: 'cont', multi: true, q: 'Which assumptions ARE needed to derive the continuity equation in the form ρ_{1}A_{1}V_{1} = ρ_{2}A_{2}V_{2}?', o: [
      ['Steady flow', 1, 'If the flow were unsteady, mass could pile up between the stations and what goes in would not equal what comes out.'],
      ['1-D flow', 1, 'One value of ρ and V stands for the whole cross-section at each station, which is what lets you write ρAV.'],
      ['Mass cannot be created or destroyed', 1, 'This is the physical principle the equation states.'],
      ['Incompressible flow', 0, 'Not needed. ρ_1 and ρ_2 are still in the equation, so density is allowed to change. Incompressible is the extra assumption that lets you cancel them.'],
      ['Inviscid flow', 0, 'Not needed. Friction does not create or destroy mass, so continuity holds for viscous flow too.'],
    ], why: 'Continuity = conservation of mass + steady + 1-D. It works for compressible or incompressible, viscous or inviscid flow. Do not carry Bernoulli’s assumptions over to it.' },
    { t: 'cont', q: 'The continuity equation is a statement of which physical principle?', o: [
      ['Conservation of mass', 1, 'Mass flow in equals mass flow out.'],
      ['Conservation of momentum', 0, 'That is Bernoulli’s equation (F = ma applied to a fluid element).'],
      ['Conservation of energy', 0, 'The energy equation is a third, separate law.'],
      ['Newton’s third law', 0, 'Not what continuity expresses.'],
    ], why: 'Continuity ↔ mass. Bernoulli ↔ momentum.' },
    { t: 'cont', tf: true, q: 'The continuity equation ρ_{1}A_{1}V_{1} = ρ_{2}A_{2}V_{2} can only be used for inviscid flow.', o: [
      NT('Viscosity slows the air near walls, but it does not create or destroy mass.'),
      Fa('It applies to both inviscid and viscous flow, and to both compressible and incompressible flow.'),
    ], why: 'Only Bernoulli needs inviscid flow.' },
    { t: 'cont', q: 'What does adding the assumption “incompressible” do to the continuity equation?', o: [
      ['Density cancels, leaving A_{1}V_{1} = A_{2}V_{2}', 1, 'ρ_1 = ρ_2, so it drops out of both sides.'],
      ['Velocity cancels, leaving ρ_{1}A_{1} = ρ_{2}A_{2}', 0, 'Incompressible fixes the density, not the velocity.'],
      ['It makes the equation valid for viscous flow', 0, 'It already was.'],
      ['Nothing: the equation already assumed it', 0, 'The general form keeps ρ on both sides because density may change.'],
    ], why: 'Incompressible is valid below about Mach 0.3.' },
    { t: 'cont', q: 'Low-speed air flows through a duct whose area shrinks to half. What happens to the velocity?', o: [
      ['It doubles', 1, 'A_{1}V_{1} = A_{2}V_{2}, so V_2 = V_1(A_1/A_2) = 2V_1.'],
      ['It halves', 0, 'That is what happens when the area doubles.'],
      ['It goes up by a factor of four', 0, 'Velocity goes with the area ratio, not its square. Dynamic pressure is what goes up by four.'],
      ['It stays the same', 0, 'Then less mass would leave than entered.'],
    ], why: 'As area decreases, velocity increases (incompressible flow). Thumb over a garden hose.' },
    { t: 'cont', q: 'A low-speed wind tunnel has a contraction ratio (inlet area : test-section area) of 8 : 1. The test-section velocity is 40 m/s. What is the velocity at the inlet?', o: [
      ['5 m/s', 1, 'V_in = V_ts(A_ts/A_in) = 40/8.'],
      ['320 m/s', 0, 'That multiplies by 8. The inlet is the big end, so the air there is slow.'],
      ['14.1 m/s', 0, 'That divides by √8. The ratio given is already an area ratio.'],
      ['40 m/s', 0, 'The area changes, so the velocity must.'],
    ], why: 'Big area, slow air. Small area, fast air. Check which end you were asked for.' },
    { t: 'cont', q: 'A circular duct’s diameter is cut in half. For incompressible flow the velocity', o: [
      ['goes up by a factor of 4', 1, 'Area goes with diameter squared, so the area is one quarter.'],
      ['goes up by a factor of 2', 0, 'That would be right if the area halved. Halving the diameter quarters the area.'],
      ['goes down by a factor of 4', 0, 'A smaller area speeds the flow up.'],
      ['goes up by a factor of 16', 0, 'That is the change in dynamic pressure.'],
    ], why: 'A = πd²/4. Convert a diameter (or side length) ratio to an area ratio before using continuity.' },
    { t: 'cont', multi: true, q: 'Low-speed air flows steadily through a converging duct. Which of these are DIFFERENT at the exit than at the inlet?', o: [
      ['Velocity', 1, 'Higher at the exit.'],
      ['Static pressure', 1, 'Lower at the exit.'],
      ['Dynamic pressure', 1, 'Higher at the exit, because the velocity is.'],
      ['Mass flow rate', 0, 'Continuity: the same at every station.'],
      ['Total pressure', 0, 'Bernoulli: constant along the flow.'],
      ['Density', 0, 'Low speed means incompressible: constant.'],
    ], why: 'Two things are conserved (mass flow, total pressure). Velocity and static pressure trade against each other.' },
    { t: 'cont', q: 'What is the mass flow rate through a stream tube?', o: [
      ['ṁ = ρAV', 1, 'Density × area × velocity, in kg/s or slug/s.'],
      ['ṁ = AV', 0, 'That is the volume flow rate.'],
      ['ṁ = ½ρV²', 0, 'That is dynamic pressure.'],
      ['ṁ = ρV', 0, 'That is mass flow per unit area.'],
    ], why: 'Continuity says ṁ is the same at every station of a steady stream tube.' },
    { t: 'cont', tf: true, q: 'Squeezing a flow into a smaller area always makes it go faster.', o: [
      NT('True for incompressible (low-speed) flow only.'),
      Fa('It is true below about Mach 0.3. Once the flow is compressible the density changes too, and in supersonic flow a smaller area slows the flow down.'),
    ], why: 'The notetaker flags this: “This is only true in incompressible flow!”' },
    { t: 'cont', q: 'Why can you not cancel density out of the continuity equation for a flow at Mach 0.6?', o: [
      ['Above about Mach 0.3 the flow is compressible, so density changes from point to point', 1, 'ρ_1 ≠ ρ_2, so both stay in the equation.'],
      ['Because the flow is viscous at that speed', 0, 'Viscosity has nothing to do with whether density cancels.'],
      ['Because the flow is unsteady at that speed', 0, 'Speed does not make a flow unsteady.'],
      ['Because mass is no longer conserved', 0, 'Mass is always conserved.'],
    ], why: 'Compressible = density can change. Incompressible = density assumed constant.' },
    { t: 'cont', tf: true, q: 'In steady flow, the walls of a stream tube are streamlines, so no mass crosses them and the mass flow through every cross-section of the tube is the same.', o: [
      T('Velocity is tangent to a streamline, so nothing flows through it. The stream tube acts like a pipe.'),
      NF('A streamline acts like a wall because the velocity is tangent to it everywhere.'),
    ], why: 'This is why continuity can be applied to a stream tube in open air, not only to a real duct.' },
    { t: 'cont', q: 'The streamlines passing over the top of a wing at low speed get closer together. What does that tell you?', o: [
      ['The stream tube area is smaller there, so the air is faster and its static pressure is lower', 1, 'Continuity gives the speed-up; Bernoulli turns it into a pressure drop.'],
      ['The air is slower there and its pressure is higher', 0, 'Backwards: a smaller stream tube means faster flow.'],
      ['The density has increased there', 0, 'At low speed the density is constant.'],
      ['The total pressure is lower there', 0, 'Total pressure is constant along a streamline.'],
    ], why: 'Streamlines closer together → faster → lower static pressure.' },

    /* ---------------- Bernoulli and the three pressures ---------------- */
    { t: 'bern', tf: true, q: 'You can use Bernoulli’s equation to analyze how pressure and velocity change between two points on a streamline inside the boundary layer of a wing.', o: [
      NT('Bernoulli assumes inviscid flow. The boundary layer is exactly where viscosity matters.'),
      Fa('The boundary layer is a viscous region: friction is doing work on the air there, so total pressure is not conserved. Use Bernoulli outside the boundary layer.'),
    ], why: 'Inviscid is NOT a fair assumption near solid walls (inside boundary layers), in separated flow, at high angles of attack, or around bluff bodies.' },
    { t: 'bern', multi: true, q: 'Which assumptions are needed to use Bernoulli’s equation, P_1 + ½ρV_1² = P_2 + ½ρV_2²?', o: [
      ['Incompressible flow', 1, 'One ρ appears on both sides.'],
      ['Inviscid flow', 1, 'No friction, so no total pressure is lost.'],
      ['Steady flow', 1, 'Properties at a point do not change with time.'],
      ['The two points are on the same streamline', 1, 'It is derived by integrating along a streamline.'],
      ['The two points are at the same velocity', 0, 'Then there would be nothing to solve for.'],
      ['Supersonic flow', 0, 'Supersonic flow is compressible, which breaks the first assumption.'],
    ], why: 'Bernoulli: incompressible, inviscid, steady, along a streamline. Continuity needs only steady and 1-D.' },
    { t: 'bern', q: 'Bernoulli’s equation is fundamentally a statement of', o: [
      ['conservation of momentum (Newton’s second law, F = ma)', 1, 'It comes from applying F = ma to a fluid element (Euler’s equation) and integrating along a streamline.'],
      ['conservation of mass', 0, 'That is the continuity equation.'],
      ['the ideal gas law', 0, 'That relates P, ρ and T at a point.'],
      ['the hydrostatic equation', 0, 'That is for air at rest, and is used to build the standard atmosphere.'],
    ], why: 'In this course: continuity = mass, Bernoulli = momentum.' },
    { t: 'bern', q: 'Fill in the blanks. “The static pressure at a stagnation point is equal to the freestream (1)___, because at the stagnation point the velocity is (2)___, which means all the (3)___ has been converted to (4)___.”', o: [
      ['total pressure · zero · dynamic pressure · static pressure', 1, 'The flow is brought to rest, so its ½ρV² becomes static pressure, and static = total there.'],
      ['total pressure · maximum · static pressure · dynamic pressure', 0, 'Stagnation means stopped. Velocity is zero there, not maximum, and it is dynamic pressure that gets converted.'],
      ['dynamic pressure · zero · total pressure · static pressure', 0, 'The static pressure there equals the total pressure, which is larger than the dynamic pressure.'],
      ['dynamic pressure · maximum · static pressure · dynamic pressure', 0, 'Velocity is zero at a stagnation point.'],
    ], why: 'Stagnation point: V = 0, q = 0, P = P_0. It is the highest static pressure on the body.' },
    { t: 'bern', q: 'How are the three pressures related in incompressible flow?', o: [
      ['Total = static + dynamic', 1, 'P_0 = P + ½ρV².'],
      ['Static = total + dynamic', 0, 'Static is the smaller one; total is the sum.'],
      ['Dynamic = static + total', 0, 'Dynamic is the difference between total and static.'],
      ['Total = static × dynamic', 0, 'They add.'],
    ], why: 'P_0 = P + q, with q = ½ρV².' },
    { t: 'bern', q: 'Which pressure do the standard atmosphere tables give you?', o: [
      ['Static pressure', 1, 'The standard atmosphere assumes still air, so there is no dynamic part.'],
      ['Dynamic pressure', 0, 'That depends on how fast you are flying, which the table cannot know.'],
      ['Total pressure', 0, 'Only equal to static pressure when the air is at rest relative to you.'],
      ['Stagnation pressure', 0, 'Another name for total pressure.'],
    ], why: 'When someone just says “pressure”, they mean static pressure.' },
    { t: 'bern', q: 'Which pressure produces the forces on an aircraft’s surface (the pressure the surface “feels”)?', o: [
      ['Static pressure', 1, 'It is the pressure from the random motion of the molecules hitting the surface.'],
      ['Dynamic pressure', 0, 'It is the kinetic energy of the bulk motion. A surface only feels it once the air has been slowed and it has turned into static pressure.'],
      ['Total pressure', 0, 'Only at a stagnation point does the surface feel a static pressure equal to the total.'],
      ['Pressure altitude', 0, 'That is an altitude, not a pressure.'],
    ], why: 'You can only “feel” static pressure. Lift comes from differences in static pressure.' },
    { t: 'bern', q: 'What is dynamic pressure?', o: [
      ['q = ½ρV², the kinetic energy (per unit volume) of the organized bulk motion of the air', 1, 'It can be turned into static pressure by slowing the air down.'],
      ['The pressure from the random, disorganized motion of the molecules', 0, 'That is static pressure.'],
      ['The pressure when the flow is brought to rest', 0, 'That is total pressure.'],
      ['The change in static pressure with altitude', 0, 'That is the hydrostatic variation.'],
    ], why: 'Static: disorganized motion. Dynamic: organized motion. Total: what you get when the flow is stopped.' },
    { t: 'bern', tf: true, q: 'Dynamic pressure, q = ½ρV², is only defined for incompressible flow.', o: [
      NT('q is a defined quantity and can be computed for any flow.'),
      Fa('q = ½ρV² is a definition that applies to both incompressible and compressible flow. What is limited to incompressible flow is the relation P_0 = P + q.'),
    ], why: 'That is why C_L and C_D use q at every Mach number.' },
    { t: 'bern', q: 'Air speeds up as it moves along a streamline (low speed, outside the boundary layer). What happens to its pressures?', o: [
      ['Static falls, dynamic rises, total stays the same', 1, 'Total is conserved, so static gives up exactly what dynamic gains.'],
      ['Static rises, dynamic rises, total rises', 0, 'Nothing is adding energy to the flow.'],
      ['Static stays the same, dynamic rises, total rises', 0, 'Total pressure is constant along the streamline.'],
      ['Static falls, dynamic falls, total falls', 0, 'Dynamic pressure rises with speed.'],
    ], why: 'As velocity increases, (static) pressure decreases.' },
    { t: 'bern', multi: true, q: 'Where is it reasonable to treat the flow as inviscid?', o: [
      ['Away from solid walls', 1, 'Friction effects are confined to a thin layer near surfaces.'],
      ['Around an airfoil at a low angle of attack, outside its boundary layer', 1, 'Attached flow: the pressure distribution is well predicted without viscosity.'],
      ['Inside a boundary layer', 0, 'That is the viscous region.'],
      ['In separated flow behind a stalled wing', 0, 'Separation is a viscous effect.'],
      ['Around a bluff body such as a cylinder', 0, 'The flow separates and leaves a large wake.'],
    ], why: 'Inviscid works when there is no separation and you stay out of the boundary layer.' },
    { t: 'bern', q: 'What is d’Alembert’s paradox?', o: [
      ['Inviscid theory predicts zero drag on a body, although real bodies clearly have drag', 1, 'With no viscosity there is no skin friction and no separation, so the pressures front and back cancel.'],
      ['Inviscid theory predicts zero lift on an airfoil', 0, 'It does predict lift, which is what makes it a paradox.'],
      ['Bernoulli’s equation fails at low speed', 0, 'Low speed is where it works best.'],
      ['Faster air has higher pressure', 0, 'It has lower static pressure.'],
    ], why: 'Inviscid flow: no skin friction drag and no pressure drag. It still gives a useful pressure distribution.' },
    { t: 'bern', tf: true, q: 'Inviscid flow theory predicts zero lift for a two-dimensional airfoil.', o: [
      NT('It predicts zero drag, not zero lift.'),
      Fa('It predicts zero drag (d’Alembert’s paradox) but it does predict lift, which is why it is still useful.'),
    ], why: 'Zero drag, non-zero lift.' },
    { t: 'bern', q: 'You hold your hand flat out of a car window and feel a higher pressure on your palm. Where does it come from?', o: [
      ['Your hand slows the air, converting its dynamic pressure into static pressure', 1, 'The rise you feel is up to ½ρV².'],
      ['The static pressure of the atmosphere is higher when you move', 0, 'The atmosphere’s static pressure is unchanged by your motion.'],
      ['The air’s density increases a lot against your hand', 0, 'At car speeds the flow is incompressible.'],
      ['Skin friction on your palm', 0, 'Friction acts along the surface, not against it.'],
    ], why: 'You can only feel static pressure; slowing the air is what turns dynamic into static.' },
    { t: 'bern', q: 'A uniform freestream approaches a wing. Streamline A passes over the wing and streamline B passes under it. Outside the boundary layer, how do their total pressures compare?', o: [
      ['They are equal', 1, 'Both started with the same P and V far upstream, so the Bernoulli constant is the same on every streamline.'],
      ['A is lower because the air over the top is faster', 0, 'Faster air has lower static pressure, not lower total pressure.'],
      ['A is higher because the air over the top is faster', 0, 'Its dynamic pressure is higher, and its static pressure is lower by the same amount.'],
      ['They cannot be compared: Bernoulli only works on one streamline', 0, 'True in general, but with a uniform flow upstream the constant is the same throughout the flow field.'],
    ], why: 'This is what lets you compare the top and bottom of a wing with Bernoulli.' },
    { t: 'bern', q: 'What is the dynamic pressure of sea-level standard air (ρ = 1.225 kg/m³) moving at 50 m/s?', o: [
      ['1,531 Pa', 1, 'q = ½ × 1.225 × 50² = 1,531 Pa.'],
      ['3,063 Pa', 0, 'That leaves out the ½.'],
      ['30.6 Pa', 0, 'That leaves out the square on V.'],
      ['102,856 Pa', 0, 'That is the total pressure, static + dynamic.'],
    ], why: 'q = ½ρV². Small compared with 101,325 Pa, which is why pressure differences on a wing are a few percent of ambient.' },
    { t: 'bern', q: 'Freestream: P = 101,325 Pa, V = 30 m/s, ρ = 1.225 kg/m³. At a point above the wing the velocity is 60 m/s. What is the static pressure there (incompressible, inviscid)?', o: [
      ['99,671 Pa', 1, 'P = 101,325 + ½(1.225)(30² − 60²) = 101,325 − 1,654.'],
      ['102,979 Pa', 0, 'Sign error: the faster point has the lower pressure.'],
      ['99,120 Pa', 0, 'That subtracts all of ½ρ(60)² and forgets the freestream’s own dynamic pressure.'],
      ['101,325 Pa', 0, 'The velocity changed, so the static pressure must.'],
    ], why: 'P_2 = P_1 + ½ρ(V_1² − V_2²).' },
    { t: 'bern', q: 'An airplane doubles its speed at the same altitude. Its dynamic pressure', o: [
      ['goes up by a factor of 4', 1, 'q goes with V².'],
      ['doubles', 0, 'It is V squared.'],
      ['stays the same', 0, 'Only static pressure is set by altitude alone.'],
      ['goes up by a factor of 8', 0, 'Power required for parasite drag goes with V³, but q goes with V².'],
    ], why: 'q = ½ρV².' },
    { t: 'bern', tf: true, q: 'At the stagnation point on the nose of an airfoil, the static pressure is lower than the freestream static pressure.', o: [
      NT('It is the highest static pressure anywhere on the body.'),
      Fa('It is higher: P = P_0 = P_∞ + ½ρV_∞² there.'),
    ], why: 'Slowest air, highest static pressure.' },
    { t: 'bern', q: 'In a low-speed wind tunnel (inlet → contraction → test section), where is the static pressure lowest?', o: [
      ['In the test section', 1, 'Smallest area, highest velocity, so lowest static pressure.'],
      ['At the inlet', 0, 'The inlet is the largest area and slowest flow: highest static pressure.'],
      ['It is the same everywhere', 0, 'Total pressure is the same everywhere; static is not.'],
      ['Halfway through the contraction', 0, 'It keeps falling as the area keeps shrinking.'],
    ], why: 'Continuity gives V, Bernoulli gives P.' },
    { t: 'bern', multi: true, q: 'Which of these are the only ways air can exert a force on an aircraft?', o: [
      ['Pressure (acting perpendicular to the surface)', 1, 'One of the two fundamental sources.'],
      ['Shear stress (acting along the surface)', 1, 'The other one: friction.'],
      ['Lift', 0, 'Lift is a result: a component of the total pressure and shear force.'],
      ['Drag', 0, 'Also a result, not a source.'],
    ], why: 'Two sources (pressure, shear). Lift, drag and moments are what you get when you add them up over the surface.' },
    { t: 'bern', q: 'Why can you not use Bernoulli’s equation (in the form P + ½ρV² = constant) on an airliner cruising at Mach 0.8?', o: [
      ['The flow is compressible, so density is not constant', 1, 'The equation was integrated assuming constant ρ.'],
      ['Airliners fly in unsteady flow', 0, 'Cruise is steady.'],
      ['Bernoulli only works at sea level', 0, 'Altitude does not matter; Mach number does.'],
      ['There are no streamlines at that speed', 0, 'There are always streamlines.'],
    ], why: 'Incompressible is safe below about Mach 0.3.' },

    /* ---------------- standard atmosphere and altitudes ---------------- */
    { t: 'atm', q: 'Why do we need a standard atmosphere model?', o: [
      ['To give everyone the same baseline for comparing and predicting aircraft performance', 1, 'Real conditions change by the hour, so a common reference is needed.'],
      ['Because the real atmosphere always matches it', 0, 'The notes say these conditions essentially never exist in real life.'],
      ['Because the ideal gas law does not work in air', 0, 'The standard atmosphere is built from the ideal gas law.'],
      ['Because temperature does not change with altitude', 0, 'It does, and the model’s layers are defined by how it changes.'],
    ], why: 'It is a reference, not a forecast.' },
    { t: 'atm', multi: true, q: 'Which of these are assumptions of the standard atmosphere?', o: [
      ['The atmosphere is static: velocity is zero everywhere', 1, 'No wind, so the table has no velocity column.'],
      ['It is uniform around the globe', 1, 'Same at every latitude and longitude.'],
      ['The acceleration of gravity is constant', 1, 'It is not allowed to fall off with height.'],
      ['The air is dry (no water vapor)', 1, 'Humidity is ignored.'],
      ['Temperature is the same at every altitude', 0, 'It falls linearly through the troposphere.'],
      ['Density is the same at every altitude', 0, 'Density falls with altitude.'],
    ], why: 'Built from two equations: the perfect gas law and the hydrostatic equation.' },
    { t: 'atm', q: 'Which two equations are used to develop the standard atmosphere?', o: [
      ['The perfect (ideal) gas law and the hydrostatic equation', 1, 'State + the weight of still air above you.'],
      ['Continuity and Bernoulli', 0, 'Those are for moving flows.'],
      ['Bernoulli and the ideal gas law', 0, 'Bernoulli needs a moving flow; the atmosphere is assumed static.'],
      ['Newton’s second law and continuity', 0, 'Not how the table is built.'],
    ], why: 'P = ρRT plus dP = −ρg dh.' },
    { t: 'atm', tf: true, q: 'Unless a problem says otherwise, you should assume a standard atmosphere.', o: [
      NT('The notes warn against exactly this.'),
      Fa('Only use the table for everything when the problem says “standard day”. Otherwise use what you are given and the ideal gas law.'),
    ], why: '“Be very careful that you do NOT assume a standard atmosphere when solving problems unless it is specifically stated.”' },
    { t: 'atm', q: 'What are the standard sea-level conditions?', o: [
      ['101,325 Pa, 288 K (15 °C), 1.225 kg/m³', 1, 'In English units: 2,116.2 lb/ft², 518.69 °R, 0.002377 slug/ft³.'],
      ['101,325 Pa, 273 K (0 °C), 1.225 kg/m³', 0, 'Standard sea level is 15 °C, not freezing.'],
      ['100,000 Pa, 288 K, 1.000 kg/m³', 0, 'Rounded values, not the standard.'],
      ['101,325 Pa, 298 K (25 °C), 1.184 kg/m³', 0, 'That is room temperature.'],
    ], why: 'Worth knowing cold: ρ_SL = 1.225 kg/m³ = 0.002377 slug/ft³.' },
    { t: 'atm', q: 'You are told the pressure altitude is 8,000 ft and the outside temperature is 80 °F. How do you get the density?', o: [
      ['Read the pressure at 8,000 ft from the table, then use ρ = P/(RT) with the actual temperature', 1, 'Pressure altitude lets you look up pressure only. The temperature is not standard, so the table density is wrong.'],
      ['Read the density at 8,000 ft from the table', 0, 'That is the standard-day density, which assumes the standard temperature.'],
      ['Use Bernoulli’s equation', 0, 'Bernoulli relates pressure and velocity, not density.'],
      ['Use the sea-level density', 0, 'Density falls with altitude.'],
    ], why: 'Each kind of altitude tells you which one column of the table you may read: pressure altitude → P, temperature altitude → T, density altitude → ρ.' },
    { t: 'atm', q: 'What is density altitude?', o: [
      ['The altitude on a standard day that has the same density as the air you are actually in', 1, 'It is how a non-standard day is communicated.'],
      ['Your height above the ground', 0, 'That is absolute altitude.'],
      ['The altitude at which the density is zero', 0, 'No such thing in the table.'],
      ['The altitude on a standard day with the same pressure as the air you are in', 0, 'That is pressure altitude.'],
    ], why: 'Density is what the wing, the propeller and the engine care about, so density altitude is what predicts performance.' },
    { t: 'atm', tf: true, q: 'If the density altitude is 9,000 ft while you are standing at an elevation of 5,000 ft, the outside air is denser than it would be on a standard day.', o: [
      NT('A density altitude above your elevation means the air is thinner than standard.'),
      Fa('The air has the density of standard air at 9,000 ft, which is lower than standard air at 5,000 ft. It is thinner than standard.'),
    ], why: 'Density altitude higher than where you are = less dense than standard (usually a hot day).' },
    { t: 'atm', q: 'It is a hot afternoon at a mountain airport. Compared with a standard day at the same pressure, the density is', o: [
      ['lower, so density altitude is higher than the field elevation', 1, 'ρ = P/(RT): same P, larger T, smaller ρ.'],
      ['higher, so density altitude is lower than the field elevation', 0, 'Hot air is thinner.'],
      ['the same, because pressure is the same', 0, 'Density depends on temperature too.'],
      ['impossible to say without the humidity', 0, 'This course ignores moisture.'],
    ], why: 'Hot and high is the worst case for takeoff.' },
    { t: 'atm', multi: true, q: 'A pilot takes off at a very high density altitude. Compared with a standard day at the same airport, which are true?', o: [
      ['A higher true airspeed is needed to make the same lift', 1, 'L = ½ρV²SC_L: less ρ needs more V.'],
      ['The airplane accelerates more slowly', 1, 'Less air for the propeller or engine to work on.'],
      ['The airplane climbs more slowly', 1, 'Less excess power.'],
      ['The takeoff roll is shorter', 0, 'Longer, for both of the reasons above.'],
      ['The wing’s maximum lift coefficient is lower', 0, 'C_Lmax is a property of the wing shape, not of the day.'],
    ], why: 'This is why mountain airports report density altitude.' },
    { t: 'atm', q: 'The standard atmosphere table lists pressure, temperature and density. Why is the fourth point property, velocity, missing?', o: [
      ['The standard atmosphere is assumed to be at rest; velocity comes from how fast the aircraft flies', 1, 'Static atmosphere, zero velocity everywhere.'],
      ['Velocity is not a fundamental point property', 0, 'It is one of the four.'],
      ['Velocity is the same at every altitude', 0, 'It is not a property of the atmosphere model at all.'],
      ['It is listed, as the speed of sound', 0, 'The speed of sound is a property of the air’s temperature, not the flow velocity.'],
    ], why: 'Four point properties: pressure, density, temperature, velocity.' },
    { t: 'atm', q: 'On the exam you need a table value at 9,078 ft. What do you do?', o: [
      ['Use the closest table entry (9,000 ft) at full precision', 1, 'The exam instructions say not to interpolate or extrapolate tables, and not to round table data.'],
      ['Interpolate between 9,000 and 10,000 ft', 0, 'The instructions say do not interpolate.'],
      ['Round up to 10,000 ft to be safe', 0, 'Closest entry, not the next one up.'],
      ['Use sea-level values', 0, 'Not close.'],
    ], why: 'Closest entry, full precision. This applies to tables only, not to graphs.' },
    { t: 'atm', q: 'How does temperature change with altitude in the standard atmosphere?', o: [
      ['It falls linearly through the troposphere, then is constant in the lower stratosphere', 1, 'The layers are defined by how temperature varies.'],
      ['It is constant in the troposphere', 0, 'It falls about 2 °C per 1,000 ft there.'],
      ['It rises linearly with altitude', 0, 'It falls in the layer where airplanes mostly fly.'],
      ['It falls linearly all the way to space', 0, 'It stops falling at the tropopause.'],
    ], why: 'Because the speed of sound depends only on temperature, it falls through the troposphere too.' },

    /* ---------------- flow field and regimes ---------------- */
    { t: 'flow', tf: true, q: 'A streamline is a line that is instantaneously tangent to all of the velocity vectors it passes through.', o: [
      T('That is the definition.'),
      NF('This is the definition from the notes.'),
    ], why: 'Because velocity is tangent to it, no fluid crosses a streamline.' },
    { t: 'flow', q: 'Dye is injected continuously at one fixed point in an unsteady flow. The line of dye you see is a', o: [
      ['streakline', 1, 'It connects all the particles that have passed through that point.'],
      ['pathline', 0, 'A pathline is the track of one single particle over time.'],
      ['streamline', 0, 'A streamline is tangent to the velocity at one instant, and cannot be photographed in unsteady flow.'],
      ['stream tube', 0, 'A stream tube is a tube made of streamlines.'],
    ], why: 'Pathline: one particle’s trajectory. Streakline: everything that passed one point. Streamline: tangent to velocity.' },
    { t: 'flow', q: 'In which kind of flow are pathlines, streaklines and streamlines all the same line?', o: [
      ['Steady flow', 1, 'Nothing changes with time, so every particle through a point follows the same path.'],
      ['Incompressible flow', 0, 'Density being constant does not make the three coincide.'],
      ['Inviscid flow', 0, 'An inviscid flow can still be unsteady.'],
      ['Supersonic flow', 0, 'Speed is not what matters.'],
    ], why: 'That is why in this class we just call them streamlines.' },
    { t: 'flow', q: 'What does “steady flow” mean?', o: [
      ['The flow properties at each point do not change with time', 1, 'Different points can still have different properties.'],
      ['The flow properties are the same at every point', 0, 'That is uniform flow.'],
      ['The velocity is constant along each streamline', 0, 'Air can speed up along a streamline in steady flow.'],
      ['The flow has no viscosity', 0, 'That is inviscid.'],
    ], why: 'Steady is about time, not position.' },
    { t: 'flow', q: 'What does “one-dimensional flow” mean?', o: [
      ['Properties are uniform across each cross-section and vary only along the direction of the flow', 1, 'So one P, ρ, T and V describe each station.'],
      ['The air only moves in a straight line', 0, 'The duct can curve and change area.'],
      ['Properties do not change with time', 0, 'That is steady flow.'],
      ['Properties are the same at every station', 0, 'They change from station to station; that is what you solve for.'],
    ], why: 'Sometimes called quasi-1-D, because the picture clearly has two dimensions.' },
    { t: 'flow', q: 'Why can fluid not cross a streamline?', o: [
      ['The velocity is tangent to the streamline everywhere, so there is no flow through it', 1, 'It acts like a wall even though nothing is there.'],
      ['Viscosity holds the fluid on the line', 0, 'It is true by definition, with or without viscosity.'],
      ['The pressure is highest on a streamline', 0, 'Pressure has nothing to do with it.'],
      ['Streamlines are solid surfaces', 0, 'They are just a way to draw the velocity field.'],
    ], why: 'A stream tube made of streamlines behaves like a pipe.' },
    { t: 'flow', q: 'Which flight regime is a mixture of subsonic and supersonic flow over the aircraft?', o: [
      ['Transonic', 1, 'About Mach 0.75 to 1.2.'],
      ['Compressible subsonic', 0, 'Subsonic everywhere on the airplane.'],
      ['Supersonic', 0, 'All of the flow around the aircraft is supersonic.'],
      ['Hypersonic', 0, 'Above Mach 5, where heating and ionization matter.'],
    ], why: 'Incompressible < 0.3 · subsonic 0.3 to ~0.75 · transonic ~0.75 to 1.2 · supersonic 1.2 to 5 · hypersonic > 5.' },
    { t: 'flow', q: 'What defines an incompressible flow?', o: [
      ['The density of the fluid elements is assumed constant', 1, 'No air flow really is, but below Mach 0.3 it is a good approximation.'],
      ['The pressure is constant', 0, 'Pressure changes all the time in incompressible flow; that is what Bernoulli describes.'],
      ['There is no friction', 0, 'That is inviscid.'],
      ['The velocity is constant', 0, 'Velocity can change freely.'],
    ], why: 'Incompressible ≠ inviscid ≠ steady. Three separate assumptions.' },
    { t: 'flow', q: 'Below roughly what speed at sea level is the incompressible assumption safe?', o: [
      ['About 100 m/s (225 mph, 335 ft/s), which is Mach 0.3', 1, '0.3 × 340 m/s.'],
      ['About 340 m/s, which is Mach 1', 0, 'That is the speed of sound itself.'],
      ['About 30 m/s', 0, 'That is Mach 0.09: safe, but far below the limit.'],
      ['About 255 m/s, which is Mach 0.75', 0, 'That is roughly the critical Mach number, where supersonic flow first appears.'],
    ], why: 'The limit is a Mach number, so the speed is lower at altitude where the air is colder.' },
    { t: 'flow', tf: true, q: 'An airplane holds the same true airspeed as it climbs through the troposphere. Its Mach number increases.', o: [
      T('The air gets colder, so the speed of sound falls, so M = V/a rises.'),
      NF('The speed of sound depends on temperature, and temperature falls with altitude in the troposphere.'),
    ], why: 'a = √(γRT). Be mindful of altitude when you check Mach 0.3.' },
    { t: 'flow', multi: true, q: 'Which statements about the flow regimes are true?', o: [
      ['In supersonic flight, all of the flow around the aircraft is supersonic', 1, 'Mach 1.2 to 5.'],
      ['Heating and ionization become important in hypersonic flight', 1, 'Above about Mach 5.'],
      ['Above the critical Mach number, some supersonic flow exists on the aircraft', 1, 'Usually above the wings.'],
      ['Airliners cruise in the incompressible regime', 0, 'They cruise near Mach 0.8, at the bottom of the transonic regime.'],
      ['The middle of the transonic regime is a good place to cruise', 0, 'High drag and unfavourable shock interactions.'],
    ], why: 'Many airliners fly slightly into the lower part of the transonic regime.' },

    /* ---------------- point properties and units ---------------- */
    { t: 'pq', multi: true, q: 'Which of these are the four fundamental point properties of aerodynamics?', o: [
      ['Pressure', 1, 'One of the four.'],
      ['Density', 1, 'One of the four.'],
      ['Temperature', 1, 'One of the four.'],
      ['Flow velocity', 1, 'One of the four.'],
      ['Lift', 0, 'A force that results from the pressure and shear distribution.'],
      ['Mach number', 0, 'Derived from velocity and temperature.'],
    ], why: 'P, ρ, T and V fully describe the air at a point.' },
    { t: 'pq', q: 'In the English units used in this class, mass is measured in', o: [
      ['slugs', 1, 'Density is slug/ft³; 1 slug = 1 lb·s²/ft.'],
      ['pounds', 0, 'The pound here is a force (lbf).'],
      ['pounds per square foot', 0, 'That is pressure.'],
      ['ounces', 0, 'Not used.'],
    ], why: 'Force in lb, mass in slugs, pressure in lb/ft², temperature in °R.' },
    { t: 'pq', q: 'A problem gives a speed of 170 mph. What do you do before putting it into an equation?', o: [
      ['Convert it to ft/s (or m/s)', 1, 'Only ft/s and m/s are in the proper units for the equations.'],
      ['Convert it to knots', 0, 'Knots cannot go into an equation either.'],
      ['Use it as it is', 0, 'The result would be wrong by the conversion factor (squared, in q).'],
      ['Convert it to a Mach number', 0, 'Only if the equation asks for Mach.'],
    ], why: 'Step 4 of the structured method, “Convert”, is a source of a lot of missed exam points.' },
    { t: 'pq', tf: true, q: 'Horsepower can be put directly into a power equation as long as everything else is in English units.', o: [
      NT('The consistent English power unit is ft·lb/s.'),
      Fa('Multiply by 550 first: 1 hp = 550 ft·lb/s.'),
    ], why: 'Becomes very important in the performance problems.' },
    { t: 'pq', q: 'Which temperature goes into the ideal gas law, P = ρRT?', o: [
      ['Absolute temperature: kelvin or degrees Rankine', 1, 'K = °C + 273.15, °R = °F + 459.67.'],
      ['Degrees Celsius or Fahrenheit', 0, 'Those scales have arbitrary zeros.'],
      ['Either, as long as R matches', 0, 'R is given for K (287) and °R (1716) only.'],
      ['The temperature difference from standard', 0, 'It must be the actual absolute temperature.'],
    ], why: 'R = 287 J/(kg·K) or 1716 ft·lb/(slug·°R), from the data package.' },
    { t: 'pq', multi: true, q: 'Which statements about air density are true?', o: [
      ['It decreases with altitude', 1, 'So does pressure.'],
      ['Lower density means less lift at a given speed and lift coefficient', 1, 'L = ½ρV²SC_L.'],
      ['Lower density means less drag at a given speed', 1, 'D = ½ρV²SC_D.'],
      ['It is the same on a hot day and a cold day at the same pressure', 0, 'ρ = P/(RT): hotter air is thinner.'],
    ], why: 'Density sets how much air flows over the wing at a given speed.' },
    { t: 'pq', q: 'Which three conservation laws do the fundamental principles of aerodynamics come from?', o: [
      ['Mass, momentum and energy', 1, 'Continuity, Bernoulli (momentum), and the energy equation.'],
      ['Mass, lift and drag', 0, 'Lift and drag are results.'],
      ['Pressure, density and temperature', 0, 'Those are point properties.'],
      ['Mass, weight and volume', 0, 'Not conservation laws of a flow.'],
    ], why: 'They hold at every point (locally) and across the whole flow field (globally).' },
  ];

  ASL.drill({ name: 'fund', Q, TOPICS, html: F.html, mockSize: 12 });
})();
