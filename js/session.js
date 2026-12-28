// A running class: warm-up, notes, timed set, review, or the log page of a practice test.
const ui = { nav: false, check: false, hideTime: false, formulas: false, last: null };
let tick = null;

const newSession = (o) => ({ phase: 'main', warm: [], guide: [], hints: {}, ids: [], pos: 0, ans: {}, marked: {}, crossed: {}, checked: {}, left: 0, ...o });

function startClass(short) {
  const i = SAT.nextClass(state), cls = SAT.planOf(state)[i], kind = SAT.kind(cls), size = short ? 5 : SAT.setSize(state);
  const s = newSession({ type: kind, i, unit: cls.unit || null, short: !!short, day: today() });
  if (kind === 'set') {
    if (!short) s.warm = SAT.pickWarmup(state, cls.unit, today());
    if (!short) s.guide = SAT.pickGuided(state, cls.unit, s.warm);
    s.ids = SAT.pickMain(state, cls.unit, size, [...s.warm, ...s.guide]);
    s.phase = short ? 'main' : 'warmup';
  } else if (kind === 'errors') {
    s.ids = SAT.pickErrors(state, size, []);
  } else if (kind === 'mixed') {
    s.ids = SAT.pickMixed(state, size);
  } else s.phase = 'outside';
  s.left = SAT.seconds(s.ids);
  begin(s);
}
function startExtra(type, unit) {
  const pool = SAT.usable(state).filter((q) => q.skill === unit);
  const ids = type === 'mistakes'
    ? SAT.usable(state).filter((q) => state.misses[q.id] && (!unit || q.skill === unit)).slice(0, 12).map((q) => q.id)
    : type === 'quiz' ? pool.filter((q) => q.level !== 'easy').map((q) => [Math.random(), q.id]).sort((a, b) => a[0] - b[0]).slice(0, 8).map((x) => x[1])
      : pool.sort((a, b) => (state.answers[a.id] ? 1 : 0) - (state.answers[b.id] ? 1 : 0)).slice(0, 5).map((q) => q.id);
  if (ids.length) begin(newSession({ type, i: null, unit: unit || null, ids, left: SAT.seconds(ids) }));
}
// Practice from the question bank. Untimed shows each answer right away; timed works like a class set.
function startBank(ids, timed) {
  if (!ids.length) return;
  begin(newSession({ type: 'bank', i: null, name: `Question bank: ${bankLabel()}`, ids, warm: timed ? [] : ids, phase: timed ? 'main' : 'warmup', left: SAT.seconds(ids) }));
}
function begin(s) {
  if (state.session) return ask('You have a class in progress. Leave it and lose its answers?', 'Leave it', () => { state.session = null; begin(s); });
  Object.assign(ui, { nav: false, check: false, last: null });
  state.session = s; save(); go('#/class');
}

const sessionTitle = (s) => s.name || ({ practice: 'Practice', quiz: 'Unit quiz', mistakes: 'Your mistakes' }[s.type] ? `${{ practice: 'Practice', quiz: 'Unit quiz', mistakes: 'Your mistakes' }[s.type]}${s.unit ? ': ' + SAT.units[s.unit].name : ''}` : SAT.className(SAT.planOf(state)[s.i]));
const answered = (s, id) => s.ans[id] !== undefined && s.ans[id] !== '';
const clock = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

function sessionView() {
  const s = state.session;
  if (!s) return ui.last ? doneView() : (go('#/'), '');
  return { warmup: warmupView, guided: warmupView, notes: notesView, main: examView, review: reviewView, outside: outsideView, break: breakView }[s.phase](s);
}

const bar = (s, right = '') => `<header class="exam-bar"><div class="exam-title">${esc(sessionTitle(s))}</div>${s.phase === 'main' ? `
  <div class="timer"><span id="time" class="${s.left <= 60 ? 'low' : ''}">${ui.hideTime ? 'Time hidden' : clock(s.left)}</span><button class="link" data-act="hide-time">${ui.hideTime ? 'Show' : 'Hide'}</button></div>` : '<div></div>'}
  <div class="exam-tools">${right}${s.type === 'exam' ? '' : '<button class="btn quiet" data-act="exit">Save and exit</button>'}</div></header>`;
