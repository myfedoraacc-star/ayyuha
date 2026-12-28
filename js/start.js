// Setup, the score report reader, the quick check, and the pages that show a student's level and plan.
const draft = { test: null, goal: 1500, days: null, bars: {}, note: '' };
const longDay = (k) => day(k, { day: 'numeric', month: 'long', year: 'numeric' });
const fillDraft = () => { const st = state.settings; draft.test ??= st.start ? st.test : ''; if (st.start && !draft.days) draft.goal = SAT.goal(state); draft.days ??= [...st.days]; };
const setupPage = (step, body, back) => `<div class="setup"><header class="setup-bar"><span class="brand"><i aria-hidden="true">A</i>Ayyuha</span>${step ? `<span class="muted">Step ${step} of 3</span>` : ''}</header><main class="page narrow" id="main" tabindex="-1">${body}${back ? `<p><a href="${back}">Back</a></p>` : ''}</main></div>`;

function startView(step) {
  fillDraft();
  const known = !!state.settings.start;
  if (step === 'days') return setupPage(2, `<h1>Which days can you study?</h1><p class="lead">A class takes about 30 minutes. Pick days you can really keep.</p>
    <form data-form="start" data-step="days"><section><fieldset class="days switches"><legend class="sr">Class days</legend>${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" name="day" value="${d}" ${draft.days.includes(d) ? 'checked' : ''}>${DAYS[d]}</label>`).join('')}</fieldset><p class="no" role="alert" id="start-err"></p></section>
    <div class="actions"><button class="btn primary big">${known && state.plan ? 'Save' : 'Next'}</button></div></form>`, '#/start/test');
  if (step === 'find') return setupPage(3, `<h1>Find your weak spots</h1><p class="lead">Your plan spends its time where you lose points. Pick one.</p>
    <ul class="doors"><li><a class="door" href="#/start/report"><strong>I have a score report</strong><span>Real SAT or practice test. About 1 minute.</span></a></li>
    <li><button class="door" data-act="door" data-to="check"><strong>Check my level</strong><span>16 questions. About 20 minutes.</span></button></li>
    <li><button class="door" data-act="door" data-to="mock"><strong>Take a full mock</strong><span>98 hard questions. 2 hours 25 minutes in one sitting.</span></button></li>
    <li><button class="door" data-act="door" data-to="now"><strong>Start class 1 now</strong><span>A balanced plan. It learns your level as you answer.</span></button></li></ul>`, '#/start/days');
  if (step === 'report') return setupPage(known ? 0 : 3, reportForm(), known ? '#/level' : '#/start/find');
  if (step === 'plan' && known && state.plan) return planReady();
  const test = draft.test, soon = SAT.TESTS.filter(([d]) => d > today());
  return setupPage(1, `<h1>When is your SAT?</h1><form data-form="start" data-step="test"><section><fieldset class="goals"><legend class="sr">Test date</legend>${soon.map(([d, by]) => `<label><input type="radio" name="test" value="${d}" ${d === test ? 'checked' : ''}><span>${longDay(d)}${by ? ` <small class="muted">Register by ${day(by, { day: 'numeric', month: 'long' })}</small>` : ' <small class="muted">Expected date</small>'}</span></label>`).join('')}
    <label><input type="radio" name="test" value="" ${!test ? 'checked' : ''}><span>Not booked yet</span></label></fieldset></section>
    <section><label class="field">Target score<select name="goal">${Array.from({ length: 13 }, (_, k) => 1000 + 50 * k).map((g) => `<option ${g === draft.goal ? 'selected' : ''}>${g}</option>`).join('')}</select></label></section>
    <div class="actions"><button class="btn primary big">Next</button></div></form>`, known ? '#/' : '');
}
function reportForm() {
  const n = Object.keys(draft.bars).length, left = 8 - n;
  const bars = (s) => `<section><h2>${s}</h2>${Object.values(SAT.courses).filter((c) => c.section === s).map((c) => `<fieldset class="seven"><legend>${esc(c.name)}</legend><div>${SAT.BANDS.map(([a, b], k) => `<label class="${draft.bars[c.id] >= k ? 'on' : ''}"><input type="radio" name="${c.id}" id="b-${c.id}-${k}" value="${k}" data-bar="${c.id}" ${draft.bars[c.id] === k ? 'checked' : ''}><span class="sr">${a} to ${b}</span></label>`).join('')}</div><p class="hint">${draft.bars[c.id] === undefined ? 'Tap how many boxes are blue' : `Performance: ${SAT.BANDS[draft.bars[c.id]].join('-')}`}</p></fieldset>`).join('')}</section>`;
  return `<h1>Your score report</h1><p class="lead">Add the PDF or screenshots and the bars fill in. Or open your report and tap them yourself.</p>
    <section><div class="actions"><label class="btn big">Choose files<input class="sr" type="file" multiple accept="application/pdf,image/*" data-report></label></div><p id="read-msg" role="status">${esc(draft.note)}</p>
    <details><summary>Where is it?</summary><p>Real SAT: sign in at studentscores.collegeboard.org and open your scores. Practice test: open My Practice in Bluebook and choose the test. Scroll to the skills with seven boxes each, or download the report.</p></details>
    <p class="muted">Your file is read on this device. It is never sent or kept, only the eight bars are.</p></section>
    ${bars('Reading and Writing')}${bars('Math')}
    <div class="actions"><button class="btn primary big" data-act="report-ok" ${left ? 'disabled' : ''}>This is right</button>${left ? `<span class="muted">${plural(left, 'bar')} to go</span>` : ''}</div>`;
}
const levelBar = (l) => `<i class="seven-bar" aria-hidden="true">${SAT.BANDS.map((_, k) => `<b class="${k <= SAT.bandOf(l) ? 'on' : ''}"></b>`).join('')}</i>`;
const topicList = (a) => a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0] || '';
const nameOf = (a) => SAT.courses[a].name;
// 48 classes is the most a plan holds, so a far test leaves weeks after the last one.
function spareWeeks() {
  const left = SAT.planOf(state).length - Math.max(0, SAT.nextClass(state)), slots = SAT.slotsLeft(state, today());
  if (!state.settings.test || slots.length <= left + 7) return '';
  return `<p>The last class is on ${longDay(slots[left - 1])}. After that, take a mock every week and clear your Trap Museum until the test.</p>`;
}
function planReady() {
  const lv = SAT.levels(state), weak = SAT.weakest(state), known = Object.values(lv.areas).some((a) => a.known), plan = SAT.planOf(state).slice(Math.max(0, SAT.nextClass(state)));
  const per = {}; plan.forEach((c) => { if (c.unit) { const a = SAT.units[c.unit].course; per[a] = (per[a] || 0) + 1; } });
  const first = weak.filter((x) => per[x.a]).slice(0, 3).map((x) => x.a), less = weak.filter((x) => !per[x.a]).map((x) => nameOf(x.a));
  return setupPage(0, `<h1>Your plan is ready</h1><p class="lead"><mark>${plural(plan.length, 'class', 'classes')}</mark>${state.settings.test ? ` before ${longDay(state.settings.test)}` : ' in ten weeks'}. Target ${SAT.goal(state)}.</p>
    ${known ? `<section><h2>Most of your time goes here</h2><ul class="skills">${first.map((a) => `<li><span>${esc(nameOf(a))}</span><span>${plural(per[a], 'class', 'classes')}</span>${levelBar(lv.areas[a].level)}</li>`).join('')}</ul></section>${less.length ? `<p>No classes for now: ${esc(topicList(less))}. ${less.length > 1 ? 'They are' : 'It is'} near your target already, and mixed reviews keep checking.</p>` : ''}`
    : '<p>It starts balanced. After every fourth class it moves toward the areas where you lose points.</p>'}
    ${spareWeeks()}<h2>Your first four</h2><ol class="outline">${plan.slice(0, 4).map((c) => `<li><strong>${esc(SAT.className(c))}</strong><span>${c.unit ? esc(nameOf(SAT.units[c.unit].course)) : ''}</span></li>`).join('')}</ol>
    <div class="actions"><button class="btn primary big" data-act="start">Start class ${SAT.nextClass(state) + 1} now</button><a class="btn big" href="#/">Later</a></div><p><button class="link" data-act="calendar">Remind me: add classes to my calendar</button></p>`, '');
}

function startStep(f, v) {
  if (f.dataset.step === 'test') { draft.test = v.get('test'); draft.goal = +v.get('goal'); return go('#/start/days'); }
  const days = v.getAll('day').map(Number);
  if (!days.length) { document.getElementById('start-err').textContent = 'Pick at least one day.'; return; }
  draft.days = days;
  if (!state.settings.start || !state.plan) return go('#/start/find');
  makeMine(); go('#/start/plan');
}
function makeMine() { fillDraft(); SAT.setUp(state, { test: draft.test, goal: draft.goal, days: draft.days }, today()); save(); }
// The plan must not move under a class that is open.
const noClass = (then) => (state.session ? ask('You have a class in progress. Leave it and lose its answers?', 'Leave it', () => { state.session = null; then(); }) : then());
function startCheck(more) {
  const ids = SAT.pickCheck(state, more);
  noClass(() => begin(newSession({ type: 'check', i: null, name: more ? 'Level check, 8 more' : 'Level check', ids, left: SAT.seconds(ids) })));
}
// Blank answers say nothing about a level, so they are left out.
function checkDone(s) {
  const ids = s.ids.filter((id) => answered(s, id)); let right = 0;
  ids.forEach((id) => { const ok = SAT.isRight(SAT.byId[id], s.ans[id]); right += ok; SAT.record(state, id, ok, today()); });
  SAT.addLog(state, s.name, `${right} of ${ids.length} correct`);
  if (ids.length && !state.level.from) state.level.from = 'check';
  state.session = null; ui.check = ui.nav = false; closeCalc();
  SAT.replan(state, today(), 'your level check'); state.planNote = ''; save(); go('#/start/plan');
}

// ---------- the report ----------
const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
async function pdfText(file) {
  const pdf = await import(new URL('vendor/pdf/pdf.min.mjs', document.baseURI));
  pdf.GlobalWorkerOptions.workerSrc = String(new URL('vendor/pdf/pdf.worker.min.mjs', document.baseURI));
  const doc = await pdf.getDocument({ data: await file.arrayBuffer() }).promise; let out = '';
  for (let n = 1; n <= Math.min(doc.numPages, 20); n++) out += (await (await doc.getPage(n)).getTextContent()).items.map((i) => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n';
  return out;
}
let ocr = null;
async function imageText(file) {
  ocr ||= (async () => {
    if (!window.Tesseract) await script('vendor/ocr/tesseract.min.js');
    const at = (f) => String(new URL('vendor/ocr/' + f, document.baseURI));
    return Tesseract.createWorker('eng', 1, { workerPath: at('worker.min.js'), corePath: at('tesseract-core-simd-lstm.wasm.js'), langPath: at('').replace(/\/$/, ''), gzip: true });
  })().catch((e) => { ocr = null; throw e; });
  return (await (await ocr).recognize(file)).data.text;
}
async function readFiles(files) {
  const say = (t) => { draft.note = t; const el = document.getElementById('read-msg'); if (el) el.textContent = t; }, texts = []; let bad = 0;
  for (const [k, f] of files.entries()) {
    say(`Reading ${k + 1} of ${files.length}. The first one takes a few seconds.`);
    try { texts.push(await (f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? pdfText(f) : imageText(f))); } catch (e) { console.warn(e); bad++; }
  }
  const got = SAT.readReport(texts), n = Object.keys(got).length;
  for (const [a, l] of Object.entries(got)) draft.bars[a] = SAT.bandOf(l);
  const all = Object.keys(draft.bars).length;
  say(!n ? `${bad ? 'That file could not be opened here.' : 'No skill bars were found in it.'} Open your report and tap the bars below.` : all === 8 ? 'All eight bars are filled in. Check them against your report.' : `Found ${n} of 8. Tap the rest below, or add another screenshot.`);
  if (route() === '#/start/report') render();
}

// ---------- pages ----------
const whyClass = (cls) => {
  if (!state.plan || !cls) return '';
  if (cls.kind === 'errors') return '<p>Why this: questions you missed are the cheapest points you have.</p>';
  if (cls.kind === 'mixed') return '<p>Why this: a mix keeps every area moving and shows where you slip.</p>';
  if (!cls.unit) return cls.kind === 'mock' ? '<p>Why this: only an official test shows your real score.</p>' : '';
  const c = SAT.courses[SAT.units[cls.unit].course], lv = SAT.levels(state).areas[c.id], k = SAT.weakest(state).findIndex((x) => x.a === c.id);
  return `<p>Why this: ${esc(c.name)} is about ${c.share}% of ${c.section}${lv.known && k < 3 ? ', and it is one of your weakest areas' : lv.known ? '' : ', and your level there is not known yet'}.</p>`;
};
function planCard(t) {
  if (!state.plan) return `<section><h2>Make this plan yours</h2><p>Add your score report or answer 16 questions. The classes you finished stay, and the rest follows your weak spots.</p><a class="btn" href="#/start/test">Set it up</a></section>`;
  if (state.settings.test && t > state.settings.test) return '<section><h2>Test day has passed</h2><p>Taking it again? Pick the next date and add your new report.</p><a class="btn" href="#/start/test">Pick a date</a></section>';
  return state.planNote ? `<section><p><strong>${esc(state.planNote)}</strong></p></section>` : '';
}
function planView() {
  const plan = SAT.planOf(state), next = SAT.nextClass(state), slots = SAT.slotsLeft(state, today()), now = SAT.weekOf(state, today()), weeks = {};
  plan.forEach((c, i) => { const d = state.done.find((x) => x.i === i), date = d ? d.date : slots[i - next]; (weeks[date ? SAT.weekOf(state, date) : 99] ||= []).push([c, i, d, date]); });
  return shell(`<h1>Roadmap</h1><p class="lead">${plural(plan.length, 'class', 'classes')}, built from your level. ${state.settings.test ? `SAT on ${longDay(state.settings.test)}.` : 'No test booked, so it runs ten weeks.'} It is planned again after every fourth class.</p>${next < 0 ? '' : spareWeeks()}
    <div class="weeks">${Object.entries(weeks).map(([w, items]) => `<details class="week" ${+w === now ? 'open' : ''}><summary><strong>${w === '99' ? 'No day left' : `Week ${w}`}</strong><span>${w === '99' ? 'Add a class day to fit these' : `${shortDate(SAT.addDays(SAT.startOf(state), (w - 1) * 7))} to ${shortDate(SAT.addDays(SAT.startOf(state), w * 7 - 1))}`}</span><span>${items.filter((x) => x[2]).length} of ${items.length} done</span></summary>
      <ol class="classes">${items.map(([c, i, d, date]) => `<li class="${d ? 'done' : i === next ? 'next' : ''}"><span class="n">${d ? icon('check') : i + 1}</span><span class="name">${esc(SAT.className(c))}</span><span class="info">${d ? (d.scores ? d.scores[0] + d.scores[1] : d.total ? `${d.right}/${d.total}` : 'Done') : i === next ? 'Next' : date ? shortDate(date) : ''}</span></li>`).join('')}</ol>${w === '99' ? '' : attendanceRow(+w)}</details>`).join('')}</div>`, '#/roadmap');
}
function levelView() {
  const lv = SAT.levels(state), known = Object.values(lv.areas).some((a) => a.known), checked = state.log.some((e) => e.what.startsWith('Level check'));
  const part = (s) => `<h2>${s}</h2><div class="weeks">${Object.values(SAT.courses).filter((c) => c.section === s).map((c) => { const a = lv.areas[c.id]; return `<details class="week area"><summary><strong>${esc(c.name)}</strong>${levelBar(a.level)}<span>${a.known ? `About ${a.level}` : 'Not known yet'}</span></summary><ul class="topics">${unitsOf(c.id).map((u) => { const t = lv.topics[u.id]; return `<li><a href="#/unit/${u.id}">${esc(u.name)}</a><span>${t.n ? `About ${t.level}` : 'No answers yet'}</span><small class="muted">${t.n ? `${SAT.sure(t.n)}, ${plural(t.n, 'question')}` : 'Follows its area'}</small></li>`; }).join('')}</ul></details>`; }).join('')}</div>`;
  return shell(`<h1>My level</h1><p class="lead">${known ? 'Where you are in each area, on the 200 to 800 scale of a section. It is an estimate for planning, not a score.' : 'Nothing is known yet. A score report or a short check fills this in.'}</p>
    <div class="actions"><a class="btn primary" href="#/start/report">Add a score report</a><button class="btn" data-act="door" data-to="${checked ? 'more' : 'check'}">${checked ? 'Answer 8 more questions' : 'Check my level, 16 questions'}</button></div>
    ${part('Reading and Writing')}${part('Math')}<p class="muted">Only your first try at a question counts here, so practising a question again never makes your level look better than it is.</p>`, '#/level');
}

const START = {
  door: (e, d) => {
    if (d.to === 'more' || (d.to === 'check' && state.plan)) return startCheck(d.to === 'more');
    makeMine();
    if (d.to === 'check') startCheck(false); else go(d.to === 'mock' ? '#/mocks/1' : '#/start/plan');
  },
  'report-ok': () => noClass(() => {
    SAT.setReport(state, Object.fromEntries(Object.entries(draft.bars).map(([a, k]) => [a, SAT.bandLevel(k)])), today());
    if (state.plan) { SAT.replan(state, today(), 'your score report'); state.planNote = ''; } else makeMine();
    SAT.addLog(state, 'Score report added', 'Eight skill bars'); draft.bars = {}; draft.note = ''; save(); go('#/start/plan');
  }),
};
document.addEventListener('change', (e) => {
  if (e.target.dataset.bar) { draft.bars[e.target.dataset.bar] = +e.target.value; const y = scrollY; render(); scrollTo(0, y); }
  if (e.target.matches('[data-report]') && e.target.files.length) readFiles([...e.target.files]);
});
