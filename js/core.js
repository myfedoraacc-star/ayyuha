// Pure course logic: no DOM, so the tests can run it in Node.
var SAT = {
  // The first student's course. Everyone else's dates are in their own save: SAT.startOf and SAT.endOf.
  START: '2026-12-28',
  TEST_DAY: '2027-03-06',
  questions: [],       // the whole question bank
  byId: {},
  mocks: [],           // mocks[n - 1]: four lists of question ids. Not in the bank until that mock is over
  gameQuestions: [],   // the part of the bank that the campus game draws from
  addQuestions(list) {
    for (const q of list) { SAT.questions.push(q); SAT.byId[q.id] = q; }
  },
  addGameQuestions(list) {
    SAT.addQuestions(list); SAT.gameQuestions.push(...list);
  },
};

SAT.REASONS = ['Did not know the idea', 'Misread the question', 'Fell for a trap answer', 'Careless slip', 'Ran out of time', 'Guessed'];

SAT.newState = () => ({
  v: 1,
  settings: { days: [1, 2, 4, 6], time: '10:00', desmos: '', drive: {}, start: '', test: '', goal: 1500 },   // start is empty until the student is set up; test is empty when none is booked
  done: [],      // {i, date, short, right, total, scores?}
  plan: null,    // the student's own classes; null means the first student's 39
  planAt: 0, planNote: '',
  level: { prior: {}, from: '', since: '' },   // from a score report: area -> 200 to 800
  answers: {},   // qid -> {right, date, tries, first, on}: first is the first try, which is the only one that moves a level
  misses: {},    // qid -> {date, reason, streak}
  outside: [],   // misses from full practice tests: {ref, reason, unit, date}
  flagged: [],
  session: null,
  log: [],       // history: {t: time in ms, what, note}, newest last
  museum: { seen: {}, rest: {}, fight: null, won: 0, lost: 0 },   // seen, rest: by exhibit number, see below
  mocks: [],     // finished weekly mocks, see SAT.endMock
  agency: { coins: 0, owned: 0, cases: {} },   // cases: by case id, see SAT.openCase
  at: 0,         // when this copy was last saved
});

SAT.dateKey = (d) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
SAT.addDays = (key, n) => {
  const [y, m, d] = key.split('-').map(Number);
  return SAT.dateKey(new Date(y, m - 1, d + n));
};
SAT.weekday = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};
SAT.daysBetween = (a, b) => {
  const t = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 864e5);
};

// Every scheduled class date before test day.
SAT.classDates = (state) => {
  const out = [], end = SAT.endOf(state);
  for (let k = SAT.startOf(state); k < end; k = SAT.addDays(k, 1)) if (state.settings.days.includes(SAT.weekday(k))) out.push(k);
  return out;
};

SAT.nextClass = (state) => {
  const done = new Set(state.done.map((d) => d.i));
  return SAT.planOf(state).findIndex((_, i) => !done.has(i));   // -1 when the course is finished
};

// How many classes behind the timetable (today's own class is not late yet).
SAT.behind = (state, today) => {
  const due = Math.min(SAT.classDates(state).filter((d) => d < today).length, SAT.planOf(state).length);
  return Math.max(0, due - state.done.length);
};

