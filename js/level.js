// What a student's level is, and the plan that follows from it. Pure logic: no DOM. Design: docs/superpowers/specs/2026-12-28-personal-plan-design.md
(() => {
SAT.TESTS = [['2027-03-06', '2027-02-19'], ['2027-05-01', '2027-04-16'], ['2027-06-05', '2027-05-21'], ['2027-08-28', ''], ['2027-10-02', ''], ['2027-12-04', '']];   // date, last day to register
SAT.MAX_CLASSES = 48;   // the campus counts class numbers to 49; mocks use 51 and up
const DEFAULT = SAT.plan;   // the first student's 39 classes, kept for saves from before plans were personal

SAT.startOf = (state) => state.settings.start || SAT.START;
SAT.endOf = (state) => (state.settings.start && !state.settings.test ? SAT.addDays(state.settings.start, 70) : state.settings.test || SAT.TEST_DAY);
SAT.planOf = (state) => state.plan || DEFAULT;
SAT.goal = (state) => state.settings.goal || 1500;
SAT.setSize = (state) => (state.plan ? 8 : 12);
SAT.weeksOf = (state) => Math.max(1, Math.ceil(SAT.daysBetween(SAT.startOf(state), SAT.endOf(state)) / 7));

// ---------- level ----------
const D = { easy: 450, medium: 560, hard: 670, expert: 740 };
SAT.hardness = (q) => D[q.level] ?? 670;
// One first try moves a level by how surprising it was. A fifth of blind guesses land.
const move = (l, q, right, n) => Math.min(800, Math.max(200, l + Math.max(12, 240 / (n + 2)) * ((right ? 1 : 0) - (0.2 + 0.8 / (1 + Math.exp((SAT.hardness(q) - l) / 80))))));
const AREAS = () => Object.keys(SAT.courses);
const topicsOf = (area) => Object.values(SAT.units).filter((u) => u.course === area);
SAT.firstTries = (state) => Object.entries(state.answers).map(([id, a]) => ({ q: SAT.byId[id], right: a.helped ? undefined : a.first ?? (a.tries === 1 ? a.right : undefined), on: a.on || a.date }))
  .filter((a) => a.q && SAT.units[a.q.skill] && a.right !== undefined && a.on >= (state.level.since || '')).sort((a, b) => a.on.localeCompare(b.on));
// { areas: { id: { level, n } }, topics: { id: { level, n } } }
SAT.levels = (state) => {
  const tries = SAT.firstTries(state), areas = {}, topics = {};
  for (const a of AREAS()) {
    const prior = state.level.prior[a]; let l = prior ?? 550, n = 0;
    for (const t of tries) if (SAT.units[t.q.skill].course === a) l = move(l, t.q, t.right, (prior ? 6 : 0) + n++);
    areas[a] = { level: Math.round(l), n, known: !!prior || n > 0 };
    for (const u of topicsOf(a)) {
      let x = l, k = 0;
      for (const t of tries) if (t.q.skill === u.id) x = move(x, t.q, t.right, 3 + k++);
      topics[u.id] = { level: Math.round(x), n: k };
    }
  }
  return { areas, topics };
};
SAT.sure = (n) => (n < 3 ? 'First guess' : n < 10 ? 'Getting clearer' : 'Clear');
// The seven steps of a College Board skill bar, as low and high.
SAT.BANDS = [[200, 360], [370, 410], [420, 480], [490, 540], [550, 600], [610, 670], [680, 800]];
SAT.bandOf = (level) => { const k = SAT.BANDS.findIndex((b) => level <= b[1] + 5); return k < 0 ? 6 : k; };
SAT.bandLevel = (k) => Math.round((SAT.BANDS[k][0] + SAT.BANDS[k][1]) / 2);

// Section targets. A section already past half of the goal carries more of it, so the other needs less.
SAT.targets = (state, lv = SAT.levels(state)) => {
  const half = SAT.goal(state) / 2, of = (s) => { const a = AREAS().filter((x) => SAT.courses[x].section === s), w = a.reduce((t, x) => t + SAT.courses[x].share, 0); return a.reduce((t, x) => t + lv.areas[x].level * SAT.courses[x].share, 0) / w; };
  const rw = of('Reading and Writing'), m = of('Math');
  return { 'Reading and Writing': Math.min(800, Math.max(half - 60, m > half ? SAT.goal(state) - m : half)), Math: Math.min(800, Math.max(half - 60, rw > half ? SAT.goal(state) - rw : half)) };
};
// Share of its section, from what a full mock holds.
const share = (unit) => { const c = SAT.courses[SAT.units[unit].course], n = topicsOf(c.id).length; return c.share / 100 / n; };
SAT.gapOf = (area, lv, target) => target[SAT.courses[area].section] + 20 - lv.areas[area].level;
// Areas by what they are worth fixing, weakest first.
SAT.weakest = (state) => { const lv = SAT.levels(state), t = SAT.targets(state, lv); return AREAS().map((a) => ({ a, gap: SAT.gapOf(a, lv, t), worth: Math.max(0, SAT.gapOf(a, lv, t)) * SAT.courses[a].share })).sort((x, y) => y.worth - x.worth || y.gap - x.gap); };

// ---------- plan ----------
const NEAR = 160;   // a question this far from a level still teaches something
const fresh = (state, unit, level) => SAT.usable(state).filter((q) => q.skill === unit && !state.answers[q.id] && Math.abs(SAT.hardness(q) - level) <= NEAR).length;
// Class days still to come: today counts until a class is done.
SAT.slotsLeft = (state, today) => SAT.classDates(state).filter((d) => d > today || (d === today && !state.done.some((c) => c.date === today)));
SAT.makePlan = (state, today) => {
  const old = SAT.planOf(state), last = Math.max(-1, ...state.done.map((d) => d.i)), kept = old.slice(0, last + 1);
  const lv = SAT.levels(state), target = SAT.targets(state, lv), n = Math.min(SAT.MAX_CLASSES - kept.length, SAT.slotsLeft(state, today).length), out = Array(Math.max(0, n));
  // Bluebook tests: one from 10 classes on, two from 24, each followed by its review.
  const had = kept.filter((c) => c.kind === 'mock').length, tests = (n >= 24 ? [.42, .84] : n >= 10 ? [.6] : []).slice(had && n < 24 ? 1 : 0);
  tests.forEach((at, k) => { const i = Math.round(n * at); out[i] = { kind: 'mock', name: `Bluebook practice test ${had + k + 1}` }; out[i + 1] = { kind: 'mockreview', name: `Review of Bluebook test ${had + k + 1}` }; });
  for (let i = 0; i < n; i++) if (!out[i] && n > 3 && ((i + 1) % 8 === 0 || i === n - 1)) out[i] = { kind: 'errors' };
  const free = out.length - Object.keys(out).length, picks = [], got = {}, room = {}, count = { 'Reading and Writing': 0, Math: 0 };
  for (const c of kept) if (c.unit) got[c.unit] = (got[c.unit] || 0) + 1;
  for (const u of Object.keys(SAT.units)) room[u] = Math.floor((fresh(state, u, lv.topics[u].level) + 2) / 7);
  const sec = (u) => SAT.courses[SAT.units[u].course].section;
  const worth = (u) => (room[u] > 0 ? share(u) * Math.max(0, target[sec(u)] + 20 - lv.topics[u].level) ** 1.5 * 0.55 ** (got[u] || 0) : 0);
  for (let k = 0; k < free; k++) {
    const list = Object.keys(SAT.units).map((u) => [worth(u), u]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
    const short = Object.keys(count).find((s) => count[s] < Math.floor((k + 1) / 3)), u = list.find((x) => sec(x) === short) || list[0];
    if (!u) break;
    picks.push(u); got[u] = (got[u] || 0) + 1; room[u]--; count[sec(u)]++;
  }
  let prev = '', prev2 = '';
  for (let i = 0; i < out.length; i++) {
    if (out[i]) continue;
    // Spread the mixed reviews evenly instead of leaving them all for the end.
    const holes = Array.from(out.keys()).filter((x) => x >= i && !out[x]).length, mixed = holes - picks.length;
    if (!picks.length || (mixed > 0 && prev !== 'mixed' && prev && holes % Math.max(2, Math.floor(holes / mixed)) === 0)) { out[i] = { kind: 'mixed' }; prev2 = prev; prev = 'mixed'; continue; }
    // Most to gain comes first, but never a third class in a row from one section.
    const run = SAT.units[prev] && SAT.units[prev2] && sec(prev) === sec(prev2) ? sec(prev) : '';
    let k = picks.findIndex((u) => u !== prev && sec(u) !== run);
    if (k < 0) k = Math.max(0, picks.findIndex((u) => u !== prev));
    const [u] = picks.splice(k, 1); out[i] = { kind: 'study', unit: u }; prev2 = prev; prev = u;
  }
  return kept.concat(out);
};
// Plan again and say what comes next. why: the event that caused it.
SAT.replan = (state, today, why) => {
  const before = SAT.planOf(state).slice(SAT.nextClass(state)).slice(0, 4).map(SAT.className).join(', ');
  state.plan = SAT.makePlan(state, today); state.planAt = state.done.length;
  const next = SAT.planOf(state).slice(SAT.nextClass(state) < 0 ? 1e3 : SAT.nextClass(state)).slice(0, 4).map(SAT.className).join(', ');
  state.planNote = next === before ? '' : `Your plan changed after ${why}. Next: ${next}.`;
  if (state.planNote) SAT.addLog(state, 'Plan updated', state.planNote);
};
// Start a plan of one's own, or turn the first student's plan into one. Finished classes keep their place.
SAT.setUp = (state, { test, goal, days }, today) => {
  if (!state.settings.start) state.settings.start = state.done.length ? SAT.START : today;
  Object.assign(state.settings, { test, goal, days });
  state.plan = SAT.makePlan(state, today); state.planAt = state.done.length; state.planNote = '';
};
SAT.setReport = (state, prior, today) => { state.level = { prior, from: 'report', since: today }; };

// ---------- quick check ----------
// Two medium questions per area, on different topics. more: one each, harder or easier by what the level says.
SAT.pickCheck = (state, more, rnd = Math.random) => {
  const lv = SAT.levels(state), ids = [];
  for (const a of AREAS()) {
    const want = more ? lv.areas[a].level : D.medium, seen = new Set();
    const pool = SAT.usable(state).filter((q) => SAT.units[q.skill].course === a && !state.answers[q.id]).map((q) => [Math.abs(SAT.hardness(q) - want) + 40 * rnd(), q]).sort((x, y) => x[0] - y[0]);
    for (const [, q] of pool) { if (seen.has(q.skill)) continue; seen.add(q.skill); ids.push(q.id); if (seen.size === (more ? 1 : 2)) break; }
  }
  return ids;
};
// Mixed review: new questions near the level, the areas most worth fixing first, at most two from a topic.
SAT.pickMixed = (state, count) => {
  const lv = SAT.levels(state), order = SAT.weakest(state).map((x) => x.a), per = {}, out = [];
  const rank = (q) => (state.answers[q.id] ? 900 : 0) + Math.abs(SAT.hardness(q) - lv.topics[q.skill].level - 40) + 25 * order.indexOf(SAT.units[q.skill].course);
  for (const q of SAT.usable(state).sort((a, b) => rank(a) - rank(b))) { if ((per[q.skill] = (per[q.skill] || 0) + 1) <= 2) out.push(q); if (out.length === count) break; }
  return out.sort((a, b) => SAT.hardness(a) - SAT.hardness(b)).map((q) => q.id);
};

// ---------- reading a score report ----------
const ORDER = ['information-ideas', 'craft-structure', 'expression', 'conventions', 'algebra', 'advanced-math', 'data-analysis', 'geometry'];
const NAMES = [['information-ideas', /information\s+and\s+ideas/i], ['craft-structure', /craft\s+and\s+structure/i], ['expression', /expression\s+of\s+ideas/i], ['conventions', /standard\s+english\s+conventions/i],
  ['advanced-math', /advanced\s+math/i], ['data-analysis', /problem.?\s*solving\s+and\s+data\s+analysis/i], ['geometry', /geometry\s+and\s+trigonometry/i], ['algebra', /\balgebra\b/i]];
const SIZE = { '26 12-14': ['information-ideas'], '28 13-15': ['craft-structure'], '20 8-12': ['expression'], '26 11-15': ['conventions'], '35 13-15': ['algebra', 'advanced-math'], '15 5-7': ['data-analysis', 'geometry'] };
// texts: what was read from each file. Returns { area: level }. A heading cut off by the screen is worked out from the line under it and its neighbours.
SAT.readReport = (texts) => {
  const found = {}, open = [];
  for (const text of texts) {
    const ev = [], scan = (re, f) => { for (const m of text.matchAll(new RegExp(re.source, re.flags.replace('g', '') + 'g'))) ev.push([m.index, ...f(m)]); };
    for (const [a, re] of NAMES) scan(re, () => ['name', a]);
    scan(/(\d\d)\s*%[^\d\n]{0,40}(\d{1,2})\s*[-–—]\s*(\d{1,2})\s*q/i, (m) => ['size', `${m[1]} ${m[2]}-${m[3]}`]);
    scan(/performance[^\d\n]{0,12}\s*(\d{3})\s*[-–—]\s*(\d{3})/i, (m) => ['level', +m[1], +m[2]]);
    ev.sort((x, y) => x[0] - y[0]);
    let name = '', size = '', row = [];
    for (const [, kind, v, w] of ev) {
      if (kind === 'name') name = v; else if (kind === 'size') size = v;
      else { if (SAT.BANDS.some((b) => b[0] === v && b[1] === w)) row.push({ name, can: SIZE[size] || [], level: Math.round((v + w) / 2) }); name = size = ''; }
    }
    row.forEach((r, i) => {
      if (!r.name && r.can.length === 1) r.name = r.can[0];
      const next = row[i + 1]?.name, prev = row[i - 1]?.name, k = next ? ORDER.indexOf(next) - 1 : prev ? ORDER.indexOf(prev) + 1 : -1;
      if (!r.name && k >= 0 && (!r.can.length || r.can.includes(ORDER[k]))) r.name = ORDER[k];
      if (r.name) found[r.name] = r.level; else open.push(r);
    });
  }
  for (const r of open) { const left = r.can.filter((a) => !(a in found)); if (left.length === 1) found[left[0]] = r.level; }
  return found;
};
})();

// The class days still to come as a calendar file. Times have no zone, so they ring at the student's own clock.
// The uid is the date, so adding the file again updates a class instead of doubling it.
SAT.calendar = (state, today) => {
  const [h, m] = (state.settings.time || '10:00').split(':').map(Number), two = (n) => String(n).padStart(2, '0');
  const left = Math.max(0, SAT.planOf(state).length - Math.max(0, SAT.nextClass(state))), at = (d, min) => `${SAT.addDays(d, Math.floor(min / 1440)).replace(/-/g, '')}T${two(Math.floor(min / 60) % 24)}${two(min % 60)}00`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ayyuha//SAT classes//EN', ...SAT.slotsLeft(state, today).slice(0, left).flatMap((d) => ['BEGIN:VEVENT', `UID:${d}@ayyuha-sat`, `DTSTAMP:${today.replace(/-/g, '')}T000000Z`,
    `DTSTART:${at(d, h * 60 + m)}`, `DTEND:${at(d, h * 60 + m + 35)}`, 'SUMMARY:SAT class', 'DESCRIPTION:Open rngsat.vercel.app and press Start class.', 'URL:https://rngsat.vercel.app', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:SAT class in 10 minutes', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n');
};
