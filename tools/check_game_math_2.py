"""Answer every question in js/data/q-game-math-2.js again from its printed text alone. Run: python3 tools/check_game_math_2.py"""
import json, re
from fractions import Fraction as F
from pathlib import Path
from sympy import symbols, solve, sympify, Rational, Poly, expand, S
s = (Path(__file__).parent.parent / "js/data/q-game-math-2.js").read_text(); QS = json.loads(s[s.index("(")+1:s.rindex(")")])
x, y, t = symbols("x y t")
def clean(z): return z.replace("{,}", "").replace("−", "-")
def P(z):
    z = clean(z).replace(r"\(", "").replace(r"\)", "").replace(r"\pi", "").strip()
    z = re.sub(r"\\frac\{(-?\d+)\}\{(\d+)\}", r"(Rational(\1,\2))", z); z = z.replace("^", "**")
    z = re.sub(r"(\d)([xyt(])", r"\1*\2", z); z = re.sub(r"\)\(", ")*(", z); z = re.sub(r"(?<=[xyt])\(", "*(", z)
    return sympify(z, locals=dict(x=x, y=y, t=t, Rational=Rational))
N = lambda q: [F(v) for v in re.findall(r"(?<![\w.])-?\d+(?:\.\d+)?", clean(q).replace("$", " ").replace(",", ""))]
def solve_q(q, sk):
    n = N(q); T = clean(q)
    has = lambda w: w in q
    eq = lambda a: re.search(a, T)
    if has("fixed fee"): return (n[2]-n[0])/n[1]
    if m := eq(r"If \\\((.+?) = (.+?)\\\), what is the value of \\\(x"): return solve(P(m[1])-P(m[2]), x)[0]
    if m := eq(r"f\(x\) = (.+?)\\\).*f\((-?\d+)\)"): return P(m[1]).subs(x, int(m[2]))
    if has("What does the number"): return "at the start"
    if has("crosses the x-axis"): m = eq(r"\\\((\d+)x \+ (\d+)y = (\d+)"); return F(int(m[3]), int(m[1]))
    if has("There are") and has("more") and has("in all"): return (n[0]+n[1])/2
    if has("delivery"): return max(k for k in range(500) if n[0]*k+n[1] <= n[2])
    if has("in the ratio"): return n[2]*n[1]/n[0]
    if has("per minute. At this rate"): return n[0]*60*n[1]
    if has("sale price"): return n[0]*(100-n[1])/100
    if has("median"): return sorted(n)[3]
    if has("A box holds"): return n[0]/sum(n[:3])
    if has("perimeter"): return 2*(n[0]/n[1]+n[1])
    if has("measure of angle"): return 180-int(re.findall(r"(\d+)\^", T)[0])-int(re.findall(r"(\d+)\^", T)[1])
    if has("legs of length"): return S(n[0]**2+n[1]**2)**Rational(1, 2)
    if has("linear function"): v = [(F(a), F(b)) for a, b in re.findall(r"g\((-?\d+)\) = (-?\d+)", T)]; w = F(re.search(r"value of \\\(g\((-?\d+)", T)[1]); (a, b), (c, d) = v; return b+(d-b)/(c-a)*(w-a)
    if has("A seller charges"): p, r, c, d = n[:4]; return (d-r*c)/(p-r)
    if has("Line \\(k\\)"): a, b = map(int, eq(r"\((-?\d+), (-?\d+)\)\\\)").groups()); m = eq(r"(\d+)x \+ (\d+)y"); return b+F(int(m[1]), int(m[2]))*a
    if has("What are all the solutions"): m = eq(r"\\\((\d+) - (\d+)x < (-?\d+)"); return f"x > {F(int(m[1])-int(m[3]), int(m[2]))}"
    if has("After an increase"): return n[1]*100/(100+n[0])
    if has("density"): return n[0]/n[1]*1000
    if has("What is the last one"): k, me = n[:2]; return k*me-sum(n[-(int(k)-1):])
    if has("line of best fit"): m = eq(r"y = (\d+)x \+ (\d+)\\.*x = (\d+)\\.*is (\d+)\. How"); a, b, c, d = map(int, m.groups()); e = d-a*c-b; return f"It is {abs(e)} {'greater' if e > 0 else 'less'}."
    if has("greater of the two solutions"): return max(solve(P(eq(r"\\\((.+?) = 0")[1]), x))
    if has("doubles") or has("triples"): return n[0]*(2 if has("doubles") else 3)**int(n[2]/n[1])
    if has("circular cylinder"): return (n[0]/2)**2*n[1]
    if has(r"\sin P"): m = eq(r"frac\{(\d+)\}\{(\d+)\}"); a, c = int(m[1]), int(m[2]); return (1-Rational(a, c)**2)**Rational(1, 2)
    if has("no solution"): m = eq(r"\\\((\d+)\((\d+)x"); return int(m[1])*int(m[2])
    if has("infinitely many"): m = eq(r"(\d+)x \+ (\d+)y = (\d+)\\\) and \\\(px \+ (\d+)y"); return F(int(m[1])*int(m[4]), int(m[2]))
    if has("overall change"): v = (100+n[0])*(100-n[1])/100-100; return f"It {'increased' if v > 0 else 'decreased'} by {float(abs(v)):g}%."
    if has("margin of error"): return ("in", (n[1]-n[2])*n[0]/100, (n[1]+n[2])*n[0]/100)
    if has("px^2 + qx + r"): return Poly(expand(P(eq(r"expression \\\((.+?)\\\) is")[1])), x).all_coeffs()[1]
    if has("exactly one real"): m = eq(r"\\\((\d*)x\^2 - (\d+)x"); return F(int(m[2])**2, 4*int(m[1] or 1))
    if has("greatest height"): e = P(eq(r"h\(t\) = (.+?)\\\) models")[1]); return e.subs(t, solve(e.diff(t), t)[0])
    if has("radius of the circle"): m = eq(r"y\^2 (.+?)x (.+?)y (.+?) = 0"); D, E, G = [int((z or "1").replace(" ", "") if any(c.isdigit() for c in z) else z.replace(" ", "")+"1") for z in m.groups()]; return S(F(D*D+E*E, 4)-G)**Rational(1, 2)
    if has("similar. The surface"): return n[1]*S(n[0])**Rational(3, 2)
    if has("length of \\(\\overline{DE}"): a, b, c = [int(z) for z in re.findall(r"= (\d+)", T)]; return F(c*a, a+b)
    if has("intersect at two points"): m = re.findall(r"y = (.+?)\\\)", T); return max(solve(P(m[0])-P(m[1]), x))
    if has("Together, the two groups"): a, b, c, d = n[:4]; return a*(d-b)/(c-d)
    if has("A sector"): A = P(eq(r"area of \\\((.+?)\\\)")[1]); th = int(eq(r"(\d+)\^")[1]); r2 = A*360/th; return Rational(th, 360)*2*r2**Rational(1, 2)
    if has("fall to half"): m = eq(r"frac\{1\}\{(\d+)\}\\right\)\^\{\\frac\{t\}\{(\d+)\}\}"); k = int(m[1]); e = k.bit_length()-1; return F(int(m[2]), e)
