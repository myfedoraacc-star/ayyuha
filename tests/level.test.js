const test = require('node:test'), assert = require('node:assert');
global.SAT = require('../js/core.js');
require('../js/data/plan.js'); require('../js/level.js'); require('../js/data/q-information-ideas.js'); require('../js/data/q-algebra.js');
for (const f of ['verbal', 'math', 'verbal-2', 'math-2']) require(`../js/data/q-game-${f}.js`);
require('../js/data/q-math-basics.js'); require('../js/data/q-math-hard.js'); require('../js/data/q-verbal-hard.js');
for (let n = 1; n <= 9; n++) require(`../js/data/mock-${n}.js`);
const S = global.SAT, T = '2027-01-04', DAYS = [1, 2, 4, 6];
const make = (prior, o = {}) => { const s = S.newState(); if (prior) S.setReport(s, prior, T); S.setUp(s, { test: '2027-03-06', goal: 1500, days: DAYS, ...o }, T); return s; };
const flat = (l) => Object.fromEntries(Object.keys(S.courses).map((a) => [a, l]));
const units = (s) => s.plan.filter((c) => c.unit).map((c) => c.unit), area = (u) => S.units[u].course;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('a report is read from what the text reader returns, broken headings and all', () => {
  const shots = [
    'Math Skills Performance\nView your performance across four Math\ncontent domains\nAlgebra\n(35% of test section, 13-15 questions)\nef | | |\nPerformance: 420-480\nAdvanced Math =\n(35% of test section, 13-15 questions)\nPerformance: 680-800',
    'FIODICITNI-DUIVINY did Datd Alldlysis\n(15% of test section, 5-7 questions)\n200 IEEE [so\nPerformance: 550-600\nView skills\nGeometry and Trigonometry\n(15% of test section, 5-7 questions)\nPerformance: 490-540',
    'Writing Math\n(26% of test section, 12-14 questions)\nPerformance: 370-410\nCraft and Structure\n(28% of test section, 13-15 questions)\nPerformance: 610-670\nExpression of Ideas\n(20% of test section, 8-12 questions)\nPerformance: 610-670',
    'Standard English Conventions\n(26% of test section, 11-15 questions)\nPerformance: 200-360'];
  assert.deepEqual(S.readReport(shots), { algebra: 450, 'advanced-math': 740, geometry: 515, 'data-analysis': 575, 'information-ideas': 390, 'craft-structure': 640, expression: 640, conventions: 280 });
  assert.deepEqual(S.readReport([shots.join('\n')]), S.readReport(shots), 'one long file reads the same');
  assert.deepEqual(S.readReport(['Total 1200, your Performance: 123-456. Algebra homework']), {});
  assert.equal(Object.keys(S.readReport(['(15% of test section, 5-7 questions)\nPerformance: 610-670'])).length, 0, 'a bar that could be two areas is not guessed');
});
test('same total, different plans', () => {
  const reader = make({ ...flat(680), 'information-ideas': 450, 'craft-structure': 490 }), algebra = make({ ...flat(680), algebra: 450, 'advanced-math': 490 });
  const early = (s, a) => units(s).slice(0, 12).filter((u) => a.includes(area(u))).length;
  assert.ok(early(reader, ['information-ideas', 'craft-structure']) >= 7, 'reader'); assert.ok(early(algebra, ['algebra', 'advanced-math']) >= 7, 'algebra');
  assert.ok(early(reader, ['algebra', 'advanced-math']) <= 4 && early(algebra, ['information-ideas', 'craft-structure']) <= 4);
  assert.ok(['information-ideas', 'craft-structure'].includes(area(reader.plan[0].unit))); assert.ok(['algebra', 'advanced-math'].includes(area(algebra.plan[0].unit)));
});
test('the plan fits the calendar, never repeats a topic twice in a row, and never serves a topic without questions near the level', () => {
  for (const l of [300, 450, 560, 680, 760]) for (const [test, days] of [['2027-01-25', DAYS], ['2027-03-06', DAYS], ['2027-06-05', [6]], ['2027-12-04', [0, 1, 2, 3, 4, 5, 6]], ['', DAYS], ['2027-01-06', [1]]]) {
    const s = make(flat(l), { test, days }), want = Math.min(48, S.slotsLeft(s, T).length), lv = S.levels(s).topics, name = `${l} ${test} ${days}`;
    assert.equal(s.plan.length, want, name); assert.ok([...s.plan].every(Boolean), name);
    s.plan.forEach((c, i) => assert.ok(!c.unit || c.unit !== s.plan[i - 1]?.unit, `${name} repeats ${c.unit}`));
    const n = {}; units(s).forEach((u) => { n[u] = (n[u] || 0) + 1; });
    for (const u in n) assert.ok(n[u] * 7 - 2 <= S.questions.filter((q) => q.skill === u && Math.abs(S.hardness(q) - lv[u].level) <= 160).length, `${name} ${u}`);
  }
});
test('Bluebook tests stay in the plan, each with its review', () => {
  for (const [test, n] of [['2027-01-15', 0], ['2027-02-01', 1], ['2027-03-06', 2]]) { const p = make(flat(550), { test }).plan; assert.equal(p.filter((c) => c.kind === 'mock').length, n, test); p.forEach((c, i) => { if (c.kind === 'mock') assert.equal(p[i + 1].kind, 'mockreview'); }); }
});
test('only a first try moves a level', () => {
  const s = make(flat(550)), id = S.pickMain(s, 'systems', 1, [])[0], at = () => S.levels(s).areas.algebra.level;
  const a = at(); S.record(s, id, false, T); const b = at(); S.record(s, id, true, '2027-01-05'); S.record(s, id, true, '2027-01-06');
  assert.ok(b < a); assert.equal(at(), b);
  const old = S.newState(); old.answers[id] = { right: true, date: T, tries: 3 }; assert.equal(S.firstTries(old).length, 0, 'an old repeat has no known first try');
});
test('the check finds the level of made-up students within reason, and more answers find it better', () => {
  const run = (truth, more) => { let off = 0; for (let k = 0; k < 40; k++) { const s = S.newState(); const ans = (ids) => ids.forEach((id) => S.record(s, id, rnd() < .2 + .8 / (1 + Math.exp((S.hardness(S.byId[id]) - truth) / 80)), T));
    const ids = S.pickCheck(s, false, rnd); assert.equal(ids.length, 16); assert.equal(new Set(ids).size, 16); ans(ids);
    if (more) for (let j = 0; j < 10; j++) ans(S.pickMixed(s, 8));
    const lv = S.levels(s).areas; off += Object.values(lv).reduce((t, a) => t + a.level, 0) / 8 - truth; } return off / 40; };
  for (const truth of [420, 550, 680]) { const a = run(truth, false), b = run(truth, true); assert.ok(Math.abs(a) < 110, `${truth}: ${a}`); assert.ok(Math.abs(b) < 75   /* the bank has little below 450 */, `${truth} later: ${b}`); }
});
test('questions fit the student: a weak one is not thrown into hard questions', () => {
  const hard = (s) => { let h = 0, n = 0; for (const u of units(s).slice(0, 10)) for (const id of S.pickMain(s, u, 8, S.pickWarmup(s, u, T))) { n++; h += ['hard', 'expert'].includes(S.byId[id].level); } return h / n; };
  assert.ok(hard(make(flat(390))) < .2, 'weak'); assert.ok(hard(make(flat(700))) > .5, 'strong');
});
test('a whole course: planned again every four classes, finished ones never move, no question twice in a class', () => {
  const s = make(null); let day = T, planned = 0;
  while (S.nextClass(s) >= 0) {
    while (!S.classDates(s).includes(day)) { day = S.addDays(day, 1); if (day > '2027-03-06') break; } if (day > '2027-03-06') break;
    const i = S.nextClass(s), c = s.plan[i], kind = S.kind(c), before = JSON.stringify(s.plan.slice(0, i + 1));
    const ids = kind === 'set' ? S.pickMain(s, c.unit, 8, S.pickWarmup(s, c.unit, day)) : kind === 'errors' ? S.pickErrors(s, 8, []) : kind === 'mixed' ? S.pickMixed(s, 8) : [];
    assert.equal(new Set(ids).size, ids.length); if (!['mock', 'mockreview'].includes(kind)) assert.equal(ids.length, 8, `${kind} ${c.unit}`);
    ids.forEach((id) => S.record(s, id, rnd() < (S.byId[id].skill === 'systems' ? .3 : .8), day)); s.done.push({ i, date: day, unit: c.unit });
    if (s.done.length - s.planAt >= 4) { S.replan(s, day, 'a class'); planned++; }
    assert.equal(JSON.stringify(s.plan.slice(0, i + 1)), before); day = S.addDays(day, 1);
  }
  assert.ok(s.done.length >= 34, String(s.done.length)); assert.ok(planned >= 8);
});
test('an old save keeps its course; making it personal keeps finished classes in place', () => {
  const s = { ...S.newState(), done: [0, 1, 2].map((i) => ({ i, date: `2026-12-${28 + i}` })) }; delete s.plan; delete s.level; delete s.settings.start; delete s.settings.test; delete s.settings.goal;
  S.clean(s); assert.equal(s.plan, null); assert.equal(s.settings.start, S.START); assert.equal(S.planOf(s).length, 39); assert.equal(S.setSize(s), 12);
  S.setUp(s, { test: '2027-05-01', goal: 1550, days: DAYS }, T);
  assert.deepEqual(s.plan.slice(0, 3), S.plan.slice(0, 3)); assert.equal(S.nextClass(s), 3); assert.equal(s.settings.start, S.START); assert.ok(s.plan.length <= 48);
  const blank = S.newState(); delete blank.settings.start; assert.equal(S.clean(blank).settings.start, '', 'an empty old save goes through the setup');
});
test('missed weeks never reach the numbers that mocks use', () => { const s = make(flat(500), { test: '2027-12-04' }); assert.ok(Math.max(...S.missedWeeks(s, '2027-11-30').map((x) => x[0])) <= 20); });

