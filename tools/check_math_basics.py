"""Answer every question in js/data/q-math-basics.js again from its printed text alone. Run: python3 tools/check_math_basics.py"""
import json, re
from pathlib import Path
from sympy import symbols, solve, sympify, expand, sqrt, Rational, Abs, pi, diff, Eq
s = (Path(__file__).parent.parent / "js/data/q-math-basics.js").read_text(); QS = json.loads(s[s.index("(")+1:s.rindex(")")])
x, y, t = symbols("x y t", real=True)
def P(z):
    z = z.replace(r"\(", "").replace(r"\)", "").replace(r"\pi", "*pi").replace("^", "**").strip()
    z = re.sub(r"\\sqrt\{(.+?)\}", r"sqrt(\1)", z); z = re.sub(r"\\frac\{(.+?)\}\{(.+?)\}", r"((\1)/Rational(1)/(\2))", z); z = re.sub(r"\|(.+?)\|", r"Abs(\1)", z)
    z = re.sub(r"(\d)([xyt(])", r"\1*\2", z); z = re.sub(r"\)\(", ")*(", z)
    return sympify(z, locals=dict(x=x, y=y, t=t, sqrt=sqrt, Rational=Rational, Abs=Abs, pi=pi), rational=True)
def key(q):
    T, n = q["q"], [Rational(v) for v in re.findall(r"(?<![\w.])-?\d+(?:\.\d+)?", q["q"].replace("$", ""))]
    maths = re.findall(r"\\\((.+?)\\\)", T); pts = q["choices"]; is_ = lambda v: [k for k, c in enumerate(pts) if v == P(c)]
    e = lambda z: P(z.split("=")[0])-P(z.split("=")[1])
    if "equivalent to" in T: return [k for k, c in enumerate(pts) if expand(P(c)-P(maths[0])) == 0]
    if "Which value of" in T: return [k for k, c in enumerate(pts) if P(maths[1].split("=")[0]).subs(x, P(c)) == 0]
    if "sum of the solutions" in T: return is_(sum(solve(e(maths[0]), x)))
    if "positive solution" in T: return is_(max(solve(e(maths[0]), x)))
    if T.startswith("If "): return is_(solve(e(maths[0]), x)[0])
    if "is defined by" in T and "minimum" not in T: return is_(P(maths[1].split("=")[1]).subs(x, int(re.search(r"f\((-?\d+)\)", T)[1])))
    if "minimum value" in T: f = P(maths[1].split("=")[1]); return is_(f.subs(x, solve(diff(f, x), x)[0]))
    if "What does the number" in T: return [k for k, c in enumerate(pts) if c.endswith("at the start")]
    if "crosses the y-axis" in T: return is_(P(maths[0].split("=")[1]).subs(x, 0))
    if "increases by" in T: return [k for k, c in enumerate(pts) if all(P(c).subs(t, j) == n[0]*(1+n[1]/100)**j for j in range(4))]
    if "is a parabola" in T: return is_(solve(diff(P(maths[0].split("=")[1]), x), x)[0])
    if "line predict" in T: return is_(P(maths[2].split("=")[1]).subs(x, n[-1]))
    if "best meaning" in T: return [k for k, c in enumerate(pts) if "increase, in" in c and "for each extra" in c]
    if "In a random sample" in T: return is_(n[2]/n[0]*n[1])
    if "margin of error" in T: return [k for k, c in enumerate(pts) if c == f"Between {n[0]-n[1]}% and {n[0]+n[1]}%"]
    if "What is the radius" in T: return is_(sqrt(P(maths[0].split("=")[1])))
    if "circumference" in T: return is_(2*pi*n[0])
    if "central angle" in T: return is_(2*pi*n[0]*n[1]/360)
    if "coordinates of its center" in T:
        f = P(maths[0].split("=")[0]); c = (solve(diff(f, x), x)[0], solve(diff(f, y), y)[0]); return [k for k, z in enumerate(pts) if z == rf"\({c}\)"]
    if "is similar" in T: return is_(n[1]*n[2]/n[0])
    if "is extended" in T: return is_(n[0]+n[1])
    raise ValueError(T)
bad = [(q["id"], key(q), q["answer"]) for q in QS if key(q) != [q["answer"]]]
print(len(QS), "solved,", len(bad), "differ", bad)
assert not bad