const mathTools = (id) => SAT.isMath(SAT.byId[id]) ? '<button class="btn quiet" data-act="calc">Calculator</button><button class="btn quiet" data-act="formulas" aria-expanded="' + ui.formulas + '">Formulas</button>' : '';

const FORMULAS = String.raw`<section class="formulas" aria-label="Formulas"><ul>
<li>Circle: \(A = \pi r^2\), \(C = 2\pi r\)</li><li>Rectangle: \(A = \ell w\)</li><li>Triangle: \(A = \frac{1}{2}bh\)</li><li>Right triangle: \(a^2 + b^2 = c^2\)</li>
<li>30-60-90 sides: \(x,\ x\sqrt{3},\ 2x\)</li><li>45-45-90 sides: \(s,\ s,\ s\sqrt{2}\)</li><li>Box: \(V = \ell w h\)</li><li>Cylinder: \(V = \pi r^2 h\)</li>
<li>Sphere: \(V = \frac{4}{3}\pi r^3\)</li><li>Cone: \(V = \frac{1}{3}\pi r^2 h\)</li><li>Pyramid: \(V = \frac{1}{3}\ell w h\)</li><li>Circle: \(360^\circ = 2\pi\) radians. Triangle angles add to \(180^\circ\)</li></ul></section>`;

// Passage and question side by side; one column when there is no passage.
function questionBody(s, id, head, after = '') {
  const q = SAT.byId[id], cross = s.crossed[id] || [], shown = s.phase === 'review' || s.checked[id];
  const given = s.ans[id];
  const choices = q.type === 'grid'
    ? `<div class="grid-in"><label for="grid">Your answer</label><input id="grid" data-grid="${id}" value="${esc(given)}" autocomplete="off" ${shown ? 'disabled' : ''} aria-describedby="grid-help"><p id="grid-help" class="hint">Enter a number, decimal or fraction such as 7/2.</p>
       ${shown ? `<p class="${SAT.isRight(q, given) ? 'ok' : 'no'}">${SAT.isRight(q, given) ? 'Correct.' : `Correct answer: ${esc(q.answer[0])}`}</p>` : ''}</div>`
    : `<fieldset class="choices"><legend class="sr">Choices</legend>${q.choices.map((c, k) => {
      const out = cross.includes(k), mark = shown ? (k === q.answer ? 'right' : String(given) === String(k) ? 'wrong' : '') : '';
      return `<div class="choice ${out && !shown ? 'out' : ''} ${mark}"><label><input type="radio" name="choice" id="c${k}" value="${k}" data-choice="${id}" ${String(given) === String(k) ? 'checked' : ''} ${shown ? 'disabled' : ''}><span class="letter">${LETTERS[k]}</span><span class="text">${rich(c)}${mark ? `<b class="tag">${mark === 'right' ? 'Correct answer' : 'Your answer'}</b>` : ''}</span></label>${shown ? '' : `<button class="strike" data-act="cross" data-k="${k}" aria-pressed="${out}" aria-label="${out ? 'Restore' : 'Cross out'} choice ${LETTERS[k]}"><s aria-hidden="true">${LETTERS[k]}</s></button>`}</div>`;
    }).join('')}</fieldset>`;
  const wide = !!q.passage;
  return `<div class="stage ${wide ? 'split' : 'single'}">${wide ? `<section class="pane passage" id="pane-a" tabindex="0" aria-label="Passage">${figure(q.figure)}<div id="ptext" data-q="${id}">${paras(q.passage)}</div>${(s.hl?.[id] || []).length ? '<button class="link" data-act="hl-clear">Clear highlights</button>' : ''}</section>` : ''}
    <section class="pane" id="pane-b" aria-label="Question">${head}${wide ? '' : figure(q.figure)}<div class="stem">${paras(q.q)}</div>${choices}${after}</section></div>`;
}