require('../js/data/examples.js');
test('every topic has a worked example, and its answer names a choice when there are choices', () => {
  for (const id in S.units) { const e = S.examples[id]; assert.ok(e && e.q && e.steps.length >= 3 && e.answer, id); if (e.choices) { assert.equal(new Set(e.choices).size, 4, id); assert.match(e.answer, /^[A-D]\b/, id); } }
});
test('guided questions are on the topic, not in the class already, and a hint keeps them out of the level', () => {
  const s = make(flat(450));
  for (const u in S.units) { const warm = S.pickWarmup(s, u, T), g = S.pickGuided(s, u, warm), ids = S.pickMain(s, u, 8, [...warm, ...g]); assert.ok(g.length === 2 && ids.length === 8 && g.every((id) => S.byId[id].skill === u && !ids.includes(id) && !warm.includes(id)), u); }
  const id = S.pickGuided(s, 'systems', [])[0], before = S.levels(s).areas.algebra.level;
  S.record(s, id, true, T, true); assert.equal(S.levels(s).areas.algebra.level, before); S.record(s, id, false, T); assert.equal(S.levels(s).areas.algebra.level, before);
});
test('the calendar has one event per class still to come, at the student\'s time', () => {
  const s = make(flat(550)); s.settings.time = '23:50'; const c = S.calendar(s, T), n = c.match(/BEGIN:VEVENT/g).length;
  assert.equal(n, s.plan.length); assert.equal(new Set(c.match(/UID:.*/g)).size, n); assert.match(c, /DTSTART:20270104T235000\r\nDTEND:20270105T002500/); assert.ok(c.endsWith('END:VCALENDAR\r\n'));
});
