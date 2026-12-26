"""Recompute every answer in js/data/q-game-math.js from the givens. Run: python3 tools/check_game_math.py"""
import json, math, re, sys
from collections import Counter
from itertools import combinations
from pathlib import Path
from sympy import (symbols, S, Rational as R, Eq, solve, simplify, sqrt, expand, nsimplify, Poly, Point, Circle, Line,
                   Triangle, diff)
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application, convert_xor

src = (Path(__file__).parent.parent / "js/data/q-game-math.js").read_text()
assert src.startswith("SAT.addGameQuestions(\n") and src.rstrip().endswith(");")
QS = json.loads(src.split("(", 1)[1].rstrip()[:-2])
BY = {q["id"][3:]: q for q in QS}   # keys drop the "gm-" prefix
x, a, b, c, k, h, L, p, r, s, N, u = symbols("x a b c k h L p r s N u", real=True)
TR = standard_transformations + (implicit_multiplication_application, convert_xor)
strip = lambda t: t.replace(r"\(", "").replace(r"\)", "").strip()

def P(t):
    t = re.sub(r"\\sqrt\{([^{}]*)\}", r"sqrt(\1)", strip(t).replace("{,}", ""))
    t = re.sub(r"\\frac\{([^{}]*)\}\{([^{}]*)\}", r"((\1)/(\2))", t).replace("{", "(").replace("}", ")")
    return nsimplify(parse_expr(t, local_dict=dict(x=x, h=h, L=L, sqrt=sqrt), transformations=TR), rational=True)
def val(v): return lambda t: simplify(P(t)-S(v)) == 0
def func(e): return lambda t: simplify(P(t.split("=", 1)[-1])-e) == 0
def text(claims):
    """claims: full choice text -> truth value computed from the model"""
    return lambda t: bool(claims[t])
def one(eqs, v, ok=lambda w: True):
    w = [z for z in solve(eqs, v) if ok(z)]
    assert len(w) == 1, f"not unique: {eqs} {w}"
    return w[0]
def rows(i): return BY[i]["figure"]["rows"]
mean = lambda d: R(sum(d), 1)/len(d)
def median(d): d = sorted(d); m = len(d)//2; return S(d[m]) if len(d) % 2 else R(d[m-1]+d[m], 2)
var = lambda d: sum((z-mean(d))**2 for z in d)/len(d)

C = {}
# percentages
n = one(Eq(N-R(60, 100)*N-R(35, 100)*(N-R(60, 100)*N), 104), N)
C["001"] = val(R(35, 100)*(n-R(60, 100)*n))
rr = one(Eq((1+r/100)*(1-r/100), 1-R(4, 100)), r, lambda w: w > 0)
C["002"] = val(one(Eq(N*(1+rr/100)*rr/100, 4800), N))
cf = one(Eq(R(13, 10)*c+R(9, 10)*(1-c), R(12, 10)), c)
C["003"] = 100*R(13, 10)*cf/R(12, 10)
lost = one(Eq((80-x)/(100-x), R(75, 100)), x)
C["004"] = val(100*lost/80)
# one-var-data
old = [v for v, f in rows("005") for _ in range(f)]; assert len(old) == 30
new = sorted(old)[:-1]+[14]; dm, dd = mean(new)-mean(old), median(new)-median(old)
C["005"] = text({"Neither the mean nor the median changes.": dm == 0 and dd == 0,
    "The mean stays the same, and the median increases.": dm == 0 and dd > 0,
    "The mean increases, and the median stays the same.": dm > 0 and dd == 0,
    "Both the mean and the median increase.": dm > 0 and dd > 0})
C["006"] = solve([a+b-(15*42-13*41), a-b-25], [a, b])[a]
assert C["006"]-25 <= 41 <= C["006"]
V = R(32, 10)**2                       # n*variance is fixed, so the new variance follows from the givens alone
v2 = (9*V+2*(20-20)**2)/11; m2 = R(9*20+2*20, 11)
demo = [14, 16, 18, 19, 20, 21, 22, 24, 26]; assert mean(demo) == 20 and var(demo+[20, 20]) == var(demo)*R(9, 11)
C["007"] = text({"The mean is 20 kilograms, and the standard deviation is less than 3.2 kilograms.": m2 == 20 and v2 < V,
    "The mean is 20 kilograms, and the standard deviation is equal to 3.2 kilograms.": m2 == 20 and v2 == V,
    "The mean is 20 kilograms, and the standard deviation is greater than 3.2 kilograms.": m2 == 20 and v2 > V,
    "The mean is greater than 20 kilograms, and the standard deviation is less than 3.2 kilograms.": m2 > 20 and v2 < V})