// Asked on the spot, right after a miss. The answer decides which trap the question goes to.
const whyMissed = (id) => { const m = state.misses[id]; return `<fieldset class="reasons"><legend>Why did you miss it?</legend>${SAT.REASONS.map((r, k) => `<label><input type="radio" name="reason" id="r${k}" value="${k}" data-reason="${id}" ${m?.reason === r ? 'checked' : ''}>${r}</label>`).join('')}<p class="hint">${m?.reason ? `Caught in ${TRAPS[SAT.REASONS.indexOf(m.reason)].replace('The', 'the')}. It waits for you in the Trap museum.` : 'Pick one and it goes to that trap in the museum.'}</p></fieldset>`; };
const missedNow = (s, id) => (state.misses[id] && !SAT.isRight(SAT.byId[id], s.ans[id]) ? whyMissed(id) : '');

function explain(s, id) {
  const q = SAT.byId[id], g = s.ans[id], right = SAT.isRight(q, g);
  const trap = right ? '' : q.type === 'grid' ? q.trap : answered(s, id) ? q.wrong[g] : '';
  return `<div class="explain"><h3><mark>${right ? 'Why it is right' : 'What the answer rests on'}</mark></h3>${paras(q.why)}${trap ? `<h3>${q.type === 'grid' ? 'Common error' : `Why ${LETTERS[g]} is wrong`}</h3>${paras(trap)}` : ''}</div>`;
}

const flagBtn = (id) => `<button class="link" data-act="flag" data-id="${id}">${state.flagged.includes(id) ? 'Question reported. Undo' : 'Report a problem with this question'}</button>`;

// The untimed questions: the warm-up, the guided two, and practice from the bank.
const untimed = (s) => (s.phase === 'guided' ? s.guide : s.warm);
function warmupView(s) {
  const list = untimed(s), guided = s.phase === 'guided', id = list[s.pos], q = SAT.byId[id], shown = s.checked[id];
  const head = `<div class="q-head"><span class="num">${s.pos + 1}</span><span>${s.type === 'bank' ? `${esc(SAT.units[q.skill].name)}, ${q.level}` : guided ? 'Guided, no timer' : 'Warm-up, no timer'}</span></div>`;
  const steps = SAT.units[q.skill].steps, given = guided ? s.hints[id] || 0 : 0;
  const hints = guided && !shown ? `<div class="hints">${given ? `<ol class="steps">${steps.slice(0, given).map((x) => `<li>${rich(x)}</li>`).join('')}</ol>` : ''}${given < steps.length ? `<button class="btn" data-act="hint">${given ? 'Next hint' : 'Show a hint'}</button>` : ''}</div>` : '';
  const after = shown ? missedNow(s, id) + explain(s, id) + flagBtn(id) : hints;
  return `<div class="exam">${bar(s, mathTools(id))}${ui.formulas && SAT.isMath(q) ? FORMULAS : ''}${questionBody(s, id, head, after)}
    <footer class="exam-foot">${s.type === 'bank' ? '<button class="btn" data-act="finish">Finish now</button>' : '<span></span>'}<span class="muted">${s.pos + 1} of ${list.length}</span><div>${shown
    ? `<button class="btn primary" data-act="warm-next">${s.pos + 1 < list.length ? 'Next' : s.type === 'bank' ? 'Finish' : guided ? 'Begin timed set' : 'Continue'}</button>`
    : `${s.type === 'bank' ? '<button class="btn quiet" data-act="warm-next">Skip</button>' : ''}<button class="btn primary" id="check" data-act="warm-check" ${answered(s, id) ? '' : 'disabled'}>Check</button>`}</div></footer></div>`;
}

const notesBody = (u) => `<p class="lead"><mark>${rich(u.idea)}</mark></p><h2>Method</h2><ol class="steps">${u.steps.map((x) => `<li>${rich(x)}</li>`).join('')}</ol><h2>Traps to expect</h2><ul class="steps">${u.traps.map((x) => `<li>${rich(x)}</li>`).join('')}</ul>${example(SAT.examples[u.id])}`;
// Try it first: the solution stays shut until it is opened.
const example = (e) => `<h2>One solved step by step</h2><div class="example">${paras(e.q)}${e.choices ? `<ol class="abcd">${e.choices.map((c) => `<li>${rich(c)}</li>`).join('')}</ol>` : ''}<details><summary>Try it, then open the solution</summary><ol class="steps">${e.steps.map((x) => `<li>${rich(x)}</li>`).join('')}</ol><p><strong>Answer:</strong> ${rich(e.answer)}</p></details></div>`;

