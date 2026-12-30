const test = require('node:test'), assert = require('node:assert');
global.SAT = require('../js/core.js');
require('../js/data/plan.js'); require('../js/level.js'); require('../js/data/q-information-ideas.js'); require('../js/data/q-algebra.js');
require('../js/data/cases.js');
for (const f of ['verbal', 'math', 'verbal-2', 'math-2']) require(`../js/data/q-game-${f}.js`);
require('../js/data/q-math-basics.js'); require('../js/data/q-math-hard.js'); require('../js/data/q-verbal-hard.js');
const S = global.SAT;

test('timetable: 39 classes, all before test day, one per planned class', () => {
  const d = S.classDates(S.newState());
  assert.equal(d.length, 39); assert.equal(S.plan.length, 39);
  assert.equal(d[0], '2026-12-28'); assert.ok(d.at(-1) < S.TEST_DAY);
  for (const c of S.plan) assert.ok(!c.unit || S.units[c.unit], c.unit);
});
test('typed answers accept equal forms and reject junk', () => {
  const q = { type: 'grid', answer: ['7/2', '3.5'] };
  for (const a of ['7/2', '3.5', '3.50', '14/4', ' 3.5 ']) assert.ok(S.isRight(q, a), a);
  for (const a of ['', '3.4', '7/', '1/0', 'x', '3..5', undefined]) assert.ok(!S.isRight(q, a), String(a));
  assert.ok(S.isRight({ type: 'grid', answer: ['-4'] }, '−4'));
  assert.ok(S.isRight({ answer: 0 }, 0)); assert.ok(!S.isRight({ answer: 0 }, undefined)); assert.ok(!S.isRight({ answer: 0 }, ''));
});
test('a miss leaves the log after two right answers in a row', () => {
  const s = S.newState();
  S.record(s, 'a', false, '2026-12-28'); s.misses.a.reason = 'Guessed'; S.record(s, 'a', true, '2026-12-30'); S.record(s, 'a', false, '2026-12-31');
  assert.equal(s.misses.a.streak, 0); assert.equal(s.misses.a.reason, '');
  S.record(s, 'a', true, '2027-01-01'); assert.ok(s.misses.a); S.record(s, 'a', true, '2027-01-02'); assert.ok(!s.misses.a);
});
test('attendance: present, short, missed, made up, early start', () => {
  const s = S.newState();
  s.done = [{ i: 0, date: '2026-12-26' }, { i: 1, date: '2026-12-29', short: true }];
  assert.deepEqual(S.attendance(s, 1, '2027-01-01').map((a) => a.status), ['present', 'short', 'missed', 'upcoming']);
  s.done.push({ i: 2, date: '2027-01-01' });
  assert.deepEqual(S.attendance(s, 1, '2027-01-01').map((a) => a.status), ['present', 'short', 'present', 'upcoming']);
  assert.equal(S.behind(S.newState(), '2026-12-28'), 0); assert.equal(S.behind(S.newState(), '2026-12-30'), 2);
});
test('the game only counts misses once a week is over', () => {
  const s = S.newState();
  s.done = [{ i: 0, date: '2026-12-28' }, { i: 1, date: '2026-12-30' }];
  assert.deepEqual(S.missedWeeks(s, '2027-01-03'), []);
  assert.deepEqual(S.missedWeeks(s, '2027-01-04'), [[1, 2]]);
});
test('every site class gets 3 warm-ups and 12 different questions; short gets 5', () => {
  const s = S.newState();
  for (const c of S.plan.filter((c) => S.kind(c) === 'set')) {
    const w = S.pickWarmup(s, c.unit, '2027-01-01'), m = S.pickMain(s, c.unit, 12, w);
    assert.equal(w.length, 3); assert.equal(m.length, 12, c.unit); assert.equal(new Set([...w, ...m]).size, 15);
    assert.equal(S.pickMain(s, c.unit, 5, []).length, 5);
    [...w, ...m].forEach((id) => S.record(s, id, true, '2027-01-01'));
  }
  assert.ok(S.plan.every((c) => !c.unit || S.kind(c) === 'set'), 'no class sends you to another site for its questions');
});
test('a class is not the same problem with new numbers', () => {
  const s = S.newState();
  for (const u of Object.values(S.units).filter((u) => S.courses[u.course].section === 'Math')) {
    const n = {}; for (const id of S.pickMain(s, u.id, 8, [])) { const w = S.wording(S.byId[id]); n[w] = (n[w] || 0) + 1; }
    assert.ok(Math.max(...Object.values(n)) <= 2, `${u.id}: ${JSON.stringify(n)}`);
  }
});
test('old misses return in warm-ups; reported questions never appear', () => {
  const s = S.newState(), [a, b] = S.pickMain(s, 'systems', 2, []);
  S.record(s, a, false, '2027-01-01'); S.record(s, b, false, '2027-01-01'); s.flagged = [b];
  assert.ok(!S.pickWarmup(s, 'inequalities', '2027-01-02').includes(a));
  const w = S.pickWarmup(s, 'inequalities', '2027-01-03');
  assert.ok(w.includes(a) && !w.includes(b) && w.length === 3); assert.equal(S.pickErrors(s, 12, [])[0], a);
});
test('highlights merge when they touch', () => {
  assert.deepEqual(S.addRange([[0, 5], [10, 15]], 4, 11), [[0, 15]]);
  assert.deepEqual(S.addRange([[10, 15]], 2, 6), [[2, 6], [10, 15]]);
  assert.deepEqual(S.addRange([[0, 20]], 5, 8), [[0, 20]]);
});
test('backups from elsewhere are refused', () => {
  assert.ok(S.validBackup(S.newState()));
  assert.equal(S.clean({ ...S.newState(), session: { warm: [], ids: ['gone'] } }).session, null);
  assert.ok(S.clean({ ...S.newState(), session: { warm: [], ids: ['al-l1-01'] } }).session);
  for (const x of [null, {}, { v: 1 }, [], { ...S.newState(), settings: {} }, { ...S.newState(), settings: { days: [1], drive: { a: 'javascript:alert(1)' } } }]) assert.ok(!S.validBackup(x));
});
const checkQuestion = (q) => {
  assert.ok(S.units[q.skill] && q.q && q.why, q.id);
  if (q.type === 'grid') return assert.ok(q.answer.length && q.answer.every((a) => !Number.isNaN(S.toNumber(a))) && q.trap, q.id);
  assert.equal(new Set(q.choices).size, 4, q.id); assert.ok(q.answer >= 0 && q.answer < 4, q.id);
  q.wrong.forEach((w, k) => assert.equal(!!w, k !== q.answer, q.id));
};
test('question bank is well formed', () => {
  assert.equal(S.questions.length, 1784); assert.equal(Object.keys(S.byId).filter((id) => !id.startsWith("case:")).length, 1784);
  for (const q of S.questions) {
    assert.ok(S.units[q.skill] && S.LEVELS.includes(q.level) && q.q && q.why, q.id);
    if (q.type === 'grid') assert.ok(q.answer.length && q.answer.every((a) => !Number.isNaN(S.toNumber(a))) && q.trap, q.id);
    else {
      assert.equal(new Set(q.choices).size, 4, q.id); assert.ok(q.answer >= 0 && q.answer < 4, q.id);
      q.wrong.forEach((w, k) => assert.equal(!!w, k !== q.answer, q.id));
    }
    if (!S.isMath(q)) assert.ok(q.passage, q.id);
    if (q.skill === 'evidence-data') assert.ok(q.figure, q.id);
    assert.ok((q.q.match(/\\\(/g) || []).length === (q.q.match(/\\\)/g) || []).length, q.id);
  }
});
test('game questions are well formed and picked by level', () => {
  assert.equal(S.gameQuestions.length, 500);
  S.gameQuestions.forEach((q) => { checkQuestion(q); if (!S.isMath(q)) assert.ok(q.passage, q.id); });
  const s = S.newState(), names = ['easy', 'medium', 'hard', 'expert'];
  for (let level = 0; level < 4; level++) {
    const all = S.gameQuestions.filter((q) => q.level === names[level]).length, used = [];
    for (let i = 0; i < all; i++) { const id = S.pickGame(s, level, used, ['m']); assert.equal(S.byId[id].level, names[level]); assert.ok(!used.includes(id), id); used.push(id); }
    // Used up: a generated one or an old one of the same level, never another level's.
    for (let i = 0; i < 60; i++) { const id = S.pickGame(s, level, used, ['m']); if (!id.startsWith('gen:m:')) { assert.equal(S.byId[id].level, names[level]); assert.ok(!used.slice(-8).includes(id)); } }
    assert.equal(S.byId[S.pickGame(s, level, used, [])].level, names[level]);
  }
});
test('history: capped, and rebuilt for old saves', () => {
  const s = S.newState();
  for (let i = 0; i < 5020; i++) S.addLog(s, 'x' + i, '', i);
  assert.equal(s.log.length, 5000); assert.equal(s.log.at(-1).what, 'x5019');
  const old = S.newState(); delete old.log; old.done = [{ i: 0, date: '2026-12-28', right: 9, total: 12 }];
  assert.ok(S.validBackup(old)); assert.equal(S.clean(old).log[0].note, '9 of 12 correct'); assert.equal(old.log.length, 1);
});

