const test = require('node:test'), assert = require('node:assert');
global.SAT = require('../js/core.js'); require('../js/data/plan.js'); require('../js/level.js'); for (let n = 1; n <= 9; n++) require(`../js/data/mock-${n}.js`);
const S = global.SAT, T = 1e12, MIN = 60e3, DAY = '2027-01-03';
const begin = () => { const s = S.newState(); S.startMock(s, 1, 'Me', 'g', T); return s; };
const tally = (ids) => ids.map((id) => S.byId[id].skill).sort().join();

test('every mock: 27, 27, 22, 22 questions, the same skills in both modules and in every mock', () => {
  assert.equal(S.mockDay(S.newState(), 1), '2027-01-03'); assert.equal(S.mockDay(S.newState(), S.MOCKS), '2027-02-28'); assert.equal(S.weekday(S.mockDay(S.newState(), 5)), 0);
  const all = S.mocks.flat(2); assert.equal(new Set(all).size, all.length);
  for (const m of S.mocks) {
    assert.deepEqual(m.map((x) => x.length), [27, 27, 22, 22]); assert.equal(tally(m[0]), tally(m[1]));
    const course = (ids) => ids.map((id) => S.units[S.byId[id].skill].course).sort().join(); assert.equal(course(m[2]), course(m[3])); assert.equal(tally(m.flat()), tally(S.mocks[0].flat()));
    for (const k of [2, 3]) assert.equal(m[k].filter((id) => S.byId[id].type === 'grid').length, 6);
  }
});
test('every mock question is well formed, and the answer does not stand out', () => {
  for (const m of S.mocks) {
    const letters = [0, 0, 0, 0];
    for (const id of m.flat()) {
      const q = S.byId[id]; assert.ok(S.units[q.skill], id); assert.ok(['hard', 'expert'].includes(q.level)); assert.ok(q.why, id);
      if (q.type === 'grid') { assert.ok(q.answer.every((a) => S.isRight(q, a)), id); continue; }
      assert.equal(new Set(q.choices).size, 4, id); assert.deepEqual(q.wrong.map((w) => w === ''), [0, 1, 2, 3].map((k) => k === q.answer), id); letters[q.answer]++;
      const l = q.choices.map((c) => c.length); if (q.passage) assert.ok(l[q.answer] <= 1.3 * Math.max(...l.filter((_, k) => k !== q.answer)) + 6, `${id}: the answer stands out by length`);
    }
    assert.ok(Math.max(...letters) - Math.min(...letters) <= 8, letters.join());
  }
});
test('mock: modules, break and clock follow each other', () => {
  const s = begin(); assert.equal(s.session.ids.length, 27); assert.ok(!S.mockTick(s, T + 5 * MIN, DAY)); assert.equal(s.session.left, 27 * 60);
  assert.ok(S.mockTick(s, T + 32 * MIN, DAY)); assert.equal(s.session.part, 1); assert.equal(s.session.left, 32 * 60);
  S.nextModule(s, T + 50 * MIN, DAY); assert.equal(s.session.phase, 'break'); assert.equal(s.session.left, 600); assert.ok(!S.mockTick(s, T + 99 * MIN, DAY), 'a long break waits');
  S.leaveMock(s, T + 60 * MIN, DAY); assert.equal(s.session.exits.length, 0, 'the break is free');
  S.nextModule(s, T + 60 * MIN, DAY); assert.equal(s.session.part, 2); S.nextModule(s, T + 90 * MIN, DAY); S.nextModule(s, T + 99 * MIN, DAY);
  assert.equal(s.session, null); assert.equal(s.mocks.length, 1); assert.deepEqual(s.mocks[0].right, [0, 0]); assert.equal(S.nextMock(s), 2);
});
test('mock: exits are counted once, the clock runs on, the third one voids it', () => {
  const s = begin(), id = s.session.ids[0]; s.session.ans[id] = S.byId[id].answer;
  S.leaveMock(s, T + MIN, DAY); S.leaveMock(s, T + 2 * MIN, DAY); assert.equal(s.session.exits.length, 1);
  S.returnToMock(s.session, T + 4 * MIN); assert.equal(s.session.exits[0].secs, 180); S.mockTick(s, T + 4 * MIN, DAY); assert.equal(s.session.left, 28 * 60);
  S.leaveMock(s, T + 5 * MIN, DAY); S.returnToMock(s.session, T + 6 * MIN); S.leaveMock(s, T + 7 * MIN, DAY);
  assert.equal(s.session, null); assert.equal(s.mocks[0].scores, null); assert.deepEqual(Object.keys(s.answers), [id], 'unanswered questions are not misses');
  assert.deepEqual(S.mockPay(s), []); assert.deepEqual(S.mockCost(s), ['21:3']);
});
test('mock: three hours is the end, and only modules that were opened become misses', () => {
  const s = begin(); S.mockTick(s, T + 40 * MIN, DAY); assert.ok(S.mockTick(s, T + 180 * MIN, DAY)); assert.equal(s.session, null);
  assert.equal(Object.keys(s.misses).length, 54); assert.ok(s.mocks[0].scores); assert.deepEqual(S.mockPay(s), ['51:0']);
});
test('mock: estimates rise with right answers and stay on the scale', () => {
  for (const of of [44, 54]) { let was = 0; for (let r = 0; r <= of; r++) { const e = S.estimate(r, of); assert.ok(e >= was && e >= 200 && e <= 800 && e % 10 === 0); was = e; } assert.equal(was, 800); assert.ok(S.estimate(of - 1, of) < 800); }
});
test('mock: questions stay out of the bank until it is over; saves and merges keep it', () => {
  const id = S.mocks[0][0][0], away = S.questions.findIndex((q) => S.mocks[0].flat().includes(q.id)); if (away >= 0) S.questions.splice(0);
  const s = begin(); assert.ok(!S.questions.includes(S.byId[id]));
  const other = JSON.parse(S.portable(s)); for (let k = 0; k < 5; k++) S.nextModule(s, T + k, DAY);
  assert.ok(S.questions.includes(S.byId[id])); const n = S.questions.length; S.openMocks(s); assert.equal(S.questions.length, n);
  assert.equal(S.mockSkills(s.mocks[0]).reduce((t, x) => t + x.of, 0), 98);
  const m = S.merge(S.clean(other), S.clean(JSON.parse(S.portable(s)))); assert.equal(m.session, null, 'a mock finished elsewhere is not open here'); assert.equal(m.mocks.length, 1);
  const old = JSON.parse(S.portable(S.newState())); delete old.mocks; assert.deepEqual(S.clean(old).mocks, []);
});