function notesView(s) {
  const u = SAT.units[s.unit];
  return `${bar(s)}<main class="page notes"><h1>${esc(u.name)}</h1>${notesBody(u)}
    <div class="actions">${s.guide?.length ? `<button class="btn primary big" data-act="begin-guided">Try ${s.guide.length === 1 ? 'one' : 'two'} with hints</button><button class="link" data-act="begin-main">Skip to the timed set</button>` : `<button class="btn primary big" data-act="begin-main">Begin timed set</button><span class="muted">${plural(s.ids.length, 'question')}, ${clock(s.left)}</span>`}</div></main>`;
}

function examView(s) {
  if (s.away) return awayView(s);
  if (ui.check) return checkView(s);
  const id = s.ids[s.pos], last = s.pos === s.ids.length - 1;
  const head = `<div class="q-head"><span class="num">${s.pos + 1}</span><button class="mark" data-act="mark" aria-pressed="${!!s.marked[id]}">${icon('flag')}${s.marked[id] ? 'Marked for review' : 'Mark for review'}</button></div>`;
  return `<div class="exam">${bar(s, mathTools(id))}${ui.formulas && SAT.isMath(SAT.byId[id]) ? FORMULAS : ''}${questionBody(s, id, head)}
    ${ui.nav ? `<div class="nav-pop" id="nav-pop">${navGrid(s)}</div>` : ''}
    <footer class="exam-foot"><button class="btn" data-act="prev" ${s.pos ? '' : 'disabled'}>Back</button>
    <button class="btn quiet" id="nav-btn" data-act="nav" aria-expanded="${ui.nav}" aria-controls="nav-pop">Question ${s.pos + 1} of ${s.ids.length}</button>
    <button class="btn primary" data-act="next">${last ? 'Check work' : 'Next'}</button></footer></div>`;
}
const navGrid = (s) => `<div class="nav-grid">${s.ids.map((id, k) => `<button class="cell ${answered(s, id) ? 'filled' : ''} ${k === s.pos && !ui.check ? 'here' : ''}" data-act="jump" data-k="${k}" aria-label="Question ${k + 1}, ${answered(s, id) ? 'answered' : 'not answered'}${s.marked[id] ? ', marked' : ''}">${k + 1}${s.marked[id] ? icon('flag') : ''}</button>`).join('')}</div>
  <p class="legend"><span><i class="cell filled"></i>Answered</span><span><i class="cell"></i>Not answered</span><span>${icon('flag')}Marked</span></p>`;
function checkView(s) {
  const blank = s.ids.filter((id) => !answered(s, id)).length;
  return `<div class="exam">${bar(s)}<main class="page narrow"><h1>Check your work</h1><p>${blank ? `${plural(blank, 'question')} not answered. There is no penalty for a guess.` : 'Every question is answered.'} You can go back until you submit.</p>${navGrid(s)}
    <div class="actions"><button class="btn primary big" data-act="submit">Submit</button><button class="btn" data-act="back-to-set">Keep working</button></div></main></div>`;
}

function submitMain() {
  const s = state.session;
  if (!s || s.phase !== 'main') return;
  if (s.type === 'exam') return moveOn();
  if (s.type === 'check') return checkDone(s);
  s.ids.forEach((id) => SAT.record(state, id, SAT.isRight(SAT.byId[id], s.ans[id]), today()));
  s.phase = 'review'; s.pos = 0; ui.check = ui.nav = false;
  closeCalc(); save(); render(); scrollTo(0, 0);
}
const missedIds = (s) => s.ids.filter((id) => !SAT.isRight(SAT.byId[id], s.ans[id]));

