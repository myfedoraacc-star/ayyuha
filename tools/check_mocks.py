"""Work out every Math answer of the weekly mocks again, without the key, and compare. Run: python3 tools/check_mocks.py"""
import json
from pathlib import Path
from sympy import *
import re   # after sympy, which has its own re
x, y, k, m, a, b, c, p, t = symbols("x y k m a b c p t", real=True)
R = Rational
def num(z):   # a printed choice as a number
    z = z.replace(r"\(", "").replace(r"\)", "").replace("{,}", "").replace(r"\%", "").replace(r"^\circ", "").replace(r"\left", "").replace(r"\right", "").replace(r"\pi", "*pi")
    z = re.sub(r"\\frac\{(-?\d+)\}\{(\d+)\}", r"(\1)/(\2)", z)
    return nsimplify(sympify(z))
def one(expr, var, ok=lambda v: True):
    s = [v for v in solve(expr, var) if ok(v)]; assert len(s) == 1, s; return s[0]
fn = lambda f, v: f.subs(x, v)

def mock1():
    A = {}
    s = solve([3*b - 6, -4*a + 20, -12 + a*b - c], [a, b, c], dict=True)[0]; A["3-01"] = s[c]
    A["3-02"] = one((10 - c)*2 - (c - 4), c)
    A["3-03"] = one(R(5, 4)*(1 - x/100)*(1 + x/100) - R(105, 100), x, lambda v: v > 0)
    A["3-04"] = one(12 + R(75, 100)*x - x, x)
    A["3-05"] = max(L for L in range(100) for S in range(100) if L + S >= 60 and 12*L + 7*S <= 533)
    A["3-06"] = 90 - (4*one(7*k - 1 - 90, k) + 8)
    s = solve(Poly(3*(k*x - 4) + 2*x - 5*(x + m), x).coeffs(), [k, m]); A["3-07"] = s[k] + s[m]
    A["3-08"] = 100*(R(121, 100)**R(1, 2) - 1)
    A["3-09"] = 6*one(5*m - 15, m) - 4
    v = one((c + 8) + (c - 8)/3 - 12, c); roots = [w for w in (v + 8, (v - 8)/3) if Abs(2*w - v) == w + 8]; assert len(roots) == 2; A["3-10"] = roots[0]*roots[1]
    s = solve([R(1, 5)*x + R(1, 2)*y - R(3, 10)*(x + y), R(1, 5)*x + R(1, 2)*y + 3 - R(7, 20)*(x + y + 6)], [x, y]); A["3-11"] = s[x]
    A["3-12"] = one(discriminant(x**2 + 4 - 8*x + 28 - k, x), k)
    A["3-13"] = R(3, 2) + R(2, 3) - R(5, 12)
    q = list(range(1, 16)); r = [v + 5 if v > 8 else v for v in q]; assert sorted(r)[7] == 8; A["3-14"] = ("mean", R(sum(r) - sum(q), 15), 0)
    f = one(a*(1 - 5)**2 + 8, a)*(x - 5)**2 + 8; assert fn(f, 9) == 0; A["3-15"] = fn(f, 3)
    A["3-16"] = [v for v in solve((k - 1)*(k + 3) - 12, k) if not solve([(v - 1)*x + 4*y - 8, 3*x + (v + 3)*y - 12], [x, y], dict=True)][0]
    A["3-17"] = one(144 - 4*k*(k + 5), k, lambda v: v > 0)
    A["3-18"] = R(35*240, 35*240 + 60*160)
    A["3-19"] = R(1, 3)*pi*36*18 - R(1, 3)*pi*(R(6, 18)*6)**2*6
    v = one((2 - k + 4)*(2 - k - 10), k, lambda v: v > 0); A["3-20"] = (-v + 4)*(-v - 10)
    v = one(discriminant(x**2 - 6*x + c - 2*x + 3, x), c); A["3-21"] = 2*one(x**2 - 8*x + v + 3, x) - 3
    A["3-22"] = one(x + 3*x + 3*x - 180, x)
    s = solve([a - 8*m - 336, a - 23*m - 216], [a, m]); A["4-01"] = one(s[a] - s[m]*x - s[a]/10, x)
    A["4-02"] = 40*R(11, 2)**2*R(5, 100)
    A["4-03"] = one(R(5, 2)*6 - c + R(6, 2) - 11, c)
    s = solve([m*k + b - 11, m*(k + 4) + b + 1, b - 5*k + 1], [m, k, b], dict=True); assert len(s) == 1; A["4-04"] = s[0][m]*2*s[0][k] + s[0][b]
    A["4-05"] = 100*(1 - 1/R(5, 4)**2)
    A["4-06"] = ("The program was the likely cause", "residents of the town who are over 60", None)
    A["4-07"] = 12*6*log(2)/log(4)
    s = solve([5*x + 2*y - 3*a, 2*x + 5*y - 4*a, x + y - 14], [x, y, a]); A["4-08"] = s[x]
    r = one(R(72, 360)*2*pi*x - 6*pi, x); A["4-09"] = R(72, 360)*pi*r**2
    A["4-10"] = ("p=2", r"q\ne -6", None)
    A["4-11"] = one(x*one(3*a + 18 - 72, a) + 9*(12 - x) - 153, x)
    s = solve([-b - 6*a, 9*a + 3*b + c + 8, 25*a + 5*b + c - 4], [a, b, c]); A["4-12"] = s[a] - s[b] + s[c]
    A["4-13"] = [str(v) for v in solve(2/(x - 3) + x/(x + 3) - 12/(x**2 - 9), x)]
    A["4-14"] = R(40*150 + 30*100, 250)
    A["4-15"] = one(sqrt(discriminant(x**2 - 6*x + 2 - k, x)) - 10, k)
    v = one(8 + 4*k - 26 + 10, k); A["4-16"] = sum(z for z in solve(x**3 + v*x**2 - 13*x + 10, x) if z != 2)
    e = Poly((3*x - 2)*(x + 4) + 12, x).all_coeffs(); A["4-17"] = e[1] + e[2]
    v = one(b*(R(4, 3)*b)/2 - 54, b, lambda v: v > 0); A["4-18"] = one(-R(3, 4)*k + v - k, k)
    A["4-19"] = R(1, 2)*5*12*R(90, 30)**2
    A["4-20"] = min(v for v in range(-99, 99) if v and (2*v + 6)**2 - 4*v*v > 0)
    A["4-21"] = one(4*15 - x*(4 + x), x, lambda v: v > 0)
    s = solve(Poly(expand(a*(x + 2)**2 + b*(x + 2) - a*x**2 - b*x - 12*x - 2), x).coeffs(), [a, b]); A["4-22"] = 16*s[a] + 4*s[b]
    return A

