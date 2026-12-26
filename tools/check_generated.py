"""Solve the game's generated questions again from their text alone, and compare with the keyed answer.
Usage: cd game && cargo test print_samples -- --ignored --nocapture | python3 ../tools/check_generated.py"""
import json, re, sys
from fractions import Fraction as F
import sympy as sp
x, y, k, c, p, q, n = sp.symbols('x y k c p q n')
def expr(t):
    t = re.sub(r'\\dfrac\{(-?\d+)\}\{(\d+)\}', r'(\1/\2)', t).replace('\\sqrt', 'sqrt').replace('^', '**').replace('{', '(').replace('}', ')')
    t = re.sub(r'\b([kp])x\b', r'\1*x', t)
    t = re.sub(r'(\d)\s*([a-z(])', r'\1*\2', t); return sp.sympify(t, locals=dict(x=x, y=y, k=k, c=c, p=p, q=q, sqrt=sp.sqrt), rational=True)
def maths(t): return re.findall(r'\\\((.*?)\\\)|\\\[(.*?)\\\]', t, re.S)
def eqs(t): return [sp.Eq(expr(a), expr(b)) for s in maths(t) for m in [s[0] or s[1]] if m.count('=') == 1 for a, b in [m.split('=')] if not re.search(r'[A-Zf]', m)]
def num(t):
    t = t.replace('$', '').replace('\\(', '').replace('\\)', ''); return expr(t)
def ints(t): return [int(v) for v in re.findall(r'-?\d+', t)]
def solve(kind, t):
    v = ints(t)
    if kind == 'line': return sp.solve(eqs(t)[0], x)[0]
    if kind == 'shift': return expr(maths(t)[1][0]).subs(x, sp.solve(eqs(t)[0], x)[0])
    if kind == 'percent': return F(v[0] * v[1], 100)
    if kind == 'value': f = expr(re.search(r'f\(x\) = (.*?)\\\)', t)[1]); return f.subs(x, int(re.search(r'f\((-?\d+)\)', t)[1]))
    if kind == 'mean': return 5 * v[4] - sum(v[:4])
    if kind == 'scale': return F(v[1] * v[2], v[0])
    if kind == 'slope': return F(v[3] - v[1], v[2] - v[0])
    if kind == 'chain': return (F(100 + v[0], 100) * F(100 - v[1], 100) - 1) * 100
    if kind == 'nosol':
        d = sp.expand(eqs(t)[0].lhs - eqs(t)[0].rhs); r = sp.solve(d.coeff(x, 1), k)[0]; assert d.subs(k, r) != 0; return r
    if kind == 'sum': s = sp.solve(eqs(t)[:2], [x, y]); return s[x] + s[y]
    if kind == 'double': return v[0] * (2 if 'doubles' in t else 3) ** F(v[2], v[1])
    if kind == 'roots': return max(sp.solve(eqs(t)[0], x))
    if kind == 'newmean': assert v[2] == v[0] + 1; return v[2] * v[3] - v[0] * v[1]
    if kind == 'perp': return -1 / sp.diff(sp.solve(eqs(t)[0], y)[0], x)
    if kind == 'disc': return sp.solve(sp.discriminant(eqs(t)[0].lhs, x), c)[0]
    if kind == 'tangent': a, b = [e.rhs for e in eqs(t)[:2]]; return sp.solve(sp.discriminant(a - b, x), k)[0]
    if kind == 'circle':
        e = sp.Poly(eqs(t)[0].lhs, x, y); return sp.sqrt(eqs(t)[0].rhs + F(int(e.coeff_monomial(x)), 2) ** 2 + F(int(e.coeff_monomial(y)), 2) ** 2)
    if kind == 'reverse': return F(v[2]) / (F(100 + v[0], 100) * F(100 - v[1], 100))
    if kind == 'inf':
        a, b = eqs(t)[:2]; r = F(int(b.lhs.coeff(y)), int(a.lhs.coeff(y))); return r * int(a.lhs.coeff(x)) + r * int(a.rhs)
    if kind == 'solid': return v[1] * sp.sqrt(v[0]) ** 3
    if kind == 'factor':
        f = expr(re.search(r'p\(x\) = (.*?)\\\]', t, re.S)[1]); z = sp.solve(expr(re.search(r'If \\\((.*?)\\\)', t)[1]), x)[0]; return sp.solve(f.subs(x, z), c)[0]
def value(kind, t):
    if kind == 'chain': m = re.match(r'It is (\d+)% (less|greater)\.', t); return int(m[1]) * (-1 if m[2] == 'less' else 1)
    return num(t)
seen, bad = {}, 0
for l in sys.stdin:
    if not l.startswith('ITEM') and 'ITEM' not in l: continue
    i = json.loads(l[l.index('ITEM') + 4:]); kind = i['id'].split(':')[1]; seen[kind] = seen.get(kind, 0) + 1
    try:
        want = sp.nsimplify(solve(kind, i['q'])); hits = [j for j, ch in enumerate(i['choices']) if sp.simplify(value(kind, ch) - want) == 0]; ok = hits == [i['answer']]
    except Exception as e: want, hits, ok = repr(e), None, False
    if not ok:
        bad += 1
        if bad < 9: print('BAD', i['id'], i['q'], i['choices'], i['answer'], 'want', want, hits)
print(sum(seen.values()), 'questions,', len(seen), 'kinds,', bad, 'wrong'); sys.exit(bool(bad) or len(seen) != 21)
