// Weekly mocks: the agreement, the test that counts every exit, and the score report. The rules are in core.js.
const inMock = () => state.session?.type === 'exam';
const MOCK_GOALS = ['On reading questions, I say the answer in my own words before I look at the choices.', 'When two choices look right, I find the words in the text that rule one out.', 'In Math, I read again what the question asks for before I pick.', 'After two minutes on one question, I guess, mark it and move on.'];
const mockOf = (n) => state.mocks.find((m) => m.n === n);
const total = (m) => m.scores[0] + m.scores[1];
const canFull = () => !!document.fullscreenEnabled;
const goFull = () => (canFull() ? document.documentElement.requestFullscreen().catch(() => {}) : Promise.resolve());

const mockCard = () => {
  const n = SAT.nextMock(state);
  return n && SAT.mocks[n - 1] && SAT.mockDay(state, n) < SAT.endOf(state) ? `<section><h2>Weekly mock</h2><p><strong>Mock ${n}</strong>, for ${day(SAT.mockDay(state, n), { weekday: 'long', day: 'numeric', month: 'long' })}. 98 hard questions in one sitting.</p><a class="btn" href="#/mocks/${n}">Open mock ${n}</a></section>` : '';
};

const mocksRoute = (p) => {
  if (!p[1]) return mocksView();
  const n = +p[1], m = mockOf(n);
  if (!SAT.mocks[n - 1]) return missing();
  return !m ? agreementView(n) : p[2] ? mockQuestionView(m, p[2]) : reportView(m);
};

