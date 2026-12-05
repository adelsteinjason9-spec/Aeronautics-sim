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

    /* Progress across sessions, kept in this browser only: for each question [times answered, times right,
       1 if the latest answer was right]. Questions are keyed by a hash of their text so the record survives
       reordering. Used by the progress table, the "last got wrong" drill and the mock quiz's choice of questions. */
    const PKEY = 'asl-drill-progress:' + location.pathname;
    const qid = Q.map((x) => { const s = x.q + '|' + x.o.map((o) => o[0]).join('|'); let h = 5381; for (let k = 0; k < s.length; k++) h = ((h << 5) + h + s.charCodeAt(k)) | 0; return (h >>> 0).toString(36); });
    let prog = (() => { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { return {}; } })();
    const saveProg = () => { try { localStorage.setItem(PKEY, JSON.stringify(prog)); } catch (e) { /* storage unavailable: progress lasts for this visit only */ } };
    const record = (i, ok) => { const p = prog[qid[i]] || [0, 0, 0]; p[0]++; if (ok) p[1]++; p[2] = ok ? 1 : 0; prog[qid[i]] = p; saveProg(); progress(); };
    const need = (i) => { const p = prog[qid[i]]; return !p ? 2 : p[2] ? 0 : 1; }; // 2 never seen, 1 last answer wrong, 0 last answer right
    // points: every question is worth 1; select-all questions can earn part of it (see grade)
    const pts = (v) => String(+v.toFixed(2));
    const credit = (ids) => ids.reduce((a, i) => a + (state[i].credit || 0), 0);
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
        ${x.multi ? '<div class="qfoot"><button type="button" class="btn check">Check answer</button><span class="hint">Scored like the exam: partial credit for each correct box, and each wrong box counts negative. There may be one correct option, several, or all of them.</span></div>' : ''}
        <div class="why" hidden></div>`;
      const opts = [...el.querySelectorAll('.opt')], why = el.querySelector('.why');
      const parts = x.hot ? [...el.querySelectorAll('.hotfig [data-part]')] : [];
      const partIdx = (p) => x.o.findIndex((o) => o[3] === p.dataset.part);
      const grade = () => {
        s.done = true;
        let right = 0, hits = 0, slips = 0;
        for (const b of opts) {
          const j = +b.dataset.j, [, good, reason] = x.o[j], picked = s.sel.has(j), ow = b.querySelector('.ow'), mk = b.querySelector('.mark');
          b.disabled = true;
          if (!!good === picked) right++;
          if (picked) { if (good) hits++; else slips++; }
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
        // "Select all that apply" is scored the way the exams state it: partial credit, and incorrect answers
        // count negative. Each correct box is worth an equal share of the question, each wrong box takes one
        // share away, and the question cannot go below zero. Every other format is all or nothing.
        s.credit = x.multi ? Math.max(0, (hits - slips) / nOk) : s.ok ? 1 : 0;
        record(i, s.ok);
        el.classList.add(s.ok ? 'done-ok' : s.credit > 0 ? 'done-part' : 'done-bad');
        const multiHead = () => `<b class="${s.credit > 0 ? 'c-marginal' : 'c-unstable'}">${s.credit > 0 ? 'Partial credit' : 'No credit'}: ${pts(s.credit)} of 1 point.</b> You marked ${hits} of the ${nOk} correct ${nOk === 1 ? 'box' : 'boxes'}${slips ? ` and ${slips} wrong ${slips === 1 ? 'one' : 'ones'}. Each wrong box cancels a right one` : ''}.`;
        const head = s.ok ? '<b class="c-stable">Correct.</b>' : x.multi ? multiHead() : '<b class="c-unstable">Not quite.</b>';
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
      const idx = all.filter(inView), done = idx.filter((i) => state[i].done), got = credit(done);
      const missed = all.filter((i) => state[i].done && !state[i].ok);
      const where = subset ? (subsetName === 'mock' ? ' in this mock quiz' : subsetName === 'focus' ? ' in this set' : ' in this retry') : topic === 'all' ? '' : ' in this topic';
      let txt = `Score ${pts(got)} / ${done.length} answered · ${idx.length - done.length} left${where}`;
      if (subset && subsetName === 'mock' && done.length === idx.length) txt = `Mock quiz finished: ${pts(got)} / ${idx.length} points (${Math.round((100 * got) / idx.length)}%)`;
      stats.textContent = txt;
      btnMissed.disabled = missed.length === 0;
      btnMissed.textContent = missed.length ? `Retry the ${missed.length} missed` : 'Retry missed';
      report(idx, done);
    }

    /* ---- results: a per-topic breakdown and a plain-text summary to paste into a chat or notes.
       Optional elements: quiz-breakdown, quiz-copy, quiz-copy-last, quiz-copy-msg, quiz-export (a textarea).
       The last finished mock quiz is kept in this browser only, so it survives a reload. ---- */
    const brk = $('quiz-breakdown'), btnCopy = $('quiz-copy'), btnLast = $('quiz-copy-last'), copyMsg = $('quiz-copy-msg'), exportEl = $('quiz-export');
    const plain = (h) => { const d = document.createElement('div'); d.innerHTML = f(String(h)); return d.textContent.replace(/\s+/g, ' ').trim(); };
    const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
    const KEY = 'asl-drill-last-mock:' + location.pathname;
    const store = {
      get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } },
      set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage unavailable: the summary just is not kept */ } },
    };
    function summary() {
      const idx = all.filter(inView), done = idx.filter((i) => state[i].done);
      const mode = subset ? (subsetName === 'mock' ? `mock quiz, ${idx.length} questions` : subsetName === 'focus' ? `focused set, ${idx.length} questions` : 'retry of missed questions') : topic === 'all' ? 'all topics' : `topic: ${plain(TOPICS[topic])}`;
      const lines = [`${document.title} results (${mode})`, `Score: ${pts(credit(done))}/${done.length} points on the questions answered${done.length < idx.length ? `, ${idx.length - done.length} not answered` : ''} (select-all questions give partial credit and wrong boxes count negative)`];
      const per = Object.keys(TOPICS).map((t) => { const d = done.filter((i) => Q[i].t === t); return d.length ? `${plain(TOPICS[t])} ${pts(credit(d))}/${d.length}` : ''; }).filter(Boolean);
      if (per.length) lines.push('By topic: ' + per.join('; '));
      const missed = done.filter((i) => !state[i].ok);
      if (missed.length) lines.push('Missed:');
      missed.forEach((i, n) => {
        const x = Q[i], s = state[i];
        const chose = x.o.filter((_, j) => s.sel.has(j)).map((o) => clip(plain(o[0]), 70)).join(' / ') || '(nothing selected)';
        const right = x.o.filter((o) => o[1]).map((o) => clip(plain(o[0]), 70)).join(' / ');
        lines.push(`${n + 1}. [${plain(TOPICS[x.t])} · ${KIND(x).split(' ·')[0]}] ${clip(plain(x.q), 150)} | Chose: ${chose} | Correct: ${right}${x.multi ? ` | Credit: ${pts(s.credit || 0)}` : ''}`);
      });
      return lines.join('\n');
    }
    function showExport(text) {
      if (!exportEl) return;
      exportEl.hidden = false; exportEl.value = text; exportEl.focus(); exportEl.select();
      const say = (copied) => { if (copyMsg) copyMsg.textContent = copied ? 'Copied. Paste it into your chat or notes.' : 'Select all of the text below and copy it.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => say(true), () => say(false)); else say(false);
    }
    function report(idx, done) {
      if (brk) brk.innerHTML = Object.keys(TOPICS).map((t) => {
        const d = done.filter((i) => Q[i].t === t); if (!d.length) return '';
        const r = credit(d);
        return `<span class="${r / d.length < 0.6 ? 'low' : ''}">${f(TOPICS[t])} ${pts(r)}/${d.length}</span>`;
      }).join('');
      if (btnCopy) btnCopy.disabled = done.length === 0;
      if (subset && subsetName === 'mock' && done.length && done.length === idx.length) store.set({ when: Date.now(), text: summary() });
      if (btnLast) { const last = store.get(); btnLast.hidden = !last; if (last) btnLast.textContent = `Copy my last finished mock (${new Date(last.when).toLocaleDateString()})`; }
    }
    /* ---- progress table. Optional elements: quiz-progress, quiz-weak, quiz-forget ---- */
    const progEl = $('quiz-progress'), btnWeak = $('quiz-weak'), btnForget = $('quiz-forget');
    function progress() {
      const weak = all.filter((i) => need(i) === 1);
      if (btnWeak) { btnWeak.disabled = weak.length === 0; btnWeak.textContent = weak.length ? `Drill the ${weak.length} I last got wrong` : 'Drill what I last got wrong'; }
      if (!progEl) return;
      const row = (name, ids) => {
        const n = ids.length, seen = ids.filter((i) => prog[qid[i]]), right = seen.filter((i) => prog[qid[i]][2]).length, wrong = seen.length - right;
        const rate = seen.length ? right / seen.length : 0, enough = seen.length >= Math.min(n, Math.max(8, Math.ceil(n * 0.4)));
        const [cls, label] = !seen.length ? ['none', 'Not started'] : !enough ? ['few', 'Too few to tell'] : rate >= 0.85 ? ['good', 'Solid'] : rate >= 0.7 ? ['mid', 'Close'] : ['low', 'Work on this'];
        return `<tr><th scope="row">${name}<span class="pst ${cls}">${label}</span></th><td class="bar"><span class="pbar" role="img" aria-label="${right} right, ${wrong} wrong, ${n - seen.length} not seen yet"><i class="r" style="width:${(100 * right) / n}%"></i><i class="w" style="width:${(100 * wrong) / n}%"></i></span></td><td class="num">${seen.length}/${n}<span class="wd"> seen</span></td><td class="num">${seen.length ? Math.round(rate * 100) + '%<span class="wd"> right</span>' : ''}</td></tr>`;
      };
      progEl.innerHTML = `<table class="ptable"><tbody>${Object.keys(TOPICS).map((t) => row(f(TOPICS[t]), all.filter((i) => Q[i].t === t))).join('')}${row('<b>Everything</b>', all)}</tbody></table>`;
    }
    if (btnWeak) btnWeak.addEventListener('click', () => {
      const weak = all.filter((i) => need(i) === 1);
      if (!weak.length) return;
      build(weak); subset = weak; subsetName = 'retry'; topic = 'all'; pressTopic('all');
      show(); list.scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
    if (btnForget) {
      let armed = 0;
      btnForget.addEventListener('click', () => {
        if (!armed) { btnForget.textContent = 'Press again to erase my progress'; armed = setTimeout(() => { armed = 0; btnForget.textContent = 'Reset my progress'; }, 4000); return; }
        clearTimeout(armed); armed = 0; btnForget.textContent = 'Reset my progress'; prog = {}; saveProg(); progress();
      });
    }
    if (btnCopy) btnCopy.addEventListener('click', () => showExport(summary()));
    if (btnLast) btnLast.addEventListener('click', () => { const last = store.get(); if (last) showExport(last.text); });
    btnMissed.addEventListener('click', () => {
      const missed = all.filter((i) => state[i].done && !state[i].ok);
      if (!missed.length) return;
      build(missed); subset = missed; subsetName = 'retry'; topic = 'all'; pressTopic('all');
      show(); list.scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
    btnReset.addEventListener('click', () => { subset = null; build(); show(); });
    if (btnMock) btnMock.addEventListener('click', () => {
      // draw from every topic in turn so the mock quiz is mixed, the way the course quizzes are
      // and within a topic take questions never seen first, then ones last answered wrong (pop() takes from the end)
      const byTopic = Object.keys(TOPICS).map((t) => shuffle(all.filter((i) => Q[i].t === t)).sort((a, b) => need(a) - need(b)));
      const pick = [];
      while (pick.length < Math.min(mockSize, Q.length)) for (const pool of byTopic) { if (pool.length && pick.length < mockSize) pick.push(pool.pop()); }
      shuffle(pick);
      build(pick); subset = pick; subsetName = 'mock'; topic = 'all'; pressTopic('all');
      show(); list.scrollIntoView({ behavior: ASL.reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
    build(); show(); progress();
    // lets a page offer its own narrower sets of questions (the Final Review's sub-topic chips)
    return { focus(ids) { if (!ids.length) return; build(ids); subset = ids; subsetName = 'focus'; topic = 'all'; pressTopic('all'); show(); } };
  };
})();