test('the Desmos key never leaves, and merging loses no work', () => {
  const a = S.newState(), b = S.newState();
  a.settings.desmos = 'KEY123'; assert.ok(!S.portable(a).includes('KEY123')); assert.equal(a.settings.desmos, 'KEY123');
  a.done = [{ i: 0, date: '2026-12-28' }, { i: 1, date: '2026-12-29' }]; b.done = [{ i: 0, date: '2026-12-28' }, { i: 2, date: '2026-12-30' }];
  S.addLog(a, 'both', '', 1); S.addLog(b, 'both', '', 1); S.addLog(a, 'a', '', 3); S.addLog(b, 'b', '', 2);
  a.answers = { x: { tries: 2 }, y: { tries: 1 } }; b.answers = { x: { tries: 1 }, z: { tries: 1 } };
  b.game = { save: 'g' }; b.session = { i: 1 };
  const m = S.merge(a, b);
  assert.deepEqual(m.done.map((d) => d.i), [0, 1, 2]); assert.deepEqual(m.log.map((e) => e.what), ['both', 'b', 'a']);
  assert.equal(m.answers.x.tries, 2); assert.ok(m.answers.y && m.answers.z); assert.equal(m.game.save, 'g'); assert.equal(m.session, null);
  assert.equal(b.done.length, 2);
});
test('the question bank filters by topic, difficulty and progress', () => {
  const s = S.newState(), f = (o) => S.find(s, { topic: '', levels: [], show: 'all', ...o });
  assert.equal(f({}).length, 1784);
  assert.ok(f({ topic: 'algebra', levels: ['hard'] }).every((q) => S.units[q.skill].course === 'algebra' && q.level === 'hard'));
  assert.equal(S.LEVELS.reduce((n, l) => n + f({ topic: 'transitions', levels: [l] }).length, 0), f({ topic: 'transitions' }).length);
  for (const u of Object.keys(S.units)) assert.ok(f({ topic: u }).length >= 8, u);
  const [a, b, c] = f({ topic: 'circles' }).map((q) => q.id);
  S.record(s, a, true, '2027-01-01'); S.record(s, b, false, '2027-01-01'); s.flagged = [c];
  assert.deepEqual(f({ show: 'done' }).map((q) => q.id).sort(), [a, b].sort()); assert.deepEqual(f({ show: 'missed' }).map((q) => q.id), [b]);
  assert.equal(f({ show: 'new' }).length, 1781); assert.ok(!f({}).some((q) => q.id === c));
});