// One entry per scheduled day of the week: present | short | missed | today | upcoming.
// A class taken on another day of the same week fills the first empty slot.
SAT.attendance = (state, week, today) => {
  const from = SAT.addDays(SAT.startOf(state), (week - 1) * 7), to = SAT.addDays(from, 6);
  const slots = SAT.classDates(state).filter((d) => d >= from && d <= to).map((date) => ({ date, done: null }));
  const spare = [];
  for (const c of state.done.filter((c) => (c.date >= from || week === 1) && c.date <= to)) {
    const slot = slots.find((s) => s.date === c.date && !s.done);
    if (slot) slot.done = c; else spare.push(c);
  }
  for (const c of spare) { const slot = slots.find((s) => !s.done); if (slot) slot.done = c; }
  return slots.map((s) => ({
    date: s.date,
    status: s.done ? (s.done.short ? 'short' : 'present') : s.date < today ? 'missed' : s.date === today ? 'today' : 'upcoming',
  }));
};
// Missed classes in weeks that are over, for the game. A make-up class in the same week clears a miss.
SAT.missedWeeks = (state, today) => {
  const out = [];
  for (let w = 1; w <= Math.min(20, SAT.weeksOf(state)) && SAT.addDays(SAT.startOf(state), w * 7) <= today; w++) {   // mocks use the game's weeks from 21
    const n = SAT.attendance(state, w, today).filter((a) => a.status === 'missed').length;
    if (n) out.push([w, n]);
  }
  return out;
};
// Question for a rolled stone. level: 0 easy to 3 expert. used: question ids in the inventory, newest last.
// makers: names of the generated math types for that level. The 500 game questions are used up first.
SAT.pickGame = (state, level, used, makers, rnd = Math.random) => {
  const any = (l) => l[Math.floor(rnd() * l.length)], name = ['easy', 'medium', 'hard', 'expert'][level];
  const pool = SAT.gameQuestions.filter((q) => q.level === name && !state.flagged.includes(q.id));
  const seen = new Set(used), left = pool.filter((q) => !seen.has(q.id)), fresh = left.filter((q) => !state.answers[q.id]);
  if (left.length) return any(fresh.length ? fresh : left).id;   // questions met in class or in the bank come last
  // All of this level is used up. Never borrow from another level: make a new one, or bring back an old one.
  if (makers.length && (!pool.length || rnd() < 0.7)) return `gen:${any(makers)}:${Math.floor(rnd() * 1e9)}`;
  const recent = new Set(used.slice(-8));
  return any(pool.filter((q) => !recent.has(q.id)).concat(pool.length ? [] : SAT.gameQuestions)).id;
};
SAT.weekOf = (state, key) => Math.min(SAT.weeksOf(state), Math.max(1, Math.floor(SAT.daysBetween(SAT.startOf(state), key) / 7) + 1));

SAT.toNumber = (s) => {
  const t = String(s).trim().replace(/\s+/g, '').replace(/^\+/, '').replace(/−/g, '-');
  const f = t.match(/^(-?\d*\.?\d+)\/(\d*\.?\d+)$/);
  if (f) return Number(f[2]) ? Number(f[1]) / Number(f[2]) : NaN;
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
};
SAT.isRight = (q, given) => {
  if (given === undefined || given === null || given === '') return false;
  if (q.type !== 'grid') return Number(given) === q.answer;
  const n = SAT.toNumber(given);
  return !Number.isNaN(n) && q.answer.some((a) => Math.abs(SAT.toNumber(a) - n) < 1e-9);
};

SAT.addLog = (state, what, note = '', t = Date.now()) => {
  state.log.push({ t, what, note });
  if (state.log.length > 5000) state.log.splice(0, state.log.length - 5000);   // far more than one course makes
};

// A missed question leaves the log after two right answers in a row.
// helped: a hint was used, so the first try says nothing about the level.
SAT.record = (state, qid, right, today, helped) => {
  const a = state.answers[qid] || { tries: 0 };
  state.answers[qid] = { right, date: today, tries: a.tries + 1, ...(a.tries ? { first: a.first ?? (a.tries === 1 ? a.right : undefined), on: a.on || a.date } : { first: right, on: today }), ...(a.helped || (helped && !a.tries) ? { helped: true } : {}) };
  const m = state.misses[qid];
  if (!right) state.misses[qid] = { date: today, reason: '', streak: 0 };   // the reason is asked again on every miss
  else if (m && ++m.streak >= 2) delete state.misses[qid];
};

