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
  const Q = [], figures = {};
  for (const b of banks) {
    const route = ROUTE[b.name], f = b.html || ((x) => x);
    if (!route) continue;
    Object.assign(figures, b.figures || {});
    for (const x of b.Q) {
      if (x.hot === 'engine' && !hasEngine) continue;
      // format now with the bank's own formatter, so one drill can show them all
      Q.push(Object.assign({}, x, { t: route(x.t), q: f(x.q), why: f(x.why), o: x.o.map((o) => [f(o[0]), o[1], f(o[2]), o[3]]) }));
    }
  }
  // order by topic so "All topics" reads like the course
  const order = Object.keys(TOPICS);
  Q.sort((a, b) => order.indexOf(a.t) - order.indexOf(b.t));

  const n = document.getElementById('final-count');
  if (n) n.textContent = Q.length;
  ASL.drill({ Q, TOPICS, figures, mockSize: 30 });
})();
