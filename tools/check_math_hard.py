"""Answer every question in js/data/q-math-hard.js again from its printed text alone. Run: python3 tools/check_math_hard.py"""
from sympy import *
import json, re   # after sympy, which has a name re of its own
from pathlib import Path
s = (Path(__file__).parent.parent / "js/data/q-math-hard.js").read_text(); QS = json.loads(s[s.index("(")+1:s.rindex(")")])
x, y, k, c, a, b, t, u, p, r = symbols("x y k c a b t u p r", real=True); Q = Rational
def P(z):
    z = re.sub(r"\\[()]|\\%|\{,\}", "", z).replace(r"\pi", "*pi").replace("^", "**")
    z = re.sub(r"\\sqrt\[(\d+)\]\{(.+?(?:\*\*\d+)?)\}", r"((\2)**Q(1,\1))", z); z = re.sub(r"\\sqrt\{(.+?)\}", r"sqrt(\1)", z)
    z = re.sub(r"\\frac\{([^{}]+)\}\{([^{}]+)\}", r"((\1)/Q(1)/(\2))", z); z = re.sub(r"\|(.+?)\|", r"Abs(\1)", z).replace(r"\cdot", "*").replace("{", "(").replace("}", ")")
    z = re.sub(r"(\d)\s*([a-z(])", r"\1*\2", re.sub(r"sqrt|Abs|Q|pi", lambda m: "@"+m[0], z)).replace("@", "") if "sqrt" not in z and "Abs" not in z and "Q" not in z else re.sub(r"(\d)([xy])", r"\1*\2", z)
    z = re.sub(r"\b([ab])x\b", r"\1*x", re.sub(r"\)\s*\(", ")*(", z)).replace("kx", "k*x").strip().lstrip("*").replace("(*pi", "(pi"); z = re.sub(r"^-\*pi", "-pi", z); z = re.sub(r"(\d)(sqrt)", r"\1*\2", z)
    return sympify(z, locals=dict(x=x, y=y, k=k, c=c, a=a, b=b, t=t, p=p, pi=pi, sqrt=sqrt, Abs=Abs, Q=Q), rational=True)