function mocksView() {
  const scored = state.mocks.filter((m) => m.scores), next = SAT.nextMock(state);
  const rows = Array.from({ length: SAT.MOCKS }, (_, k) => k + 1).filter((n) => mockOf(n) || SAT.mockDay(state, n) < SAT.endOf(state)).map((n) => {
    const m = mockOf(n), date = day(m ? m.date : SAT.mockDay(state, n), { weekday: 'short', day: 'numeric', month: 'short' });
    if (!SAT.mocks[n - 1]) return `<li><div class="file">${art('clock')}<span class="name">Mock ${n}</span><span class="info"><span>${date}</span><span>Not written yet</span></span></div></li>`;
    return row(m ? 'check' : 'file', `#/mocks/${n}`, `Mock ${n}`, `<span>${date}</span><span>${!m ? (n === next ? 'Next' : 'Open') : m.scores ? `About ${total(m)}` : 'Voided'}</span>`);
  }).join('');
  const change = (m, k) => (k ? `${total(m) - total(scored[k - 1]) >= 0 ? '+' : '−'}${Math.abs(total(m) - total(scored[k - 1]))}` : '');
  return shell(`<h1>Weekly mocks</h1><p class="lead">A full test every Sunday, built only from hard questions. Each one has the same mix of skills, so you can compare them.</p>
    <p>Every question is hard. If a section of yours is under about 600, take an official Bluebook practice test first.</p>
    ${scored.length ? `<h2>Your scores (estimates)</h2><div class="scroll"><table class="data"><thead><tr><th>Mock</th><th>Reading and Writing</th><th>Math</th><th>Total</th><th>Change</th><th>Exits</th></tr></thead><tbody>${scored.map((m, k) => `<tr><th scope="row">${m.n}</th><td>${m.scores[0]}</td><td>${m.scores[1]}</td><td><strong>${total(m)}</strong></td><td>${change(m, k)}</td><td>${m.exits.length}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <h2>Mocks before your test</h2><ul class="files">${rows}</ul>`, '#/mocks');
}

function agreementView(n) {
  const last = state.mocks.at(-1);
  return shell(`${crumbs([['#/mocks', 'Weekly mocks'], [null, `Mock ${n}`]])}<h1>Mock ${n}</h1>
    <ol class="outline"><li><strong>Reading and Writing</strong><span>2 modules, 27 questions and 32 minutes each</span></li><li><strong>Break</strong><span>10 minutes</span></li><li><strong>Math</strong><span>2 modules, 22 questions and 35 minutes each</span></li></ol>
    <form data-form="mock"><input type="hidden" name="n" value="${n}">
    <section><h2>One habit for this test</h2><p>Pick one. The report asks whether you kept it.</p>${last?.goal && last.kept && last.kept !== 'Yes' ? `<p class="muted">Last time: ${esc(last.goal)} You kept it: ${last.kept.toLowerCase()}.</p>` : ''}
      <fieldset class="goals"><legend class="sr">Habit</legend>${MOCK_GOALS.map((g, k) => `<label><input type="radio" name="goal" value="${k}" ${k ? '' : 'required'}><span>${g}</span></label>`).join('')}</fieldset></section>
    <section><h2>Agreement</h2><ol class="steps"><li>I will not leave until the test ends. There is no exit button and no pause.</li>
      <li>${canFull() ? 'Leaving full screen (Esc does it), ' : ''}${canFull() ? 'changing' : 'Changing'} tab or window, or closing the page counts as an exit. The clock keeps running.</li>
      <li>Every exit costs Campus rolls. <strong>The third exit voids the mock</strong>, and I get no score.</li>
      <li>I will not take screenshots, copy questions or look anything up.</li>
      <li>My phone is away, my laptop is charging, and I have 2 hours and 25 minutes.</li></ol>
      ${canFull() ? '' : '<p class="muted">This page cannot go full screen here. On the hosted site it can.</p>'}
      <label class="field">Type your name to sign<input name="name" required minlength="2" maxlength="60" autocomplete="off" pattern=".*\\S.*\\S.*"></label>
      <div class="actions"><button class="btn primary big">Sign and start</button></div></section></form>`, '#/mocks');
}
function signMock(v) {
  const start = () => {
    state.session = null; closeCalc(); Object.assign(ui, { nav: false, check: false, hideTime: false, formulas: false, last: null });
    // The clock starts once full screen has settled, so the browser's own message costs nothing.
    goFull().then(() => { SAT.startMock(state, +v.get('n'), v.get('name').trim(), MOCK_GOALS[+v.get('goal')], Date.now()); save(); go('#/class'); });
  };
  if (state.session) ask('You have a class in progress. Leave it and lose its answers?', 'Leave it', start); else start();
}

const exitsText = (n) => `${plural(n, 'exit')} of ${SAT.MAX_EXITS}`;
const awayView = (s) => `<div class="exam">${bar(s)}<main class="page narrow"><section><h1>You left the test</h1><p class="lead">That is <mark>${exitsText(s.exits.length)}</mark>. The clock is still running.</p><p>${s.exits.length === SAT.MAX_EXITS - 1 ? 'One more exit voids this mock.' : 'You signed that you would stay. Come back and finish.'}</p><div class="actions"><button class="btn primary big" data-act="mock-back">Back to the test</button></div></section></main></div>`;
const breakView = (s) => `<div class="exam">${bar(s)}<main class="page narrow"><section><h1>Break</h1><p class="lead">Reading and Writing is done. Math starts when you press the button.</p><p class="big-time" id="time">${clock(s.left)}</p><p>Stand up, drink water, leave your phone where it is. Leaving the page is fine until you start.</p><div class="actions"><button class="btn primary big" data-act="mock-math">Start Math</button></div></section></main></div>`;

// After every change: still in the test, on a break, or over.
function mockMoved(text) {
  Object.assign(ui, { nav: false, check: false, formulas: false });
  closeCalc(); save();
  if (text) document.getElementById('live').textContent = text;
  if (inMock()) { render(); return scrollTo(0, 0); }
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  go(`#/mocks/${state.mocks.at(-1).n}`);
}
function moveOn() { SAT.nextModule(state, Date.now(), today()); mockMoved(); }
function leftMock() {
  if (!inMock() || state.session.phase !== 'main' || state.session.away) return;
  SAT.leaveMock(state, Date.now(), today()); mockMoved('You left the test');
}
// Closing the page, a crash and a dead battery all end up here when the page opens again.
function resumeMock() {
  if (!inMock()) return;
  SAT.leaveMock(state, Date.now(), today());
  if (inMock()) SAT.mockTick(state, Date.now(), today());
  save();
}
setInterval(() => {
  if (!inMock()) return;
  const s = state.session, was = s.left;
  if (SAT.mockTick(state, Date.now(), today())) return mockMoved('Time is up. Your answers were handed in.');
  const el = document.getElementById('time');
  if (el && s.left !== was) { el.classList.toggle('low', s.left <= 60); if (!ui.hideTime || s.phase === 'break') el.textContent = clock(s.left); }
  if (s.phase === 'main' && was > 300 && s.left <= 300) document.getElementById('live').textContent = 'Five minutes left';
}, 500);
document.addEventListener('visibilitychange', () => { if (document.hidden) leftMock(); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) leftMock(); });
// Another window on top hides nothing, but takes the focus. A second of grace forgives a passing message.
addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) leftMock(); }, 1000));
addEventListener('keyup', (e) => { if (e.key === 'PrintScreen' && inMock()) { state.session.shots++; save(); } });
for (const type of ['copy', 'contextmenu']) document.addEventListener(type, (e) => { if (inMock()) e.preventDefault(); });