function reviewView(s) {
  const miss = missedIds(s), right = s.ids.length - miss.length;
  if (!miss.length) return `${bar(s)}<main class="page narrow"><h1><mark>${s.ids.length} of ${s.ids.length} correct</mark></h1><p>Nothing to review.</p><div class="actions"><button class="btn primary big" data-act="finish">Finish</button></div></main>`;
  const id = miss[s.pos], m = state.misses[id] || {}, open = miss.filter((x) => state.misses[x] && !state.misses[x].reason).length;
  const head = `<div class="q-head"><span class="num">${s.ids.indexOf(id) + 1}</span><span>${answered(s, id) ? 'Missed' : 'Not answered'}</span></div>`;
  const after = `${explain(s, id)}${whyMissed(id)}
    ${flagBtn(id)}`;
  return `<div class="exam">${bar(s, `<span class="muted">${right} of ${s.ids.length} correct</span>`)}${questionBody(s, id, head, after)}
    <footer class="exam-foot"><button class="btn" data-act="rev-prev" ${s.pos ? '' : 'disabled'}>Back</button><span class="muted">Miss ${s.pos + 1} of ${miss.length}</span>
    ${s.pos + 1 < miss.length ? `<button class="btn primary" data-act="rev-next" ${m.reason ? '' : 'disabled'}>Next</button>` : `<button class="btn primary" data-act="finish" ${open ? 'disabled' : ''}>Finish</button>`}</footer></div>`;
}

// Full practice tests are taken in the Bluebook app and logged here.
function outsideView(s) {
  const cls = SAT.planOf(state)[s.i];
  const link = (href, t) => `<a class="btn" href="${href}" target="_blank" rel="noopener">${t}${icon('out')}</a>`;
  const top = s.type === 'mock' ? `<h1>${esc(cls.name)}</h1><p>Take a full test in the Bluebook app, both sections, in one sitting. It takes about 2 hours 15 minutes. Pick one you have not seen.</p>`
    : `<h1>${esc(cls.name)}</h1><p>Open the score report in My Practice and go through every miss. Log each one below.</p>${link('https://mypractice.collegeboard.org/', 'Open My Practice')}`;
  const o = s.out || (s.out = { rw: '', math: '', misses: [] });
  const field = (k, label, max, min = 0) => `<label class="field">${label}<input type="number" inputmode="numeric" min="${min}" max="${max}" step="${s.type === 'mock' ? 10 : 1}" data-out="${k}" value="${esc(o[k])}"></label>`;
  const score = s.type === 'mock' ? `<div class="row">${field('rw', 'Reading and Writing score', 800, 200)}${field('math', 'Math score', 800, 200)}</div>` : '';
  const misses = s.type === 'mock' ? '' : `<h2>Your misses</h2><p class="muted">Add each one with its question ID or a few words, and the reason.</p>
    <ul class="miss-list">${o.misses.map((m, k) => `<li><span>${esc(m.ref)}</span><span class="muted">${esc(m.reason)}</span><button class="link" data-act="out-del" data-k="${k}" aria-label="Remove ${esc(m.ref)}">Remove</button></li>`).join('')}</ul>
    <form class="row" data-form="miss"><label class="field grow">Question<input name="ref" required maxlength="120" autocomplete="off"></label><label class="field">Reason<select name="reason">${SAT.REASONS.map((r) => `<option>${r}</option>`).join('')}</select></label><button class="btn">Add</button></form>`;
  return `${bar(s)}<main class="page">${top}<h2>${s.type === 'mock' ? 'Your scores' : 'Log'}</h2>${score}${misses}<p class="no" id="out-err" role="alert"></p><div class="actions"><button class="btn primary big" data-act="finish">Finish class</button></div></main>`;
}