def eq(z): l, g = z.split("="); return P(l)-P(g)
def roots(e, v=x): return sorted(solveset(e, v, S.Reals))
def ans(q):
    T = q["q"]; M = re.findall(r"\\\((.+?)\\\)", T); D = re.findall(r"\\\[(.+?)\\\]", T); N = [Q(v) for v in re.findall(r"-?\d+(?:\.\d+)?", re.sub(r"(\d),(\d{3})", r"\1\2", T))]; has = lambda w: w in T; f = q.get("figure")
    if has("system of inequalities"): l, g = [z.replace(r"\le", "<").split(">" if ">" in z else "<")[1] for z in D]; return "point", (P(l), P(g))
    if has("all the solutions"): l, g = D[0].split("="); den = denom(together(P(l))); return "set", sorted(z for z in range(-30, 31) if den.subs(x, z) != 0 and P(l).subs(x, z) == P(g).subs(x, z))
    if has("is a factor of"): return "factor", P(M[0])
    if has("relates the positive quantities"): return "formula", M[0]
    if has("how do the median, mean, and range change"): L = [int(z) for z in re.search(r": ([\d, ]+)\.", T)[1].split(",")]; u = int(N[-1]); K = L[:-1]+[L[-1]+u]; w = lambda z: f"increases by {z}" if z else "does not change"; return "text", f"The median {w(sorted(K)[4]-L[4])}, the mean {w(Q(sum(K)-sum(L), 9))}, and the range {w(max(K)-min(K)-max(L)+min(L))}."
    if has("four values of"): return "rows", f["rows"]
    if has("endpoints of a diameter"): return "ends", (eval(M[0]), eval(M[1]))
    if has("solutions to") and has("frac{1}{r}"): R = solve(eq(M[0]), x); return simplify(1/R[0]+1/R[1])
    if has("two distinct real"): R = solve(eq(M[0]), x); return simplify(R[0]**2+R[1]**2)
    if has("no real solutions"): v = M[1]; e = eq(M[0].replace(v+"x", "k*x")); return max(z for z in range(-300, 300) if not solveset(e.subs(k, z), x, S.Reals))
    if T.startswith("What is the solution to"): l, g = M[0].split("="); R = [z for z in range(-200, 200) if P(l).subs(x, z) == P(g).subs(x, z)]; assert len(R) == 1; return R[0]
    if has("x^2 + y^2") and has("xy ="): R = solve([x+y-N[0], x*y-N[1]], [x, y]); return R[0][0]**2+R[0][1]**2
    if has("distance between the two points"): R = roots(P(M[0].split("=")[1])-P(M[1].split("=")[1])); return R[1]-R[0]
    if has("Machine A takes"): d, h = N; R = [z for z in solve(1/t+1/(t+d)-1/h, t) if z > 0]; return R[0]+d
    if has("what is the value of \\(x\\)?") and has("^2"): h = Q(M[1].split(">")[1]); return [z for z in roots(eq(M[0])) if z > h][0]
    if has("two possible values"):
        s1, s2 = [int(v) for v in re.findall(r"x \+ (\d+)\)", M[0])]; pr = int(re.search(r"(\d+)x\^2", M[0])[1]); return "pair", sorted(z[0]*s2+z[1]*s1 for z in solve([a*b-pr, a+b-N[-1]], [a, b]))
    if T.startswith("Which expression is equivalent"): return "expr", P(M[0])
    if has("is equal to \\("): B, C2, w = [int(v) for v in re.findall(r"\d+", M[1])]+[int(re.match(r"\d+", M[2])[0])]; i, j = [int(v) for v in re.findall(r"(\d+)[xy]", M[0])]; assert w**i == B and w**j == C2; return Q(M[0].split("=")[1])
    if has("where \\(c\\) is a constant and"): e, d = P(M[0]), P(re.search(r"x \+ \d+(?=\}$)", M[0])[0]); return simplify(d*(e-P(M[1].split(r"+ \frac")[0])))
    if has("does not intersect the x-axis"): h, v = eval(M[0]); return "min", v
    if has("minimum value"): v = Q(M[1]); g = re.findall(r"f\((-?\d+)\)", T); y1 = Q(re.search(r"= (-?\d+)\\\)", T)[1]); h = (Q(g[0])+Q(g[1]))/2; A = (y1-v)/(Q(g[0])-h)**2; return A*(Q(g[2])-h)**2+v
    if has("sum of the zeros"): e = P(M[1].split("=")[1]); h = P(M[2].split("f(")[1][:-1]); return sum(roots(e.subs(x, h)))
    if has("f(x - "): h = N[0]; e = P(M[1].split("=")[1]); return e.subs(x, N[-1]+h)
    if has("models the number"): B, w = re.search(r"\((\d)\)\^\{(\d)t\}", T).groups(); per = {"minutes": 60, "months": 12, "hours": 24}[re.search(r"how many (\w+)", T)[1]]; assert T.rstrip("?").endswith(B); return Q(per, int(w))
    if has("ab^x"): i, yi, j, yj, z = [int(v) for v in re.findall(r"\d+", T)]; B = Q(yj, yi)**Q(1, j-i); return yi*B**(z-i)
    if has("greatest daily revenue"): return solve(diff(p*P(M[1]), p), p)[0]
    if has("periods in a row"): g = Q(re.search(r"\(([\d.]+)\)\^t", T)[1]); n = 3 if has("three") else 2; return (g**n-1)*100
    if has("no solution") and has("(kx"): e = expand(eq(M[0])); K = solve(e.coeff(x, 1), k)[0]; assert expand(e.subs(k, K)) != 0; return K
    if has("true for all values") and has("k + c"): e = Poly(eq(M[0].replace("+ kx", "+ k*x")), x).all_coeffs(); return sum(solve(e, [k, c]).values())
    if has("area of the triangle bounded"): m, X = P(M[1]), eval(M[2])[0]; return abs(X*(-m*X))/2
    if has("is linear, with"): v = re.findall(r"f\((-?\d+)\) = (-?\d+)", T); return (Q(v[1][1])-Q(v[0][1]))/(Q(v[1][0])-Q(v[0][0]))*N[-1]
    if has("crosses it on the x-axis"): e = eq(M[1]); X = solve(e.subs(y, 0), x)[0]; m = diff(solve(e, y)[0], x); return X/m
    if has("lie on the same line"): A = [z.strip("()").split(",") for z in M if z.startswith("(") and "k" not in z]; X3 = Q(re.search(r"\((-?\d+), k\)", T)[1]); (x0, y0), (x1, y1) = [(P(i), P(j)) for i, j in A]; return y0+(y1-y0)/(x1-x0)*(X3-x0)
    if has("downstream"): d, h1, h2 = N[:3]; return (d/h1-d/h2)/2
    if D and has("no solution"): e = [eq(z.replace("py", "p*y")) for z in D]; K = solve(e[0].coeff(x)*e[1].coeff(y)-e[1].coeff(x)*e[0].coeff(y), p)[0]; assert not solve([e[0], e[1].subs(p, K)], [x, y]); return K
    if D: v = solve([eq(z) for z in D], [x, y]); return P(M[-1]).subs(v)
    if has("greatest possible value of"): lo, e, hi = M[0].split(r"\le"); e = P(e); X = [solve(e-P(z), x)[0] for z in (lo, hi)]; return max(P(M[1]).subs(x, z) for z in X)
    if has("A manager must"): n, w1, w2, B = N; return min(z for z in range(int(n)+1) if w1*z+w2*(n-z) <= B)
    if has("is what percent of"): return (100-N[0])*(100+N[1])/100
    if has("the total number of members"): n, i, j, g = N; return solve(i*a+j*(n-a)-g*n, a)[0]
    if has("What value was removed"): n, m, n2, m2 = N; assert n2 == n-1; return n*m-n2*m2
    if has("median number"): L = sorted(v for v, w in f["rows"] for _ in range(w)); assert len(L) == N[0]; return Q(L[(len(L)-1)//2]+L[len(L)//2], 2)
    if has("results of a survey"): (_, A, _), (_, _, C) = f["rows"]; d = A/P(M[0])-A; return d/(d+C)
    if has("weight of the block"): return N[0]*N[1]*N[-1]**3
    if has("how many are there in all"): i, j, g, h, n = N; m = n*j/i; return n+m+m*h/g
    if has("line of best fit"): m = Q(re.search(r"y = ([\d.]+)x", T)[1]); X, Y = eval(re.search(r"\\\((\(\d+, \d+\))", T)[1]); d = Q(re.search(r"y-value is (\d+) (greater|less)", T)[1])*(1 if has("greater than the y") else -1); return Y-d+m*(N[-1]-X)
    if has("random sample"): n, tot, g, e = N[:4]; return "text", f"Between {tot*(g-e)/100} and {tot*(g+e)/100}"
    if has("length of the diameter"): e = eq(M[0]); C = {x: solve(diff(e, x), x)[0], y: solve(diff(e, y), y)[0]}; return 2*sqrt(-e.subs(C))
    if has("tangent to the circle"): (h, j), (X, Y) = eval(M[0]), eval(M[1]); return -Q(X-h, Y-j)
    if has("arc of the sector"): return 2*P(M[0])/N[0]
    if has("A chord"): return sqrt((N[0]/2)**2+N[1]**2)
    if has("quadrilateral"): i, j, A = [Q(v) for v in re.findall(r"(?:= |is )(\d+)", T)]; return A*((i+j)/i)**2-A
    if has("angle \\(OBC\\)"): return 90+Q(re.search(r"(\d+)\^\\circ", T)[1])/2
    if has("Two parallel lines"): e = [P(z.replace(r"^\circ", "")) for z in M]; X = solve(e[0]+e[1]-180, x)[0]; return max(z.subs(x, X) for z in e)
    if has("\\cos(("): e = [P(z) for z in re.findall(r"\(\((.+?)\)\^", T)]; return solve(e[0]+e[1]-90, x)[0]
    if has("length of \\(CD\\)"): i, j = N; return i*j/sqrt(i**2+j**2)
    if has("\\sin P"): return sqrt(1-P(re.search(r"\\frac\{\d+\}\{\d+\}", T)[0])**2)*N[-1]
    if has("How does the volume"): g = [1+(1 if w == "increased" else -1)*Q(v)/100 for w, v in re.findall(r"(increased|decreased) by (\d+)%", T)]; h = (g[0]**2*g[1]-1)*100; return "text", f"It {'increases' if h > 0 else 'decreases'} by {float(abs(h)):g}%"
    if has("cube B"): return sqrt(N[0]*N[1]/6)**3
    if has("inscribed"): return pi*N[0]**2-2*N[0]**2
    if has("melted"): return (N[0]/N[1])**3
    if has("A group sold"): n, V, i, j = N; return j*(V-i*n)/(j-i)
    if has("f(k +"): v = [Q(z) for z in re.findall(r"= (-?\d+)\\\)", T)]; d, e = [Q(z) for z in re.findall(r"f\(k \+ (\d+)\)", T)]; return v[0]+(v[1]-v[0])/d*e
    if T.startswith("If \\(") and has("+") and len(M) == 2 and "x" in M[1]: return P(M[1]).subs(x, solve(eq(M[0]), x)[0])
    if has("is translated"): h, d = [Q(z) for z in re.findall(r"translated (\d+) units? to the right and (\d+)", T)[0]]; return P(M[0].split("=")[1]).subs(x, -h)-d
    if has("scores on the first"): sc = [int(z) for z in re.search(r"tests are ([\d, ]+)\.", T)[1].split(",")]; k0, tot = N[0], N[1]; return tot*N[-2]-sum(sc)-100
    if has("positive solution"): return max(roots(eq(M[0])))
    if has("greatest solution"): return max(roots(eq(M[0])))
    if has("intersect at two points"): R = solve(P(M[0].split("=")[1])-P(M[1].split("=")[1]), x); return simplify(sum(R))
    if has("is halved every"): A0, h, A1 = N; return h*log(A0/A1, 2)
    if has("f(g("): f1, g1 = P(M[2].split("=")[1]), P(M[3].split("=")[1]); return f1.subs(x, g1.subs(x, N[-1]))
    if has("greatest height"): e = P(M[0].split("=")[1]); return e.subs(t, solve(diff(e, t), t)[0])
    if has("the remainder is"): e = P(M[1].split("=")[1].replace("+ d", "")); return Q(re.search(r"remainder is \\\((-?\d+)", T)[1])-e.subs(x, Q(re.search(r"by \\\(x - (\d+)", T)[1]))
    if has("(x - h)^2 + k"): e = P(M[0]); return e.subs(x, solve(diff(e, x), x)[0])
    if has("sales tax"): d, z, f1 = N; return f1/((100-d)*(100+z)/10000)
    if has("is what percent less than"): return 100-10000/(100+N[0])
    if has("average speed for the whole trip"): return 2*N[0]*N[1]/(N[0]+N[1])
    if has("gallons per hour"): V, i, j = N; return V/(i-j/60)
    if has("combined with those"): i, m1, j, n, m = N; return (n*m-i*m1)/j
    if has("bag holds"): p0, p1 = P(M[0]), P(M[1]); return solve(p0*N[0]+k-p1*(N[0]+k), k)[0]
    if has("biologist marks"): return N[0]*N[1]/N[2]
    if has("radians"): return P(M[0])*N[0]**2/2
    if has("angle \\(BOC\\)"): return 2*Q(re.search(r"(\d+)\^\\circ", T)[1])
    if has("angles of a triangle"): e = [P(z.replace(r"^\circ", "")) for z in M]; X = solve(sum(e)-180, x)[0]; return max(z.subs(x, X) for z in e)
    if has("regular polygon"): return 360/(180-N[0])
    if has("equilateral"): return sqrt(3)/2*sqrt(4*P(M[0])/sqrt(3))
    if has("\\tan"): return sqrt(N[1]**2-N[0]**2)/N[0]
    if has("solid ball"): return Q(4, 3)*N[1]**3/N[0]**2
    if has("trapezoid"): i, j, h = N; return (i+j)/2*sqrt(h**2-((j-i)/2)**2)
    raise ValueError(T)
bad = []
for q in QS:
    try: v = ans(q)
    except Exception as e: bad.append((q['id'], repr(e)[:90], q['q'][:60])); continue
    if "choices" not in q: ok = all(Q(z) == v for z in q["answer"])
    elif isinstance(v, tuple):
        kind, w = v; C = q["choices"]
        if kind == "pair": hit = [i for i, z in enumerate(C) if sorted(Q(n) for n in re.findall(r"\\\((\d+)\\\)", z)) == w]
        if kind == "expr": hit = [i for i, z in enumerate(C) if all(abs(N(P(z).subs(x, n)-w.subs(x, n))) < 1e-9 for n in (20, 31))]
        if kind == "min": hit = [i for i, z in enumerate(C) if P(z) > w]
        if kind == "text": hit = [i for i, z in enumerate(C) if z == w]
        if kind == "point": hit = [i for i, z in enumerate(C) if (lambda X, Y: Y > w[0].subs(x, X) and Y <= w[1].subs(x, X))(*eval(z[2:-2]))]
        if kind == "set": hit = [i for i, z in enumerate(C) if sorted(int(v) for v in re.findall(r"-?\d+", z)) == w]
        if kind == "factor": hit = [i for i, z in enumerate(C) if w.subs(x, solve(P(z), x)[0]) == 0]
        if kind == "rows": hit = [i for i, z in enumerate(C) if all(P(z.split("=")[1]).subs(x, X) == Y for X, Y in w)]
        if kind == "ends": hit = [i for i, z in enumerate(C) if all(eq(z[2:-2]).subs({x: X, y: Y}) == 0 for X, Y in w) and eq(z[2:-2]).subs({x: Q(w[0][0]+w[1][0], 2), y: Q(w[0][1]+w[1][1], 2)}) == -Q((w[0][0]-w[1][0])**2+(w[0][1]-w[1][1])**2, 4)]
        if kind == "formula":      # put numbers in, and see which rearranged formula gives the number back
            S_ = {v: symbols(v, positive=True) for v in "TSVEmpabn"}; X = {"T": 0, "S": 0, "V": 0, "E": 5, "m": 7, "p": 3, "a": 2, "b": 11, "n": 13}
            def F_(z): z = re.sub(r"\\sqrt\{(\\frac\{.+?\}\{.+?\})\}", r"sqrt(\1)", z); z = re.sub(r"\\frac\{(.+?)\}\{(.+?)\}", r"((\1)/(\2))", z).replace("^", "**"); z = re.sub(r"(?<=[0-9A-Zmpabn)])(?=[A-Zmpabn(])", "*", z.replace("sqrt", "@")).replace("@", "sqrt"); return sympify(z, locals=S_)
            L, G = w.split(" = "); X[L] = F_(G).subs({S_[v]: n for v, n in X.items()}); hit = [i for i, z in enumerate(C) if (lambda a, b: simplify(F_(b).subs({S_[v]: n for v, n in X.items()})-X[a]) == 0)(*z[2:-2].split(" = "))]
        ok = hit == [q["answer"]]
    else: ok = [i for i, z in enumerate(q["choices"]) if simplify(P(z)-v) == 0] == [q["answer"]]
    if not ok: bad.append((q["id"], v, q["answer"]))
print(len(QS), "solved,", len(bad), "differ", bad[:20])
assert not bad
