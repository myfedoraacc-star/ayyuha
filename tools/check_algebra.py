"""Recompute every answer in js/data/q-algebra.js from the givens. Run: python3 tools/check_algebra.py"""
import json, re, sys
from collections import Counter
from pathlib import Path
from sympy import (symbols, S, Rational as R, Eq, solve, linsolve, solveset, oo, Interval, EmptySet, floor, ceiling,
                   Symbol, simplify, expand, nsimplify, Poly)
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application

src = (Path(__file__).parent.parent / "js/data/q-algebra.js").read_text()
assert src.startswith("SAT.addQuestions(\n") and src.rstrip().endswith(");")
QS = json.loads(src.split("(", 1)[1].rstrip()[:-2])
BY = {q["id"][3:]: q for q in QS}   # keys drop the "al-" prefix
x, y, t, k, a, b, c, p, n, m, d = symbols("x y t k a b c p n m d", real=True)
LOC = dict(x=x, y=y, t=t, k=k, a=a, b=b, c=c, p=p, n=n, m=m, d=d)
TR = standard_transformations + (implicit_multiplication_application,)

def P(s):
    s = re.sub(r"\\frac\{([^{}]*)\}\{([^{}]*)\}", r"((\1)/(\2))", s.replace("{,}", "").replace(r"\left", "").replace(r"\right", ""))
    e = parse_expr(re.sub(r"(?<=\d),(?=\d{3})", "", s), local_dict=LOC, transformations=TR)
    return e if isinstance(e, tuple) else nsimplify(e, rational=True)
strip = lambda s: s.replace(r"\(", "").replace(r"\)", "").strip()

# --- check kinds: each returns (choice string -> bool)
def val(v): return lambda s: simplify(P(strip(s)) - S(v)) == 0
def func(e): return lambda s: simplify(P(strip(s).split("=", 1)[1]) - e) == 0
def pt(u, v):
    def f(s):
        q = P(strip(s)); return simplify(q[0] - S(u)) == 0 and simplify(q[1] - S(v)) == 0
    return f
def rel(s):
    """LaTeX inequality or chain -> list of sympy relations"""
    parts = re.split(r"(\\le|\\ge|\\lt|\\gt|=)", strip(s))
    ops = {r"\le": lambda l, r: l <= r, r"\ge": lambda l, r: l >= r, r"\lt": lambda l, r: l < r, r"\gt": lambda l, r: l > r, "=": Eq}
    return [ops[parts[i]](P(parts[i-1]), P(parts[i+1])) for i in range(1, len(parts), 2)]
def sset(rels, v):
    r = S.Reals
    for e in rels: r = r.intersect(solveset(e, v, S.Reals))
    return r
def ineq(target, v): return lambda s: sset(rel(s), v) == target
def pts_eq(points): return lambda s: all(bool(e.subs({x: u, y: w})) for e in rel(s) for u, w in points)
def text(claims):
    """claims: distinct phrase -> truth value computed from the model"""
    def f(s):
        hit = [v for key, v in claims.items() if key == s]
        assert len(hit) == 1, "unmatched text choice: " + s
        return bool(hit[0])
    return f

one = lambda e, v: (lambda r: r[0] if len(r) == 1 else sys.exit(f"not unique: {e} {r}"))(solve(e, v))
def sys2(*eqs): return next(iter(linsolve(list(eqs), x, y)))
line = lambda p1, p2: p1[1] + S(p2[1]-p1[1])/(p2[0]-p1[0])*(x-p1[0])
def rows(i): return BY[i]["figure"]["rows"]
def figline(i): return [R(str(l["m"]))*x + R(str(l["b"])) for l in BY[i]["figure"]["lines"]]
imin = lambda ok: next(i for i in range(100000) if ok(i))
imax = lambda ok: max(i for i in range(2000) if ok(i))
def ident(e, *v): return solve(Poly(expand(e), x).coeffs(), *v, dict=True)