function finish() {
  const s = state.session, o = s.out;
  let right, total, scores;
  if (s.phase === 'outside') {
    const fail = (t) => { document.getElementById('out-err').textContent = t; };
    if (s.type === 'mock') {
      scores = [Number(o.rw), Number(o.math)];
      if (scores.some((x) => !(x >= 200 && x <= 800 && x % 10 === 0))) return fail('Enter both section scores, from 200 to 800.');
    }
    state.outside.push(...o.misses.map((m) => ({ ...m, unit: s.unit, date: today() })));
  } else {
    if (s.phase === 'warmup') s.ids = s.warm.filter((id) => s.checked[id]);   // bank practice counts only what was answered
    if (!s.ids.length) { state.session = null; closeCalc(); save(); return go(s.job ? '#/agency' : '#/bank'); }
    total = s.ids.length; right = total - missedIds(s).length; }
  const result = { i: s.i, date: today(), short: s.short, right, total, scores, unit: s.unit };
  if (s.i !== null) state.done.push(result);
  SAT.addLog(state, s.i !== null ? `Class ${s.i + 1}: ${sessionTitle(s)}` : sessionTitle(s), SAT.score(result));
  const paid = s.job ? SAT.pay(state, right, 3) : 0;
  state.agency.coins += paid;
  if (s.i !== null && state.plan && state.done.length - state.planAt >= 4) SAT.replan(state, today(), `class ${s.i + 1}`);
  ui.last = { kind: s.type, job: s.job, paid, type: s.type, title: sessionTitle(s), i: s.i, short: s.short, right, total, scores, unit: s.unit };
  state.session = null; closeCalc(); save(); render(); scrollTo(0, 0);
}
function doneView() {
  const l = ui.last, i = SAT.nextClass(state);
  const res = l.scores ? `Total ${l.scores[0] + l.scores[1]}: ${l.scores[0]} Reading and Writing, ${l.scores[1]} Math.` : l.total ? `${l.right} of ${l.total} correct.` : '';
  return shell(`<h1>${l.i === null ? 'Done' : `Class ${l.i + 1} complete`}</h1><p class="lead">${esc(l.title)}. ${res ? `<mark>${res}</mark>` : ''}</p>${l.job ? `<p>You earned <mark>${coins(l.paid)}</mark>. You have ${state.agency.coins}.</p>` : ''}${l.i !== null ? `<p>${l.short ? 'Recorded as a short class.' : 'Recorded as present.'} <mark>${l.short ? 3 : 6} rolls</mark> are waiting on your campus.</p>` : ''}
    ${l.i !== null && i >= 0 ? `<p>Next: <strong>${esc(SAT.className(SAT.planOf(state)[i]))}</strong>, ${nextDateText()}.</p>` : ''}${l.kind === 'mock' && state.plan ? '<p>The report has your skill bars. <a href="#/start/report">Add it</a> and the rest of your plan follows it.</p>' : ''}<div class="actions">${l.i !== null ? '<a class="btn primary big" href="#/campus">Go to Campus</a><a class="btn big" href="#/">Back to Today</a>' : l.job ? '<a class="btn primary big" href="#/agency">Back to the agency</a><a class="btn big" href="#/">Today</a>' : l.type === 'bank' ? '<a class="btn primary big" href="#/bank">Back to the question bank</a><a class="btn big" href="#/">Today</a>' : '<a class="btn primary big" href="#/">Back to Today</a>'}</div>`, '');
}