// The Trap Museum: one exhibit per reason, holding the questions missed for it. A fight asks up to five of them.
SAT.setReason = (state, qid, k) => {
  if (!state.misses[qid]) return;
  state.misses[qid].reason = SAT.REASONS[k]; state.museum.seen[k] = true;
};
const caught = (state, reason) => SAT.usable(state).map((q) => q.id).filter((id) => state.misses[id] && state.misses[id].reason === reason)
  .sort((a, b) => state.misses[a].date.localeCompare(state.misses[b].date));
SAT.loose = (state) => caught(state, '');   // missed, and nobody has said why yet
SAT.trap = (state, k, today) => {
  const ids = caught(state, SAT.REASONS[k]);
  // A question answered right today waits a day, so that two right answers in a row mean something.
  const due = ids.filter((id) => !(state.answers[id]?.right && state.answers[id].date === today));
  const status = !ids.length ? (state.museum.seen[k] ? 'gold' : 'empty') : state.museum.rest[k] === today || !due.length ? 'rest' : 'ready';
  return { ids, due, status };
};
SAT.fightSeconds = (id) => (SAT.isMath(SAT.byId[id]) ? 120 : 90);   // test pace and a quarter
SAT.startFight = (state, k, today) => {
  const { due, status } = SAT.trap(state, k, today);
  if (status !== 'ready') return null;
  const ids = due.slice(0, 5), hearts = Math.min(3, Math.ceil(ids.length / 2));
  return (state.museum.fight = { phase: 'fight', k, ids, pos: 0, hearts, max: hearts, left: SAT.fightSeconds(ids[0]), late: false, shield: false, used: {}, ans: {}, checked: {}, crossed: {}, hl: {}, right: 0, freed: 0 });
};
const hurt = (f) => { if (f.shield) { f.shield = false; return 'blocked'; } f.hearts--; return 'hurt'; };
// Returns 'hit', 'hurt' or 'blocked'.
SAT.fightAnswer = (state, today) => {
  const f = state.museum.fight, id = f.ids[f.pos], right = SAT.isRight(SAT.byId[id], f.ans[id]), reason = SAT.REASONS[f.k];
  SAT.record(state, id, right, today);
  f.checked[id] = true;
  if (right) { f.right++; if (!state.misses[id]) f.freed++; return 'hit'; }
  state.misses[id].reason = reason;   // still the same trap
  return hurt(f);
};
// The clock ran out: it costs a heart once, and the question can still be answered.
SAT.fightLate = (f) => { f.late = true; return hurt(f); };
SAT.fightOver = (f) => (f.hearts <= 0 ? 'lost' : f.pos === f.ids.length - 1 && f.checked[f.ids[f.pos]] ? 'won' : '');
SAT.fightNext = (f) => { f.pos++; f.late = false; f.left = SAT.fightSeconds(f.ids[f.pos]); };
// What a stone does, once per fight, if you own it. Returns false when it would do nothing.
SAT.POWERS = { Moss: 'Heal one heart', Candle: 'Show the idea behind this question', Frost: 'Stop the clock', Storm: 'Block the next hit', Glass: 'Break one wrong choice' };
SAT.fightPower = (f, name) => {
  const id = f.ids[f.pos], q = SAT.byId[id];
  if (f.used[name] !== undefined || f.checked[id]) return false;
  if (name === 'Moss') { if (f.hearts >= f.max) return false; f.hearts++; }
  else if (name === 'Storm') f.shield = true;
  else if (name === 'Frost') { if (f.late) return false; }
  else if (name === 'Glass') {
    if (q.type === 'grid') return false;
    const out = f.crossed[id] || [], k = q.choices.findIndex((_, i) => i !== q.answer && !out.includes(i));
    if (k < 0) return false;
    f.crossed[id] = [...out, k];
    if (String(f.ans[id]) === String(k)) delete f.ans[id];
  }
  f.used[name] = f.pos;   // Candle and Frost last for the question they were used on
  return true;
};
SAT.endFight = (state, today) => {
  const m = state.museum, f = m.fight, how = SAT.fightOver(f);
  m[how]++; m.rest[f.k] = today; m.fight = null;
  return how;
};

