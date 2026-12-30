// State, pages, routing and events.
const KEY = 'ayyuha-sat';
let saveFailed = false;
const load = () => {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    const s = JSON.parse(raw);
    if (SAT.validBackup(s)) return SAT.clean(s);
  } catch { /* kept below */ }
  try { if (raw) localStorage.setItem(KEY + '-damaged', raw); } catch { /* no room */ }   // never lost to a blank save
  return SAT.newState();
};
let state = load();
let startedEmpty = !state.at && !state.done.length && !Object.keys(state.answers).length && !state.game;
const save = () => {
  state.at = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = !cloud.doc; }
  cloud.push();
};
const adopt = (s) => { state = SAT.clean(s); paintDesk(); game?.load(state.game?.save || ''); render(); };
// In the Claude preview the viewer's own private store keeps a second copy, shared by their devices.
const cloud = {
  doc: null, timer: null, busy: false,
  known: 0,   // time of the save this browser and the account last agreed on
  async start() {
    try { this.known = +localStorage.getItem(KEY + '-synced') || 0; } catch { /* treat as never synced */ }
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]);
    const id = db && user && await user.id();
    if (!id) return;
    if (!startedEmpty) state.at ||= 1;   // progress from before saves had a time still has to be copied
    this.doc = db.doc(`data/users/${id}/save`);
    document.addEventListener('visibilitychange', () => this.sync());   // leaving: save now; coming back: catch up
    await this.sync();
  },
  agree(at) { this.known = at; try { localStorage.setItem(KEY + '-synced', at); } catch { /* the next sync merges, which is safe */ } },
  // Always reads before it writes, so another device's work is merged and never overwritten.
  async sync() {
    if (!this.doc) return;
    if (this.busy) return this.push();
    clearTimeout(this.timer); this.timer = null; this.busy = true;
    try {
      const snap = await this.doc.get();
      if (!snap.exists && snap.metadata?.fromCache) throw new Error('No answer from the account yet');
      const theirs = snap.exists ? JSON.parse(snap.data().text) : null;
      if (theirs && !SAT.validBackup(theirs)) throw new Error('The account copy is not readable, so it is left alone');
      if (theirs && theirs.at > this.known) {
        const ours = state, mixed = ours.at > this.known;
        SAT.clean(theirs);
        const next = !mixed ? theirs : startedEmpty || theirs.at > ours.at ? SAT.merge(theirs, ours) : SAT.merge(ours, theirs);
        next.settings.desmos = ours.settings.desmos;
        if (mixed) next.at = Date.now();
        adopt(next);
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* the account has it */ }
        this.agree(theirs.at);
      }
      startedEmpty = false;
      const at = state.at;
      if (at > this.known) { await this.doc.set({ text: SAT.portable(state) }); this.agree(at); }
      if (saveFailed) { saveFailed = false; render(); }
    } catch (e) { console.warn(e); this.push(15000); }
    this.busy = false;
  },
  push(wait = 1500) { if (this.doc) this.timer ||= setTimeout(() => { this.timer = null; this.sync(); }, wait); },
};
const today = () => SAT.dateKey(new Date());
// window.EMBED is set in the Claude preview, where the frame owns the address and blocks downloads and Desmos.
let embedRoute = '';
const route = () => (window.EMBED ? embedRoute : location.hash);
const go = (h) => {
  if (route() === h) render();
  else if (window.EMBED) { embedRoute = h; setTimeout(routeChanged); }
  else location.hash = h;
};
const ask = (text, yes, then) => {
  const d = document.createElement('dialog');
  d.innerHTML = `<form method="dialog"><p>${esc(text)}</p><div class="actions"><button class="btn primary" value="yes">${esc(yes)}</button><button class="btn" value="no" autofocus>Cancel</button></div></form>`;
  d.addEventListener('close', () => { d.remove(); if (d.returnValue === 'yes') then(); });
  document.body.append(d); d.showModal();
};
const app = document.getElementById('app');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const NAV = [['#/', 'Today', 'home'], ['#/courses', 'Courses', 'folder'], ['#/bank', 'Question bank', 'search'], ['#/mocks', 'Weekly mocks', 'file'], ['#/level', 'My level', 'level'], ['#/roadmap', 'Roadmap', 'map'], null, ['#/errors', 'Trap museum', 'alert'], ['#/agency', 'Agency', 'case'], ['#/history', 'History', 'clock'], null, ['#/campus', 'Campus', 'gem'], ['#/settings', 'Settings', 'gear']];
const clockText = () => new Date().toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
// A side menu and one page. The page's heading becomes the large title, except on Today, where the class name is the headline.
const shell = (body, at) => {
  const head = at !== '#/' && body.match(/<h1>([\s\S]*?)<\/h1>/);
  if (head) body = body.replace(head[0], '');
  const left = state.settings.test ? SAT.daysBetween(today(), state.settings.test) : 0, late = SAT.behind(state, today());
  return `<a class="skip" href="#main" data-act="skip">Skip to content</a><div class="shell"><div class="drawer" id="drawer"><div class="drawer-in"><a class="brand" href="#/"><i aria-hidden="true">A</i>Ayyuha</a>
    <nav aria-label="Main">${NAV.map((n) => (n ? `<a href="${n[0]}" ${n[0] === at ? 'aria-current="page"' : ''}>${icon(n[2])}${n[1]}</a>` : '<hr>')).join('')}<button data-act="calc">${icon('calc')}Calculator</button></nav>
    <p class="drawer-foot"><span id="clock">${clockText()}</span><span>${state.done.length} of ${SAT.planOf(state).length} classes done</span><span>${late ? `${plural(late, 'class', 'classes')} behind the timetable` : 'On schedule'}</span></p></div></div>
  <div class="scrim" data-act="menu"></div>
  <div class="main"><header class="bar"><button class="menu-btn" id="menu-btn" data-act="menu" aria-label="Menu" aria-controls="drawer" aria-expanded="false">${icon('menu')}</button>${head ? `<h1>${head[1]}</h1>` : '<div class="title">Today</div>'}${left > 0 ? `<p class="days-left">${plural(left, 'day')}<span> to the SAT</span></p>` : ''}</header>
  ${saveFailed ? '<p class="warn" role="alert">This browser is not saving your progress. Leave private mode or free some space.</p>' : ''}<main class="page" id="main" tabindex="-1">${body}</main></div></div>`;
};
// On a phone the menu slides over the page, which waits underneath.
function toggleMenu(on = !document.body.classList.contains('menu')) {
  document.body.classList.toggle('menu', on);
  const btn = document.getElementById('menu-btn'), main = document.querySelector('.main');
  if (!btn) return;
  btn.setAttribute('aria-expanded', on); main.inert = on;
  if (on) document.querySelector('.drawer nav a').focus(); else btn.focus({ preventScroll: true });
}