best = 0
for low in combinations(range(1, 15), 3):
    for e in range(16, 98):
        for f in range(e+1, 98):
            g = 98-sum(low)-15-e-f
            if g <= f: break
            best = max(best, g-low[0])
C["008"] = val(best)
# two-var-data
res = {f"{t} degrees": v-(R(24, 10)*t+11) for t, v in rows("009")}
assert max(res.values()) > 0
C["009"] = lambda t: res[t] == max(res.values())
C["010"] = func((R(45, 10)*(L/10)-30)/1000)
lin = lambda t: a+(R(3, 2)*a-a)*R(t, 6)
C["011"] = one(Eq(a*R(3, 2)**R(18, 6)-lin(18), 700), a)
# probability
(_, mb, mc_, mk), (_, eb, ec, ek) = rows("012"); assert mb+mc_+mk+eb+ec+ek == 150
C["012"] = val(R(eb+ek, mb+mk+eb+ek))
w = solve([Eq(a/(a+b), R(3, 8)), Eq((a+14)/(a+14+b), R(1, 2))], [a, b], dict=True); assert len(w) == 1
C["013"] = val(w[0][a]+w[0][b]+14)
at = R(60, 100)*R(5, 12); ten = at/R(3, 4); tt = ten-at
C["014"] = (R(40, 100)-tt)/(1-ten)
# statistics
lo, hi = [R(12500)*(38+z*R(48, 10))/100 for z in (-1, 1)]
C["015"] = lambda t: [int(z.replace(",", "")) for z in re.findall(r"[\d,]+", t)] == [lo, hi]
A, B = (R(43, 100), R(49, 100)), (R(48, 100), R(56, 100))
C["016"] = text({"The percentage who support the plan is greater in City B than in City A.": B[0] > A[1],
    "The percentage who support the plan is the same in both cities.": A == B and A[0] == A[1],
    "More than half of the registered voters in City B support the plan.": B[0] > R(1, 2),
    "The number who support the plan is greater in City A than in City B.": 60000*A[0] > 20000*B[1]})
# ratios
C["017"] = val(R(45, 3**2)*18)
C["018"] = val(R(65, 10)*4**2/S(10)**2)
C["019"] = one(Eq((3+2)/(3/R(12, 10)+2/x), 1), x)
# equivalent-expressions
C["020"] = func((3*x-2)**2-(x+4)**2)
C["021"] = func(x/(x-3)-18/(x**2-9))
z = [w for w in solve(u+1/u-47, u) if w > 0]    # u = 25^x; both roots must give the same value
vals = {simplify(expand((sqrt(w)+1/sqrt(w))**2)) for w in z}; assert len(z) == 2 and len(vals) == 1
C["022"] = sqrt(vals.pop())
ab = [(i, j) for i in range(1, 60) for j in range(-60, 60)
      if expand((x**2+i*x+j)*(x**2-i*x+j)-(x**4-23*x**2+49)) == 0]; assert len(ab) == 1
C["023"] = val(sum(ab[0]))
# nonlinear-equations
xs = solve(Eq(x**2-4*x+1, 2*x-7), x); assert len(xs) == 2
C["024"] = val(sum(2*w-7 for w in xs))
def roots25(kk): return {w for w in solve((x-4)**2-(2*x+kk), x) if w.is_real and w >= 4 and simplify(sqrt(2*w+kk)-(w-4)) == 0}
C["025"] = lambda t: len(roots25(P(t))) == 2
C["026"] = one(Poly(3*x**2+b*x+14-(4*x+2), x).discriminant(), b, lambda w: w > 0)
C["027"] = lambda t: (lambda w: len(w) == 2 and max(w) == 3*min(w))(solve(5*x**2-40*x+P(t), x)) if P(t) < 80 else False
nr = len(set(solve(expand((x**2-6*x)**2+14*(x**2-6*x)+45), x)))
C["028"] = lambda t: {"Zero": 0, "Two": 2, "Three": 3, "Four": 4}[t] == nr
xk = one(expand(x**2-k-(x+4)*(x-6)), x)
C["029"] = one(Eq(xk, 6), k)
# nonlinear-functions
C["030"] = func(500*2**(60*h/40))
fx = a*x**2+b*x+c
q31 = solve([fx.subs(x, -2)-9, fx.subs(x, 10)-9, (c-b**2/(4*a))+27], [a, b, c], dict=True); q31 = [w for w in q31 if w[a] > 0]
assert len(q31) == 1; C["031"] = val(fx.subs(q31[0]).subs(x, 1))
b2 = R(36, 48); C["032"] = 48*b2**R(9-3, 2)
q33 = solve(Poly(expand(fx.subs(x, x+2)-fx-(6*x+10)), x).coeffs(), [a, b], dict=True)[0]
C["033"] = val((-b/(2*a)).subs(q33))
prof = (p-6)*(80-4*(p-30)/2); assert diff(prof, p, 2) < 0
C["034"] = val(one(diff(prof, p), p))
# circles
C["035"] = lambda t: len(set(solve(x**2+6*x+P(t), x))) == 1 and 5**2+3**2-P(t) > 0   # put x = 0; x stands for y here
C["036"] = one(Eq((14-2)**2+(4+1)**2-(k+2**2+1**2), 10**2), k)
ci = Circle(Point(2, -1), sqrt(C["036"]+5)); tl = ci.tangent_lines(Point(14, 4))
for t_ in tl:   # rebuild the tangent and measure PQ
    Q = t_.projection(Point(2, -1)); assert simplify(Q.distance(Point(14, 4))-10) == 0