// The Detective Agency. Jobs earn coins, coins buy upgrades in order, upgrades open the next case.
SAT.UPGRADES = [['Desk lamp', 30], ['Armchair and carpet', 60], ['Bookshelf', 90], ['Window', 130], ['Coffee corner', 180], ['Globe', 240], ['Office cat', 310], ['Neon sign', 400]];
SAT.pay = (state, right, of) => right * (10 + state.agency.owned) + (right === of ? 10 : 0);
SAT.buy = (state) => {
  const a = state.agency, next = SAT.UPGRADES[a.owned];
  if (!next || a.coins < next[1]) return null;
  a.coins -= next[1]; a.owned++;
  return next[0];
};
// Three questions for a job, least practised first. kind: numbers or letters.
SAT.pickJob = (state, kind, rnd = Math.random) => SAT.usable(state)
  .filter((q) => SAT.units[q.skill].course === (kind === 'numbers' ? 'algebra' : 'information-ideas') && q.level !== 'expert')
  .map((q) => [(state.answers[q.id]?.tries || 0) + rnd(), q.id]).sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[1]);
// The case to work on: the first one not solved. locked: upgrades still missing.
SAT.nextCase = (state) => {
  const c = SAT.cases.find((x) => !state.agency.cases[x.id]?.solved);
  return c ? { c, locked: Math.max(0, c.needs - state.agency.owned), work: state.agency.cases[c.id] } : null;
};
// ids, pos, ans and the rest have the shape of a class, so the question screen can show the evidence.
SAT.openCase = (state, c) => (state.agency.cases[c.id] ||= { phase: 'case', id: c.id, ids: c.evidence.map((e) => e.id), pos: 0, ans: {}, checked: {}, crossed: {}, hl: {}, pins: {}, stamped: [], marked: [], changes: 0, wrong: 0, solved: false });
SAT.caseFee = (c, w) => Math.max(20, c.fee - 5 * w.changes - 20 * w.wrong);
// Pin the answer to the evidence on screen. Three right notes are stamped together; before that nothing says which are right.
SAT.pinNote = (w) => {
  const id = w.ids[w.pos], now = w.ans[id];
  if (now === undefined || w.stamped.includes(id) || w.solved) return '';
  const was = w.pins[id];
  if (was === now) return 'same';
  if (was !== undefined && !w.marked.includes(id)) w.changes++;   // correcting what an accusation marked is free
  w.pins[id] = now; w.marked = w.marked.filter((x) => x !== id);
  const good = w.ids.filter((x) => w.pins[x] === SAT.byId[x].answer);
  if (w.stamped.length || good.length < 3) return 'pinned';
  w.stamped = good; good.forEach((x) => { w.checked[x] = true; });
  return 'stamped';
};
SAT.allPinned = (w) => w.ids.every((id) => w.pins[id] !== undefined);
// key: the evidence that proves it. A wrong accusation marks the misread evidence without correcting it.
SAT.accuse = (state, c, who, key) => {
  const w = state.agency.cases[c.id], off = w.ids.filter((id) => w.pins[id] !== SAT.byId[id].answer), proof = c.evidence[c.key].id;
  if (who === c.who && key === proof && !off.includes(proof)) {
    const fee = SAT.caseFee(c, w);
    w.solved = true; w.missed = off; w.fee = fee; w.ids.forEach((id) => { w.ans[id] = w.pins[id]; w.checked[id] = true; });
    state.agency.coins += fee;
    return 'solved';
  }
  w.wrong++; w.marked = off;
  return off.length ? 'misread' : 'thinking';   // thinking: every note is right, only the conclusion is not
};

