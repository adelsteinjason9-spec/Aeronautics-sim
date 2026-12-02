# ASEN 2502 interactive labs

Six interactive explainers and a cumulative review page for an intro to aeronautics course (ASEN 2502),
linked from each other's top nav:

- **Final Review** (`final.html`): one mixed mock-final drill that merges every lab's question bank
  (about 250 questions in eight topics, in the exam's formats), a short list of the concepts missed on
  Exam 1, a study plan, and exam-style workout practice (twelve short and four long calculation problems
  with typed answers checked to 0.6% and hidden worked solutions, `js/final/workout.js`). Banks register themselves through `ASL.drill`'s collect mode
  (`js/final/collect.js`, merged by `js/final/final.js`); `js/final/bank.js` adds the lift and drag,
  stability, and performance and structures questions.
- **Fundamentals Lab** (`fund.html`): point properties and units, the standard atmosphere and density
  altitude, flow-field definitions and regimes, continuity and Bernoulli with a stream-tube explorer,
  Practice Set 1 problems 1–3 and the lecture examples solved, and a 66-question exam-style drill.
- **Stability Lab** (`index.html`): static and dynamic aircraft stability, with a focus on
  lateral-directional (roll/yaw) behavior, plus longitudinal trim.
- **Lift & Drag Lab** (`aero.html`): aerodynamic forces and coefficients, boundary layers,
  separation and airfoil drag, finite wings and the aircraft drag polar.
- **Performance & Structures Lab** (`perf.html`): SLUF thrust and power curves, propulsion
  systems and models, power-off glide, aircraft loads, wing and fuselage structure,
  aeroelasticity and materials.
- **Range & Climb Lab** (`range.html`): fuel flow, where to fly for range and endurance, the
  range and endurance equations, climb angle and rate, ceilings, energy height and specific
  excess power, all nine Practice Set 2 problems solved, and a 48-question concept drill.
- **High-Speed & Takeoff Lab** (`speed.html`): flow regimes and the area–velocity relationship,
  shock waves and expansion fans, critical Mach number and drag divergence, supersonic airfoils
  and wings, area ruling, the aerodynamic-center shift, takeoff and landing performance,
  high-lift devices, propulsion fundamentals, and an 87-question exam-style drill.

Open any of the seven pages in a modern browser. There is no build step and no dependencies
(fonts load from Google Fonts when online and fall back to system fonts offline).

## Stability Lab

| Section | What you can do |
| --- | --- |
| Axes | 3D airplane showing the x/y/z body axes, the moments L/M/N, and the control surface that drives each rotation. Drag to orbit. |
| Static vs dynamic | Ball-on-a-track model of `I·θ̈ + c·θ̇ + k·θ = 0`. Change stiffness (static stability) and damping (dynamic stability). |
| Pitch | Move the CG and tail size; see the neutral point, static margin, the Cm–α curve and a gust response. |
| Trim | Free-body diagram, the equation-sheet derivation of the trim line (intercept C_M0 and slope ∂C_M,cg/∂α), a trim-diagram explorer with every course parameter, live equation trace (slope → NP → SM → C_M0 → α_e → C_L → V_trim) and “what happens if” buttons, plus a guide to reading trim diagrams and NACA airfoil charts. |
| Worked problems | ASEN 2502 Practice Set 1 problems 10–12 (Cessna 172 stability and trim, Sopwith Camel tail volume coefficients) solved step by step. |
| Yaw | Top view in sideslip: fin vs fuselage side forces, Cnβ, and a “let go” weathervane response. |
| Roll | Rear view: how bank creates sideslip and how dihedral, wing position and sweep turn that into a restoring rolling moment. |
| Cross-coupling | Cause → effect matrix for the lateral-directional derivatives (Clβ, Cnβ, Clp, Cnp, Clr, Cnr, aileron, rudder). |
| Modes | Roll subsidence, spiral and Dutch roll explained. |
| Design lab | Set dihedral, sweep, wing position, fin size and a yaw damper; disturb the airplane and watch a chase view, time histories, eigenvalues and a spiral/Dutch-roll stability map. |
| Design features | How dihedral, anhedral, high/low wing, sweep, fin size, ventral/dorsal fins, T-tails and yaw dampers affect each mode. |
| Quiz and cheat sheet | Scenario questions and a sign/mode reference. |

### About the model

The design lab integrates the linearized lateral-directional equations
(sideslip β, roll rate p, yaw rate r, bank φ) with RK4. Baseline dimensional derivatives
are loosely based on a Navion-class light airplane (Nelson, *Flight Stability and
Automatic Control*). The sliders change the derivatives using rules of thumb
(e.g. a high wing ≈ +3° of effective dihedral, ~1° per 7° of sweepback, fin area scales
Cnβ and Cnr), so the trends are faithful and the exact numbers are illustrative.
Eigenvalues come from the characteristic polynomial (Faddeev–LeVerrier) solved with
Durand–Kerner. Handling-quality thresholds follow MIL-F-8785C (Class I, Category B, Level 1).

## Lift & Drag Lab

| Section | What you can do |
| --- | --- |
| Smoke tunnel | Joukowski airfoil in potential flow with surface pressure arrows; switch between ideal and real flow and between lift/drag and normal/axial components. |
| Force frames | The four forces and their reference directions; body vs wind frame. |
| CP vs AC | Center of pressure vs aerodynamic center, x_cp = x_ac − c_m,ac/c_l, for symmetric and cambered sections. |
| Coefficients | C_L needed for level flight vs airspeed, and a Reynolds/Mach similarity check for a scale-model tunnel test. |
| Airfoil charts | Lift curve (with c_m,c/4) and drag polar fits for NACA 0009, 2412, 4412, 23012 and 65-210 at three Reynolds numbers, with skin friction vs pressure drag shaded. |
| Boundary layers | Flat-plate boundary layer in air or water, English or SI: Re, transition point, thickness and skin-friction coefficients. |
| Separation | Adverse pressure gradient, separation point, lift curve and drag split for turbulent vs laminar boundary layers; bluff vs streamlined drag; the golf-ball drag crisis. |
| Finite wings | Downwash and induced drag, 2-D vs 3-D lift curves, and a planform explorer (taper, aspect ratio, washout) with the lift distribution, span efficiency and where the wing stalls first. |
| Drag polar | Wing vs whole-aircraft polars, the drag breakdown, and an explorer with the (L/D)max tangent and drag vs airspeed for seven aircraft. |
| Worked problems | Practice Set 1 problems 4–9 and the lecture examples, each with a button that loads it into the matching explorer. |
| Quiz and cheat sheet | Concept questions and an equation reference. |

### About the models

Standard atmosphere values come from the course data package tables (two digit slips in
the source, μ at 13,000 ft and ρ at 69,000 ft, are corrected). Airfoil curves are smooth fits
to the NACA charts; the stall uses a Kirchhoff/Beddoes–Leishman separation point. Lift
distributions use Schrenk's approximation and span efficiency the Nita & Scholz (2012) fit.
Boundary-layer numbers use the flat-plate results with Re_cr = 5×10⁵. The trends are right;
read the real charts for homework numbers.

## Performance & Structures Lab

| Section | What you can do |
| --- | --- |
| Demonstrator | Thrust or power required and available vs airspeed for a Cessna 172, T-38, CRJ-200 or C-295; change altitude, weight, throttle and configuration, and freeze curves to compare. V<sub>min</sub>, V<sub>max</sub>, L/D<sub>max</sub>, P<sub>R,min</sub> and maximum excess thrust and power are marked. |
| SLUF | Free-body diagram with flight path and thrust angles, solving the 2-D steady-flight equations. |
| Thrust and power required | T<sub>R</sub> built from parasite and lift-dependent drag, linked to the drag polar; P<sub>R</sub> with the tangent from the origin and the backside of the power curve. |
| Engine types | Animated cross-sections of six engine types, a same-thrust mass-flow comparison (propulsive efficiency), the cycle comparison table and design Mach ranges. |
| Propulsion models | Prop, turbojet/turbofan and afterburning thrust and power available vs airspeed and altitude. |
| Glide | Sink-rate hodograph, glide angle, range and minimum sink from the drag polar. |
| Loads | Transport and fighter critical loads, FAR 23 load factor limits and a V-n diagram with a level-turn probe. |
| Construction and wing structure | Truss, monocoque and semi-monocoque fuselages; a wing-box cross-section showing which parts carry bending, shear, torsion and air pressure; a bending beam view and a load-path walkthrough. |
| Span loading | Lift minus wing, fuel and engine weight along the half span, with shear and bending diagrams in flight and while taxiing. |
| Aeroelasticity | Aileron reversal vs torsional stiffness, and a pitch-plunge flutter simulator with a mass-balance slider. |
| Materials | Specific strength vs specific stiffness for aerospace metals, composites and woods, plus the 747 → 787 material shift. |
| Worked problems, quiz, cheat sheet | The lecture examples solved, concept questions, and the notetaker fill-ins. |

### About the models

Performance uses the lecture's SLUF equations and simplified propulsion models with the data
package atmosphere. The CRJ-200 and C-295 drag polars are estimates. Engine speed ranges and
critical-load lists follow Raymer. The span-loading demo is an illustrative transport; the
reversal demo is a typical-section model; the flutter demo is a 2-DOF typical section with
quasi-steady Theodorsen aerodynamics. Material properties are typical handbook values.

## Range & Climb Lab

| Section | What you can do |
| --- | --- |
| Mission explorer | Thrust or power required and available for the seven Practice Set 2 aircraft (Cirrus Vision Jet, P-3C, P-8A, Cessna 180, A380, Dash 8 Q400, Ventus 2), each in the units its problem uses. The minimum-power, L/D<sub>max</sub> and C<sub>L</sub><sup>1/2</sup>/C<sub>D</sub> speeds are marked and labelled by what they are for (endurance, range, glide). A fuel-economy view plots time and distance per unit of fuel against airspeed. |
| Fuel flow | TSFC and SFC, thrust available vs thrust in use, and the unit conversions that go wrong. |
| Where to fly | The three drag-polar conditions as a speed ladder, and the jet / prop / glider table that follows from them. |
| Range and endurance | The four equation-sheet forms; range or endurance against cruise altitude for the max-endurance and max-range strategies; what altitude, L/D and SFC do to each. |
| Climb | Free-body diagram, rate of climb against airspeed with best-rate and best-angle speeds, and best rate of climb against altitude with the absolute and service ceilings. |
| Energy | A redrawn F-16C P<sub>s</sub> chart with energy-height lines, lettered points A–J and a movable probe that reports He, P<sub>s</sub>, and whether the point is sustainable and reachable. |
| Worked problems | Practice Set 2 problems 1–9 as given / equations / solve / answer, each with a button that loads it into the matching explorer. |
| Concept drill | 48 questions (31 pick-one, 17 select-all) with a reason for every option, topic filters and a retry-missed pass. |
| Cheat sheet | What the equation sheet gives, what it does not (which C<sub>L</sub> to use), and a routine for range and endurance problems. |

### About the models

Aircraft data are the values given in Practice Set 2, with the equation sheet's simplified
propulsion models and the data package atmosphere and conversion factors (1 kt = 1.69 ft/s,
1 hp = 550 ft·lb/s, 1 nmi = 6,076 ft). Range and endurance assume constant altitude and constant
C<sub>L</sub>. C<sub>L,max</sub> is not given in the practice set, so the stall shading uses assumed
values. The constant-C<sub>D0</sub> drag polar has no compressibility drag, and the page flags results
above about M 0.85 (the A380 problem's best-range speed comes out at M 1.03). The F-16C chart was
traced from the practice-set figure (courtesy Dr. Steve Brandt, USAF Academy); P<sub>s</sub> between
contours is interpolated by distance, so readings are estimates.

## High-Speed & Takeoff Lab

| Section | What you can do |
| --- | --- |
| Mach waves | Pressure waves from a moving source: running ahead below Mach 1, piling into a Mach cone above it. The five flow regimes, the speed of sound at altitude and the Mach angle. |
| Area–velocity | A duct that shrinks or grows, with a subsonic or supersonic inlet: velocity, pressure, density and temperature changes from quasi-1-D isentropic flow. |
| Shocks and fans | Diagrams of an oblique shock, an expansion fan and a bow shock, with what each does to the flow properties. |
| Transonic | Drag against Mach number with M<sub>crit</sub> and M<sub>dd</sub>, and an airfoil showing the supersonic pocket, shock and separation. Thickness, sweep (aft or forward), lift coefficient and a supercritical section all move the curve. |
| Supersonic airfoils | Flat plate or diamond wedge: the shock or expansion fan at every corner, the pressure on every surface, and how the pattern changes when α passes the wedge half-angle. |
| Supersonic wings | Top view of a swept wing and its Mach cone: subsonic or supersonic leading edge. |
| Area rule, a.c. shift | Area-distribution sketch; the aerodynamic center moving from c/4 to c/2 with Mach tuck, trim drag and the fuel-transfer fix. |
| Takeoff and landing | Ground roll from the lecture model for a propeller trainer or a jet airliner: weight, density altitude, C<sub>L,max</sub>, thrust, drag and runway surface. Takeoff profile, balanced field length and ground effect. |
| High-lift devices | Lift curve with any flap type, deflection and a slat: c<sub>l,max</sub>, α<sub>stall</sub> and α<sub>L=0</sub> against the clean section. |
| Propulsion fundamentals | Thrust and power producers; a propeller blade's velocity triangle, the pitch needed from hub to tip and the helical tip Mach number; efficiency against advance ratio for fixed-pitch and constant-speed propellers; a labelled turbojet with what each component does. |
| Exam-style drill | 87 questions as multiple choice, multiple answer, true or false and hot spot (click a part of a wing section or a component of a turbojet), with a reason for every option and a 12-question mock quiz. |
| Notetaker and cheat sheet | Fill-ins for the takeoff and Propulsion 1 notetakers, and a one-screen summary per lecture. |

### About the models

Content follows the Transonic Flight, Supersonic Flight, and Takeoff, Landing and High Lift Devices
notetakers. M<sub>dd</sub> uses Korn's equation with simple sweep theory and the drag rise Lock's
fourth-power law; the supersonic airfoil uses linear (Ackeret) theory for pressures and the oblique-shock
θ–β–M relation for shock angles; the ground roll uses the lecture's constant-force model with
representative aircraft numbers; the flap, slat and propeller demos are teaching models. All show
trends, not certified numbers.

## Files

- `index.html` – Stability Lab page structure and text
- `aero.html` – Lift & Drag Lab page structure and text
- `css/aero.css` – Lift & Drag Lab colors and components (loads after `styles.css`)
- `js/aero/data.js` – atmosphere tables, airfoil section models, aircraft drag polars
- `js/aero/*.js` – one script per Lift & Drag Lab section
- `perf.html` – Performance & Structures Lab page structure and text
- `css/perf.css` – Performance & Structures Lab colors and components (loads after `styles.css`)
- `js/perf/model.js` – shared aircraft presets and the thrust/power required and available model
- `js/perf/*.js` – one script per Performance & Structures Lab section (it also uses `js/aero/data.js` for the atmosphere)
- `range.html` – Range & Climb Lab page structure and text
- `css/range.css` – Range & Climb Lab colors and components (loads after `styles.css` and `perf.css`)
- `js/range/model.js` – Practice Set 2 aircraft, unit systems, required/available model, range and endurance equations
- `js/range/*.js` – one script per Range & Climb Lab section (`quiz.js` holds the concept drill questions)
- `speed.html` – High-Speed & Takeoff Lab page structure and text
- `css/speed.css` – High-Speed & Takeoff Lab colors and components (loads after `styles.css`, `perf.css` and `range.css`)
- `js/speed/*.js` – one script per group of sections (`flow.js` holds the shared compressible-flow helpers, `quiz.js` the questions)
- `js/drill.js` – shared quiz engine: multiple choice, multiple answer, true or false, hot spot, topic filters, retry missed, mock quiz
- `css/styles.css` – theme (light and dark) and layout
- `js/util.js` – canvas/animation loop, charts, linear-algebra helpers
- `js/plane3d.js` – small flat-shaded 3D airplane renderer
- `js/model.js` – lateral-directional model, simulation and mode identification
- `js/trim.js` – trim diagram explorer using the ASEN 2502 equation-sheet model
- `js/*.js` – one script per interactive section