arc = [w[s] for w in solve([r*s/2-48, 2*r+s-28], [r, s], dict=True) if w[s]/w[r] < 2]; assert len(arc) == 1
C["037"] = val(arc[0])
# geometry, by coordinates
A0, B0, C0 = Point(0, 0), Point(5, 0), Point(1, 7)
D = A0+(B0-A0)*R(2, 5); E = A0+(C0-A0)*R(2, 5); assert Line(D, E).is_parallel(Line(B0, C0))
T = lambda *z: abs(Triangle(*z).area)
C["038"] = val(84*T(A0, D, E)/(T(A0, B0, C0)-T(A0, D, E)))
# 039: place A at the origin, AB = AC = 1, and find D numerically on AC with BD = BC
al = math.radians(40); Bp, Cp = (1, 0), (math.cos(al), math.sin(al)); td = 2*math.cos(al)-1; Dp = (td*Cp[0], td*Cp[1])
assert 0 < td < 1 and abs(math.dist(Bp, Dp)-math.dist(Bp, Cp)) < 1e-12
ang = math.degrees(math.atan2(Dp[1], 1-Dp[0]))
C["039"] = lambda t: abs(float(P(t))-ang) < 1e-9
hh = one(Eq((-4)*9+c**2, 0), c, lambda w: w > 0)   # D at 0, A = (-4,0), B = (9,0), C = (0,c), CA perpendicular to CB
C["040"] = val(4/sqrt(16+hh**2)); assert simplify(sqrt(16+hh**2)/13-4/sqrt(16+hh**2)) == 0

bad = []
def need(ok, msg):
    if not ok: bad.append(msg)
need([q["id"] for q in QS] == [f"gm-{i:03d}" for i in range(1, 41)], "count, order or duplicate ids")
need(set(C) == set(BY), f"ids without a check or question: {set(BY) ^ set(C)}")
need(Counter(q["level"] for q in QS) == dict(medium=8, hard=16, expert=16), "level counts")
need(Counter(q["skill"] for q in QS) == {"percentages": 4, "one-var-data": 4, "two-var-data": 3, "probability": 3, "statistics": 2,
    "ratios": 3, "equivalent-expressions": 4, "nonlinear-equations": 6, "nonlinear-functions": 5, "circles": 3,
    "angles-triangles": 2, "right-triangles": 1}, "skill counts")
for q in QS:
    i, chk = q["id"], C.get(q["id"][3:])
    if chk is None: continue
    for fld in [q["q"], q["why"], q.get("trap", "")]+q.get("choices", [])+q.get("wrong", []):
        need(fld.count(r"\(") == fld.count(r"\)") and fld.count(r"\[") == fld.count(r"\]"), f"{i}: unbalanced math")
    if q.get("type") == "grid":
        need(not callable(chk) and "choices" not in q and q.get("trap"), f"{i}: bad grid shape")
        for t in q["answer"]:
            need(R(t) == S(chk), f"{i}: {t} vs {chk}")
            need(len(t) <= 5+t.startswith("-"), f"{i}: {t} does not fit the box")
    else:
        got = [bool(chk(t)) for t in q["choices"]]
        need(got == [j == q["answer"] for j in range(4)], f"{i}: keyed {q['answer']}, computed {got}")
        need([w == "" for w in q["wrong"]] == [j == q["answer"] for j in range(4)] and len(set(q["choices"])) == 4, f"{i}: bad wrong/choices")
mc = [q for q in QS if "choices" in q]
print(f"{len(QS)} questions, {len(mc)} multiple choice, {len(QS)-len(mc)} grid, answer indexes {sorted(Counter(q['answer'] for q in mc).items())}")
print("\n".join(bad) if bad else "ALL PASS")
sys.exit(bool(bad))