// Weekly mocks: four timed modules in one sitting. Leaving is counted, because a website cannot lock a computer.
SAT.MODULES = [['Reading and Writing, Module 1', 32], ['Reading and Writing, Module 2', 32], ['Math, Module 1', 35], ['Math, Module 2', 35]];
SAT.MOCKS = 9; SAT.MAX_EXITS = 3; SAT.BREAK = 10 * 60e3; SAT.MOCK_LIMIT = 3 * 3600e3;
SAT.addMock = (modules) => SAT.mocks.push(modules.map((list) => list.map((q) => { SAT.byId[q.id] = q; return q.id; })));
SAT.mockDay = (state, n) => { const s = SAT.startOf(state); return SAT.addDays(s, (7 - SAT.weekday(s)) % 7 + 7 * (n - 1)); };   // Sundays
SAT.nextMock = (state) => { for (let n = 1; n <= SAT.MOCKS; n++) if (!state.mocks.some((m) => m.n === n)) return n; return 0; };
// The questions of a finished mock join the bank, so its misses reach the Trap Museum and the error classes.
SAT.openMocks = (state) => { for (const m of state.mocks) for (const id of SAT.mocks[m.n - 1].flat()) if (!SAT.questions.includes(SAT.byId[id])) SAT.questions.push(SAT.byId[id]); };
const enter = (s, k, now) => Object.assign(s, { phase: 'main', part: k, ids: SAT.mocks[s.n - 1][k], pos: 0, name: `Mock ${s.n}: ${SAT.MODULES[k][0]}`, ends: now + SAT.MODULES[k][1] * 60e3, left: SAT.MODULES[k][1] * 60 });
SAT.startMock = (state, n, signed, goal, now) => {
  state.session = enter({ type: 'exam', i: null, n, signed, goal, began: now, warm: [], ans: {}, marked: {}, crossed: {}, checked: {}, hl: {}, exits: [], away: 0, shots: 0 }, 0, now);
};
SAT.nextModule = (state, now, today) => {
  const s = state.session;
  if (s.phase === 'break') enter(s, 2, now);
  else if (s.part === 1) Object.assign(s, { phase: 'break', name: `Mock ${s.n}: Break`, ends: now + SAT.BREAK, left: SAT.BREAK / 1000 });
  else if (s.part === 3) SAT.endMock(state, now, today);
  else enter(s, s.part + 1, now);
};
// Runs all the time during a mock. The clock is a deadline, so closing the page cannot stop it. True when the screen must change.
SAT.mockTick = (state, now, today) => {
  const s = state.session;
  if (now - s.began >= SAT.MOCK_LIMIT) { SAT.endMock(state, now, today); return true; }
  s.left = Math.max(0, Math.ceil((s.ends - now) / 1000));
  if (s.phase !== 'main' || s.left) return false;
  SAT.nextModule(state, now, today);
  return true;
};
SAT.leaveMock = (state, now, today) => {
  const s = state.session;
  if (s.phase !== 'main' || s.away) return;
  s.away = now; s.exits.push({ part: s.part, at: now, secs: 0 });
  if (s.exits.length >= SAT.MAX_EXITS) SAT.endMock(state, now, today);
};
SAT.returnToMock = (s, now) => { s.exits.at(-1).secs = Math.round((now - s.away) / 1000); s.away = 0; };
// shortcut: assumes every question sits near 680 and a fifth of blind guesses land, recalibrate once an official test gives a real score.
SAT.estimate = (right, of) => {
  if (right === of) return 800;
  const p = Math.max(0.02, (right / of - 0.2) / 0.8);
  return Math.min(790, Math.max(200, Math.round((680 + 70 * Math.log(p / (1 - p))) / 10) * 10));
};
SAT.endMock = (state, now, today) => {
  const s = state.session, modules = SAT.mocks[s.n - 1], isVoid = s.exits.length >= SAT.MAX_EXITS;
  const good = (id) => SAT.isRight(SAT.byId[id], s.ans[id]), count = (ids) => ids.filter(good).length;
  const right = [count(modules.slice(0, 2).flat()), count(modules.slice(2).flat())];
  // Only what was on screen counts as a miss. After a void, only what was answered.
  modules.forEach((ids, k) => ids.forEach((id) => { if ((s.ans[id] ?? '') !== '' || (!isVoid && k <= s.part)) SAT.record(state, id, good(id), today); }));
  const m = { n: s.n, date: today, signed: s.signed, goal: s.goal, kept: '', ans: s.ans, exits: s.exits, shots: s.shots, right, scores: isVoid ? null : [SAT.estimate(right[0], 54), SAT.estimate(right[1], 44)] };
  state.mocks.push(m); state.session = null; SAT.openMocks(state);
  SAT.addLog(state, `Mock ${m.n}`, isVoid ? 'Voided after three exits' : `About ${m.scores[0] + m.scores[1]}: ${right[0]} of 54 and ${right[1]} of 44`, now);
  if (state.plan) SAT.replan(state, today, `mock ${m.n}`);
};
// One row per skill area, in course order: how many of the mock's questions, and how many right.
SAT.mockSkills = (m) => Object.values(SAT.courses).map((c) => {
  const ids = SAT.mocks[m.n - 1].flat().filter((id) => SAT.units[SAT.byId[id].skill].course === c.id);
  return { c, of: ids.length, right: ids.filter((id) => SAT.isRight(SAT.byId[id], m.ans[id])).length };
});
// Mocks use spare places in the game's own lists of paid classes (to 63) and charged weeks (to 31).
SAT.mockPay = (state) => state.mocks.filter((m) => m.scores).map((m) => `${50 + m.n}:0`);
SAT.mockCost = (state) => state.mocks.filter((m) => m.exits.length).map((m) => `${20 + m.n}:${m.exits.length}`);

