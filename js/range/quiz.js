/* Concept drill for the Range & Climb Lab: single-answer and select-all questions with a reason for
   every option, topic filters and a "retry missed" pass. Also wires the worked-problem "Open in…" buttons. */
(function () {
  'use strict';
  const R = window.ASL.range;

  /* ---------- worked-problem buttons: data-load="kind:spec" ---------- */
  const LOADERS = { ex: 'loadEx', br: 'loadBr', cl: 'loadCl', en: 'loadEn' };
  for (const b of document.querySelectorAll('[data-load]')) {
    b.addEventListener('click', () => {
      const i = b.dataset.load.indexOf(':'), fn = R[LOADERS[b.dataset.load.slice(0, i)]];
      if (fn) fn(b.dataset.load.slice(i + 1));
    });
  }

  const list = document.getElementById('quiz-list');
  if (!list) return;
  const TOPICS = { curves: 'Required & available', fuel: 'Fuel flow & units', range: 'Range & endurance', glide: 'Glide', climb: 'Climb & ceilings', energy: 'Energy & P_s' };

  /* o: [text, 1 if correct else 0, why]. multi: true = select all that apply. */
  const Q = [
    /* ---------------- required & available ---------------- */
    { t: 'curves', multi: true, q: 'At the speed for (L/D)_max in SLUF, which statements are true?', o: [
      ['Thrust required is at its minimum', 1, 'T_R = W/(L/D), so the largest L/D gives the smallest T_R.'],
      ['Parasite drag equals drag due to lift', 1, 'Minimum drag is where C_{D0} = kC_L².'],
      ['Power required is at its minimum', 0, 'Minimum P_R is at a lower speed, where kC_L² = 3C_{D0}. At L/D_max the P_R curve is still falling as you slow down.'],
      ['A straight line from the origin is tangent to the P_R curve here', 1, 'The slope of a line from the origin is P_R/V = T_R. The shallowest such line is the tangent, and the smallest T_R is at L/D_max.'],
      ['Its true airspeed is the same at every altitude', 0, 'The C_L is the same at every altitude, but V = √(2W/(ρSC_L)) grows as ρ falls.'],
    ], why: 'L/D_max is a property of the drag polar: one C_L, where the two kinds of drag are equal. It is the bottom of the thrust curve and the tangent point on the power curve.' },
    { t: 'curves', q: 'Same airplane, same weight, higher altitude. What happens to minimum thrust required and the speed where it occurs?', o: [
      ['T_R,min is unchanged; the speed for it increases', 1, 'T_R,min = W/(L/D)_max has no density in it. The C_L is fixed, so V ∝ 1/√ρ goes up. The curve slides to the right.'],
      ['Both increase', 0, 'The speed increases, but the minimum drag does not: (L/D)_max depends only on C_{D0} and k.'],
      ['T_R,min decreases because the air is thinner', 0, 'Thinner air lowers q at a given speed, but the airplane has to fly faster to keep L = W and ends up at the same q, the same C_L and the same drag.'],
      ['Neither changes', 0, 'The minimum is unchanged, but it moves to a higher true airspeed.'],
    ], why: 'Altitude slides the thrust-required curve sideways without lifting its lowest point.' },
    { t: 'curves', q: 'Same change again (higher altitude, same weight). What happens to minimum power required?', o: [
      ['It increases', 1, 'P_R = T_{R}·V. At the minimum-power C_L the drag is what it was, but the speed is higher by √(ρ_low/ρ_high), so the power is higher by the same factor.'],
      ['It is unchanged', 0, 'Thrust required at a given C_L is unchanged. Power is not, because power is thrust times a speed that went up.'],
      ['It decreases', 0, 'Thin air does not make flight cheaper in power: the same drag at a higher speed costs more power.'],
      ['It depends on the engine type', 0, 'Power required belongs to the airframe (drag × speed). The engine only sets power available.'],
    ], why: 'Altitude leaves T_R,min alone but raises P_R,min. This is one reason propeller airplanes lose endurance at altitude.' },
    { t: 'curves', multi: true, q: 'An airplane burns fuel and gets lighter at the same altitude. Which of these go DOWN?', o: [
      ['Minimum thrust required', 1, 'T_R,min = W/(L/D)_max is proportional to W.'],
      ['The speed for (L/D)_max', 1, 'V = √(2W/(ρSC_L)) at the same C_L, so V ∝ √W.'],
      ['(L/D)_max itself', 0, '(L/D)_max = 1/(2√(kC_{D0})). Weight is not in it.'],
      ['Minimum power required', 1, 'P_R,min = T_{R}·V ∝ W·√W = W^{3/2}.'],
      ['The C_L for (L/D)_max', 0, 'C_L = √(C_{D0}/k) comes from the drag polar alone.'],
    ], why: 'Weight moves the curves down and left. It never changes the best L/D or the C_L where it happens.' },
    { t: 'curves', q: 'In the course’s propeller model, power available at one altitude is constant with airspeed. If the airspeed doubles, thrust available…', o: [
      ['halves', 1, 'T_A = P_A/V.'],
      ['doubles', 0, 'That is how a jet’s power available behaves (P_A = T_{A}V), not a propeller’s thrust.'],
      ['stays the same', 0, 'Constant thrust with speed is the jet model. For a propeller it is the power that stays constant.'],
      ['drops to a quarter', 0, 'T_A ∝ 1/V, not 1/V².'],
    ], why: 'Props: constant power, thrust falls as 1/V. Jets: constant thrust, power rises with V.' },
    { t: 'curves', multi: true, q: 'Which are true of a non-afterburning jet in the course’s model?', o: [
      ['At one altitude, T_A is the same at every airspeed', 1, 'That is the model: T_A,alt = T_A,SL(ρ_alt/ρ_SL), with no V in it.'],
      ['P_A grows linearly with airspeed', 1, 'P_A = T_{A}V with T_A constant.'],
      ['T_A falls with altitude in proportion to air density', 1, 'Less dense air means less mass flow through the engine.'],
      ['T_A depends on the airplane’s weight', 0, 'Thrust available is an engine property. Weight changes thrust required.'],
      ['P_A is constant with airspeed', 0, 'That is the propeller model.'],
    ], why: 'Available curves belong to the engine; required curves belong to the airframe and its weight.' },
    { t: 'curves', q: 'A jet’s engines can produce 1,367 lb at 10,000 ft. Its drag at 200 kt there is 585 lb. In SLUF at 200 kt, how much thrust are the engines producing?', o: [
      ['585 lb', 1, 'SLUF means T = D. The pilot throttles back until thrust equals drag.'],
      ['1,367 lb', 0, 'That is thrust available at full throttle. Using all of it at 200 kt leaves 782 lb of excess thrust, so the airplane would accelerate or climb.'],
      ['782 lb', 0, 'That is the excess thrust T_A − T_R, the part not being used in level flight.'],
      ['1,952 lb', 0, 'Thrust and drag oppose each other. They do not add.'],
    ], why: 'Thrust available is a limit, not what the engine is doing. In steady level flight the thrust in use is the thrust required.' },
    { t: 'curves', multi: true, q: 'At full throttle the available and required curves cross at some speed. At that speed…', o: [
      ['Excess power is zero', 1, 'Crossing means P_A = P_R.'],
      ['The airplane can hold steady level flight but cannot climb', 1, 'No excess power means no rate of climb. The right-hand crossing is V_max.'],
      ['Both T_A = T_R and P_A = P_R hold', 1, 'Multiply T_A = T_R by V and you get P_A = P_R. The thrust curves and the power curves cross at the same speeds.'],
      ['L/D is at its maximum', 0, 'L/D_max is the bottom of the T_R curve. Where the engine curve happens to cross has nothing to do with it.'],
      ['Rate of climb is at its maximum', 0, 'Best climb is where the gap between the power curves is largest. At a crossing the gap is zero.'],
    ], why: 'Crossings are the level-flight speed limits. Gaps are climb performance.' },
    { t: 'curves', q: 'Why is the speed for minimum power required lower than the speed for minimum drag?', o: [
      ['Power is drag × speed. Slowing below V_{L/D} raises drag a little but lowers V more, so power keeps falling until drag due to lift is 3× parasite drag', 1, 'd(DV)/dV = 0 gives kC_L² = 3C_{D0}, at V ≈ 0.76V_{L/D}.'],
      ['Drag keeps falling as you slow down below V_{L/D}', 0, 'Drag rises below V_{L/D}. Power still falls for a while because V is dropping faster than D is rising.'],
      ['The engine makes more power at low speed', 0, 'Power required is an airframe quantity. The engine is not in it.'],
      ['C_L is smaller at lower speed', 0, 'C_L is larger at lower speed: C_L = W/(qS).'],
    ], why: 'The V³ in the parasite power term skews the power curve’s minimum toward low speed.' },
    { t: 'curves', q: 'A piston engine is rated at 300 shp at sea level with η_p = 0.8. At 10,000 ft (σ = 0.739), what is P_A?', o: [
      ['About 97,500 ft·lb/s (177 hp)', 1, '0.8 × 300 × 550 × 0.739.'],
      ['About 132,000 ft·lb/s (240 hp)', 0, 'That is η_p × P_shaft at sea level. The density ratio is missing.'],
      ['About 122,000 ft·lb/s (222 hp)', 0, 'That applies σ but forgets the propeller efficiency.'],
      ['About 177 ft·lb/s', 0, '177 is the answer in horsepower. In ft·lb/s you multiply by 550.'],
    ], why: 'Three factors every time: propeller efficiency, density ratio, and 550 ft·lb/s per horsepower.' },

    /* ---------------- fuel flow & units ---------------- */
    { t: 'fuel', q: 'A jet engine has TSFC c_t = 0.5 /hr. That means…', o: [
      ['Every pound of thrust it is producing costs 0.5 lb of fuel per hour', 1, 'c_t = Ẇ_f/T. The “per hour” is (lb of fuel per hour) per (lb of thrust).'],
      ['It burns 0.5 lb of fuel per hour for each horsepower', 0, 'That is how a propeller engine’s SFC (c = Ẇ_f/P) is defined: fuel flow per unit power.'],
      ['It burns half of its fuel every hour', 0, 'c_t is a rate per unit thrust, not a fraction of the tank.'],
      ['It burns 0.5 lb of fuel per mile', 0, 'There is no distance in TSFC. Fuel per mile is Ẇ_f/V, which is what the range analysis works out.'],
    ], why: 'Jets: fuel flow follows thrust. Props: fuel flow follows power. Everything in range and endurance comes from that.' },
    { t: 'fuel', multi: true, q: 'Which statements about fuel flow in SLUF are true?', o: [
      ['For a jet, fuel flow = c_t × drag', 1, 'Ẇ_f = c_{t}T and in SLUF T = D.'],
      ['For a propeller airplane, fuel flow = c × shaft power = c·DV/η_p', 1, 'The shaft has to supply P_R/η_p, because the propeller loses some.'],
      ['A jet’s cruise fuel flow is c_t × thrust available', 0, 'Only at full throttle. In cruise the engine is throttled back to T = D.'],
      ['At the same speed and altitude, a heavier airplane burns fuel faster', 1, 'More weight needs more C_L, which adds drag due to lift, which needs more thrust.'],
      ['A jet burns the least fuel per hour at its minimum-power speed', 0, 'A jet’s fuel flow follows thrust, so the least fuel per hour is at minimum thrust: L/D_max. Minimum power is the propeller answer.'],
    ], why: 'Fuel flow follows what the engine is actually asked to produce in level flight: drag for a jet, drag × speed for a prop.' },
    { t: 'fuel', q: 'c_t = 0.5 /hr, and you want range in feet from the jet range equation (ρ in slug/ft³, S in ft², W in lb). What do you do with c_t?', o: [
      ['Divide by 3,600 to get 1.39×10⁻⁴ per second', 1, 'Everything else is in feet, pounds and seconds, so c_t must be per second.'],
      ['Multiply by 3,600', 0, 'That converts the wrong way: per hour to per second is a division.'],
      ['Nothing: leave it per hour', 0, 'Then the answer is 3,600 times too small. (For endurance alone, per hour is fine: the answer just comes out in hours.)'],
      ['Multiply by 550', 0, '550 converts horsepower. There is no power in TSFC.'],
    ], why: 'Range mixes speed (per second) with fuel rate, so the SFC has to be per second. Endurance does not.' },
    { t: 'fuel', q: 'A turboprop has c = 0.60 lb/(hp·hr). For the propeller range equation with range in feet, c becomes…', o: [
      ['0.60 ÷ (550 × 3,600) = 3.03×10⁻⁷ per ft', 1, 'Horsepower becomes 550 ft·lb/s and hours become 3,600 s: lb/((ft·lb/s)·s) = 1/ft.'],
      ['0.60 ÷ 3,600', 0, 'That fixes the hours but leaves horsepower in the units.'],
      ['0.60 × 550 ÷ 3,600', 0, 'Horsepower is in the denominator of c, so the 550 divides.'],
      ['0.60 ÷ 550', 0, 'That fixes the horsepower but leaves hours.'],
    ], why: 'η_p/c then has units of feet, and the rest of the prop range equation is unitless.' },

    /* ---------------- range & endurance ---------------- */
    { t: 'range', q: 'A jet must stay airborne as long as possible on a fixed amount of fuel. It should fly at…', o: [
      ['(L/D)_max, the minimum thrust-required speed', 1, 'A jet’s fuel flow is c_t × thrust, so the least fuel per hour is at the least drag.'],
      ['The minimum power-required speed', 0, 'That is the propeller answer, because a prop’s fuel flow follows power.'],
      ['The speed where C_L^{1/2}/C_D is largest', 0, 'That is the jet’s best-range speed: faster, more distance per pound, but more pounds per hour.'],
      ['V_max', 0, 'Full thrust is the highest fuel flow there is.'],
    ], why: 'Endurance = least fuel per hour. For a jet that is minimum thrust.' },
    { t: 'range', q: 'A propeller airplane wants the most distance from its fuel. It should fly at…', o: [
      ['(L/D)_max', 1, 'Fuel per unit distance is Ẇ_f/V ∝ P_R/V = T_R, so minimum drag gives the most distance per pound.'],
      ['The minimum power-required speed', 0, 'That gives the most time aloft (endurance), but it is slow, so it covers less ground per pound.'],
      ['The speed where C_L^{1/2}/C_D is largest', 0, 'That is the jet range condition.'],
      ['Just above the stall speed', 0, 'Drag due to lift is huge there. Both range and endurance suffer.'],
    ], why: 'Range = least fuel per mile. For a prop that is minimum thrust required, the same condition as a glider’s best glide.' },
    { t: 'range', q: 'At a jet’s maximum-range condition, how do parasite drag and drag due to lift compare?', o: [
      ['Parasite drag is three times drag due to lift (C_{D0} = 3kC_L²)', 1, 'Maximizing C_L^{1/2}/C_D gives kC_L² = C_{D0}/3.'],
      ['They are equal', 0, 'Equal is (L/D)_max: jet endurance, prop range, best glide.'],
      ['Drag due to lift is three times parasite drag', 0, 'That is minimum power required: prop endurance, minimum sink.'],
      ['Drag due to lift is zero', 0, 'That would need zero lift.'],
    ], why: 'The three conditions are a ladder: induced = 3× parasite (slow), equal (middle), parasite = 3× induced (fast).' },
    { t: 'range', multi: true, q: 'Select every correct pairing of goal and condition.', o: [
      ['Jet, maximum endurance → (C_L/C_D)_max', 1, 'Least thrust, least fuel per hour.'],
      ['Propeller, maximum endurance → (C_L^{3/2}/C_D)_max', 1, 'Least power, least fuel per hour.'],
      ['Jet, maximum range → (C_L^{1/2}/C_D)_max', 1, 'Largest V/T_R: most distance per pound of fuel.'],
      ['Propeller, maximum range → (C_L/C_D)_max', 1, 'Largest V/P_R = 1/T_R.'],
      ['Glider, maximum glide range → (C_L^{3/2}/C_D)_max', 0, 'That is minimum sink (longest time aloft). Glide range is h·(L/D), so it wants (L/D)_max.'],
      ['Jet, maximum range → (C_L/C_D)_max', 0, 'That is the jet’s endurance condition. A jet goes farther by flying faster than that.'],
    ], why: 'Going from endurance to range always moves one step faster, and a jet sits one step faster than a prop.' },
    { t: 'range', q: 'For one airplane at one weight and altitude, order these speeds from slowest to fastest.', o: [
      ['Minimum power → (L/D)_max → (C_L^{1/2}/C_D)_max', 1, 'The C_L values are √(3C_{D0}/k), √(C_{D0}/k) and √(C_{D0}/3k). Bigger C_L means slower: the speeds are 0.76, 1.00 and 1.32 times V_{L/D}.'],
      ['(L/D)_max → minimum power → (C_L^{1/2}/C_D)_max', 0, 'Minimum power is slower than (L/D)_max, not faster.'],
      ['(C_L^{1/2}/C_D)_max → (L/D)_max → minimum power', 0, 'That is fastest to slowest.'],
      ['They are all the same speed', 0, 'Each maximizes a different ratio, so each has a different C_L.'],
    ], why: 'V ∝ 1/√C_L. Each step multiplies C_L by 1/√3 and the speed by 3^{1/4} ≈ 1.32.' },
    { t: 'range', multi: true, q: 'A jet cruises at a higher altitude with the same weight, the same TSFC and its best-range C_L. Which are true?', o: [
      ['Its range is longer', 1, 'R ∝ √(1/ρ). Thinner air, more range.'],
      ['Its endurance is longer', 0, 'Jet endurance, (1/c_t)(L/D)ln(W_1/W_2), has no density in it.'],
      ['It flies at a higher true airspeed', 1, 'Same C_L in thinner air needs more V.'],
      ['Its drag is the same as at the lower altitude', 1, 'D = W/(L/D) at the same C_L. Same fuel per hour, but more miles per hour.'],
      ['Its L/D is higher', 0, 'L/D at a given C_L comes from the drag polar and does not change with altitude.'],
      ['Its thrust available is lower, which is what eventually stops it going higher', 1, 'T_A falls with σ while T_R stays put.'],
    ], why: 'High altitude gives a jet free speed: the same drag and fuel flow, covered at a higher true airspeed.' },
    { t: 'range', multi: true, q: 'A propeller airplane cruises higher with the same weight, η_p and SFC. Which are true?', o: [
      ['Its maximum range is unchanged', 1, 'R = (η/c)(L/D)ln(W_1/W_2) has no density in it.'],
      ['Its maximum endurance is shorter', 1, 'E ∝ √(2ρS). Thin air means more power required, so more fuel per hour.'],
      ['Its maximum range is longer', 0, 'That is the jet result. For a prop, the extra speed costs exactly as much extra fuel flow.'],
      ['The true airspeed for maximum range is higher', 1, 'Same C_L in thinner air.'],
      ['Its maximum endurance is unchanged', 0, 'That is the jet result.'],
    ], why: 'Altitude helps jet range and hurts prop endurance. It does nothing to jet endurance or prop range.' },
    { t: 'range', q: 'Why do the range and endurance equations contain ln(W_1/W_2) or a difference of square roots, and not just the fuel weight?', o: [
      ['The airplane gets lighter as it burns fuel, so drag and fuel flow keep dropping. Each later pound of fuel buys more than the one before, and adding that up is an integral over weight', 1, 'dt = −dW/Ẇ_f and Ẇ_f depends on W.'],
      ['Air density changes during the cruise', 0, 'The equations assume a constant altitude, so ρ is constant.'],
      ['The engine gets more efficient as the flight goes on', 0, 'The SFC is taken as constant.'],
      ['They are curve fits to flight-test data', 0, 'They are derived by integrating the fuel-flow definition.'],
    ], why: 'W_1 is the weight at the start of the segment and W_2 at the end. The fuel only appears through those two.' },
    { t: 'range', q: 'An airplane weighs 5.0 MN at the start of cruise, including 2.0 MN of usable fuel, and burns 85% of that fuel. What is W_2?', o: [
      ['3.3 MN', 1, '5.0 − 0.85 × 2.0.'],
      ['3.0 MN', 0, 'That burns all of the fuel, not 85% of it.'],
      ['1.7 MN', 0, 'That is the fuel burned. W_2 is what the airplane weighs at the end.'],
      ['4.25 MN', 0, 'That is 85% of the airplane’s weight. The 85% applies to the fuel.'],
    ], why: 'W_2 is always a whole-airplane weight.' },
    { t: 'range', multi: true, q: 'During a constant-altitude, constant-C_L cruise (what the course’s jet range equation assumes), as fuel burns off…', o: [
      ['Airspeed decreases', 1, 'V = √(2W/(ρSC_L)) with ρ and C_L fixed, so V ∝ √W.'],
      ['Thrust required decreases', 1, 'D = W/(L/D) with L/D fixed.'],
      ['L/D changes', 0, 'Constant C_L means constant C_D and constant L/D.'],
      ['The airplane is slowly decelerating, so it is not exactly SLUF, but the deceleration is tiny and SLUF is an excellent approximation at each instant', 1, 'For the A380 problem it is about 58 m/s lost over 13 hours: roughly 0.0001 g.'],
      ['C_L has to increase to hold altitude', 0, 'C_L is held constant on purpose and the speed is allowed to fall. (Holding speed instead would need C_L to decrease as weight drops.)'],
    ], why: 'This is the conceptual question on practice problem 6: quasi-steady flight.' },
    { t: 'range', q: 'Which of these does NOT change a jet’s maximum endurance, according to the course equation?', o: [
      ['Cruise altitude', 1, 'E = (1/c_t)(L/D)ln(W_1/W_2): no ρ.'],
      ['TSFC', 0, 'E ∝ 1/c_t.'],
      ['(L/D)_max', 0, 'E ∝ L/D.'],
      ['The fraction of the weight that is fuel', 0, 'It sets W_1/W_2.'],
    ], why: 'Jet endurance needs a thrifty engine, a slippery airframe and a big fuel fraction. Altitude is free to choose.' },
    { t: 'range', multi: true, q: 'Which changes raise (L/D)_max = 1/(2√(kC_{D0}))?', o: [
      ['A higher aspect ratio', 1, 'k = 1/(πe_{0}AR) goes down.'],
      ['A lower C_{D0}', 1, 'Less parasite drag.'],
      ['A higher Oswald efficiency e_0', 1, 'k goes down.'],
      ['A lower weight', 0, 'Weight changes the speed for (L/D)_max, not its value.'],
      ['A higher altitude', 0, 'Altitude changes the speed for (L/D)_max, not its value.'],
    ], why: 'This is why sailplanes and long-range airplanes have long, slender wings and very clean shapes.' },
    { t: 'range', q: 'Two jets are identical except that one has engines with twice the TSFC. Its maximum range and endurance are…', o: [
      ['Both half as large', 1, 'Both equations have 1/c_t out front.'],
      ['Range is halved, endurance is the same', 0, 'Endurance also has 1/c_t.'],
      ['Both smaller by a factor of √2', 0, 'c_t enters to the first power.'],
      ['The same, because the airframes are identical', 0, 'The airframe sets drag. The engine sets how much fuel that drag costs.'],
    ], why: 'Range and endurance are (engine efficiency) × (aerodynamic efficiency) × (fuel fraction term).' },

    /* ---------------- glide ---------------- */
    { t: 'glide', multi: true, q: 'A sailplane takes on water ballast (heavier, same drag polar). In still air, which are true?', o: [
      ['Its best glide ratio is unchanged', 1, '(L/D)_max does not depend on weight.'],
      ['Its best-glide speed is higher', 1, 'V ∝ √W at the same C_L.'],
      ['Its sink rate at best glide is higher', 1, 'Same angle at a higher speed: V sin θ goes up.'],
      ['Its glide range from a given height is shorter', 0, 'R = h(L/D) is unchanged. It covers the same ground, sooner.'],
      ['Its best glide angle is steeper', 0, 'θ = 1/(L/D) is unchanged.'],
    ], why: 'Ballast buys speed at the same glide angle, which is why racing sailplanes carry it.' },
    { t: 'glide', q: 'To stay airborne as long as possible from a given height in still air, a glider flies at…', o: [
      ['The minimum power-required speed, slower than best glide', 1, 'Sink rate = P_R/W, so least power required is least sink.'],
      ['The (L/D)_max speed', 0, 'That gives the flattest angle and the most distance, but not the lowest sink rate.'],
      ['As slow as possible, right at the stall', 0, 'Below the minimum-power speed the sink rate rises again (the backside of the power curve).'],
      ['Faster than best glide', 0, 'Faster than best glide is worse for both angle and sink rate.'],
    ], why: 'Best glide is about angle (distance). Minimum sink is about rate (time).' },
    { t: 'glide', q: 'A glider with L/D = 39 is 2 km above the ground in still air. About how far can it glide?', o: [
      ['78 km', 1, 'R = h(L/D) = 2 × 39.'],
      ['51 m', 0, 'That divides h by L/D. Range is h times L/D.'],
      ['39 km', 0, 'That would be from 1 km up.'],
      ['19.5 km', 0, 'That divides by 2 instead of multiplying.'],
    ], why: 'L/D = R/h: a glide ratio of 39 means 39 units forward per unit of height lost.' },

    /* ---------------- climb & ceilings ---------------- */
    { t: 'climb', q: 'Steady rate of climb is set by…', o: [
      ['Excess power per unit weight, (P_A − P_R)/W', 1, 'ROC = V sin θ = V(T_A − T_R)/W = (P_A − P_R)/W.'],
      ['Excess thrust per unit weight, (T_A − T_R)/W', 0, 'That is sin θ, the climb angle. Multiply by V to get the rate.'],
      ['Excess lift, (L − W)/W', 0, 'In a steady climb lift is slightly less than weight. Lift does not make an airplane climb steadily; excess thrust does.'],
      ['Thrust-to-weight ratio alone', 0, 'Drag has to come off the thrust first.'],
    ], why: 'Angle ↔ excess thrust. Rate ↔ excess power.' },
    { t: 'climb', q: 'In a steady climb at flight path angle θ, lift is…', o: [
      ['W cos θ, slightly less than the weight', 1, 'Across the flight path: L = W cos θ. Along it: T = D + W sin θ.'],
      ['Greater than the weight', 0, 'L > W would curve the flight path upward (a pull-up), not hold a steady climb.'],
      ['Exactly equal to the weight', 0, 'Only in level flight (θ = 0).'],
      ['W / cos θ', 0, 'That form belongs to a level turn at bank angle φ: L = W/cos φ.'],
    ], why: 'Thrust carries part of the weight in a climb. The wing carries less.' },
    { t: 'climb', multi: true, q: 'For a jet (thrust available roughly constant with speed), which are true?', o: [
      ['The steepest climb angle is at the (L/D)_max speed', 1, 'T_A is flat, so T_A − T_R is largest where T_R is smallest.'],
      ['The best rate of climb is at a speed faster than (L/D)_max', 1, 'P_A = T_{A}V keeps growing with speed, so the biggest gap between the power curves is at a higher speed.'],
      ['Best rate and best angle happen at the same speed', 0, 'Rate is sin θ times V, so the best rate is always at a higher speed than the best angle.'],
      ['The best rate of climb is at the minimum power-required speed', 0, 'That is true for a propeller airplane, whose P_A is flat.'],
      ['At its absolute ceiling it can only fly at the (L/D)_max speed', 1, 'There T_A has fallen until it just touches the bottom of the T_R curve.'],
    ], why: 'Find where the flat curve (thrust for a jet) is farthest above the U-shaped one.' },
    { t: 'climb', multi: true, q: 'For a propeller airplane (power available roughly constant with speed), which are true?', o: [
      ['The best rate of climb is at the minimum power-required speed', 1, 'P_A is flat, so P_A − P_R is largest where P_R is smallest.'],
      ['The steepest climb angle is at a lower speed than the best rate of climb', 1, 'T_A = P_A/V grows as you slow down. In practice the best angle ends up close to the stall.'],
      ['The steepest climb angle is at the (L/D)_max speed', 0, 'That is the jet result, which needs T_A to be flat.'],
      ['At its absolute ceiling, power available equals the minimum power required', 1, 'The flat P_A line has dropped until it just touches the bottom of the P_R curve.'],
      ['Best angle and best rate are at the same speed because P_A is constant', 0, 'Constant P_A fixes the best-rate speed. Angle depends on thrust, which is not constant.'],
    ], why: 'Find where the flat curve (power for a prop) is farthest above the U-shaped one.' },
    { t: 'climb', q: 'T_A = 3,000 lb, T_R = 1,000 lb, W = 10,000 lb. The steady climb angle is…', o: [
      ['sin⁻¹(0.2) ≈ 11.5°', 1, 'θ = sin⁻¹((T_A − T_R)/W) = sin⁻¹(2,000/10,000).'],
      ['sin⁻¹(0.3) ≈ 17.5°', 0, 'That uses T_A/W and forgets to subtract the drag.'],
      ['20°', 0, '0.2 is sin θ, not the angle.'],
      ['sin⁻¹(0.1) ≈ 5.7°', 0, 'That uses T_R/W.'],
    ], why: 'Excess thrust over weight is the sine of the climb angle.' },
    { t: 'climb', q: 'The service ceiling is…', o: [
      ['The altitude where the best rate of climb has dropped to 100 ft/min', 1, 'A practical limit: above it, climbing takes too long to be useful.'],
      ['The altitude where the best rate of climb is zero', 0, 'That is the absolute ceiling, which takes forever to reach.'],
      ['The highest altitude reached in a zoom climb', 0, 'A zoom trades speed for height and is not a steady climb.'],
      ['The altitude where the cabin can no longer be pressurized', 0, 'Ceilings in this course are performance limits.'],
    ], why: 'Absolute ceiling: ROC = 0. Service ceiling: ROC = 100 ft/min.' },
    { t: 'climb', q: 'Why does the best rate of climb fall as an airplane climbs?', o: [
      ['Thrust and power available fall with density, while the power required at any C_L rises (same drag, higher true airspeed)', 1, 'The gap between the power curves closes from both sides.'],
      ['The airplane’s weight increases with altitude', 0, 'Weight does not rise with altitude (it falls slightly as fuel burns).'],
      ['(L/D)_max gets worse in thin air', 0, '(L/D)_max is a property of the drag polar.'],
      ['Drag at every C_L increases with altitude', 0, 'Drag at a given C_L is W·C_D/C_L, unchanged. It is the power, drag × speed, that rises.'],
    ], why: 'Available comes down, required power goes up, and they meet at the absolute ceiling.' },
    { t: 'climb', q: 'An airplane has 66,570 ft·lb/s of excess power and weighs 2,600 lb. Its rate of climb is…', o: [
      ['25.6 ft/s, about 1,540 ft/min', 1, '66,570/2,600 = 25.6 ft/s, times 60.'],
      ['25.6 ft/min', 0, 'ft·lb/s divided by lb is ft/s. Multiply by 60 for ft/min.'],
      ['121 ft/s', 0, '121 is the excess power in horsepower (66,570/550), not a climb rate.'],
      ['0.047 ft/s', 0, 'That divides horsepower by pounds. Keep the power in ft·lb/s.'],
    ], why: 'This is the Cessna 180 at its minimum-power speed in practice problem 4.' },

    /* ---------------- energy ---------------- */
    { t: 'energy', q: 'Energy height He = h + V²/2g is…', o: [
      ['The airplane’s total mechanical energy per unit weight: the altitude it would reach if it traded all of its speed for height with no losses', 1, '(mgh + ½mV²)/W.'],
      ['The highest altitude at which the engine can sustain level flight', 0, 'That is a sustained ceiling, read from the P_s = 0 contour.'],
      ['Potential energy per unit weight only', 0, 'That is just h. He adds the kinetic part V²/2g.'],
      ['Kinetic energy per unit mass', 0, 'That is ½V², without the altitude and without dividing by g.'],
    ], why: 'He has units of length, which is why it can be drawn as lines on an altitude–Mach chart.' },
    { t: 'energy', multi: true, q: 'P_s = (T − D)V/W. Which statements are true?', o: [
      ['It equals dHe/dt, the rate of change of energy height', 1, 'P_s = dh/dt + (V/g)dV/dt = dHe/dt.'],
      ['At constant airspeed it equals the rate of climb', 1, 'With dV/dt = 0, P_s = dh/dt. It is the same thing as (P_A − P_R)/W.'],
      ['In level flight it gives the acceleration: dV/dt = P_{s}·g/V', 1, 'With dh/dt = 0, P_s = (V/g)dV/dt.'],
      ['Where P_s = 0 the airplane cannot get to that point', 0, 'P_s = 0 means it can hold that point steadily, with nothing to spare.'],
      ['It has units of velocity (ft/s or m/s)', 1, 'Power divided by weight.'],
      ['It is the same at every load factor', 0, 'More g means more lift, more drag due to lift, and less P_s. The chart in the practice set is for 1 g.'],
    ], why: 'P_s is excess power per unit weight. The pilot chooses whether to spend it on climbing, accelerating, or both.' },
    { t: 'energy', multi: true, q: 'On a 1-g, maximum-power P_s chart, a point lies above the P_s = 0 contour, but its energy height is less than the largest He that touches the envelope. The airplane…', o: [
      ['can reach the point by zooming: building energy inside the envelope, then trading speed for height', 1, 'Its energy height is one the airplane can attain.'],
      ['can hold steady level flight there', 0, 'P_s < 0 there: drag exceeds thrust at full power.'],
      ['loses energy height while it is there', 1, 'Negative P_s means dHe/dt < 0.'],
      ['can never be at that speed and altitude', 0, 'It can pass through. It cannot stay.'],
    ], why: 'Reachable is an energy question (He). Sustainable is a power question (P_s ≥ 0).' },
    { t: 'energy', q: 'Where do you read the maximum zoom altitude on a P_s chart?', o: [
      ['The largest energy-height line that still touches the P_s = 0 envelope', 1, 'That is the most total energy the airplane can have. Trade all of the speed for height and you reach an altitude equal to that He.'],
      ['The top of the P_s = 0 contour', 0, 'That is the maximum sustained altitude (absolute ceiling).'],
      ['Where the placard meets the P_s = 0 contour', 0, 'It can be near there, but the test is which He line is largest, not which boundaries meet.'],
      ['The top of the chart’s altitude axis', 0, 'The axis is just how the chart was drawn.'],
    ], why: 'On the F-16 chart the highest He line touches near point I, well to the right of the highest sustained altitude.' },
    { t: 'energy', q: 'At a given altitude, the Mach number for the fastest steady climb is found…', o: [
      ['Where P_s is largest along that altitude line: under the peak of the contours', 1, 'Steady climb rate = P_s.'],
      ['Where the altitude line crosses the P_s = 0 contour', 0, 'There the climb rate is zero.'],
      ['At the maximum-lift boundary', 0, 'That is the slowest the airplane can fly at 1 g, with P_s = 0 or less.'],
      ['At the placard', 0, 'That is the fastest allowed speed, not the best climb speed.'],
    ], why: 'Slide along a horizontal line and find the highest-valued contour it reaches.' },
    { t: 'energy', multi: true, q: 'A P_s chart is drawn for one condition. Which of these would need a different chart?', o: [
      ['A different weight', 1, 'W is in the denominator, and it changes the drag due to lift.'],
      ['A different load factor (say 5 g instead of 1 g)', 1, 'More lift means more drag, so every contour shrinks.'],
      ['A lower throttle setting', 1, 'Less T.'],
      ['Adding external stores', 1, 'More D (and more W).'],
      ['The path the pilot took to reach a point on the chart', 0, 'P_s depends on where the airplane is and its condition, not on how it got there.'],
    ], why: 'Always read the configuration box on a P_s chart first: weight, stores, power setting and g.' },
    { t: 'energy', q: 'An airplane is at a point where P_s = +200 ft/s. The pilot holds altitude at full power. What happens?', o: [
      ['It accelerates, at dV/dt = 200·g/V', 1, 'With dh/dt = 0, all of P_s goes into speed.'],
      ['It climbs at 200 ft/s', 0, 'That is what happens if speed is held. Here altitude is held.'],
      ['Nothing: it is in SLUF', 0, 'SLUF needs T = D, which is P_s = 0 (or a throttle reduction until it is).'],
      ['It decelerates', 0, 'Positive P_s means energy is being added.'],
    ], why: 'P_s = dh/dt + (V/g)dV/dt. Zero out whichever one is being held.' },
    { t: 'energy', q: 'A fighter has He = 60,000 ft while flying at 30,000 ft. It dives to 20,000 ft with P_s = 0 the whole way. Its speed at 20,000 ft is…', o: [
      ['√(2g × 40,000) ≈ 1,605 ft/s', 1, 'He stays 60,000 ft, so V²/2g = 60,000 − 20,000.'],
      ['√(2g × 30,000) ≈ 1,390 ft/s', 0, 'That is its speed before the dive.'],
      ['√(2g × 60,000) ≈ 1,966 ft/s', 0, 'That puts all of the energy into speed, which is only true at h = 0.'],
      ['√(2g × 20,000) ≈ 1,135 ft/s', 0, 'That uses the altitude. The kinetic part is He − h.'],
    ], why: 'Moving along a constant-He line trades height for speed one-for-one in energy.' },
    { t: 'energy', multi: true, q: 'About the edges of the F-16 P_s chart: which are true?', o: [
      ['Left of the maximum-lift line, the wing cannot make enough lift for 1-g flight at that speed and altitude', 1, 'It is the 1-g stall boundary.'],
      ['The 800 KCAS placard is a structural (dynamic pressure) limit, not a thrust limit', 1, 'The P_s = 200 contour runs straight into it: there is thrust to spare, but the airplane is not allowed to go faster.'],
      ['P_s is zero everywhere along the placard', 0, 'P_s is positive along most of it.'],
      ['Along the top of the envelope the limit is thrust equal to drag at full power', 1, 'That is what P_s = 0 means.'],
      ['Points outside the envelope can never be reached', 0, 'Points with a low enough energy height can be reached in a zoom.'],
    ], why: 'Three different limits bound the envelope: lift on the left, thrust on top, structure on the right.' },
    { t: 'energy', q: 'Two points lie on the same energy-height line, both inside the envelope. Ideally (no losses), moving from one to the other…', o: [
      ['costs no energy: it is a pure trade between speed and altitude and can be done quickly', 1, 'A dive or a zoom moves along a constant-He line.'],
      ['needs the engine to add energy at the rate P_s', 0, 'That is what it takes to cross from one He line to a higher one.'],
      ['is impossible without afterburner', 0, 'No energy has to be added at all.'],
      ['changes the airplane’s total energy by W·Δh', 0, 'The change in potential energy is cancelled by the change in kinetic energy.'],
    ], why: 'Moving along He lines is free and fast. Crossing them takes time: Δt = ΔHe/P_s.' },
  ];

  const f = R.html;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const state = Q.map(() => ({ done: false, ok: false, order: [], sel: new Set() }));
  let topic = 'all', missedOnly = false;

  const filt = document.getElementById('quiz-topics');
  const stats = document.getElementById('quiz-score');
  const btnMissed = document.getElementById('quiz-missed'), btnReset = document.getElementById('quiz-reset'), empty = document.getElementById('quiz-empty');
  const count = (t) => Q.filter((x) => t === 'all' || x.t === t).length;
  filt.innerHTML = [['all', 'All topics']].concat(Object.entries(TOPICS)).map(([k, n]) => `<button type="button" class="chip" data-t="${k}" aria-pressed="${k === topic}">${f(n)} · ${count(k)}</button>`).join('');
  for (const b of filt.querySelectorAll('.chip')) b.addEventListener('click', () => { topic = b.dataset.t; missedOnly = false; for (const c of filt.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c === b)); show(); });

  function card(i) {
    const x = Q[i], s = state[i];
    const el = document.createElement('div');
    el.className = 'q'; el.dataset.i = i;
    const nOk = x.o.filter((o) => o[1]).length;
    el.innerHTML = `
      <div class="qhead"><span class="qn">Question ${i + 1} of ${Q.length} · ${f(TOPICS[x.t])}</span><span class="kind${x.multi ? ' multi' : ''}">${x.multi ? 'Select all that apply' : 'Pick one'}</span></div>
      <div class="qt">${f(x.q)}</div>
      <div class="opts" role="${x.multi ? 'group' : 'radiogroup'}">${s.order.map((j) => `<button type="button" class="opt" role="${x.multi ? 'checkbox' : 'radio'}" aria-checked="false" data-j="${j}"><span class="mark ${x.multi ? 'box' : 'radio'}"></span><span class="body"><span class="ot">${f(x.o[j][0])}</span><span class="ow" hidden></span></span></button>`).join('')}</div>
      ${x.multi ? `<div class="qfoot"><button type="button" class="btn check">Check answer</button><span class="hint">There may be one correct option, several, or all of them. Credit needs every option judged correctly.</span></div>` : ''}
      <div class="why" hidden></div>`;
    const opts = [...el.querySelectorAll('.opt')], why = el.querySelector('.why');
    const grade = () => {
      s.done = true;
      let right = 0;
      for (const b of opts) {
        const j = +b.dataset.j, [, good, reason] = x.o[j], picked = s.sel.has(j), ow = b.querySelector('.ow'), mk = b.querySelector('.mark');
        b.disabled = true;
        const okHere = !!good === picked; if (okHere) right++;
        let label;
        if (good && picked) { b.classList.add('right'); mk.textContent = '✓'; label = 'Correct'; }
        else if (good && !picked) { b.classList.add(x.multi ? 'missed' : 'right'); mk.textContent = '✓'; label = x.multi ? 'Should be selected' : 'Correct answer'; }
        else if (!good && picked) { b.classList.add('wrong'); mk.textContent = '✕'; label = 'Not correct'; }
        else label = x.multi ? 'Correctly left out' : 'Why not';
        ow.hidden = false; ow.innerHTML = `<b class="${good ? 'c-stable' : picked ? 'c-unstable' : ''}">${label}:</b> ${f(reason)}`;
      }
      s.ok = right === x.o.length;
      el.classList.add(s.ok ? 'done-ok' : 'done-bad');
      const head = s.ok ? '<b class="c-stable">Correct.</b>' : x.multi ? `<b class="c-unstable">Not quite:</b> ${right} of ${x.o.length} options judged correctly (${nOk} ${nOk === 1 ? 'is' : 'are'} true).` : '<b class="c-unstable">Not quite.</b>';
      why.hidden = false; why.innerHTML = `${head} ${f(x.why)}`;
      const foot = el.querySelector('.qfoot'); if (foot) foot.hidden = true;
      score();
    };
    for (const b of opts) b.addEventListener('click', () => {
      if (s.done) return;
      const j = +b.dataset.j;
      if (x.multi) { s.sel.has(j) ? s.sel.delete(j) : s.sel.add(j); b.setAttribute('aria-checked', String(s.sel.has(j))); }
      else { s.sel = new Set([j]); b.setAttribute('aria-checked', 'true'); grade(); }
    });
    const chk = el.querySelector('.check'); if (chk) chk.addEventListener('click', grade);
    return el;
  }
  function build(only) {
    Q.forEach((x, i) => {
      if (only && !only.includes(i)) return;
      state[i] = { done: false, ok: false, order: shuffle(x.o.map((_, j) => j)), sel: new Set() };
      const old = list.querySelector(`.q[data-i="${i}"]`), el = card(i);
      old ? old.replaceWith(el) : list.appendChild(el);
    });
  }
  function show() {
    let n = 0;
    for (const el of list.querySelectorAll('.q')) {
      const i = +el.dataset.i, vis = (topic === 'all' || Q[i].t === topic) && (!missedOnly || el.dataset.retry === '1');
      el.hidden = !vis; if (vis) n++;
    }
    empty.hidden = n > 0;
    score();
  }
  function score() {
    const idx = Q.map((_, i) => i).filter((i) => topic === 'all' || Q[i].t === topic);
    const done = idx.filter((i) => state[i].done), ok = done.filter((i) => state[i].ok), missed = Q.map((_, i) => i).filter((i) => state[i].done && !state[i].ok);
    stats.textContent = `Correct ${ok.length} / ${done.length} answered · ${idx.length - done.length} left${topic === 'all' ? '' : ' in this topic'}`;
    btnMissed.disabled = missed.length === 0;
    btnMissed.textContent = missed.length ? `Retry the ${missed.length} missed` : 'Retry missed';
  }
  btnMissed.addEventListener('click', () => {
    const missed = Q.map((_, i) => i).filter((i) => state[i].done && !state[i].ok);
    if (!missed.length) return;
    build(missed);
    for (const el of list.querySelectorAll('.q')) el.dataset.retry = missed.includes(+el.dataset.i) ? '1' : '0';
    topic = 'all'; missedOnly = true;
    for (const c of filt.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c.dataset.t === 'all'));
    show(); R.scroll('quiz');
  });
  btnReset.addEventListener('click', () => { missedOnly = false; build(); show(); });
  build(); show();
})();