const trapped = (n, k = 2) => { const s = S.newState(); S.questions.filter((q) => q.type !== 'grid').slice(0, n).forEach((q) => { S.record(s, q.id, false, '2026-12-28'); S.setReason(s, q.id, k); }); return s; };
const reply = (s, ok, day) => { const f = s.museum.fight, q = S.byId[f.ids[f.pos]]; f.ans[q.id] = ok ? q.answer : (q.answer + 1) % 4; return S.fightAnswer(s, day); };
test('museum: a fight is won by outlasting it, and two wins empty the exhibit', () => {
  const s = trapped(3);
  assert.equal(S.trap(s, 2, '2026-12-28').status, 'ready'); assert.equal(S.trap(s, 1, '2026-12-28').status, 'empty');
  for (const d of ['2026-12-29', '2026-12-30']) {
    const f = S.startFight(s, 2, d); assert.equal(f.hearts, 2);
    for (;;) { assert.equal(reply(s, true, d), 'hit'); if (S.fightOver(f)) break; S.fightNext(f); }
    assert.equal(S.endFight(s, d), 'won'); assert.equal(s.museum.fight, null); assert.equal(S.startFight(s, 2, d), null);
  }
  assert.equal(S.trap(s, 2, '2026-12-30').status, 'gold'); assert.equal(s.museum.won, 2);
  S.record(s, S.questions[0].id, false, '2026-12-31'); assert.deepEqual(S.loose(s), [S.questions[0].id]);
  S.setReason(s, S.questions[0].id, 2); assert.equal(S.trap(s, 2, '2026-12-31').status, 'ready');
});
test('museum: wrong answers cost hearts, keep the reason, and lose the fight', () => {
  const s = trapped(3), f = S.startFight(s, 2, '2026-12-29'), id = f.ids[0];
  assert.equal(reply(s, false, '2026-12-29'), 'hurt'); assert.equal(s.misses[id].reason, S.REASONS[2]); assert.equal(S.fightOver(f), '');
  S.fightNext(f); assert.equal(S.fightLate(f), 'hurt'); assert.equal(S.fightOver(f), 'lost');
  assert.equal(S.endFight(s, '2026-12-29'), 'lost'); assert.equal(S.trap(s, 2, '2026-12-29').status, 'rest'); assert.equal(S.trap(s, 2, '2026-12-30').status, 'ready');
});
test('museum: each stone works once', () => {
  const s = trapped(5), f = S.startFight(s, 2, '2026-12-29'), id = f.ids[0], q = S.byId[id];
  assert.ok(!S.fightPower(f, 'Moss'), 'nothing to heal');
  assert.ok(S.fightPower(f, 'Storm')); assert.equal(S.fightLate(f), 'blocked'); assert.equal(f.hearts, 3); assert.ok(!S.fightPower(f, 'Storm'));
  assert.ok(!S.fightPower(f, 'Frost'), 'the clock has already run out');
  assert.ok(S.fightPower(f, 'Glass')); assert.equal(f.crossed[id].length, 1); assert.notEqual(f.crossed[id][0], q.answer);
  reply(s, false, '2026-12-29'); assert.ok(!S.fightPower(f, 'Moss'), 'not after answering'); S.fightNext(f);
  assert.ok(S.fightPower(f, 'Moss')); assert.equal(f.hearts, 3);
});
test('museum: old saves, reloads and merges keep it', () => {
  const s = trapped(2, 4), day = '2026-12-29';
  const old = JSON.parse(S.portable(s)); delete old.museum; assert.equal(S.clean(old).museum.seen[4], true); assert.equal(old.museum.fight, null);
  S.startFight(s, 4, day); reply(s, true, day);
  const back = S.clean(JSON.parse(S.portable(s))); assert.equal(back.museum.fight.right, 1);
  assert.equal(S.merge(S.newState(), back).museum.seen[4], true);
  back.museum.fight.ids.push('gone'); assert.equal(S.clean(back).museum.fight, null);
});