// Highlights are [start, end] character ranges in a passage; touching ones merge.
SAT.addRange = (list, a, b) => {
  const out = [];
  for (const [x, y] of [...list, [a, b]].sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && x <= last[1]) last[1] = Math.max(last[1], y); else out.push([x, y]);
  }
  return out;
};

SAT.usable = (state) => SAT.questions.filter((q) => !state.flagged.includes(q.id));
SAT.LEVELS = ['easy', 'medium', 'hard', 'expert'];
SAT.kind = (cls) => (cls.unit ? 'set' : cls.kind);
// The question bank page. topic: '' for all, a course id or a unit id. levels: none ticked means any. show: all, new, done, missed.
SAT.find = (state, { topic, levels, show }) => SAT.usable(state).filter((q) =>
  (!topic || q.skill === topic || SAT.units[q.skill].course === topic) && (!levels.length || levels.includes(q.level)) &&
  (show === 'new' ? !state.answers[q.id] : show === 'done' ? state.answers[q.id] : show === 'missed' ? state.misses[q.id] : true));

SAT.pickWarmup = (state, unit, today) => {
  const all = SAT.usable(state);
  const due = all.filter((q) => state.misses[q.id] && SAT.daysBetween(state.misses[q.id].date, today) >= 2).slice(0, 2);
  const section = SAT.units[unit] ? SAT.courses[SAT.units[unit].course].section : null;
  const rank = (q) =>
    (q.skill === unit ? 0 : 4) + (state.answers[q.id] ? 2 : 0) + (section && SAT.courses[SAT.units[q.skill].course].section !== section ? 1 : 0);
  const easy = all.filter((q) => q.level === 'easy' && !due.includes(q)).sort((a, b) => rank(a) - rank(b));
  return easy.slice(0, 3 - due.length).concat(due).map((q) => q.id);
};