for n, solver in enumerate([mock1], 1):
    s = (Path(__file__).parent.parent / f"js/data/mock-{n}.js").read_text()
    parts = json.loads(s[s.index("(") + 1:s.rindex(")")]); got = solver(); bad = 0
    maths = parts[2] + parts[3]; assert len(got) == len(maths) == 44
    for q in maths:
        want = got[q["id"].split("-", 1)[1]]
        if q.get("type") == "grid": ok = [num(z) == want or abs(N(num(z)) - N(want)) < .001 for z in q["answer"]] == [True]*len(q["answer"])
        elif isinstance(want, tuple):   # choices in words
            if want[0] == "mean": hit = [("medians are equal" in z) and (rf"\frac{{{want[1].p}}}{{{want[1].q}}}" in z) for z in q["choices"]]
            else: hit = [want[0] in z and want[1] in z for z in q["choices"]]
            ok = hit == [i == q["answer"] for i in range(4)]
        elif isinstance(want, list): ok = q["choices"][q["answer"]] == rf"\({want[0]}\) only" and len(want) == 1
        else: ok = [simplify(num(z) - want) == 0 for z in q["choices"]] == [i == q["answer"] for i in range(4)]
        if not ok: bad += 1; print("CHECK", q["id"], want, q.get("choices") or q["answer"], q["answer"])
    print(f"mock {n}: {len(maths) - bad} of {len(maths)} Math answers confirmed"); assert not bad
