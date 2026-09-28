/* Small characteristic-response plots for the three lateral-directional modes. */
(function () {
  'use strict';
  const ASL = window.ASL;

  function spark(id, cfg) {
    const el = document.getElementById(id);
    if (!el) return;
    ASL.view(el, (ctx, w, h) => {
      const series = cfg.series().map((s) => ({ ...s, color: ASL.tok(s.tok), dash: s.dash }));
      ASL.chart(ctx, {
        x: 34, y: 8, w: w - 44, h: h - 30, xr: cfg.xr, yr: cfg.yr,
        xTicks: cfg.xTicks, yTicks: [0], yFmt: () => '0', series,
        xLabel: cfg.xLabel,
      });
      ctx.font = ASL.font(10); ctx.textAlign = 'left';
      cfg.labels.forEach(([txt, tok], i) => { ctx.fillStyle = ASL.tok(tok); ctx.fillText(txt, 40 + i * 110, 20); });
    });
  }
  const range = (a, b, n, f) => { const o = []; for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n; o.push([t, f(t)]); } return o; };

  spark('mode-roll', {
    xr: [0, 1], yr: [-0.2, 1.25], xTicks: [0, 0.5, 1], xLabel: 'time (s)',
    labels: [['roll rate p', '--roll'], ['bank φ', '--ink-2']],
    series: () => [
      { tok: '--roll', width: 2.2, pts: range(0, 1, 80, (t) => (t < 0.1 ? 1 : Math.exp(-8.4 * (t - 0.1)))) },
      { tok: '--ink-2', width: 1.6, dash: [4, 3], pts: range(0, 1, 80, (t) => (t < 0.1 ? t * 8.4 / 1.0 * 0.1 : 0.084 + (1 - Math.exp(-8.4 * (t - 0.1))) * 0.9)) },
    ],
  });
  spark('mode-spiral', {
    xr: [0, 60], yr: [-0.2, 3], xTicks: [0, 20, 40, 60], xLabel: 'time (s)',
    labels: [['bank, divergent', '--unstable'], ['bank, convergent', '--stable']],
    series: () => [
      { tok: '--unstable', width: 2.2, pts: range(0, 60, 120, (t) => 0.5 * Math.exp(0.03 * t)) },
      { tok: '--stable', width: 2.2, dash: [5, 4], pts: range(0, 60, 120, (t) => 0.5 * Math.exp(-0.03 * t)) },
    ],
  });
  spark('mode-dutch', {
    xr: [0, 16], yr: [-1.9, 1.9], xTicks: [0, 4, 8, 12, 16], xLabel: 'time (s)',
    labels: [['sideslip β', '--yaw'], ['bank φ', '--roll']],
    series: () => [
      { tok: '--yaw', width: 2, pts: range(0, 16, 320, (t) => Math.exp(-0.14 * t) * Math.sin(2.4 * t)) },
      { tok: '--roll', width: 2, pts: range(0, 16, 320, (t) => 1.5 * Math.exp(-0.14 * t) * Math.sin(2.4 * t - 1.9)) },
    ],
  });
})();
