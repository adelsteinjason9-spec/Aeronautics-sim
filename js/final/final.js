/* Final Review: merge every lab's question bank into one cumulative drill, grouped by course topic. */
(function () {
  'use strict';
  const ASL = window.ASL, banks = ASL.collect || [];
  ASL.collect = null; // back to normal rendering

  const TOPICS = {
    fund: 'Fundamentals', aero: 'Lift & drag', stab: 'Stability', perf: 'Performance & structures',
    range: 'Range, endurance & climb', high: 'High-speed flight', field: 'Takeoff & high lift', prop: 'Propulsion',
  };
  // which Final Review topic each lab's own topic key belongs to
  const ROUTE = {
    fund: () => 'fund',
    range: () => 'range',
    speed: (t) => ({ tran: 'high', sup: 'high', field: 'field', lift: 'field', prop: 'prop', mix: 'perf' })[t],
    final: (t) => t,
  };
  const hasEngine = !!(ASL.speed && typeof ASL.speed.engineSVG === 'function');
  const Q = [], figures = {}, SUBS = {};
  for (const b of banks) {
    const route = ROUTE[b.name], f = b.html || ((x) => x);
    if (!route) continue;
    Object.assign(figures, b.figures || {});
    for (const x of b.Q) {
      if (x.hot === 'engine' && !hasEngine) continue;
      // remember the lab's own, narrower topic so the page can offer it as a focused set
      const sub = b.name + ':' + x.t;
      if (b.name !== 'final' && b.TOPICS && b.TOPICS[x.t]) SUBS[sub] = f(b.TOPICS[x.t]);
      // format now with the bank's own formatter, so one drill can show them all
      Q.push(Object.assign({}, x, { sub, t: route(x.t), q: f(x.q), why: f(x.why), o: x.o.map((o) => [f(o[0]), o[1], f(o[2]), o[3]]) }));
    }
  }
  // order by topic so "All topics" reads like the course
  const order = Object.keys(TOPICS);
  Q.sort((a, b) => order.indexOf(a.t) - order.indexOf(b.t));

  const n = document.getElementById('final-count');
  if (n) n.textContent = Q.length;
  const drill = ASL.drill({ Q, TOPICS, figures, mockSize: 30 });

  // narrower sets: one chip per lab sub-topic, for drilling a single weak idea
  const focus = document.getElementById('quiz-focus');
  if (focus && drill) {
    const subs = [...new Set(Q.map((x) => x.sub))].filter((s) => SUBS[s]);
    focus.innerHTML = subs.map((s) => `<button type="button" class="chip" data-sub="${s}" aria-pressed="false">${SUBS[s]} · ${Q.filter((x) => x.sub === s).length}</button>`).join('');
    const clear = () => { for (const c of focus.querySelectorAll('.chip')) c.setAttribute('aria-pressed', 'false'); };
    for (const c of focus.querySelectorAll('.chip')) c.addEventListener('click', () => {
      clear(); c.setAttribute('aria-pressed', 'true');
      drill.focus(Q.map((x, i) => (x.sub === c.dataset.sub ? i : -1)).filter((i) => i >= 0));
    });
    // any other way of choosing questions un-presses the focus chips
    document.addEventListener('click', (e) => { if (e.target.closest('#quiz-topics, #quiz-mock, #quiz-reset, #quiz-missed, #quiz-weak')) clear(); });
  }
})();