test('agency: every case has one solution, and its questions are well formed', () => {
  assert.deepEqual(S.cases.map((c) => c.needs), [0, 2, 4]);
  for (const c of S.cases) {
    assert.equal(c.people.length, 4); assert.equal(c.evidence.length, 5); assert.ok(c.brief && c.end);
    const right = c.evidence.map((e) => e.notes[e.answer][0]);
    assert.equal(right[c.key], c.who, c.id);   // the proof is about the culprit
    assert.deepEqual([...new Set(right.filter((w) => w >= 0))].sort(), [0, 1, 2, 3]);   // and each of the others has one note that clears them
    assert.equal(right.filter((w) => w === c.who).length, 1);
    for (const e of c.evidence) {
      assert.equal(S.units[e.skill].course, 'information-ideas'); assert.equal(e.choices.length, 4); assert.equal(e.notes.length, 4); assert.equal(new Set(e.choices).size, 4);
      assert.deepEqual(e.wrong.map((x) => x === null), [0, 1, 2, 3].map((k) => k === e.answer), e.id);
      const n = e.passage.split(/\s+/).length; assert.ok(n >= 35 && n <= 130, `${e.id} ${n} words`);
      assert.ok(e.notes.every(([w, t]) => w >= -1 && w < 4 && t.length < 48), e.id);
      assert.ok(!S.questions.includes(e), 'never in the bank');
      const l = e.choices.map((x) => x.length); assert.ok(l[e.answer] < 1.5 * Math.max(...l.filter((_, k) => k !== e.answer)), `${e.id}: the answer stands out by length`);
    }
  }
});
const pin = (w, k, ok) => { const e = S.byId[w.ids[k]]; w.pos = k; w.ans[e.id] = ok ? e.answer : (e.answer + 1) % 4; return S.pinNote(w); };
test('agency: notes stay silent until three are right, then they are stamped', () => {
  const s = S.newState(), c = S.cases[0], w = S.openCase(s, c);
  assert.equal(pin(w, 0, true), 'pinned'); assert.equal(pin(w, 1, false), 'pinned'); assert.equal(pin(w, 2, true), 'pinned'); assert.deepEqual(w.stamped, []);
  assert.equal(pin(w, 1, true), 'stamped'); assert.equal(w.stamped.length, 3); assert.equal(w.changes, 1);
  assert.equal(pin(w, 1, false), '', 'a stamped note stays'); assert.ok(!S.allPinned(w));
});
test('agency: a wrong accusation marks what was misread, and the case can go on at once', () => {
  const s = S.newState(), c = S.cases[0], w = S.openCase(s, c), proof = w.ids[c.key];
  for (let k = 0; k < 5; k++) pin(w, k, k !== c.key);
  assert.equal(S.accuse(s, c, c.who, proof), 'misread', 'the right name with a misread proof is not enough');
  assert.deepEqual(w.marked, [proof]); assert.equal(s.agency.coins, 0);
  pin(w, c.key, true); assert.equal(w.changes, 0); assert.deepEqual(w.marked, []);
  assert.equal(S.accuse(s, c, (c.who + 1) % 4, proof), 'thinking');
  assert.equal(S.accuse(s, c, c.who, proof), 'solved'); assert.equal(s.agency.coins, 60); assert.equal(S.nextCase(s).c.id, S.cases[1].id); assert.equal(S.nextCase(s).locked, 2);
  assert.equal(S.caseFee(c, { changes: 99, wrong: 9 }), 20);
});
test('agency: jobs pay, upgrades are bought in order and raise the pay', () => {
  const s = S.newState(); assert.equal(S.pay(s, 2, 3), 20); assert.equal(S.pay(s, 3, 3), 40); assert.equal(S.buy(s), null);
  s.agency.coins = 95; assert.equal(S.buy(s), 'Desk lamp'); assert.equal(S.buy(s), 'Armchair and carpet'); assert.equal(S.buy(s), null); assert.equal(s.agency.coins, 5); assert.equal(S.pay(s, 3, 3), 46);
  for (const [k, course] of [['numbers', 'algebra'], ['letters', 'information-ideas']]) { const ids = S.pickJob(s, k); assert.equal(new Set(ids).size, 3); assert.ok(ids.every((id) => S.units[S.byId[id].skill].course === course)); }
});
test('agency: old saves, backups and merges keep it', () => {
  const s = S.newState(), old = JSON.parse(S.portable(s)); delete old.agency; assert.deepEqual(S.clean(old).agency, { coins: 0, owned: 0, cases: {} });
  const w = S.openCase(s, S.cases[0]); w.solved = true; s.agency.owned = 3;
  const m = S.merge(S.clean(old), S.clean(JSON.parse(S.portable(s)))); assert.equal(m.agency.owned, 3); assert.ok(m.agency.cases.clock.solved);
  s.agency.cases.gone = { ids: ['case:gone:1'] }; assert.ok(!S.clean(s).agency.cases.gone);
});