C = {}
# linear-one-var
C["l1-01"] = val(one(Eq(5*(x-3)+2, 22), x))
C["l1-02"] = val(one(Eq(340-12*t, 100), t))
C["l1-03"] = val(3*one(Eq(3*x/4-5, 7), x))
C["l1-04"] = val(one(Eq(4*(x+2)-3*(2*x-5), 7), x))
C["l1-05"] = 2*one(Eq(7*(2*x-1)-3*(2*x-1), 26), x)-1
C["l1-06"] = lambda s: solveset(Eq(5*(P(strip(s))*x-2), 20*x+7), x, S.Reals) == EmptySet
C["l1-07"] = val(one(Eq(p*(1-R(20, 100))+6, 70), p))
C["l1-08"] = val(one(Eq(45+30*(t/R(1, 2)), 195), t))
s = ident(a*(3*x-4)+2*x-14*x-b, a, b)[0]
C["l1-09"] = val(s[a]+s[b])
C["l1-10"] = lambda s: solveset(Eq(R(2, 3)*(P(strip(s))*x+9), R(5, 2)*x+4), x, S.Reals) == EmptySet
C["l1-11"] = 12*one(Eq(6*(4*x+3)-11, 2*(4*x+3)+23), x)+9
C["l1-12"] = val(one(Eq(R(15, 100)*40, R(24, 100)*(40-x)), x))
C["l1-13"] = one(Eq(3*(-c/3-c), 5*(-c/3)-2*c+8), c)
none = [r for r in solve(Eq(3*k-7, k+5), k) if 12 != 2*r]
C["l1-14"] = text({"Zero": len(none) == 0, "Exactly one": len(none) == 1, "Exactly two": len(none) == 2, "Infinitely many": False})
C["l1-15"] = one(Eq(d/48-d/60, R(45, 60)), d)
# linear-functions
C["lf-01"] = val(one(Eq(-3*x+14, 2), x))
H = lambda u: 52-3*u
C["lf-02"] = text({"The height of the candle decreases by 3 centimeters each hour.": H(t+1)-H(t) == -3,
    "The height of the candle was 3 centimeters when it was lit.": H(0) == 3,
    "The candle burns for a total of 3 hours.": H(3) == 0,
    "The height of the candle decreases by 1 centimeter every 3 hours.": expand(H(t+3)-H(t)) == -1})
C["lf-03"] = func(figline("lf-03")[0])
r4 = rows("lf-04"); f4 = line(*r4[:2]); assert f4.subs(x, r4[2][0]) == r4[2][1]
C["lf-04"] = pt(0, f4.subs(x, 0))
C["lf-05"] = line((3, 10), (11, 30)).subs(x, 20)
C["lf-06"] = pt(one(3*x-5+7, x), 0)
C["lf-07"] = func(14+R("1.5")*d/60)
C["lf-08"] = val(4+one(Eq(4*k+k, 35), k))
s = solve([a*(x+3)+b-(a*x+b)+12, 5*a+b+2], [a, b]); C["lf-09"] = val(s[b])
s = solve([b-7, a*(0+4)+b-3-14], [a, b]); C["lf-10"] = 10*s[a]+s[b]
C["lf-11"] = val(one(Eq(p-6*R(8, 100)*p, 23400), p))
C["lf-12"] = func(expand((R("4.5")*(m/60)+6)/12))
s = solve(Eq(4*a+b+10*a+b, 57), b)[0]; C["lf-13"] = simplify(7*a+s)
r = [(u, P(str(v))) for u, v in rows("lf-14")]
C["lf-14"] = one(line(r[0], r[1]).subs(x, r[2][0])-r[2][1], p)
C["lf-15"] = val(one((1-R(2, 3)*(3*x-6)), x))
# linear-two-var
C["l2-01"] = pt(one(Eq(3*x+4*0, 24), x), 0)
sl = lambda e: solve(e, y)[0].coeff(x) if solve(e, y)[0].has(x) else S(0)
C["l2-02"] = val(sl(Eq(5*x-2*y, 8)))
u8, ua = "dollars/ticket", "ticket"   # units of 8 and of a
C["l2-03"] = text({"The total amount, in dollars, from the sale of adult tickets": (u8, ua) == ("dollars/ticket", "ticket"),
    "The price, in dollars, of one adult ticket": simplify(8*a-8) == 0, "The total number of adult tickets sold": simplify(8*a-a) == 0,
    "The total number of tickets sold": simplify(8*a-a-c) == 0})