// Two on the topic, a little below the student's level, to solve with hints before the timed set.
SAT.pickGuided = (state, unit, skip) => {
  const level = SAT.levels(state).topics[unit].level - 60;
  const rank = (q) => (state.answers[q.id] ? 1e3 : 0) + Math.abs(SAT.hardness(q) - level);
  return SAT.usable(state).filter((q) => q.skill === unit && !skip.includes(q.id)).sort((a, b) => rank(a) - rank(b)).slice(0, 2).map((q) => q.id);
};
// A math question without its numbers and formulas. Verbal questions share a stem, so their text counts.
SAT.wording = (q) => (q.passage || '') + q.q.replace(/\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\d[\d.,]*/g, '#');
SAT.pickMain = (state, unit, count, skip) => {
  const course = SAT.units[unit].course, order = (q) => SAT.LEVELS.indexOf(q.level);
  // New ones on the topic first, then its easy ones, then new ones from the same course, and only then repeats.
  // In a personal plan, the ones nearest the student's level come before easy or hard ones.
  const level = state.plan && SAT.levels(state).topics[unit].level + 30;
  const rank = (q) => (q.skill !== unit ? (state.answers[q.id] ? 4 : 2) : state.answers[q.id] ? 3 : !state.plan && q.level === 'easy' ? 1 : 0) + (level ? Math.abs(SAT.hardness(q) - level) / 700 : 0);
  // Each further question that differs only in its numbers moves back a little, so a class is not one problem many times.
  const twins = {}, place = new Map(), ok = SAT.usable(state).filter((q) => SAT.units[q.skill].course === course && !skip.includes(q.id)).sort((a, b) => rank(a) - rank(b));
  for (const q of ok) { const w = SAT.wording(q); place.set(q, rank(q) + 0.3 * (twins[w] = (twins[w] ?? -1) + 1)); }
  return ok.sort((a, b) => place.get(a) - place.get(b)).slice(0, count).sort((a, b) => order(a) - order(b)).map((q) => q.id);
};

SAT.pickErrors = (state, count, skip) => {
  const ok = SAT.usable(state).filter((q) => !skip.includes(q.id));
  const missed = ok.filter((q) => state.misses[q.id]);
  const rest = ok.filter((q) => !state.misses[q.id] && q.level === 'hard').sort((a, b) => (state.answers[a.id] ? 1 : 0) - (state.answers[b.id] ? 1 : 0));
  return missed.concat(rest).slice(0, count).map((q) => q.id);
};

// Real test pace: 64 min / 54 questions, 70 min / 44 questions.
SAT.seconds = (ids) => Math.round(ids.reduce((t, id) => t + (SAT.isMath(SAT.byId[id]) ? 95 : 71), 0) / 60) * 60;
SAT.isMath = (q) => SAT.courses[SAT.units[q.skill].course].section === 'Math';

SAT.score = (d) => (d.scores ? `${d.scores[0] + d.scores[1]}: ${d.scores[0]} Reading and Writing, ${d.scores[1]} Math` : d.total ? `${d.right} of ${d.total} correct${d.short ? ', short class' : ''}` : 'Done');

// What may leave this browser, in a backup file or the account copy: everything except the Desmos key.
SAT.portable = (s) => JSON.stringify({ ...s, settings: { ...s.settings, desmos: '' } });
// Two copies that both moved on: keep the work in either. `base` decides settings and the game.
SAT.merge = (base, other) => {
  const union = (k, key) => [...new Map([...other[k], ...base[k]].map((x) => [key(x), x])).values()];
  const m = { ...base, answers: { ...other.answers }, misses: { ...other.misses, ...base.misses } };
  for (const [id, a] of Object.entries(base.answers)) if (!(m.answers[id]?.tries > a.tries)) m.answers[id] = a;
  m.done = union('done', (d) => `${d.i} ${d.date}`).sort((a, b) => a.date.localeCompare(b.date));
  m.log = union('log', (e) => `${e.t} ${e.what}`).sort((a, b) => a.t - b.t);
  m.outside = union('outside', JSON.stringify); m.flagged = union('flagged', JSON.stringify);
  m.settings = { ...base.settings, drive: { ...other.settings.drive, ...base.settings.drive } };
  m.game = base.game || other.game;
  if (!base.settings.start && other.settings.start) Object.assign(m, { plan: other.plan, planAt: other.planAt, level: other.level, settings: { ...other.settings, desmos: base.settings.desmos } });
  const A = base.agency, B = other.agency;
  m.agency = { coins: A.coins, owned: Math.max(A.owned, B.owned), cases: { ...B.cases, ...A.cases } };
  for (const [id, w] of Object.entries(B.cases)) if (w.solved) m.agency.cases[id] = w;
  m.museum = { ...base.museum, seen: { ...other.museum.seen, ...base.museum.seen } };
  m.mocks = union('mocks', (x) => x.n).sort((a, b) => a.n - b.n);
  const s = other.session;
  if (!m.session && s && !(s.i !== null && m.done.some((d) => d.i === s.i))) m.session = s;
  if (m.session?.type === 'exam' && m.mocks.some((x) => x.n === m.session.n)) m.session = null;   // finished on the other device
  return m;
};

