/* Shared concept-drill engine.
   Question formats mirror the course quizzes: multiple choice, multiple answer (select all that apply),
   true or false, and hot spot (click the part of a figure). Every option carries its own reason.
   Features: topic filters, a "retry missed" pass, and a random mock quiz.

   ASL.drill({ Q, TOPICS, html, figures, mockSize })
     Q: [{ t, q, o: [[text, 1|0, why, partId?], ...], why, multi?, tf?, hot? }]
        multi: select all that apply.  tf: options stay in the order given (True, False).
        hot: name of a figure in `figures`; each option's partId names the clickable parts it owns.
     TOPICS: { key: label }.  html: text -> HTML formatter (subscripts).  figures: { name: () => svg markup }.
   Element ids used: quiz-list, quiz-topics, quiz-score, quiz-missed, quiz-reset, quiz-empty, quiz-mock (optional). */
(function () {
  'use strict';
  const ASL = (window.ASL = window.ASL || {});
  ASL.drill = function (cfg) {
    // Collect mode (the Final Review page): each lab's bank registers itself instead of rendering, and
    // js/final/final.js merges them into one drill. cfg.name says which lab a bank belongs to.
    if (Array.isArray(ASL.collect)) { ASL.collect.push(cfg); return; }
    const { Q, TOPICS } = cfg, f = cfg.html || ((t) => t), figures = cfg.figures || {}, mockSize = cfg.mockSize || 12;
    const $ = (id) => document.getElementById(id);
    const list = $('quiz-list');
    if (!list) return;
    const filt = $('quiz-topics'), stats = $('quiz-score'), btnMissed = $('quiz-missed'), btnReset = $('quiz-reset'), empty = $('quiz-empty'), btnMock = $('quiz-mock');
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const all = Q.map((_, i) => i);
    const state = Q.map(() => ({ done: false, ok: false, order: [], sel: new Set() }));
    let topic = 'all', subset = null, subsetName = '';
    const KIND = (x) => (x.hot ? 'Hot spot' : x.multi ? 'Multiple answer · select all that apply' : x.tf ? 'True or false' : 'Multiple choice');

    const count = (t) => Q.filter((x) => t === 'all' || x.t === t).length;
    filt.innerHTML = [['all', 'All topics']].concat(Object.entries(TOPICS)).map(([k, n]) => `<button type="button" class="chip" data-t="${k}" aria-pressed="${k === topic}">${f(n)} · ${count(k)}</button>`).join('');
    const pressTopic = (t) => { for (const c of filt.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c.dataset.t === t)); };
    for (const b of filt.querySelectorAll('.chip')) b.addEventListener('click', () => { topic = b.dataset.t; subset = null; pressTopic(topic); show(); });

    function card(i) {
      const x = Q[i], s = state[i];
      const el = document.createElement('div');
      el.className = 'q'; el.dataset.i = i;
      const nOk = x.o.filter((o) => o[1]).length;
      const role = x.multi ? 'checkbox' : 'radio';
      const optBtn = (j) => `<button type="button" class="opt" role="${role}" aria-checked="false" data-j="${j}"><span class="mark ${x.multi ? 'box' : 'radio'}"></span><span class="body"><span class="ot">${f(x.o[j][0])}</span><span class="ow" hidden></span></span></button>`;
      el.innerHTML = `
        <div class="qhead"><span class="qn">Question ${i + 1} of ${Q.length} · ${f(TOPICS[x.t])}</span><span class="kind${x.multi ? ' multi' : ''}${x.hot ? ' hot' : ''}">${KIND(x)}</span></div>
        <div class="qt">${f(x.q)}</div>
        ${x.hot ? `<div class="hotfig" role="group" aria-label="Figure: click the part that answers the question">${figures[x.hot]()}</div><p class="hint hot-hint">Click the part itself in the figure. Each part highlights as you point at it.</p>` : ''}
        <div class="opts" role="${x.multi ? 'group' : 'radiogroup'}"${x.hot ? ' hidden' : ''}>${s.order.map(optBtn).join('')}</div>
        ${x.multi ? '<div class="qfoot"><button type="button" class="btn check">Check answer</button><span class="hint">There may be one correct option, several, or all of them. Credit needs every option judged correctly.</span></div>' : ''}
        <div class="why" hidden></div>`;
      const opts = [...el.querySelectorAll('.opt')], why = el.querySelector('.why');
      const parts = x.hot ? [...el.querySelectorAll('.hotfig [data-part]')] : [];
      const partIdx = (p) => x.o.findIndex((o) => o[3] === p.dataset.part);
      const grade = () => {
        s.done = true;
        let right = 0;
        for (const b of opts) {
          const j = +b.dataset.j, [, good, reason] = x.o[j], picked = s.sel.has(j), ow = b.querySelector('.ow'), mk = b.querySelector('.mark');
          b.disabled = true;
          if (!!good === picked) right++;
          let label;
          if (good && picked) { b.classList.add('right'); mk.textContent = '✓'; label = x.hot ? 'Correct part' : 'Correct'; }
          else if (good && !picked) { b.classList.add(x.multi ? 'missed' : 'right'); mk.textContent = '✓'; label = x.multi ? 'Should be selected' : x.hot ? 'The answer' : 'Correct answer'; }
          else if (!good && picked) { b.classList.add('wrong'); mk.textContent = '✕'; label = x.hot ? 'You clicked this' : 'Not correct'; }
          else label = x.multi ? 'Correctly left out' : x.hot ? 'Other part' : 'Why not';
          ow.hidden = false; ow.innerHTML = `<b class="${good ? 'c-stable' : picked ? 'c-unstable' : ''}">${label}:</b> ${f(reason)}`;
        }
        if (x.hot) {
          el.querySelector('.opts').hidden = false; el.querySelector('.hot-hint').hidden = true;
          for (const p of parts) { const j = partIdx(p); p.classList.add('graded'); if (x.o[j] && x.o[j][1]) p.classList.add('right'); else if (s.sel.has(j)) p.classList.add('wrong'); p.removeAttribute('tabindex'); }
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
      for (const p of parts) {
        const pick = () => { if (s.done) return; const j = partIdx(p); if (j < 0) return; s.sel = new Set([j]); grade(); };
        p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button');
        p.setAttribute('aria-label', 'part of the figure');
        p.addEventListener('click', pick);
        p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      }
      const chk = el.querySelector('.check'); if (chk) chk.addEventListener('click', grade);
      return el;
    }
    function build(only) {
      Q.forEach((x, i) => {
        if (only && !only.includes(i)) return;
        const order = x.o.map((_, j) => j);
        state[i] = { done: false, ok: false, order: x.tf || x.hot ? order : shuffle(order), sel: new Set() };
        const old = list.querySelector(`.q[data-i="${i}"]`), el = card(i);
        old ? old.replaceWith(el) : list.appendChild(el);
      });
    }
    const inView = (i) => (subset ? subset.includes(i) : topic === 'all' || Q[i].t === topic);
    function show() {
      let n = 0;
      // in a mock quiz, show the questions in their drawn order
      if (subset && subsetName === 'mock') for (const i of subset) list.appendChild(list.querySelector(`.q[data-i="${i}"]`));
      else for (const i of all) list.appendChild(list.querySelector(`.q[data-i="${i}"]`));
      for (const el of list.querySelectorAll('.q')) { const vis = inView(+el.dataset.i); el.hidden = !vis; if (vis) n++; }
      empty.hidden = n > 0;
      score();
    }
    function score() {
      const idx = all.filter(inView), done = idx.filter((i) => state[i].done), ok = done.filter((i) => state[i].ok);
      const missed = all.filter((i) => state[i].done && !state[i].ok);
      const where = subset ? (subsetName === 'mock' ? ' in this mock quiz' : ' in this retry') : topic === 'all' ? '' : ' in this topic';
      let txt = `Correct ${ok.length} / ${done.length} answered · ${idx.length - done.length} left${where}`;
      if (subset && subsetName === 'mock' && done.length === idx.length) txt = `Mock quiz finished: ${ok.length} / ${idx.length} (${Math.round((100 * ok.length) / idx.length)}%)`;
      stats.textContent = txt;
      btnMissed.disabled = missed.length === 0;
      btnMissed.textContent = missed.length ? `Retry the ${missed.length} missed` : 'Retry missed';
    }
    btnMissed.addEventListener('click', () => {
      const missed = all.filter((i) => state[i].done && !state[i].ok);
      if (!missed.length) return;
      build(missed); subset = missed; subsetName = 'retry'; topic = 'all'; pressTopic('all');
      show(); list.scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
    btnReset.addEventListener('click', () => { subset = null; build(); show(); });
    if (btnMock) btnMock.addEventListener('click', () => {
      // draw from every topic in turn so the mock quiz is mixed, the way the course quizzes are
      const byTopic = Object.keys(TOPICS).map((t) => shuffle(all.filter((i) => Q[i].t === t)));
      const pick = [];
      while (pick.length < Math.min(mockSize, Q.length)) for (const pool of byTopic) { if (pool.length && pick.length < mockSize) pick.push(pool.pop()); }
      shuffle(pick);
      build(pick); subset = pick; subsetName = 'mock'; topic = 'all'; pressTopic('all');
      show(); list.scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
    build(); show();
  };
})();
