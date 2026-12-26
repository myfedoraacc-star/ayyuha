const test = require('node:test'), assert = require('node:assert'), C = require('../js/calc.js');
const v = (t, deg) => C.line(t, deg).value, near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} is not ${b}`);
test('calculator: arithmetic follows the usual order', () => {
  for (const [t, r] of [['2+3*4', 14], ['-3^2', -9], ['(-3)^2', 9], ['2^3^2', 512], ['2(3+4)', 14], ['6/2(3)', 9], ['1/2+1/3', 5 / 6], ['sqrt(48)', Math.sqrt(48)], ['√9', 3], ['2^-1', .5], ['|3-10|', 7], ['2|-3|', 6], ['5!', 120], ['20% * 80', 16], ['(-8)^(1/3)', -2], ['3π', 3 * Math.PI], ['8 − 5', 3], ['ln(e)', 1], ['log 1000', 3], ['1.5e', 1.5 * Math.E], ['sin^2(1)+cos^2(1)', 1]]) near(v(t), r, t);
  near(v('sin(30)', true), .5, 'degrees'); near(v('asin(0.5)', true), 30, 'arc in degrees');
  assert.equal(v('1/4 = 0.25'), 'true'); assert.equal(C.fraction(0.75), '3/4'); assert.equal(C.fraction(Math.PI), ''); assert.equal(C.show(1 / 3), '0.3333333');
});
test('calculator: equations become graphs', () => {
  near(C.line('y = 2x + 1').f(3), 7, 'line'); near(C.line('2x + 3y = 12').f(3), 2, 'standard form'); near(C.line('f(x) = x^2 - 4').f(3), 5, 'function'); near(C.line('3xy = 12').f(2), 2, 'hyperbola');
  near(C.line('x^2 + y^2 = 25').F(3, 4), 0, 'circle'); near(C.line('x = 3').F(3, 9), 0, 'upright line');
});
test('calculator: finds crossings, touching points and no false ones', () => {
  const R = (t) => C.roots(C.line(t).f, -10, 10).map((x) => +x.toFixed(6));
  assert.deepEqual(R('x^2-4'), [-2, 2]); assert.deepEqual(R('(x-1.37)^2'), [1.37]); assert.deepEqual(R('1/(x-1.003)'), []); assert.deepEqual(R('x^2+1'), []); assert.deepEqual(R('x'), [0]);
});
test('calculator: junk is refused with a reason', () => { for (const t of ['2+', '(3', '3)', 'x+y', 'q', '1=2=3', 'y>2x', 'sin']) assert.throws(() => C.line(t), Error, t); });
