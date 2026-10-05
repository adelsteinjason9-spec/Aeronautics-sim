# Aircraft Stability Lab

An interactive explainer for static and dynamic aircraft stability, with a focus on
lateral-directional (roll/yaw) behavior. Built for an intro to aeronautics course.

Open `index.html` in any modern browser. There is no build step and no dependencies
(fonts load from Google Fonts when online and fall back to system fonts offline).

## What's inside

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

## About the model

The design lab integrates the linearized lateral-directional equations
(sideslip β, roll rate p, yaw rate r, bank φ) with RK4. Baseline dimensional derivatives
are loosely based on a Navion-class light airplane (Nelson, *Flight Stability and
Automatic Control*). The sliders change the derivatives using rules of thumb
(e.g. a high wing ≈ +3° of effective dihedral, ~1° per 7° of sweepback, fin area scales
Cnβ and Cnr), so the trends are faithful and the exact numbers are illustrative.
Eigenvalues come from the characteristic polynomial (Faddeev–LeVerrier) solved with
Durand–Kerner. Handling-quality thresholds follow MIL-F-8785C (Class I, Category B, Level 1).

## Files

- `index.html` – page structure and text
- `css/styles.css` – theme (light and dark) and layout
- `js/util.js` – canvas/animation loop, charts, linear-algebra helpers
- `js/plane3d.js` – small flat-shaded 3D airplane renderer
- `js/model.js` – lateral-directional model, simulation and mode identification
- `js/trim.js` – trim diagram explorer using the ASEN 2502 equation-sheet model
- `js/*.js` – one script per interactive section