function nextDate() {
  const t = today(), did = state.done.some((c) => c.date === t);
  return SAT.classDates(state).find((d) => (did ? d > t : d >= t));
}
const nextDateText = () => {
  const d = nextDate();
  return !d ? 'any time before test day' : (d === today() ? 'today' : day(d, { weekday: 'long', day: 'numeric', month: 'long' })) + ' at ' + esc(state.settings.time);
};
const STATUS = { present: 'Present', short: 'Short', missed: 'Missed', today: 'Today', upcoming: 'Upcoming' };
const attendanceRow = (w) => `<ol class="attend">${SAT.attendance(state, w, today()).map((a) => `<li class="${a.status}"><span>${day(a.date, { weekday: 'short' })} ${shortDate(a.date)}</span><strong>${STATUS[a.status]}</strong></li>`).join('')}</ol>`;

function outline(cls) {
  const k = SAT.kind(cls);
  const n = SAT.setSize(state), min = (sec) => Math.round((n * sec) / 60);
  return { set: [['Warm-up', '3 easier questions, no timer'], ['Notes', 'One page and one problem solved'], ['Guided', '2 questions with hints'], ['Timed set', `${n} questions, about ${min(SAT.courses[SAT.units[cls.unit]?.course]?.section === 'Math' ? 95 : 71)} minutes`], ['Review', 'Every miss']],
    errors: [['Timed set', `${n} questions from your error log, then hard ones`], ['Review', 'Every miss']],
    mixed: [['Timed set', `${n} new questions from your weakest areas, about ${min(83)} minutes`], ['Review', 'Every miss']],
    mock: [['Full test', 'In the free Bluebook app, about 2 hours 15 minutes'], ['Log', 'Both section scores']],
    mockreview: [['Review', 'Every miss in the practice test'], ['Log', 'Each miss and its reason']] }[k];
}

function todayView() {
  const i = SAT.nextClass(state), t = today(), w = SAT.weekOf(state, t);
  const s = state.session;
  const plan = SAT.planOf(state), cls = plan[i], c = cls && cls.unit && SAT.courses[SAT.units[cls.unit].course];
  const main = s ? `<h1>${esc(sessionTitle(s))}</h1><p class="lead">In progress. Your answers and time are saved.</p><div class="actions"><a class="btn primary big" href="#/class">Resume</a><button class="link" data-act="abandon">Discard it</button></div>`
    : i < 0 ? `<h1>Course complete</h1><p class="lead">All ${plan.length} classes are done. Take a mock every week, clear your Trap Museum, and rest the day before the test.</p>`
      : `<h1>${esc(SAT.className(cls))}</h1><p class="lead"><mark>Class ${i + 1} of ${plan.length}</mark>${c ? `, ${esc(c.name)}` : ''}. ${t > SAT.endOf(state) ? '' : `Scheduled ${nextDateText()}.`}</p>${whyClass(cls)}
        <div class="actions"><button class="btn primary big" data-act="start">Start class</button>${['mock', 'mockreview'].includes(cls.kind) ? '' : '<button class="link" data-act="start-short">Only have a few minutes? Take 5 questions</button>'}</div>`;
  return shell(`<section class="hero">${main}</section>${s ? '' : planCard(t)}
    ${!s && i >= 0 ? `<h2>In this class</h2><ol class="outline">${outline(cls).map(([a, b]) => `<li><strong>${a}</strong><span>${b}</span></li>`).join('')}</ol>` : ''}
    ${s ? '' : mockCard()}<section><h2>Week ${w} attendance</h2>${attendanceRow(w)}</section>`, '#/');
}

