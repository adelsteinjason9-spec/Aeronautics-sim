/* Final Review: exam-style workout practice. Short workouts are answer-only; long workouts have several parts.
   Type a number, press Check, and reveal the worked solution when you want it. Every answer is computed here
   from the givens (with the Supplemental Data Package tables in js/aero/data.js), so text and key cannot drift. */
(function () {
  'use strict';
  const ASL = window.ASL, A = ASL.aero;
  const shortEl = document.getElementById('wk-short'), longEl = document.getElementById('wk-long'), scoreEl = document.getElementById('wk-score');
  if (!shortEl || !longEl) return;
  const f = (ASL.fund && ASL.fund.html) || ((t) => t);
  const KT = 1.69, MPH = 1.467, NMI = 6076, R = 1716;

  /* n significant figures, with thousands separators */
  const sig = (x, n = 4) => {
    if (!isFinite(x) || x === 0) return String(x);
    const p = Math.max(0, Math.min(12, n - (Math.floor(Math.log10(Math.abs(x))) + 1)));
    const m = 10 ** p;
    return (Math.round(x * m) / m).toLocaleString('en-US', { minimumFractionDigits: p, maximumFractionDigits: p });
  };

  /* ---------------- short workouts ---------------- */
  const S = [];
  {
    const v = 4.5 * 6;
    S.push({ topic: 'Continuity', title: 'Wind tunnel test-section speed',
      text: 'A low-speed wind tunnel has an inlet-to-test-section area ratio of 6 : 1. The velocity at the inlet is 4.5 m/s. What is the velocity in the test section?',
      parts: [{ ask: 'Test-section velocity', unit: 'm/s', ans: v }],
      sol: ['Incompressible continuity: A_{1}V_{1} = A_{2}V_{2}.', `V_2 = V_1(A_1/A_2) = 4.5 × 6 = <b>${sig(v)} m/s</b>. The small end is the fast end.`] });
  }
  {
    const a = A.atmEng(5000), V = 105 * MPH, x = (5e5 * a.mu) / (a.rho * V), pct = (x / 4.9) * 100;
    S.push({ topic: 'Boundary layers', title: 'Percent of the chord that is laminar',
      text: 'A light airplane with a mean aerodynamic chord of 4.9 ft cruises at 5,000 ft (standard day) and 105 mph. Model the wing as a flat plate with a critical Reynolds number of 500,000. Estimate the percentage of the chord that has a laminar boundary layer.',
      parts: [{ ask: 'Percent laminar', unit: '%', ans: pct }],
      sol: [`Convert: V = 105 × 1.467 = ${sig(V)} ft/s. Table at 5,000 ft: ρ = ${a.rho}, μ = ${a.mu.toExponential(3)}.`,
        `x_cr = Re_cr μ/(ρV) = (500,000)(${a.mu.toExponential(3)})/((${a.rho})(${sig(V)})) = ${sig(x)} ft.`,
        `Percent laminar = x_cr/c̄ = ${sig(x)}/4.9 = <b>${sig(pct)}%</b>.`] });
  }
  {
    const a = A.atmEng(7000), T = 85 + 459.67, rho = a.P / (R * T);
    S.push({ topic: 'Atmosphere', title: 'Density on a non-standard day',
      text: 'An airport reports a pressure altitude of 7,000 ft and a temperature of 85 °F. What is the air density?',
      parts: [{ ask: 'Density', unit: 'slug/ft³', ans: rho }],
      sol: [`Pressure altitude lets you read pressure only: P = ${sig(a.P)} lb/ft² at 7,000 ft.`, `T = 85 + 459.67 = ${T.toFixed(2)} °R.`,
        `ρ = P/(RT) = ${sig(a.P)}/(1716 × ${T.toFixed(2)}) = <b>${sig(rho)} slug/ft³</b>. Do not read density from the table: the temperature is not standard.`] });
  }
  {
    const P = 101325 + 0.5 * 1.225 * (40 ** 2 - 65 ** 2);
    S.push({ topic: 'Bernoulli', title: 'Static pressure over a wing',
      text: 'An airplane flies at 40 m/s at sea level on a standard day (P = 101,325 Pa, ρ = 1.225 kg/m³). At a point above the wing, outside the boundary layer, the velocity is 65 m/s. What is the static pressure at that point?',
      parts: [{ ask: 'Static pressure', unit: 'Pa', ans: P }],
      sol: ['Bernoulli along the streamline: P_1 + ½ρV_1² = P_2 + ½ρV_2².', `P_2 = 101,325 + ½(1.225)(40² − 65²) = 101,325 − ${sig(101325 - P)} = <b>${sig(P, 5)} Pa</b>. Faster air, lower static pressure.`] });
  }
  {
    const Vs = Math.sqrt((2 * 2400) / (0.002377 * 174 * 1.6)), Vto = (1.2 * Vs) / KT;
    S.push({ topic: 'Takeoff', title: 'Takeoff speed',
      text: 'An airplane weighs 2,400 lb, has a wing area of 174 ft² and a maximum lift coefficient of 1.6 with takeoff flaps. At sea level on a standard day, what is its takeoff speed?',
      parts: [{ ask: 'Takeoff speed', unit: 'knots', ans: Vto }],
      sol: [`V_stall = √(2W/(ρSC_{L,max})) = √(2 × 2,400/(0.002377 × 174 × 1.6)) = ${sig(Vs)} ft/s.`, `V_TO = 1.2 V_stall = ${sig(1.2 * Vs)} ft/s = ${sig(1.2 * Vs)}/1.69 = <b>${sig(Vto)} knots</b>.`] });
  }
  {
    const T = 12000 / 11.5, ff = 0.62 * T;
    S.push({ topic: 'Fuel flow', title: 'Fuel burned per hour in cruise',
      text: 'A jet in steady, level flight weighs 12,000 lb and is flying at a lift-to-drag ratio of 11.5. Its thrust specific fuel consumption is 0.62 per hour. What is its fuel flow?',
      parts: [{ ask: 'Fuel flow', unit: 'lb/hr', ans: ff }],
      sol: [`Steady level flight: T = D = W/(L/D) = 12,000/11.5 = ${sig(T)} lb.`, `Fuel flow = c_t × T = 0.62 × ${sig(T)} = <b>${sig(ff)} lb/hr</b>. Use thrust required, not thrust available.`] });
  }
  {
    const roc = (((180 - 95) * 550) / 3000) * 60;
    S.push({ topic: 'Climb', title: 'Rate of climb from excess power',
      text: 'A 3,000 lb propeller airplane has 180 hp of power available and needs 95 hp for level flight at its current speed. What is its rate of climb?',
      parts: [{ ask: 'Rate of climb', unit: 'ft/min', ans: roc }],
      sol: ['ROC = (P_A − P_R)/W, with power in ft·lb/s.', `Excess power = (180 − 95) × 550 = ${sig(85 * 550)} ft·lb/s.`, `ROC = ${sig(85 * 550)}/3,000 = ${sig((85 * 550) / 3000)} ft/s = <b>${sig(roc)} ft/min</b>.`] });
  }
  {
    const m = -0.085 * (0.52 - 0.37);
    S.push({ topic: 'Stability', title: 'Pitching moment slope from static margin',
      text: 'An airplane’s neutral point is at h_NP = 0.52 and its CG is at h_cg = 0.37. Its lift-curve slope is 0.085 per degree. What is ∂C_{M,cg}/∂α?',
      parts: [{ ask: 'Slope', unit: 'per degree', ans: m }],
      sol: ['Static margin: SM = h_NP − h_cg = 0.52 − 0.37 = 0.15.', `∂C_{M,cg}/∂α = −a(SM) = −0.085 × 0.15 = <b>${sig(m)} per degree</b>. Negative, so it is stable.`] });
  }
  {
    const a = A.atmEng(30000), M = (480 * KT) / a.a;
    S.push({ topic: 'Mach number', title: 'Mach number at altitude',
      text: 'An airliner cruises at 480 knots true airspeed at 30,000 ft on a standard day. What is its Mach number?',
      parts: [{ ask: 'Mach number', unit: '', ans: M }],
      sol: [`V = 480 × 1.69 = ${sig(480 * KT)} ft/s. Speed of sound at 30,000 ft (table): a = ${a.a} ft/s.`, `M = V/a = ${sig(480 * KT)}/${a.a} = <b>${sig(M)}</b>. That is transonic.`] });
  }
  {
    const r = (32 * 3000) / NMI;
    S.push({ topic: 'Glide', title: 'Still-air glide range',
      text: 'A sailplane with a maximum lift-to-drag ratio of 32 is released 3,000 ft above the ground in still air. How far can it glide?',
      parts: [{ ask: 'Glide range', unit: 'nmi', ans: r }],
      sol: ['Best glide is at (L/D)_max: R = h × (L/D).', `R = 3,000 × 32 = 96,000 ft = 96,000/6,076 = <b>${sig(r)} nmi</b>. Weight does not change this; it only changes the speed.`] });
  }

  {
    const a = A.atmEng(8000), PA = 0.82 * 260 * 550 * (a.rho / 0.002377), T = PA / 220;
    S.push({ topic: 'Propulsion · an Exam 2 short workout type', title: 'Propeller thrust available at altitude',
      text: 'A propeller airplane’s engine produces 260 shaft horsepower at sea level and its propeller efficiency is 0.82. How much thrust does it have available at 8,000 ft (standard day) at a speed of 220 ft/s?',
      parts: [{ ask: 'Thrust available', unit: 'lb', ans: T }],
      sol: [`Power available falls with density: P_A = ηP_shaft(ρ/ρ_SL) = 0.82 × 260 × 550 × (${a.rho}/0.002377) = ${sig(PA, 5)} ft·lb/s. The 550 converts horsepower.`,
        `A propeller makes power, so thrust is power over speed: T_A = P_A/V = ${sig(PA, 5)}/220 = <b>${sig(T)} lb</b>.`] });
  }
  {
    const a = A.atmSI(3), CL = Math.sqrt((3 * 0.028) / 0.065), V = Math.sqrt((2 * 42000) / (a.rho * 30 * CL));
    S.push({ topic: 'Endurance · an Exam 2 short workout type', title: 'Turboprop speed for maximum endurance',
      text: 'A turboprop airplane flies at 3 km altitude on a standard day. Its drag polar is C_D = 0.028 + 0.065C_L², its wing area is 30 m² and it weighs 42,000 N. How fast is it flying at its speed for maximum endurance?',
      parts: [{ ask: 'Velocity', unit: 'm/s', ans: V }],
      sol: ['A turboprop is a propeller airplane, so maximum endurance is at minimum power required: (C_L^{3/2}/C_D)_max, where kC_L² = 3C_D0.',
        `C_L = √(3C_D0/k) = √(3 × 0.028/0.065) = ${sig(CL)}.`,
        `Table at 3 km: ρ = ${a.rho} kg/m³. V = √(2W/(ρSC_L)) = √(2 × 42,000/(${a.rho} × 30 × ${sig(CL)})) = <b>${sig(V)} m/s</b>.`,
        'For a jet the same question would use (L/D)_max, C_L = √(C_D0/k), which is faster.'] });
  }

  /* ---------------- long workouts ---------------- */
  const L = [];
  {
    const a = A.atmEng(45000), W1 = 16000, Sw = 350, cd0 = 0.020, ct = 0.5, hrs = 10;
    const AR = (70 * 70) / Sw, k = 1 / (Math.PI * 0.85 * AR), CL = Math.sqrt(cd0 / k), V = Math.sqrt((2 * W1) / (a.rho * Sw * CL)), CD = 2 * cd0, LD = CL / CD;
    const W2 = W1 * Math.exp((-hrs * ct) / LD), fuel = W1 - W2, T = W1 / LD, naive = ct * T * hrs, TA = 6000 * (a.rho / 0.002377);
    L.push({ topic: 'Endurance · the Exam 2 long workout type', title: 'High-altitude jet: loiter condition and fuel burned',
      text: 'A high-altitude jet loiters at 45,000 ft on a standard day at its speed for maximum endurance. It has two turbofans that make 3,000 lb of thrust each at sea level, with a thrust specific fuel consumption of 0.5 per hour. It weighs 16,000 lb at the start of the loiter. Its parasite drag coefficient is 0.020, its Oswald efficiency factor is 0.85, its wingspan is 70 ft and its wing area is 350 ft².',
      parts: [{ ask: 'B. Lift coefficient at the start of the loiter', unit: '', ans: CL }, { ask: 'C. Airspeed at the start of the loiter', unit: 'ft/s', ans: V },
        { ask: 'D. Drag coefficient at this condition', unit: '', ans: CD }, { ask: 'E. Fuel burned in a 10-hour loiter', unit: 'lb', ans: fuel }],
      sol: [`<b>Assumptions:</b> steady level flight (L = W, T = D), standard day, parabolic drag polar, constant altitude and constant C_L, constant c_t.`,
        `A jet’s maximum endurance is at (L/D)_max, where C_D0 = kC_L².`,
        `AR = b²/S = 70²/350 = ${sig(AR)}. k = 1/(πe_{0}AR) = 1/(π × 0.85 × ${sig(AR)}) = ${sig(k)}.`,
        `<b>B.</b> C_L = √(C_D0/k) = √(0.020/${sig(k)}) = <b>${sig(CL)}</b>.`,
        `<b>C.</b> Table at 45,000 ft: ρ = ${a.rho}. V = √(2W/(ρSC_L)) = √(2 × 16,000/(${a.rho} × 350 × ${sig(CL)})) = <b>${sig(V)} ft/s</b>.`,
        `<b>D.</b> At (L/D)_max the two drag terms are equal, so C_D = 2C_D0 = <b>${sig(CD)}</b>. That makes L/D = ${sig(CL)}/${sig(CD)} = ${sig(LD)}.`,
        `<b>E.</b> Ten hours is long enough for the weight to change a lot, so use the endurance equation and solve it for W_2: E = (1/c_t)(C_L/C_D) ln(W_1/W_2), so ln(W_1/W_2) = E c_t/(L/D) = 10 × 0.5/${sig(LD)} = ${sig((hrs * ct) / LD)}.`,
        `W_2 = W_1 e^{−${sig((hrs * ct) / LD)}} = 16,000 × ${sig(Math.exp((-hrs * ct) / LD))} = ${sig(W2, 5)} lb. Fuel burned = W_1 − W_2 = <b>${sig(fuel)} lb</b>. Hours and per-hour cancel, so no unit conversion is needed.`,
        `<b>The trap:</b> thrust at the start is T = W/(L/D) = ${sig(T)} lb, so the starting fuel flow is c_t × T = ${sig(ct * T)} lb/hr. That is a rate, not the answer. Multiplying it by 10 hours gives ${sig(naive)} lb, which is ${sig((naive / fuel - 1) * 100, 2)}% too high, because the fuel flow falls as the airplane gets lighter.`,
        `<b>Check:</b> thrust available at 45,000 ft is 6,000 × (${a.rho}/0.002377) = ${sig(TA)} lb, more than the ${sig(T)} lb required, so the airplane can hold this condition.`] });
  }
  {
    const a = A.atmEng(25000), V = 300 * KT, q = 0.5 * a.rho * V * V, CL = 18000 / (q * 310), AR = (47 * 47) / 310, piear = Math.PI * 0.85 * AR;
    const slope = 0.106 / (1 + (57.3 * 0.106) / piear), alpha = CL / slope - 1.8, CDi = (CL * CL) / piear, CD = 0.0065 + CDi, D = CD * q * 310;
    L.push({ topic: 'Finite wings · the Exam 1 long workout type', title: 'Business jet wing: lift coefficient, angle of attack and wing drag',
      text: 'A business jet cruises at 25,000 ft (standard day) and 300 knots. It weighs 18,000 lb. Its wing has a planform area of 310 ft², a span of 47 ft and a span efficiency of 0.85. From the airfoil chart: a_0 = 0.106 per degree, α_{L=0} = −1.8°, and c_d = 0.0065 at this lift coefficient. Assume the wing’s lift equals the weight.',
      parts: [{ ask: 'B. Required wing lift coefficient', unit: '', ans: CL }, { ask: 'C. Angle of attack at cruise', unit: 'deg', ans: alpha }, { ask: 'D. Total wing drag', unit: 'lb', ans: D }],
      sol: [`<b>Assumptions:</b> steady level flight (L = W), standard day, incompressible, wing only.`,
        `<b>Convert:</b> V = 300 × 1.69 = ${sig(V)} ft/s. Table at 25,000 ft: ρ = ${a.rho} slug/ft³.`,
        `q = ½ρV² = ½(${a.rho})(${sig(V)})² = ${sig(q)} lb/ft².`,
        `<b>B.</b> C_L = W/(qS) = 18,000/(${sig(q)} × 310) = <b>${sig(CL)}</b>.`,
        `AR = b²/S = 47²/310 = ${sig(AR)}, so πeAR = ${sig(piear)}.`,
        `3-D lift slope: a = a_0/(1 + 57.3a_0/(πeAR)) = 0.106/(1 + 57.3 × 0.106/${sig(piear)}) = ${sig(slope)} per degree.`,
        `<b>C.</b> C_L = a(α − α_{L=0}), so α = C_L/a + α_{L=0} = ${sig(CL)}/${sig(slope)} − 1.8 = <b>${sig(alpha)}°</b>.`,
        `Induced drag: C_{D,i} = C_L²/(πeAR) = ${sig(CL)}²/${sig(piear)} = ${sig(CDi)}. Wing C_D = c_d + C_{D,i} = 0.0065 + ${sig(CDi)} = ${sig(CD)}.`,
        `<b>D.</b> D = C_D q S = ${sig(CD)} × ${sig(q)} × 310 = <b>${sig(D)} lb</b>.`,
        `<b>Check:</b> L/D for the wing alone is ${sig(18000 / D, 3)}, reasonable for a clean wing. The usual slips are using the 2-D slope a_0 in part C and leaving out c_d in part D.`] });
  }
  {
    const a = A.atmEng(30000), cd0 = 0.022, k = 0.055, ct = 0.6, W1 = 20000, W2 = 15000, Sw = 320;
    const ldmax = 1 / (2 * Math.sqrt(k * cd0)), E = (1 / ct) * ldmax * Math.log(W1 / W2);
    const CL = Math.sqrt(cd0 / (3 * k)), CD = cd0 + k * CL * CL, ratio = Math.sqrt(CL) / CD;
    const Rft = Math.sqrt(8 / (a.rho * Sw)) * (3600 / ct) * ratio * (Math.sqrt(W1) - Math.sqrt(W2)), Vs = Math.sqrt((2 * W1) / (a.rho * Sw * CL));
    L.push({ topic: 'Range and endurance · the Exam 2 long workout type', title: 'Jet: maximum endurance and maximum range',
      text: 'A jet has a drag polar C_D = 0.022 + 0.055C_L², a wing area of 320 ft² and a thrust specific fuel consumption of 0.6 per hour. It starts cruise at 20,000 lb, of which 5,000 lb is usable fuel, and cruises at 30,000 ft on a standard day.',
      parts: [{ ask: 'A. Maximum lift-to-drag ratio', unit: '', ans: ldmax }, { ask: 'B. Maximum endurance', unit: 'hr', ans: E },
        { ask: 'C. Lift coefficient for maximum range', unit: '', ans: CL }, { ask: 'D. Maximum range', unit: 'nmi', ans: Rft / NMI }, { ask: 'E. Airspeed at the start of the max-range cruise', unit: 'knots', ans: Vs / KT }],
      sol: [`<b>Assumptions:</b> steady level flight, constant altitude and constant C_L, parabolic drag polar, constant c_t.`,
        `<b>Convert:</b> W_1 = 20,000 lb, W_2 = 20,000 − 5,000 = 15,000 lb. Table at 30,000 ft: ρ = ${a.rho}. For range, c_t = 0.6/3,600 per second.`,
        `<b>A.</b> (L/D)_max = 1/(2√(kC_D0)) = 1/(2√(0.055 × 0.022)) = <b>${sig(ldmax)}</b>.`,
        `<b>B.</b> A jet’s maximum endurance is at (L/D)_max: E = (1/c_t)(C_L/C_D) ln(W_1/W_2) = (1/0.6)(${sig(ldmax)}) ln(20,000/15,000) = <b>${sig(E)} hr</b>.`,
        `<b>C.</b> A jet’s maximum range is at (C_L^{1/2}/C_D)_max, where C_D0 = 3kC_L²: C_L = √(C_D0/(3k)) = √(0.022/0.165) = <b>${sig(CL)}</b>.`,
        `There, C_D = 0.022 + 0.055(${sig(CL)})² = ${sig(CD)}, so C_L^{1/2}/C_D = ${sig(ratio)}.`,
        `<b>D.</b> R = √(8/(ρS)) (1/c_t)(C_L^{1/2}/C_D)(√W_1 − √W_2) = √(8/(${a.rho} × 320)) × (3,600/0.6) × ${sig(ratio)} × (${sig(Math.sqrt(W1))} − ${sig(Math.sqrt(W2))}) = ${sig(Rft, 5)} ft = <b>${sig(Rft / NMI)} nmi</b>.`,
        `<b>E.</b> V = √(2W_1/(ρSC_L)) = √(2 × 20,000/(${a.rho} × 320 × ${sig(CL)})) = ${sig(Vs)} ft/s = <b>${sig(Vs / KT)} knots</b>.`,
        `<b>Check:</b> Mach = ${sig(Vs)}/${a.a} = ${sig(Vs / a.a, 2)}, subsonic, so the constant-C_D0 polar is fair. The usual slips are using (L/D)_max for jet range and leaving c_t in per-hour units in the range equation.`] });
  }
  {
    const rho = 0.002377, W = 2900, Sw = 175, cd0 = 0.03, k = 0.06, PA = 0.8 * 230 * 550;
    const CL = Math.sqrt((3 * cd0) / k), CD = 4 * cd0, V = Math.sqrt((2 * W) / (rho * Sw * CL)), D = (W * CD) / CL, PR = D * V, roc = (PA - PR) / W;
    L.push({ topic: 'Climb · propeller airplane', title: 'Propeller airplane: minimum power and best rate of climb',
      text: 'A propeller airplane weighs 2,900 lb and has a wing area of 175 ft². Its drag polar is C_D = 0.030 + 0.060C_L². The engine makes 230 shaft horsepower at sea level and the propeller efficiency is 0.80. Work at sea level on a standard day, and treat power available as constant with speed.',
      parts: [{ ask: 'A. Lift coefficient for minimum power required', unit: '', ans: CL }, { ask: 'B. Airspeed for minimum power required', unit: 'knots', ans: V / KT },
        { ask: 'C. Minimum power required', unit: 'hp', ans: PR / 550 }, { ask: 'D. Maximum rate of climb', unit: 'ft/min', ans: roc * 60 }],
      sol: [`<b>Assumptions:</b> steady flight, small climb angle (L ≈ W), parabolic drag polar, constant power available.`,
        `<b>A.</b> Minimum power is at (C_L^{3/2}/C_D)_max, where kC_L² = 3C_D0: C_L = √(3C_D0/k) = √(0.090/0.060) = <b>${sig(CL)}</b>. There C_D = 4C_D0 = ${sig(CD)}.`,
        `<b>B.</b> V = √(2W/(ρSC_L)) = √(2 × 2,900/(0.002377 × 175 × ${sig(CL)})) = ${sig(V)} ft/s = <b>${sig(V / KT)} knots</b>.`,
        `Drag there: D = W(C_D/C_L) = 2,900 × ${sig(CD)}/${sig(CL)} = ${sig(D)} lb.`,
        `<b>C.</b> P_R = DV = ${sig(D)} × ${sig(V)} = ${sig(PR, 5)} ft·lb/s = <b>${sig(PR / 550)} hp</b>.`,
        `Power available: P_A = ηP_shaft = 0.80 × 230 = 184 hp = ${sig(PA, 6)} ft·lb/s.`,
        `<b>D.</b> With constant power available, the best rate of climb is at minimum power required: ROC = (P_A − P_R)/W = (${sig(PA, 6)} − ${sig(PR, 5)})/2,900 = ${sig(roc)} ft/s = <b>${sig(roc * 60)} ft/min</b>.`,
        `<b>Check:</b> C_L = ${sig(CL, 3)} is below a typical C_{L,max}, so the airplane can fly this slowly. The usual slip is leaving horsepower in the power equation without multiplying by 550.`] });
  }

  /* ---------------- render ---------------- */
  let total = 0, right = 0;
  const upd = () => { if (scoreEl) scoreEl.textContent = `Parts correct: ${right} / ${total}`; };
  function card(p, kind, n) {
    const el = document.createElement('article');
    el.className = 'wk';
    const id = `${kind}${n}`;
    el.innerHTML = `
      <div class="wk-head"><span class="eyebrow">${kind === 's' ? 'Short workout' : 'Long workout'} ${n} · ${f(p.topic)}</span></div>
      <h3>${f(p.title)}</h3>
      <p>${f(p.text)}</p>
      ${kind === 'l' ? '<p class="hint">On paper first: givens and sketch, find, assumptions, conversions, then each part with the equation solved for the unknown before any numbers go in.</p>' : ''}
      ${p.parts.map((q, i) => `
        <div class="wk-part">
          <label for="${id}-${i}">${f(q.ask)}</label>
          <div class="wk-ans"><input type="text" inputmode="decimal" autocomplete="off" id="${id}-${i}" aria-describedby="${id}-${i}-fb"><span class="unit">${q.unit}</span><button type="button" class="btn" data-i="${i}">Check</button></div>
          <div class="wk-fb" id="${id}-${i}-fb" aria-live="polite"></div>
        </div>`).join('')}
      <div><button type="button" class="btn ghost wk-show" aria-expanded="false">Show worked solution</button></div>
      <div class="wk-sol" hidden><span class="eyebrow">Worked solution</span><ol>${p.sol.map((s) => `<li>${f(s)}</li>`).join('')}</ol></div>`;
    const done = p.parts.map(() => false);
    total += p.parts.length;
    const check = (i) => {
      const inp = el.querySelector(`#${id}-${i}`), fb = el.querySelector(`#${id}-${i}-fb`), q = p.parts[i];
      const x = parseFloat(inp.value.replace(/,/g, '').replace(/−/g, '-').replace(/%/g, ''));
      if (!isFinite(x)) { fb.className = 'wk-fb no'; fb.textContent = 'Type a number.'; return; }
      const err = Math.abs(x - q.ans) / Math.abs(q.ans);
      if (err <= 0.006) {
        fb.className = 'wk-fb ok'; fb.innerHTML = `Correct. To four significant figures: <b>${sig(q.ans)}${q.unit ? ' ' + q.unit : ''}</b>.`;
        if (!done[i]) { done[i] = true; right++; upd(); }
      } else if (Math.sign(x) !== Math.sign(q.ans) && Math.abs(Math.abs(x) - Math.abs(q.ans)) / Math.abs(q.ans) <= 0.006) {
        fb.className = 'wk-fb near'; fb.textContent = 'Right size, wrong sign.';
      } else if (err <= 0.04) {
        fb.className = 'wk-fb near'; fb.textContent = 'Close, within 4%. Check a conversion factor or early rounding, and carry full precision to the end.';
      } else {
        fb.className = 'wk-fb no'; fb.textContent = 'Not yet. Check the units going into each equation before you look at the solution.';
      }
    };
    for (const b of el.querySelectorAll('.wk-ans .btn')) b.addEventListener('click', () => check(+b.dataset.i));
    el.querySelectorAll('.wk-ans input').forEach((inp, i) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(i); }));
    const show = el.querySelector('.wk-show'), sol = el.querySelector('.wk-sol');
    show.addEventListener('click', () => { sol.hidden = !sol.hidden; show.setAttribute('aria-expanded', String(!sol.hidden)); show.textContent = sol.hidden ? 'Show worked solution' : 'Hide worked solution'; });
    return el;
  }
  S.forEach((p, i) => shortEl.appendChild(card(p, 's', i + 1)));
  L.forEach((p, i) => longEl.appendChild(card(p, 'l', i + 1)));
  upd();
  ASL.workouts = { S, L }; // exposed for tests
})();