// Highlighter: select passage text, press Highlight (or H). Click a highlight to remove it.
const hlBtn = document.getElementById('hl-btn');
function selectedRange() {
  const box = document.getElementById('ptext'), sel = getSelection();
  if (!box || !active() || !sel.rangeCount || sel.isCollapsed) return null;
  const r = sel.getRangeAt(0);
  if (!r.intersectsNode(box)) return null;
  const clip = document.createRange(); clip.selectNodeContents(box);
  if (r.compareBoundaryPoints(Range.START_TO_START, clip) > 0) clip.setStart(r.startContainer, r.startOffset);
  if (r.compareBoundaryPoints(Range.END_TO_END, clip) < 0) clip.setEnd(r.endContainer, r.endOffset);
  const text = clip.toString(), before = document.createRange();
  if (!text.trim()) return null;
  before.selectNodeContents(box); before.setEnd(clip.startContainer, clip.startOffset);
  const a = before.toString().length + (text.length - text.trimStart().length);
  return { id: box.dataset.q, a, b: a + text.trim().length, rect: clip.getBoundingClientRect() };
}
function showHlButton() {
  const r = selectedRange();
  hlBtn.hidden = !r;
  if (!r) return;
  hlBtn.style.left = Math.max(8, Math.min(innerWidth - 130, r.rect.left + r.rect.width / 2 - 60)) + 'px';
  hlBtn.style.top = Math.max(8, Math.min(innerHeight - 120, r.rect.bottom + 10)) + 'px';
}
function addHighlight() {
  const r = selectedRange(), s = active();
  if (!r) return;
  s.hl = s.hl || {};
  s.hl[r.id] = SAT.addRange(s.hl[r.id] || [], r.a, r.b);
  getSelection().removeAllRanges(); hlBtn.hidden = true;
  save(); paint();
}
function paintHighlights() {
  const box = document.getElementById('ptext'), list = box && active()?.hl?.[box.dataset.q];
  if (!list) return;
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  let at = 0;
  for (const node of nodes) {
    const start = at, text = node.data; at += text.length;
    const parts = list.map(([a, b], k) => [Math.max(a, start) - start, Math.min(b, at) - start, k]).filter(([a, b]) => a < b);
    if (!parts.length) continue;
    const frag = document.createDocumentFragment(); let p = 0;
    for (const [a, b, k] of parts) {
      const m = document.createElement('mark');
      m.textContent = text.slice(a, b); m.dataset.act = 'hl-del'; m.dataset.k = k; m.title = 'Click to remove';
      frag.append(text.slice(p, a), m); p = b;
    }
    frag.append(text.slice(p)); node.replaceWith(frag);
  }
}

function syncTimer() {
  const s = state.session, on = s && s.type !== 'exam' && s.phase === 'main' && route() === '#/class';
  if (!on) { clearInterval(tick); tick = null; return; }
  if (tick) return;
  let last = Date.now();
  tick = setInterval(() => {
    const s = state.session;
    if (!s || s.phase !== 'main') return syncTimer();
    // Background tabs tick about once a minute; the cap keeps laptop sleep from eating the clock.
    const gone = Math.min(65, Math.round((Date.now() - last) / 1000)), before = s.left;
    if (!gone) return;
    last += gone * 1000; if (Date.now() - last > 2000) last = Date.now();
    s.left = Math.max(0, s.left - gone);
    const el = document.getElementById('time');
    if (el && !ui.hideTime) { el.textContent = clock(s.left); el.classList.toggle('low', s.left <= 60); }
    if (before > 60 && s.left <= 60) document.getElementById('live').textContent = 'One minute left';
    if (s.left % 5 === 0) save();
    if (s.left === 0) { document.getElementById('live').textContent = 'Time is up. Your answers were submitted.'; submitMain(); }
  }, 1000);
}

// The calculator lives outside #app so its graph survives re-renders. Desmos if there is a key for it, otherwise the site's own.
let calcReady = false;
const calc = () => document.getElementById('calc');
function closeCalc() { calc().hidden = true; document.body.classList.remove('with-calc'); }
function toggleCalc() {
  if (!calc().hidden) return closeCalc();
  if (document.body.classList.contains('menu')) toggleMenu(false);
  calc().hidden = false; document.body.classList.add('with-calc');
  const body = document.getElementById('calc-body'), key = !window.EMBED && state.settings.desmos;
  if (!calcReady) {
    calcReady = true;
    const own = (why = '') => { body.innerHTML = '<div></div>'; openCalcPanel(body.firstChild); document.getElementById('calc-note').textContent = why; };
    if (!key) own();
    else {
      body.innerHTML = '<div class="calc-msg">Loading Desmos</div>';
      const sc = document.createElement('script');
      sc.src = 'https://www.desmos.com/api/v1.12/calculator.js?apiKey=' + encodeURIComponent(key);
      sc.onload = () => { try { body.innerHTML = ''; Desmos.GraphingCalculator(body, { border: false }); } catch { own('Desmos did not start. Check the key in Settings.'); } };
      sc.onerror = () => own('Desmos did not load, so this is the built-in one.');
      document.head.append(sc);
    }
  }
  if (matchMedia('(pointer: fine)').matches) body.querySelector('.ck input')?.focus();
}
