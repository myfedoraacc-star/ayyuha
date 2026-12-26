// Pure course logic: no DOM, so the tests can run it in Node.
var SAT = {
  START: '2026-12-28',
  TEST_DAY: '2027-03-06',
  questions: [],       // the whole question bank
  byId: {},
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
  settings: { days: [1, 2, 4, 6], time: '10:00', desmos: '', drive: {} },
  done: [],      // {i, date, short, right, total, scores?}
  answers: {},   // qid -> {right, date, tries}
  misses: {},    // qid -> {date, reason, streak}
  outside: [],   // misses from full practice tests: {ref, reason, unit, date}
  flagged: [],
  session: null,
  log: [],       // history: {t: time in ms, what, note}, newest last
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
SAT.classDates = (days) => {
  const out = [];
  for (let k = SAT.START; k < SAT.TEST_DAY; k = SAT.addDays(k, 1)) if (days.includes(SAT.weekday(k))) out.push(k);
  return out;
};

SAT.nextClass = (state) => {
  const done = new Set(state.done.map((d) => d.i));
  return SAT.plan.findIndex((_, i) => !done.has(i));   // -1 when the course is finished
};

// How many classes behind the timetable (today's own class is not late yet).
SAT.behind = (state, today) => {
  const due = Math.min(SAT.classDates(state.settings.days).filter((d) => d < today).length, SAT.plan.length);
  return Math.max(0, due - state.done.length);
};

// One entry per scheduled day of the week: present | short | missed | today | upcoming.
// A class taken on another day of the same week fills the first empty slot.
SAT.attendance = (state, week, today) => {
  const from = SAT.addDays(SAT.START, (week - 1) * 7), to = SAT.addDays(from, 6);
  const slots = SAT.classDates(state.settings.days).filter((d) => d >= from && d <= to).map((date) => ({ date, done: null }));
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
  for (let w = 1; w <= 10 && SAT.addDays(SAT.START, w * 7) <= today; w++) {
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
SAT.weekOf = (key) => Math.min(10, Math.max(1, Math.floor(SAT.daysBetween(SAT.START, key) / 7) + 1));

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
SAT.record = (state, qid, right, today) => {
  const a = state.answers[qid] || { tries: 0 };
  state.answers[qid] = { right, date: today, tries: a.tries + 1 };
  const m = state.misses[qid];
  if (!right) state.misses[qid] = { date: today, reason: '', streak: 0 };   // the reason is asked again on every miss
  else if (m && ++m.streak >= 2) delete state.misses[qid];
};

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

SAT.pickMain = (state, unit, count, skip) => {
  const course = SAT.units[unit].course, order = (q) => SAT.LEVELS.indexOf(q.level);
  // New ones on the topic first, then its easy ones, then new ones from the same course, and only then repeats.
  const rank = (q) => (q.skill !== unit ? (state.answers[q.id] ? 4 : 2) : state.answers[q.id] ? 3 : q.level === 'easy' ? 1 : 0);
  return SAT.usable(state).filter((q) => SAT.units[q.skill].course === course && !skip.includes(q.id))
    .sort((a, b) => rank(a) - rank(b)).slice(0, count).sort((a, b) => order(a) - order(b)).map((q) => q.id);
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
  const s = other.session;
  if (!m.session && s && !(s.i !== null && m.done.some((d) => d.i === s.i))) m.session = s;
  return m;
};

SAT.validBackup = (s) =>
  !!s && s.v === 1 && Array.isArray(s.done) && Array.isArray(s.outside) && Array.isArray(s.flagged) &&
  [s.answers, s.misses, s.settings].every((o) => o && typeof o === 'object') &&
  Array.isArray(s.settings.days) && s.settings.days.length > 0 && !!s.settings.drive && Object.values(s.settings.drive).every(SAT.isDriveUrl);
SAT.isDriveUrl = (s) => { try { const u = new URL(s); return u.protocol === 'https:' && /(^|\.)google\.com$/.test(u.hostname); } catch { return false; } };
// A saved class can outlive a question that was later removed from the bank.
SAT.clean = (s) => {
  if (!Array.isArray(s.log)) {   // saves from before there was a history: start it with the classes already done
    s.log = [];
    for (const d of s.done) if (SAT.plan[d.i]) SAT.addLog(s, `Class ${d.i + 1}: ${SAT.className(SAT.plan[d.i])}`, SAT.score(d), new Date(d.date + 'T12:00').getTime());
  }
  if (s.session?.type === 'official') s.session = null;   // classes on another site are gone
  if (s.session && ![...s.session.warm, ...s.session.ids].every((id) => SAT.byId[id])) s.session = null;
  return s;
};

if (typeof module !== 'undefined') module.exports = SAT;