const unitsOf = (c) => Object.values(SAT.units).filter((u) => u.course === c);
const bankOf = (u) => SAT.questions.filter((q) => q.skill === u);
const progress = (qs) => { const n = qs.filter((q) => state.answers[q.id]).length, r = qs.filter((q) => state.answers[q.id]?.right).length; return n ? `${n} of ${qs.length} done, ${Math.round((100 * r) / n)}% correct` : `${plural(qs.length, 'question')}`; };
const crumbs = (list) => `<nav class="crumbs" aria-label="Folders">${list.map(([h, t]) => (h ? `<a href="${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`)).join('')}</nav>`;
const row = (ic, href, name, info) => `<li><a class="file" href="${href}">${art(ic)}<span class="name">${esc(name)}</span><span class="info">${info}</span></a></li>`;
const rowBtn = (ic, act, unit, name, info, off) => `<li><button class="file" data-act="${act}" data-unit="${unit}" ${off ? 'disabled' : ''}>${art(ic)}<span class="name">${esc(name)}</span><span class="info">${info}</span></button></li>`;
const drive = (id) => {
  const url = state.settings.drive[id];
  return `<section class="drive"><h2>Google Drive</h2>${url ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Open in Drive${icon('out')}</a> <button class="link" data-act="drive-del" data-id="${id}">Remove link</button>`
    : `<form class="row" data-form="drive" data-id="${id}"><label class="field grow">Link to your folder for this<input name="url" type="url" required placeholder="https://drive.google.com/drive/folders/..."></label><button class="btn">Save link</button></form><p class="no" role="alert"></p>`}</section>`;
};

function coursesView() {
  const group = (s) => `<h2>${s}</h2><ul class="files">${Object.values(SAT.courses).filter((c) => c.section === s).map((c) => row('folder', `#/courses/${c.id}`, c.name, `<span>${state.plan ? `Level ${SAT.levels(state).areas[c.id].level}` : c.weeks}</span><span>${progress(unitsOf(c.id).flatMap((u) => bankOf(u.id)))}</span>`)).join('')}</ul>`;
  return shell(`<h1>Courses</h1>${group('Reading and Writing')}${group('Math')}`, '#/courses');
}
function courseView(id) {
  const c = SAT.courses[id];
  if (!c) return missing();
  return shell(`${crumbs([['#/courses', 'Courses'], [null, c.name]])}<h1>${esc(c.name)}</h1><p class="lead">About ${c.share}% of the ${c.section} section.${state.plan ? '' : ` ${c.weeks}.`}</p>
    <ul class="files">${unitsOf(id).map((u) => row('folder', `#/unit/${u.id}`, u.name, `<span>${progress(bankOf(u.id))}</span>`)).join('')}</ul>${drive(id)}`, '#/courses');
}
function unitView(id) {
  const u = SAT.units[id];
  if (!u) return missing();
  const c = SAT.courses[u.course], qs = bankOf(id), miss = qs.filter((q) => state.misses[q.id]).length;
  return shell(`${crumbs([['#/courses', 'Courses'], [`#/courses/${c.id}`, c.name], [null, u.name]])}<h1>${esc(u.name)}</h1>
    <ul class="files">${row('file', `#/unit/${id}/notes`, 'Notes', '<span>One page</span>')}
    ${rowBtn('pencil', 'practice', id, 'Practice', '<span>5 questions</span>') + rowBtn('clock', 'quiz', id, 'Unit quiz', '<span>8 random questions, timed</span>') + rowBtn('alert', 'mistakes', id, 'Mistakes', `<span>${miss ? plural(miss, 'question') : 'None'}</span>`, !miss)}
    ${row('folder', `#/bank/${id}`, 'All questions', `<span>${qs.length}, by difficulty</span>`)}</ul>${drive(id)}`, '#/courses');
}
function unitNotesView(id) {
  const u = SAT.units[id];
  if (!u) return missing();
  const c = SAT.courses[u.course];
  return shell(`${crumbs([['#/courses', 'Courses'], [`#/courses/${c.id}`, c.name], [`#/unit/${id}`, u.name], [null, 'Notes']])}<div class="notes"><h1>${esc(u.name)}</h1>${notesBody(u)}</div>`, '#/courses');
}
const missing = () => shell('<h1>Page not found</h1><p><a href="#/courses">Go to Courses</a></p>', '');

function roadmapView() {
  if (state.plan) return planView();
  const now = SAT.weekOf(state, today()), next = SAT.nextClass(state);
  const phases = { 1: 'Information and Ideas, Algebra', 5: 'Craft and Structure, Expression of Ideas, Data Analysis', 8: 'Practice tests, error log, light review' };
  const weeks = Array.from({ length: 10 }, (_, k) => k + 1).map((w) => {
    const from = SAT.addDays(SAT.START, (w - 1) * 7), to = w === 10 ? SAT.TEST_DAY : SAT.addDays(from, 6);
    const items = SAT.plan.map((c, i) => [c, i]).filter(([, i]) => SAT.weekOfClass(i) === w);
    const n = items.filter(([, i]) => state.done.some((d) => d.i === i)).length;
    return `${phases[w] ? `<h2>${phases[w]}</h2>` : ''}<details class="week" ${w === now ? 'open' : ''}><summary><strong>Week ${w}</strong><span>${shortDate(from)} to ${shortDate(to)}</span><span>${n} of ${items.length} done</span></summary>
      <ol class="classes">${items.map(([c, i]) => { const d = state.done.find((x) => x.i === i);
        return `<li class="${d ? 'done' : i === next ? 'next' : ''}"><span class="n">${d ? icon('check') : i + 1}</span><span class="name">${esc(SAT.className(c))}</span><span class="info">${d ? `${d.scores ? d.scores[0] + d.scores[1] : d.total ? `${d.right}/${d.total}` : 'Done'}${d.short ? ', short' : ''}` : i === next ? 'Next' : ''}</span></li>`; }).join('')}</ol>${attendanceRow(w)}</details>`;
  }).join('');
  const mocks = state.done.filter((d) => d.scores);
  return shell(`<h1>Roadmap</h1><p class="lead">Ten weeks, 39 classes. SAT on Saturday 6 March 2027. Registration closes 19 February.</p>
    ${mocks.length ? `<h2>Practice test scores</h2><table class="data"><thead><tr><th>Date</th><th>Reading and Writing</th><th>Math</th><th>Total</th></tr></thead><tbody>${mocks.map((m) => `<tr><th scope="row">${shortDate(m.date)}</th><td>${m.scores[0]}</td><td>${m.scores[1]}</td><td>${m.scores[0] + m.scores[1]}</td></tr>`).join('')}</tbody></table>` : ''}${weeks}`, '#/roadmap');
}

// First words of a question. In Reading and Writing the question line is always the same, so show the passage.
const preview = (q) => (SAT.isMath(q) ? rich(q.q.replace(/\n+/g, ' ').replace(/\\\[/g, '\\(').replace(/\\\]/g, '\\)').replace(/\\(?:begin|end)\{\w+\}|&/g, '').replace(/\\\\/g, ',\\;\\; ').replace(/\\\) *\\\(/g, '\\), \\(')) : esc((q.passage || q.q).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')));

const bank = { topic: '', levels: [], show: 'all', count: 10, rows: 20 };   // what is picked on the question bank page
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const bankLabel = () => `${(SAT.courses[bank.topic] || SAT.units[bank.topic])?.name || 'All topics'}${bank.levels.length ? `, ${SAT.LEVELS.filter((l) => bank.levels.includes(l)).join(' and ')}` : ''}`;
// New questions first, in a fresh order each time.
const bankPick = () => SAT.find(state, bank).map((q) => [(state.answers[q.id] ? 1 : 0) + Math.random(), q.id]).sort((a, b) => a[0] - b[0]).slice(0, bank.count).map((x) => x[1]);
function bankView() {
  const list = SAT.find(state, bank), n = Math.min(bank.count, list.length);
  const opt = (v, t, now) => `<option value="${v}" ${v === now ? 'selected' : ''}>${esc(t)}</option>`;
  const status = (q) => (state.misses[q.id] ? '<span class="no">Missed</span>' : state.answers[q.id] ? '<span class="ok">Done</span>' : '<span>New</span>');
  return shell(`<h1>Question bank</h1><p class="lead">${SAT.usable(state).length} questions, each with an explanation. Pick a topic and a difficulty, then practice right here.</p>
    <div class="finder"><label class="field grow">Topic<select id="bk-topic" data-bank="topic">${opt('', 'All topics', bank.topic)}${Object.values(SAT.courses).map((c) => `<optgroup label="${esc(c.section)}: ${esc(c.name)}">${opt(c.id, `All of ${c.name}`, bank.topic)}${unitsOf(c.id).map((u) => opt(u.id, u.name, bank.topic)).join('')}</optgroup>`).join('')}</select></label>
    <label class="field">Show<select id="bk-show" data-bank="show">${opt('all', 'Every question', bank.show)}${opt('new', 'Not done yet', bank.show)}${opt('missed', 'Missed', bank.show)}${opt('done', 'Done', bank.show)}</select></label>
    <fieldset class="days"><legend>Difficulty</legend>${SAT.LEVELS.map((l) => `<label><input type="checkbox" id="bk-${l}" data-level="${l}" ${bank.levels.includes(l) ? 'checked' : ''}>${cap(l)} <span class="muted">${SAT.find(state, { ...bank, levels: [l] }).length}</span></label>`).join('')}</fieldset></div>
    <h2 role="status">${list.length ? `${plural(list.length, 'question')} found` : 'No questions found'}</h2>
    ${list.length ? `<div class="actions"><label class="field inline">Questions<select id="bk-count" data-bank="count">${[5, 10, 20, 40].map((k) => opt(k, String(k), bank.count)).join('')}</select></label><button class="btn primary big" data-act="bank-go">Practice ${n}</button><button class="btn big" data-act="bank-timed">Timed set of ${n}</button></div>
    <p class="muted">Practice shows the answer after each question. You can also open any question below and carry on from there.</p>
    <ul class="found">${list.slice(0, bank.rows).map((q) => `<li><button data-act="bank-open" data-id="${q.id}"><span class="stem">${preview(q)}</span><span class="info"><strong>${esc(SAT.units[q.skill].name)}</strong><span>${cap(q.level)}</span>${status(q)}</span></button></li>`).join('')}</ul>${list.length > bank.rows ? '<button class="btn" id="bk-more" data-act="bank-more">Show more</button>' : ''}`
    : `<p>${bank.show === 'missed' ? 'You have no missed questions here.' : 'Try another difficulty, or show every question.'}</p>`}`, '#/bank');
}

function errorListView() {
  const list = Object.entries(state.misses).filter(([id]) => SAT.byId[id]).sort((a, b) => b[1].date.localeCompare(a[1].date));
  const count = {};
  [...list.map(([, m]) => m.reason), ...state.outside.map((m) => m.reason)].filter(Boolean).forEach((r) => { count[r] = (count[r] || 0) + 1; });
  const why = Object.entries(count).sort((a, b) => b[1] - a[1]);
  return shell(`<h1>Error log</h1><p><a href="#/errors">Back to the Trap museum</a></p>${!list.length && !state.outside.length ? '<p class="lead">No misses yet. Every question you miss lands here, returns in later warm-ups, and leaves after two correct answers in a row.</p>' : ''}
    ${why.length ? `<h2>Why you miss</h2><table class="data"><thead><tr><th>Reason</th><th>Misses</th></tr></thead><tbody>${why.map(([r, n]) => `<tr><th scope="row">${esc(r)}</th><td>${n}</td></tr>`).join('')}</tbody></table>` : ''}
    ${list.length ? `<h2>From this site</h2><div class="actions"><button class="btn primary" data-act="mistakes" data-unit="">Practice ${plural(Math.min(12, list.length), 'missed question')}</button></div><ul class="log">${list.map(([id, m]) => `<li><div><strong>${esc(SAT.units[SAT.byId[id].skill].name)}</strong><p>${preview(SAT.byId[id])}</p></div><span class="info">${reasonSelect(id)}${shortDate(m.date)}</span></li>`).join('')}</ul>` : ''}
    ${state.outside.length ? `<h2>From practice tests</h2><ul class="log">${state.outside.map((m, k) => `<li><div><strong>${esc(m.ref)}</strong><p>${m.unit && SAT.units[m.unit] ? esc(SAT.units[m.unit].name) : 'Practice test'}</p></div><span class="info">${esc(m.reason)}<br><button class="link" data-act="outside-del" data-k="${k}">Remove, I can solve it now</button></span></li>`).join('')}</ul>` : ''}`, '#/errors');
}

function historyView() {
  const days = [];
  for (const e of [...state.log].reverse()) {
    const d = SAT.dateKey(new Date(e.t));
    if (days.at(-1)?.d !== d) days.push({ d, list: [] });
    days.at(-1).list.push(e);
  }
  const time = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return shell(`<h1>History</h1><p class="lead">Every class, practice set and stone, newest first. ${cloud.doc ? 'Saved to your Claude account and this browser.' : 'Saved in this browser.'}</p>${days.length ? days.map(({ d, list }) => `<section><h2>${d === today() ? 'Today' : day(d, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><ul class="history">${list.map((e) => `<li><time>${time(e.t)}</time><strong>${esc(e.what)}</strong><span>${esc(e.note)}</span></li>`).join('')}</ul></section>`).join('') : '<p>Nothing yet. Finish a class or roll for a stone and it shows up here.</p>'}`, '#/history');
}

function settingsView() {
  const st = state.settings;
  return shell(`<h1>Settings</h1><section><h2>Your test and plan</h2><p>${st.test ? `SAT on ${day(st.test, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}` : 'No test booked. The plan runs ten weeks.'}. Target ${SAT.goal(state)}.</p><div class="actions"><a class="btn" href="#/start/test">Change test, target or days</a></div></section>
    <section><h2>Timetable</h2><p>${state.plan ? 'Changing the days changes how many classes fit before your test.' : 'Four days fits the roadmap. Fewer days means some classes will not fit before the test.'}</p>
    <fieldset class="days switches"><legend class="sr">Class days</legend>${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" id="d${d}" data-day="${d}" ${st.days.includes(d) ? 'checked' : ''}>${DAYS[d]}</label>`).join('')}</fieldset>
    <label class="field">Class time<input type="time" data-set="time" value="${esc(st.time)}"></label><div class="actions"><button class="btn" data-act="calendar">Remind me: add classes to my calendar</button></div><p class="muted">Your calendar rings 10 minutes before each class. Add it again if you change your days or time.</p></section>
    ${window.EMBED ? '<p class="muted">Desmos and backup files work on the hosted site. The built-in calculator works everywhere.</p>' : `<section><h2>Desmos calculator</h2><p>The site has its own graphing calculator. To use Desmos in its place, as on the real test, get a free key at <a href="https://www.desmos.com/my-api" target="_blank" rel="noopener">desmos.com/my-api</a>. It stays in this browser.</p><form class="row" data-form="desmos"><label class="field grow">API key<input name="key" type="password" value="${esc(st.desmos)}" autocomplete="off" spellcheck="false"></label><button class="btn">Save key</button></form></section>
    <section><h2>Backup</h2><p>Your progress saves in this browser by itself. Download a copy each week, or to move to another device. Your Desmos key is never in it.</p><div class="actions"><button class="btn" data-act="export">Download backup</button><label class="btn">Restore backup<input class="sr" type="file" accept="application/json,.json" data-import></label></div><p id="set-msg" role="status"></p></section>`}
    <section><h2>Credits</h2><p>Look adapted from <a href="https://github.com/OneUIProject/oneui-design" target="_blank" rel="noopener">oneui-design</a> by Yanndroid and BlackMesa123, MIT licence.</p><p>Rain recording by <a href="https://freesound.org/people/alex36917/sounds/524605/" target="_blank" rel="noopener">alex36917</a>, edited by Porrumentzio for <a href="https://github.com/rafaelmardojai/blanket" target="_blank" rel="noopener">Blanket</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY</a>. Shortened and looped here.</p></section>
    ${state.flagged.length ? `<section><h2>Reported questions</h2><p>These are left out of your classes, the question bank and Campus. Send the IDs to Claude to get them fixed.</p><ul class="log">${state.flagged.map((id) => `<li><code>${esc(id)}</code><button class="link" data-act="flag" data-id="${esc(id)}">Put back</button></li>`).join('')}</ul></section>` : ''}`, '#/settings');
}

let lastView = '';
function render() {
  if (inMock() && route() !== '#/class') return go('#/class');   // a mock has no way out but its end
  if (!state.settings.start && ['', '#', '#/', '#/level', '#/roadmap'].includes(route())) return go('#/start/test');   // new here
  const p = route().replace(/^#\/?/, '').split('/');
  const keep = document.activeElement && document.activeElement.id, s = state.session;
  const key = route() + (s ? s.phase + s.pos + ui.check : '');
  const panes = key === lastView ? ['pane-a', 'pane-b'].map((id) => [id, document.getElementById(id)?.scrollTop || 0]) : [];
  app.innerHTML = p[0] === '' ? todayView() : p[0] === 'class' ? sessionView() : p[0] === 'courses' ? (p[1] ? courseView(p[1]) : coursesView())
    : p[0] === 'unit' ? (p[2] === 'notes' ? unitNotesView(p[1]) : unitView(p[1])) : p[0] === 'roadmap' ? roadmapView() : p[0] === 'errors' ? (p[1] === 'list' ? errorListView() : museumView()) : p[0] === 'agency' ? (p[1] === 'files' ? agencyFilesView() : agencyView()) : p[0] === 'mocks' ? mocksRoute(p) : p[0] === 'start' ? startView(p[1]) : p[0] === 'level' ? levelView() : p[0] === 'bank' ? bankView() : p[0] === 'history' ? historyView() : p[0] === 'campus' ? campusView() : p[0] === 'settings' ? settingsView() : missing();
  document.body.classList.toggle('in-exam', (p[0] === 'class' && !!state.session) || (p[0] === 'mocks' && !!p[2]));
  paintHighlights();
  typeset(app);
  panes.forEach(([id, y]) => { const el = document.getElementById(id); if (el) el.scrollTop = y; });
  if (keep && key === lastView) document.getElementById(keep)?.focus({ preventScroll: true });
  lastView = key;
  // A fight belongs to the museum, a stone's question to Campus. A save from another device can replace the fight.
  if (fighting() && !deal.over && deal !== state.museum.fight) { if (state.museum.fight) { deal = state.museum.fight; drawDeal(); } else closeDeal(); }
  if (inCase() && deal !== state.agency.cases[deal.id]) { if (state.agency.cases[deal.id]) { deal = Object.assign(state.agency.cases[deal.id], { view: 'file' }); setBoard(deal); drawDeal(); } else closeDeal(); }
  if (inCase() ? !route().startsWith('#/agency') : route() !== (fighting() ? '#/errors' : '#/campus')) closeDeal();
  mountGame(); mountMuseum(); mountAgency();
  syncTimer();
}

const ACTIONS = {
  ...DEAL, ...FIGHT, ...AGENCY, ...MOCK, ...START,
  menu: () => toggleMenu(),
  skip: (e) => { e.preventDefault(); document.getElementById('main').focus(); },
  start: () => startClass(false), 'start-short': () => startClass(true),
  abandon: () => ask('Discard this class and its answers?', 'Discard', () => { state.session = null; save(); render(); }),
  practice: (e, d) => startExtra('practice', d.unit), quiz: (e, d) => startExtra('quiz', d.unit), mistakes: (e, d) => startExtra('mistakes', d.unit),
  'bank-go': () => startBank(bankPick(), false), 'bank-timed': () => startBank(bankPick(), true),
  'bank-open': (e, d) => { const ids = SAT.find(state, bank).map((q) => q.id), k = ids.indexOf(d.id); startBank(ids.slice(k, k + bank.count), false); },
  'bank-more': () => { bank.rows += 20; render(); },
  exit: () => { save(); go('#/'); },
  calc: toggleCalc,
  formulas: () => { ui.formulas = !ui.formulas; paint(); },
  'hide-time': () => { ui.hideTime = !ui.hideTime; render(); },
  nav: () => { ui.nav = !ui.nav; render(); },
  jump: (e, d) => { state.session.pos = +d.k; ui.nav = ui.check = false; save(); render(); },
  prev: () => { state.session.pos--; ui.nav = false; save(); render(); },
  next: () => { const s = state.session; ui.nav = false; if (s.pos < s.ids.length - 1) s.pos++; else ui.check = true; save(); render(); },
  'back-to-set': () => { ui.check = false; render(); },
  hl: addHighlight,
  'hl-del': (e, d) => { if (!getSelection().isCollapsed) return; const s = active(), id = document.getElementById('ptext').dataset.q; s.hl[id].splice(+d.k, 1); save(); paint(); },
  'hl-clear': () => { delete active().hl[document.getElementById('ptext').dataset.q]; save(); paint(); },
  mark: () => { const s = state.session, id = s.ids[s.pos]; s.marked[id] = !s.marked[id]; save(); render(); },
  cross: (e, d) => {
    const s = active(), id = (s.phase === 'warmup' || s.phase === 'guided' ? untimed(s) : s.ids)[s.pos], k = +d.k, list = s.crossed[id] || [];
    s.crossed[id] = list.includes(k) ? list.filter((x) => x !== k) : [...list, k];
    if (s.crossed[id].includes(k) && String(s.ans[id]) === String(k)) delete s.ans[id];
    save(); paint(); document.querySelector(`.strike[data-k="${k}"]`)?.focus();
  },
  'warm-check': () => { const s = state.session, id = untimed(s)[s.pos]; if (!answered(s, id) || s.checked[id]) return; s.checked[id] = true; const ok = SAT.isRight(SAT.byId[id], s.ans[id]); SAT.record(state, id, ok, today(), !!s.hints?.[id]); document.getElementById('live').textContent = ok ? 'Correct' : 'Not correct'; save(); render(); document.querySelector('.reasons, .explain')?.scrollIntoView({ block: 'nearest' }); },
  'warm-next': () => { const s = state.session; if (++s.pos >= untimed(s).length) { if (s.type === 'bank') return finish(); if (s.phase === 'guided') return ACTIONS['begin-main'](); s.pos = 0; s.phase = 'notes'; closeCalc(); } save(); render(); scrollTo(0, 0); },
  'begin-guided': () => { state.session.phase = 'guided'; state.session.pos = 0; save(); render(); scrollTo(0, 0); },
  hint: () => { const s = state.session, id = untimed(s)[s.pos]; (s.hints ||= {})[id] = (s.hints[id] || 0) + 1; save(); paint(); },
  calendar: () => download(SAT.calendar(state, today()), 'sat-classes.ics', 'text/calendar'),
  'begin-main': () => { state.session.phase = 'main'; state.session.pos = 0; save(); render(); scrollTo(0, 0); },
  submit: submitMain,
  'rev-prev': () => { state.session.pos--; save(); render(); }, 'rev-next': () => { state.session.pos++; save(); render(); },
  finish,
  flag: (e, d) => { const f = state.flagged, k = f.indexOf(d.id); if (k < 0) f.push(d.id); else f.splice(k, 1); save(); paint(); },
  'out-del': (e, d) => { state.session.out.misses.splice(+d.k, 1); save(); render(); },
  'outside-del': (e, d) => { state.outside.splice(+d.k, 1); save(); render(); },
  'drive-del': (e, d) => { delete state.settings.drive[d.id]; save(); render(); },
  export: () => download(SAT.portable(state), `ayyuha-sat-${today()}.json`, 'application/json'),
};
const download = (text, name, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
document.addEventListener('click', (e) => {
  const a = window.EMBED && e.target.closest('a[href^="#/"]');
  if (a) { e.preventDefault(); return go(a.getAttribute('href')); }
  const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACTIONS[b.dataset.act](e, b.dataset);
});

document.addEventListener('change', async (e) => {
  const d = e.target.dataset, s = active();
  if (d.choice) { s.ans[d.choice] = +e.target.value; s.crossed[d.choice] = (s.crossed[d.choice] || []).filter((k) => k !== +e.target.value); save(); paint(); }
  else if (d.reason) { SAT.setReason(state, d.reason, +e.target.value); save(); paint(); }
  else if (d.bank) { bank[d.bank] = d.bank === 'count' ? +e.target.value : e.target.value; bank.rows = 20; render(); }
  else if (d.level) { bank.levels = e.target.checked ? [...bank.levels, d.level] : bank.levels.filter((l) => l !== d.level); bank.rows = 20; render(); }
  else if (d.day) { const k = +d.day, st = state.settings; const days = e.target.checked ? [...st.days, k] : st.days.filter((x) => x !== k); if (days.length) st.days = days; if (state.plan && !state.session) { SAT.replan(state, today(), 'your new class days'); state.planNote = ''; } save(); render(); }
  else if (d.set === 'time' && e.target.value) { state.settings.time = e.target.value; save(); }
  else if ('import' in d && e.target.files[0]) {
    let b = null;
    try { b = JSON.parse(await e.target.files[0].text()); } catch { /* handled below */ }
    if (!SAT.validBackup(b)) document.getElementById('set-msg').textContent = 'That file is not a backup from this site. Nothing was changed.';
    else ask('Replace the progress in this browser with the backup?', 'Replace', () => { b.settings.desmos ||= state.settings.desmos; adopt(b); save(); document.getElementById('set-msg').textContent = 'Backup restored.'; });
    e.target.value = '';
  }
});
document.addEventListener('input', (e) => {
  const d = e.target.dataset, s = active();
  if (d.grid) { s.ans[d.grid] = e.target.value; save(); const c = document.getElementById('check'); if (c) c.disabled = !e.target.value; }
  if (d.out) { s.out[d.out] = e.target.value; save(); }
});
document.addEventListener('submit', (e) => {
  if (e.target.method === 'dialog') return;
  e.preventDefault();
  const f = e.target, v = new FormData(f);
  if (f.dataset.form === 'miss') { state.session.out.misses.push({ ref: v.get('ref').trim(), reason: v.get('reason') }); save(); render(); document.querySelector('[name=ref]').focus(); }
  if (f.dataset.form === 'mock') signMock(v);
  if (f.dataset.form === 'start') startStep(f, v);
  if (f.dataset.form === 'desmos') { state.settings.desmos = v.get('key').trim(); save(); location.reload(); }
  if (f.dataset.form === 'drive') {
    const url = v.get('url').trim();
    if (!SAT.isDriveUrl(url)) { f.nextElementSibling.textContent = 'Paste a link that starts with https://drive.google.com'; return; }
    state.settings.drive[f.dataset.id] = url; save(); render();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches('input:not([type=radio]), select')) addHighlight();
  if (e.key === 'Escape' && document.body.classList.contains('menu')) return toggleMenu(false);
  if (e.key === 'Escape' && dealOpen()) return DEAL['deal-close']();
  if (e.key === 'Escape' && ui.nav) { ui.nav = false; render(); document.getElementById('nav-btn')?.focus(); }
});
// A link such as #/bank/systems opens the bank on that topic.
function pickTopic() {
  const [page, topic] = route().slice(2).split('/');
  if (page === 'bank' && (SAT.units[topic] || SAT.courses[topic])) Object.assign(bank, { topic, levels: [], show: 'all', rows: 20 });
}
function routeChanged() { closeCalc(); document.body.classList.remove('menu'); pickTopic(); if (route() !== '#/class') ui.last = null; ui.nav = ui.check = false; render(); scrollTo(0, 0);
  document.body.classList.remove('enter-page'); void document.body.offsetWidth; document.body.classList.add('enter-page');   // a new page eases in, an update of the same page does not
  setTimeout(() => document.body.classList.remove('enter-page'), 400); }
addEventListener('hashchange', () => { if (!window.EMBED) routeChanged(); });
document.addEventListener('selectionchange', showHlButton);
// Keep the selection when the button is pressed.
hlBtn.addEventListener('pointerdown', (e) => e.preventDefault());
hlBtn.addEventListener('mousedown', (e) => e.preventDefault());
addEventListener('storage', (e) => { if (e.key === KEY) adopt(load()); });
if (!window.EMBED && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
setInterval(() => { const c = document.getElementById('clock'); if (c) c.textContent = clockText(); }, 10000);
paintDesk();
resumeMock();
pickTopic();
render();
if (window.EMBED) cloud.start().catch((e) => console.warn(e));
else navigator.storage?.persist?.();   // ask the browser not to clear the save when space runs low