C["l2-04"] = val(5+sl(Eq(2*x+3*y, 7))*(0+2))
C["l2-05"] = line((-3, 8), (5, 2)).subs(x, 9)
C["l2-06"] = lambda s: sl(Eq(P(strip(s))*x+6*y, 15))*R(2, 3) == -1
rr = symbols("rr"); dr = solve(Eq(160*(a+9)+90*(rr+d), 160*a+90*rr), d)[0]
C["l2-07"] = text({"Decrease by 16 ounces": dr == -16, "Decrease by 9 ounces": dr == -9, r"Decrease by \(\frac{81}{16}\) ounces": dr == -R(81, 16), "Increase by 16 ounces": dr == 16})
C["l2-08"] = pts_eq([tuple(r) for r in rows("l2-08")])
C["l2-09"] = one(Eq((2*k-k)/S(3+1)*sl(Eq(2*x+5*y, 9)), -1), k)
C["l2-10"] = val(one((3*(x+4)-2*(0-5)-12), x))
ap = Symbol("ap", positive=True); C["l2-11"] = val(one(Eq((24/ap)*6/2, 18), ap))
yb = one(Eq(R("0.04")*0+R("0.065")*y, 1300), y); y1 = solve(Eq(R("0.04")*x+R("0.065")*y, 1300), y)[0]
C["l2-12"] = text({r"The investor places a combined total of $20,000 in the two accounts for every possible value of \(x\).": simplify(x+y1-20000) == 0,
    "The investor earns $20,000 in interest from account B.": R("0.065")*yb == 20000,
    "The investor earns $1,300 in interest from account A when nothing is placed in account B.": yb == 0,
    "The investor must place $20,000 in account B to earn $1,300 in interest if nothing is placed in account A.": yb == 20000})
C["l2-13"] = one(Eq(R(-15, 6)*(8/d), -1), d)
C["l2-14"] = lambda s: sl(Eq((P(strip(s))-3)*x+2*P(strip(s))*y, 10)) == R(2, 5)
C["l2-15"] = one(Eq(R("0.06")*4*y+R("0.15")*R(120, 100)*y, 84), y)
# systems
C["sy-01"] = val(sys2(x+y-13, x-y-5)[1])
C["sy-02"] = pt(*sys2(y-3*x+4, 2*x+y-16))
def crafts(s):
    e = [expand(P(l)-P(r_)) for l, r_ in (z.split("=") for z in re.findall(r"\\\((.*?)\\\)", s))]
    return len(e) == 2 and all(any(simplify(i-j) == 0 for i in e) for j in (m+p-48, 9*m+14*p-552))