SAT.validBackup = (s) =>
  !!s && s.v === 1 && Array.isArray(s.done) && Array.isArray(s.outside) && Array.isArray(s.flagged) &&
  [s.answers, s.misses, s.settings].every((o) => o && typeof o === 'object') &&
  Array.isArray(s.settings.days) && s.settings.days.length > 0 && !!s.settings.drive && Object.values(s.settings.drive).every(SAT.isDriveUrl);
SAT.isDriveUrl = (s) => { try { const u = new URL(s); return u.protocol === 'https:' && /(^|\.)google\.com$/.test(u.hostname); } catch { return false; } };
// A saved class can outlive a question that was later removed from the bank.
SAT.clean = (s) => {
  const blank = SAT.newState();
  // Saves from before personal plans: with work in them they keep the first course, empty ones go through the setup.
  if (!('start' in s.settings)) s.settings.start = s.done.length || Object.keys(s.answers).length ? SAT.START : '';
  if (!('test' in s.settings)) s.settings.test = s.settings.start ? SAT.TEST_DAY : '';
  s.settings.goal ||= blank.settings.goal;
  s.level = s.level?.prior ? s.level : blank.level; s.planAt ||= 0; s.planNote ||= '';
  s.plan = Array.isArray(s.plan) && s.plan.every((c) => c && (!c.unit || SAT.units[c.unit])) ? s.plan : null;
  if (!Array.isArray(s.log)) {   // saves from before there was a history: start it with the classes already done
    s.log = [];
    for (const d of s.done) if (SAT.planOf(s)[d.i]) SAT.addLog(s, `Class ${d.i + 1}: ${SAT.className(SAT.planOf(s)[d.i])}`, SAT.score(d), new Date(d.date + 'T12:00').getTime());
  }
  const m = { ...SAT.newState().museum, ...s.museum };
  if (!s.museum) for (const { reason } of Object.values(s.misses)) if (reason) m.seen[SAT.REASONS.indexOf(reason)] = true;
  if (m.fight && !m.fight.ids.every((id) => SAT.byId[id] && (s.misses[id] || m.fight.checked[id]))) m.fight = null;
  s.museum = m;
  s.agency = { ...SAT.newState().agency, ...s.agency };
  for (const id of Object.keys(s.agency.cases)) if (!s.agency.cases[id].ids?.every((x) => SAT.byId[x])) delete s.agency.cases[id];
  s.mocks = Array.isArray(s.mocks) ? s.mocks.filter((x) => SAT.mocks[x.n - 1]) : [];
  SAT.openMocks(s);
  if (s.session?.type === 'official') s.session = null;   // classes on another site are gone
  if (s.session && ![...s.session.warm, ...(s.session.guide || []), ...s.session.ids].every((id) => SAT.byId[id])) s.session = null;
  return s;
};

if (typeof module !== 'undefined') module.exports = SAT;
