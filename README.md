# ASEN 2502 interactive labs

Three interactive explainers for an intro to aeronautics course (ASEN 2502), linked from each other's top nav:

- **Stability Lab** (`index.html`): static and dynamic aircraft stability, with a focus on
  lateral-directional (roll/yaw) behavior, plus longitudinal trim.
- **Lift & Drag Lab** (`aero.html`): aerodynamic forces and coefficients, boundary layers,
  separation and airfoil drag, finite wings and the aircraft drag polar.
- **Performance & Structures Lab** (`perf.html`): SLUF thrust and power curves, propulsion
  systems and models, power-off glide, aircraft loads, wing and fuselage structure,
  aeroelasticity and materials.

Open any of the three files in a modern browser. There is no build step and no dependencies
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
- `css/styles.css` – theme (light and dark) and layout
- `js/util.js` – canvas/animation loop, charts, linear-algebra helpers
- `js/plane3d.js` – small flat-shaded 3D airplane renderer
- `js/model.js` – lateral-directional model, simulation and mode identification
- `js/trim.js` – trim diagram explorer using the ASEN 2502 equation-sheet model
- `js/*.js` – one script per interactive section