C["sy-03"] = crafts
C["sy-04"] = val(sum(sys2(4*x+3*y-11, 2*x-5*y+27)))
C["sy-05"] = sum(sys2(5*x+2*y-31, 2*x+5*y-18))
C["sy-06"] = lambda s: linsolve([6*x-9*y-15, 4*x-6*y-P(strip(s))], x, y) != EmptySet   # parallel lines: any solution means all
tt = one(Eq(500-14*t, 120+5*t), t); C["sy-07"] = val(500-14*tt)
f, g = figline("sy-08"); assert f.coeff(x) < 0 < g.coeff(x); C["sy-08"] = val(one(f-g-3, x))
C["sy-09"] = lambda s: linsolve([x/2-R(3, 4)*y-5, P(strip(s))*x+6*y-11], x, y) == EmptySet
z = symbols("z"); s = solve([a*z-9, 8*z-b, 10*z-15], [a, b, z], dict=True)[0]; C["sy-10"] = val(s[a]-s[b])
C["sy-11"] = one(sum(sys2(4*x-y-9*p, 2*x+7*y-3*p))-15, p)
s = sys2(x+y-50, x/5+R(45, 100)*y-R(30, 100)*50); C["sy-12"] = val(s[0]-s[1])
s = sys2(*[u*x+v*y-w for _, u, v, w in rows("sy-13")]); C["sy-13"] = 3*s[0]+5*s[1]
s = sys2(2*x+y-11, x-3*y+12); C["sy-14"] = val(one(k*s[0]-2*s[1]-8, k))
s = one(Eq(2*k-1, (k+5)/2), k); assert linsolve([y-(2*s-1)*x-4, 2*y-(s+5)*x-3], x, y) == EmptySet; C["sy-15"] = s
# inequalities
C["iq-01"] = ineq(solveset(7-2*x >= 15, x, S.Reals), x)
C["iq-02"] = ineq(solveset(35+12*n <= 200, n, S.Reals), n)
C["iq-03"] = lambda s: bool(P(strip(s))[1] > 2*P(strip(s))[0]-3)
C["iq-04"] = sum(1 for v in range(-99, 99) if v >= R(3, 2)*8-7 and v < -R(1, 2)*8+12)
C["iq-05"] = ineq(sset([3-2*x > -5, 3-2*x <= 9], x), x)
C["iq-06"] = val(imax(lambda i: 180+65*i <= 2400))
C["iq-07"] = imin(lambda i: 78+91+84+80+i >= 85*5)
bl = figline("iq-08")[0]
grid = [(i, j) for i in range(-9, 10) for j in range(-9, 10)]
side = lambda u, v: v-bl.subs(x, u)
C["iq-08"] = lambda s: all(bool(rel(s)[0].subs({x: u, y: v})) == bool(side(u, v)*side(0, 0) >= 0) for u, v in grid)
# y must lie strictly between 2x-3 and 2x+k, so take x = 0 and test the open interval on both sides of the cutoff
cut = solve(Eq(2*x+k, 2*x-3), k)[0]
assert [Interval.open(-3, v) == EmptySet for v in (cut-1, cut, cut+R(1, 9))] == [True, True, False]
nosol = Interval(-oo, cut)
C["iq-09"] = ineq(nosol, k)
s = sys2(y-3*x+6, y+x-14); assert all(min(3*R(i, 10)-6, 14-R(i, 10)) <= s[1] for i in range(-500, 500)); C["iq-10"] = val(s[1])
C["iq-11"] = max(L for L in range(31) if 12*(30-L)+20*L <= 470)
C["iq-12"] = val(imin(lambda i: 15*i-900-R(12, 100)*15*i >= 2000))
C["iq-13"] = lambda s: solveset(P(strip(s))*x-4 <= 11, x, S.Reals) == Interval(-5, oo)
C["iq-14"] = 2*solveset(4-6*x >= 14, x, S.Reals).sup+5
C["iq-15"] = val(min(u for u in range(21) for v in range(21-u) if 18*u+14*v >= 310))

bad = []
def need(ok, msg):
    if not ok: bad.append(msg)
need(len(BY) == len(QS) == 75, "count or duplicate ids")
need(set(C) == set(BY), f"ids without a check or question: {set(BY) ^ set(C)}")
for (sk, lv), cnt in Counter((q["skill"], q["level"]) for q in QS).items():
    need(cnt == dict(easy=3, medium=5, hard=7)[lv], f"{sk} {lv}: {cnt}")
for q in QS:
    i, chk = q["id"], C.get(q["id"][3:])
    if chk is None: continue
    for fld in json.dumps(q).split('", "'):
        need(fld.count("\\\\(") == fld.count("\\\\)") and fld.count("\\\\[") == fld.count("\\\\]"), f"{i}: unbalanced math")
    if q.get("type") == "grid":
        need(not callable(chk) and "choices" not in q and q.get("trap"), f"{i}: bad grid shape"); v = S(chk)
        for s in q["answer"]:
            # a repeating decimal may be cut or rounded to the 4 digits the answer box holds
            need(S(s) == v if "/" in s or "." not in s else R(s) == v or (len(s) == 5 and abs(R(s)-v) < R(1, 1000)), f"{i}: {s} vs {v}")
            need(len(s) <= 5+s.startswith("-"), f"{i}: {s} does not fit the box")
    else:
        got = [bool(chk(s)) for s in q["choices"]]
        need(got == [j == q["answer"] for j in range(4)], f"{i}: keyed {q['answer']}, computed {got}")
        need([w == "" for w in q["wrong"]] == [j == q["answer"] for j in range(4)] and len(set(q["choices"])) == 4, f"{i}: bad wrong/choices")
mc = [q for q in QS if "choices" in q]
print(f"{len(QS)} questions, {len(mc)} multiple choice, {len(QS)-len(mc)} grid, answer indexes {sorted(Counter(q['answer'] for q in mc).items())}")
print("\n".join(bad) if bad else "ALL PASS")
sys.exit(bool(bad))