bad = 0
for q in QS:
    sk = q["skill"]; got = None
    if q.get("figure"): r = q["figure"]["rows"]; col = q["q"].split("column “")[1].split("”")[0].rstrip("."); h = q["figure"]["head"].index(col); got = F(r[0][h], r[2][h])
    elif "Which expression is equivalent" in q["q"]:
        e = P(re.search(r"to \\\((.+?)\\\)\?", q["q"])[1]); ks = [i for i, c in enumerate(q["choices"]) if expand(P(c)-e) == 0]; ok = ks == [q["answer"]]
    else: got = solve_q(q["q"], sk)
    if got is not None:
        if isinstance(got, tuple): ks = [i for i, c in enumerate(q["choices"]) if got[1] <= P(c) <= got[2]]; ok = ks == [q["answer"]]
        elif isinstance(got, str): ks = [i for i, c in enumerate(q["choices"]) if got in clean(c)]; ok = ks == [q["answer"]]
        elif q.get("type") == "grid": ok = S(got) == S(q["answer"][0])
        else: ks = [i for i, c in enumerate(q["choices"]) if S(P(c)-S(got)) == 0]; ok = ks == [q["answer"]]
    elif "Which expression" not in q["q"]: ok = False
    if not ok: bad += 1; print("FAIL", q["id"], got, q["q"][:140], q.get("choices"), q["answer"])
print(f"{len(QS)} questions, {bad} wrong"); raise SystemExit(bad > 0)