const answerText = (q, given) => ((given ?? '') === '' ? 'Blank' : q.type === 'grid' ? esc(given) : LETTERS[given]);
function reportView(m) {
  const prev = state.mocks.filter((x) => x.scores && x.n < m.n).at(-1), skills = SAT.mockSkills(m), modules = SAT.mocks[m.n - 1];
  const low = m.scores && [...skills].sort((a, b) => a.right / a.of - b.right / b.of)[0], goal = SAT.goal(state), left = goal - (m.scores ? total(m) : 0);
  const near = (x, by, min, max) => `${Math.max(min, x - by)} to ${Math.min(max, x + by)}`;
  const section = (name, k, of) => `<div><span>${name}</span><strong>${m.scores[k]}</strong><small>${near(m.scores[k], 50, 200, 800)}</small><small>${m.right[k]} of ${of} right</small></div>`;
  const bars = (name) => `<h3>${name}</h3><ul class="skills">${skills.filter((x) => x.c.section === name).map((x) => `<li><a href="#/bank/${x.c.id}">${esc(x.c.name)}</a><span>${x.right} of ${x.of}</span><i aria-hidden="true"><b style="width:${(100 * x.right) / x.of}%"></b></i></li>`).join('')}</ul>`;
  const list = (ids, k) => `<details class="week"><summary><strong>Module ${(k % 2) + 1}</strong><span>${k < 2 ? 'Reading and Writing' : 'Math'}</span><span>${ids.filter((id) => SAT.isRight(SAT.byId[id], m.ans[id])).length} of ${ids.length}</span></summary><div class="scroll"><table class="data"><thead><tr><th>No.</th><th>Skill</th><th>Your answer</th><th>Correct answer</th><th></th></tr></thead><tbody>${ids.map((id, i) => { const q = SAT.byId[id], ok = SAT.isRight(q, m.ans[id]);
    return `<tr><th scope="row">${i + 1}</th><td>${esc(SAT.units[q.skill].name)}</td><td><span class="${ok ? 'ok' : 'no'}">${answerText(q, m.ans[id])}, ${ok ? 'right' : (m.ans[id] ?? '') === '' ? 'missed' : 'wrong'}</span></td><td>${q.type === 'grid' ? esc(q.answer[0]) : LETTERS[q.answer]}</td><td><a href="#/mocks/${m.n}/${id}" aria-label="Review question ${i + 1}">Review</a></td></tr>`; }).join('')}</tbody></table></div></details>`;
  return shell(`${crumbs([['#/mocks', 'Weekly mocks'], [null, `Mock ${m.n}`]])}<h1>Mock ${m.n} score report</h1>
    <section class="score">${m.scores ? `<h2>${day(m.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><div class="score-row"><div class="score-total"><span>Total, estimated</span><strong>${total(m)}</strong><small>${near(total(m), 80, 400, 1600)}</small>${prev ? `<small>${total(m) - total(prev) >= 0 ? '+' : '−'}${Math.abs(total(m) - total(prev))} since mock ${prev.n}</small>` : ''}</div>${section('Reading and Writing', 0, 54)}${section('Math', 1, 44)}</div>
      <p>${left > 0 ? `${left} points to ${goal}.` : `At or above ${goal}.`} This is an estimate, because every question here is hard and none has been tried on other students. Compare your mocks with each other. The Bluebook tests in your plan give the real number.</p>`
    : `<h2>${day(m.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><p class="lead"><strong>Voided.</strong> You left ${m.exits.length} times, so there is no score. You can still review every question.</p>`}</section>
    ${m.scores ? `<section><h2>Knowledge and skills</h2>${bars('Reading and Writing')}${bars('Math')}<p>Lowest: <strong>${esc(low.c.name)}</strong>. <a href="#/bank/${low.c.id}">Practice it in the question bank</a></p></section>` : ''}
    <section><h2>How you took it</h2><p>${m.exits.length ? `You left ${plural(m.exits.length, 'time')}: ${m.exits.map((e) => `${SAT.MODULES[e.part][0]}${e.secs ? ` (${clock(e.secs)} away)` : ''}`).join('; ')}.` : 'You stayed from start to finish.'}${m.shots ? ` Print Screen was pressed ${plural(m.shots, 'time')}.` : ''}</p>
      <p>Your habit: ${esc(m.goal)}</p><div class="actions" role="group" aria-label="Did you keep it?"><span>Did you keep it?</span>${['Yes', 'Partly', 'No'].map((k) => `<button class="btn ${m.kept === k ? 'primary' : ''}" id="kept-${k}" data-act="mock-kept" data-n="${m.n}" data-k="${k}" aria-pressed="${m.kept === k}">${k}</button>`).join('')}</div></section>
    <h2>Every question</h2><div class="weeks">${modules.map(list).join('')}</div>`, '#/mocks');
}
function mockQuestionView(m, id) {
  const ids = SAT.mocks[m.n - 1].flat(), k = ids.indexOf(id);
  if (k < 0) return missing();
  const part = SAT.mocks[m.n - 1].findIndex((x) => x.includes(id)), s = { phase: 'review', name: `Mock ${m.n}: ${SAT.MODULES[part][0]}`, ans: m.ans, crossed: {}, checked: {} };
  const right = SAT.isRight(SAT.byId[id], m.ans[id]), to = (j, t, cls) => (ids[j] ? `<a class="btn ${cls}" href="#/mocks/${m.n}/${ids[j]}">${t}</a>` : '<span></span>');
  const head = `<div class="q-head"><span class="num">${SAT.mocks[m.n - 1][part].indexOf(id) + 1}</span><span>${esc(SAT.units[SAT.byId[id].skill].name)}: ${right ? 'right' : answered(s, id) ? 'wrong' : 'not answered'}</span></div>`;
  return `<div class="exam"><header class="exam-bar"><div class="exam-title">${esc(s.name)}</div><div></div><div class="exam-tools"><a class="btn quiet" href="#/mocks/${m.n}">Back to the report</a></div></header>${questionBody(s, id, head, explain(s, id) + (right || !state.misses[id] ? '' : whyMissed(id)) + flagBtn(id))}
    <footer class="exam-foot">${to(k - 1, 'Back', '')}<span class="muted">${k + 1} of ${ids.length}</span>${to(k + 1, 'Next', 'primary')}</footer></div>`;
}
const MOCK = {
  'mock-back': () => { goFull().then(() => { if (!inMock() || !state.session.away) return; SAT.returnToMock(state.session, Date.now()); save(); render(); }); },
  'mock-math': () => { goFull().then(() => { if (inMock() && state.session.phase === 'break') moveOn(); }); },
  'mock-kept': (e, d) => { mockOf(+d.n).kept = d.k; save(); render(); },
};
