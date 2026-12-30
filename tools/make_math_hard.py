"""Write questions mh-001 onward into js/data/q-math-hard.js: hard and expert Math, 60 patterns, eight of each.
Run: python3 tools/make_math_hard.py  Helpers and the shape of a pattern come from make_game_math.py.
Every pattern works its answer out one way and checks it a second way (ok), mostly by trying all values.
A grid pattern returns question, answer, trap, explanation, ok."""
import json, re
from math import sqrt as rt
from pathlib import Path
exec(Path(__file__).with_name("make_game_math.py").read_text().split("# ---------- easy")[0])
R.seed(20261230)
sg = lambda: pick(-1, 1)
near = lambda a, b: abs(float(a)-float(b)) < 1e-7
def q2(a, b, c, x="x"):                                   # ax^2 + bx + c, leaving out zero terms
    s = cx(a, x+"^2")
    if b: s += (" + " if b > 0 else " - ")+cx(abs(b), x)
    return s+(f" {pl(c)}" if c else "")
def li(a, b, x="x"): return cx(a, x)+(f" {pl(b)}" if b else "")
def sq(v): return v >= 0 and isqrt(v)**2 == v

# ---------- nonlinear equations
@t('nonlinear-equations', 'hard')
def reciprocals():
    a, b, c = ri(2, 6), sg()*ri(3, 17), sg()*ri(2, 13); D = b*b-4*a*c
    ok = D > 0 and not sq(D) and gcd(gcd(a, b), c) == 1
    if ok: r, s = (-b+rt(D))/(2*a), (-b-rt(D))/(2*a); ok = near(1/r+1/s, F(-b, c))
    return rf"The solutions to \({q2(a,b,c)} = 0\) are \(r\) and \(s\). What is the value of \(\frac{{1}}{{r}} + \frac{{1}}{{s}}\)?", F(-b, c), [(F(b, c), "The sum of the solutions is the opposite of the x-coefficient over the leading coefficient. The minus sign was lost."), (F(-c, b), "Upside down. Adding the fractions gives the sum over the product."), (F(-b, a), r"This is \(r + s\), the sum of the solutions, not of their reciprocals.")], rf"Add the fractions: \(\frac{{1}}{{r}} + \frac{{1}}{{s}} = \frac{{r+s}}{{rs}}\). Here \(r + s = {n(F(-b,a))}\) and \(rs = {n(F(c,a))}\), so the value is \({n(F(-b,c))}\).", ok
@t('nonlinear-equations', 'expert', True)
def sumsquares():
    b, c = sg()*ri(3, 15), sg()*ri(1, 20); D = b*b-4*c; ok = D > 0 and not sq(D)
    if ok: r, s = (-b+rt(D))/2, (-b-rt(D))/2; ok = near(r*r+s*s, b*b-2*c)
    return rf"The equation \({q2(1,b,c)} = 0\) has two distinct real solutions, \(p\) and \(q\). What is the value of \(p^2 + q^2\)?", b*b-2*c, rf"Entering \({b*b}\). That is \((p+q)^2\), which also contains \(2pq\).", rf"The solutions add to \({-b}\) and multiply to \({c}\). Since \((p+q)^2 = p^2 + 2pq + q^2\), \(p^2 + q^2 = ({-b})^2 - 2({c}) = {b*b-2*c}\).", ok
@t('nonlinear-equations', 'hard')
def nosol():
    a, c = pick((1, 9), (1, 16), (1, 25), (1, 36), (4, 9), (4, 25), (9, 4), (2, 18), (3, 12), (2, 32), (5, 20), (1, 49)); k = 2*isqrt(a*c)-1; v = pick('b', 'k', 'n', 'p')
    return rf"In the equation \({cx(a,'x^2')} + {v}x + {c} = 0\), \({v}\) is an integer. If the equation has no real solutions, what is the greatest possible value of \({v}\)?", k, [(k+1, rf"With this value the discriminant is 0, so there is one real solution."), (4*a*c-1, rf"Compared \({v}\) with \({4*a*c}\). It is \({v}^2\) that must be less than \({4*a*c}\)."), (-k, "This is the least possible value, not the greatest.")], rf"No real solutions means \({v}^2 - 4({a})({c}) < 0\), so \({v}^2 < {4*a*c}\) and \(-{k+1} < {v} < {k+1}\). The greatest integer is {k}.", max(z for z in range(-200, 200) if z*z < 4*a*c) == k
@t('nonlinear-equations', 'hard')
def extraneous():
    s, u = ri(4, 13), ri(1, 6); c = ri(u+1, s-1) if s-1 > u else 99; a = s+u-2*c; b = c*c-s*u
    ok = c < 50 and a > 0 and a*u+b == (c-u)**2 and [z for z in range(-60, 90) if a*z+b >= 0 and z >= c and a*z+b == (z-c)**2] == [s]
    return rf"What is the solution to \(\sqrt{{{li(a,b)}}} = x - {c}\)?", s, [(u, rf"This solves the squared equation, but it makes the right side \({u-c}\), and a square root is never negative."), (s+u, "This is the sum of the two solutions of the squared equation, and one of those does not work in the original."), (s-c, rf"This is the value of \(x - {c}\), not of \(x\).")], rf"Square both sides: \({li(a,b)} = x^2 - {2*c}x + {c*c}\), so \({q2(1,-(s+u),s*u)} = 0\) and \(x = {s}\) or \(x = {u}\). With \(x = {u}\) the right side is negative, so only \(x = {s}\) works.", ok
@t('nonlinear-equations', 'expert')
def absline():
    a, b, m_ = ri(2, 12), ri(1, 15), pick(2, 3)
    # |x - a| = m x - b : case x>=a: x = (b-a)/(m-1); case x<a: x=(a+b)/(m+1)
    x1, x2 = F(b-a, m_-1), F(a+b, m_+1); real = [z for z in {x1, x2} if abs(z-a) == m_*z-b]
    ok = len(real) == 1 and real[0] == x2 and x1 != x2 and x2.denominator == 1
    return rf"What is the solution to \(|x - {a}| = {m_}x - {b}\)?", x2, [(x1, rf"This comes from \(x - {a} = {m_}x - {b}\), but it makes the right side \({n(m_*x1-b)}\). An absolute value is never negative."), (x1+x2, "This is the sum of the answers from both cases, but one case gives a value that does not work."), (-x2, "The sign is reversed.")], rf"If \(x - {a} = {m_}x - {b}\), then \(x = {n(x1)}\), which makes the right side negative, so it is rejected. If \(x - {a} = -({m_}x - {b})\), then \({m_+1}x = {a+b}\) and \(x = {n(x2)}\).", ok
@t('nonlinear-equations', 'hard', True)
def symmetric():
    x, y = ri(2, 14), ri(2, 14); s, p = x+y, x*y
    return rf"If \(x + y = {s}\) and \(xy = {p}\), what is the value of \(x^2 + y^2\)?", s*s-2*p, rf"Entering \({s*s}\). Squaring the sum also gives \(2xy\).", rf"\((x+y)^2 = x^2 + 2xy + y^2\), so \(x^2 + y^2 = {s}^2 - 2({p}) = {s*s} - {2*p} = {s*s-2*p}\).", x != y and x*x+y*y == s*s-2*p
@t('nonlinear-equations', 'hard')
def parabline():
    a, h, k, d = ri(2, 4), ri(1, 7), ri(1, 9), ri(1, 5); y = k+a*d*d
    return rf"In the xy-plane, the graph of \(y = {cx(a,f'(x - {h})^2')} + {k}\) intersects the line \(y = {y}\) at two points. What is the distance between the two points?", 2*d, [(d, "This is the distance from one point to the axis of symmetry. The points are twice as far apart."), (2*h, "This is the sum of the x-coordinates of the two points."), (a*d*d, rf"This is \({y} - {k}\), the height of the line above the vertex.")], rf"Set them equal: \({cx(a,f'(x - {h})^2')} = {a*d*d}\), so \((x - {h})^2 = {d*d}\) and \(x = {h} \pm {d}\). The points are \(2({d}) = {2*d}\) apart.", (lambda z: len(z) == 2 and z[1]-z[0] == 2*d)([x for x in range(-20, 40) if a*(x-h)**2+k == y])
@t('nonlinear-equations', 'expert')
def workrate():
    a, b, c_ = pick((3, 6, 2), (4, 12, 3), (6, 12, 4), (5, 20, 4), (6, 30, 5), (10, 15, 6), (12, 24, 8), (8, 24, 6), (10, 40, 8), (12, 36, 9), (15, 30, 10), (14, 35, 10)); w = pick('fill a pool', 'print an order of posters', 'sort a delivery of mail', 'plow a field', 'paint a hall'); d = b-a; m1, m2 = 'Machine A', 'machine B'
    return rf"{m1} takes {d} hours longer than {m2} to {w}. Working together at these constant rates, the machines take {c_} hours. How many hours does {m1.replace('Machine','machine')} take working alone?", b, [(a, "This is the time for machine B, the faster one."), (c_+d, "Added the difference to the time together, but the time together is not the time of machine B."), (a+b, "This is the sum of the two times.")], rf"Let machine B take \(t\) hours. Then \(\frac{{1}}{{t}} + \frac{{1}}{{t+{d}}} = \frac{{1}}{{{c_}}}\), which gives \({q2(1,d-2*c_,-c_*d,'t')} = 0\). The positive solution is \(t = {a}\), so machine A takes \({a} + {d} = {b}\) hours.", F(1, a)+F(1, b) == F(1, c_) and [z for z in range(1, 200) if z*z+(d-2*c_)*z-c_*d == 0] == [a]
@t('nonlinear-equations', 'hard')
def substitution():
    p, q = ri(1, 9), ri(2, 9); h = ri(1, 8); r1, r2 = p+h, -q+h
    return rf"If \((x - {h})^2 {pl(q-p)}(x - {h}) - {p*q} = 0\) and \(x > {h}\), what is the value of \(x\)?", r1, [(p, rf"This is the value of \(x - {h}\)."), (q+h, rf"The other solution for \(x - {h}\) is \(-{q}\), which does not fit \(x > {h}\)."), (p-h, f"Subtracted {h} instead of adding it.")], rf"Treat \(x - {h}\) as one quantity \(u\): \(u^2 {pl(q-p)}u - {p*q} = (u - {p})(u + {q}) = 0\). Since \(x > {h}\), \(u\) is positive, so \(u = {p}\) and \(x = {p+h}\).", abs(q-p) > 1 and [z for z in range(h+1, 100) if (z-h)**2+(q-p)*(z-h)-p*q == 0] == [r1]
# ---------- equivalent expressions
@t('equivalent-expressions', 'expert')
def twovalues():
    P, (a, b) = pick((12, (3, 4)), (6, (2, 3)), (20, (4, 5)), (10, (2, 5)), (14, (2, 7)), (15, (3, 5)), (18, (3, 6)), (28, (4, 7)), (21, (3, 7))); u, v = ri(1, 7), ri(2, 9); k1, k2 = a*v+b*u, b*v+a*u; lo, hi = sorted((k1, k2)); fmt = lambda s, l: rf"\({s}\) and \({l}\)"
    ok = u != v and sorted({x*v+y*u for x in range(1, a+b) for y in [a+b-x] if x*y == P}) == [lo, hi]
    return rf"The equation \((ax + {u})(bx + {v}) = {P}x^2 + kx + {u*v}\) is true for all values of \(x\), where \(a\), \(b\), and \(k\) are constants. If \(a + b = {a+b}\), what are the two possible values of \(k\)?", fmt(lo, hi), [(fmt(a, b), r"These are the possible values of \(a\) and \(b\), not of \(k\)."), (fmt(a*u*v, b*u*v), rf"The constant \({u*v}\) does not multiply the x-terms. Each x-term uses only one of \({u}\) and \({v}\)."), (fmt(*sorted((a*v, b*u))), r"These are the two products that are added to make one value of \(k\).")], rf"Matching \(x^2\) gives \(ab = {P}\), and \(a + b = {a+b}\), so \(a\) and \(b\) are {a} and {b} in some order. Matching \(x\) gives \(k = {v}a + {u}b\), which is \({v}({a}) + {u}({b}) = {k1}\) or \({v}({b}) + {u}({a}) = {k2}\).", ok
@t('equivalent-expressions', 'hard')
def combinefrac():
    a, b, p, q = ri(2, 9), ri(2, 9), ri(1, 7), ri(1, 7); N = a*q-b*p; f = lambda A, B: rf"\(\frac{{{li(A,B)}}}{{(x - {p})(x + {q})}}\)"
    ok = N != 0 and p != q and all(F(a, z-p)+F(b, z+q) == F((a+b)*z+N, (z-p)*(z+q)) for z in range(20, 30))
    return rf"Which expression is equivalent to \(\frac{{{a}}}{{x - {p}}} + \frac{{{b}}}{{x + {q}}}\), where \(x > {p}\)?", f(a+b, N), [(rf"\(\frac{{{a+b}}}{{(x - {p})(x + {q})}}\)", "Added the numerators without first giving the fractions a common denominator."), (f(a+b, a*q+b*p), rf"\({b}(x - {p})\) gives \(-{b*p}\), not \(+{b*p}\)."), (f(a+b, b*q-a*p), "Multiplied each numerator by its own denominator. It must be multiplied by the other one.")], rf"Use the common denominator: \({a}(x + {q}) + {b}(x - {p}) = {a+b}x {pl(a*q)} - {b*p} = {li(a+b,N)}\).", ok and b*q-a*p != 0
@t('equivalent-expressions', 'hard')
def radicals():
    n1, d1 = pick((2, 3), (1, 3), (3, 4), (2, 5), (3, 5), (1, 4)); n2, d2 = pick((1, 2), (3, 2), (5, 2), (5, 6), (1, 6)); s = F(n1, d1)+F(n2, d2)
    rad = lambda a, b: rf"\sqrt{{x{'^'+str(a) if a > 1 else ''}}}" if b == 2 else rf"\sqrt[{b}]{{x{'^'+str(a) if a > 1 else ''}}}"
    e = lambda v: rf"\(x^{{{n(v)}}}\)"
    return rf"Which expression is equivalent to \({rad(n1,d1)} \cdot {rad(n2,d2)}\), where \(x > 0\)?", e(s), [(e(F(n1, d1)*F(n2, d2)), "Multiplied the exponents. When powers with the same base are multiplied, the exponents are added."), (e(F(n1+n2, d1+d2)), "Added the numerators and the denominators separately. Fractions need a common denominator."), (e(F(d1, n1)+F(d2, n2)), "Turned the exponents upside down. The number on the root is the denominator.")], rf"Write each root as a power: \(x^{{{n(F(n1,d1))}}} \cdot x^{{{n(F(n2,d2))}}}\). Add the exponents: \({n(F(n1,d1))} + {n(F(n2,d2))} = {n(s)}\).", near((64**n1)**(1/d1)*(64**n2)**(1/d2)/64**float(s), 1)
@t('equivalent-expressions', 'hard', True)
def powers():
    b, i, j = pick((2, 2, 3), (2, 3, 2), (3, 2, 3), (2, 4, 3), (5, 2, 3), (3, 3, 2), (2, 5, 2), (2, 3, 4)); u, v = ri(2, 6), ri(2, 6); N = i*u-j*v
    # b^i to the x over b^j to the y, with i x - j y = N
    return rf"If \({i}x - {j}y = {N}\), the expression \(\frac{{{b**i}^x}}{{{b**j}^y}}\) is equal to \({b}^n\), where \(n\) is a constant. What is the value of \(n\)?", N, rf"Subtracting \(x\) and \(y\) without writing both numbers as powers of {b} first.", rf"\({b**i} = {b}^{i}\) and \({b**j} = {b}^{j}\), so the expression is \(\frac{{{b}^{{{i}x}}}}{{{b}^{{{j}y}}}} = {b}^{{{i}x - {j}y}} = {b}^{{{N}}}\).", 0 < abs(N) and F((b**i)**u, (b**j)**v) == F(b)**N
@t('equivalent-expressions', 'hard', True)
def divide():
    p, a, b = ri(2, 5), ri(2, 9), ri(2, 9); r = sg()*ri(1, 12); d = ri(1, 6)     # (p x + a)(x + d) + r over (x + d)
    B, C = p*d+a, a*d+r
    return rf"The expression \(\frac{{{q2(p,B,C)}}}{{x + {d}}}\) is equivalent to \({p}x + {a} + \frac{{c}}{{x + {d}}}\), where \(c\) is a constant and \(x > 0\). What is the value of \(c\)?", r, rf"Entering \({C}\), the constant in the numerator. Part of it, \({a*d}\), belongs to \(({p}x + {a})(x + {d})\).", rf"\(({p}x + {a})(x + {d}) = {q2(p,B,a*d)}\). The numerator is \({q2(p,B,C)}\), so \(c = {C} - {a*d} = {r}\).", C != 0 and all(F(p*z*z+B*z+C, z+d) == p*z+a+F(r, z+d) for z in range(1, 9))
# ---------- nonlinear functions
@t('nonlinear-functions', 'expert')
def noxint():
    h, k = ri(2, 7), ri(3, 20); good = k+ri(1, 9); ok = True
    return rf"In the xy-plane, a parabola has vertex \(({h}, {k})\) and does not intersect the x-axis. The equation of the parabola is \(y = ax^2 + bx + c\), where \(a\), \(b\), and \(c\) are constants. Which of the following could be the value of \(a + b + c\)?", good, [(k, rf"\(a + b + c\) is the value of \(y\) at \(x = 1\). Only the vertex, at \(x = {h}\), has this y-coordinate."), (k-ri(1, k-1), rf"This is below the vertex, but the parabola opens upward, so {k} is its least y-coordinate."), (-ri(1, 9), "A negative value would put a point of the parabola below the x-axis, and the parabola never crosses it.")], rf"At \(x = 1\), \(y = a + b + c\). The vertex is above the x-axis and the parabola never meets the axis, so it opens upward and {k} is its least value. Since \(x = 1\) is not the vertex, \(a + b + c > {k}\), and only {good} fits.", F(good-k, (1-h)**2) > 0
@t('nonlinear-functions', 'hard')
def equalvalues():
    p, d, a, k = sg()*ri(1, 5), ri(1, 4), ri(1, 4), sg()*ri(2, 12); q = p+2*d; h = p+d; x = h+pick(-1, 1)*ri(d+1, d+3); v = a*(x-h)**2+k; y = a*d*d+k
    return rf"The quadratic function \(f\) has a minimum value of \({k}\), and \(f({p}) = f({q}) = {y}\). What is the value of \(f({x})\)?", v, [(a*(x-p)**2+k, rf"Measured the distance from \({p}\). It must be measured from the vertex, at \(x = {h}\)."), (a*(x-h)**2, rf"Left out the minimum value, \({k}\)."), (abs(x-h)*a+k, "Did not square the distance from the vertex.")], rf"Equal values mean the vertex is halfway, at \(x = {h}\). So \(f(x) = a(x {pl(-h)})^2 {pl(k)}\). From \(f({p}) = {y}\), \({d*d}a = {a*d*d}\) and \(a = {a}\). Then \(f({x}) = {cx(a,f'({x-h})^2')} {pl(k)} = {v}\).", h != 0 and abs(x-h) > 1 and a*(p-h)**2+k == y == a*(q-h)**2+k
@t('nonlinear-functions', 'hard')
def shiftedzeros():
    a, b, h = ri(2, 9), ri(1, 8), ri(2, 7); S = (a+h)+(-b+h)
    return rf"The function \(f\) is defined by \(f(x) = (x - {a})(x + {b})\), and \(g(x) = f(x - {h})\). What is the sum of the zeros of \(g\)?", S, [(a-b, r"This is the sum of the zeros of \(f\). Each zero of \(g\) is moved."), (a-b-2*h, rf"Moved the graph left. Replacing \(x\) with \(x - {h}\) moves it {h} units to the right."), (a-b+h, "Moved only one of the two zeros.")], rf"\(f\) is 0 at \({a}\) and \(-{b}\). The graph of \(g\) is the graph of \(f\) moved right {h}, so its zeros are \({a+h}\) and \({h-b}\), and their sum is \({S}\).", sum(z for z in range(-50, 50) if (z-h-a)*(z-h+b) == 0) == S and a != b
@t('nonlinear-functions', 'expert', True)
def inputshift():
    h, b, c, k = ri(2, 6), sg()*ri(1, 6), sg()*ri(1, 12), ri(1, 6); x = k+h; v = x*x+b*x+c
    return rf"For the function \(f\), \(f(x - {h}) = {q2(1,b,c)}\) for all values of \(x\). What is the value of \(f({k})\)?", v, rf"Entering \({k*k+b*k+c}\), from replacing \(x\) with {k}. That gives \(f({k-h})\).", rf"\(f({k})\) needs \(x - {h} = {k}\), so \(x = {x}\). Then \(f({k}) = {x}^2 {pl(b*x)} {pl(c)} = {v}\).", (lambda f: f(k) == v and f(k-h) == k*k+b*k+c)(lambda u: (u+h)**2+b*(u+h)+c)
@t('nonlinear-functions', 'hard')
def ratechange():
    who, unit, sub = pick(('bacteria in a sample', 'hours', 'minutes'), ('users of an app', 'years', 'months'), ('cells in a culture', 'days', 'hours')); per = {'minutes': 60, 'months': 12, 'hours': 24}[sub]; k = pick(2, 3, 4, 6); a, b = ri(11, 95)*10, pick(2, 3); one = unit[:-1]; T_ = F(per, k)
    return rf"The function \(P(t) = {a}({b})^{{{k}t}}\) models the number of {who} after \(t\) {unit}. According to the model, how many {sub} does it take for the number to be multiplied by {b}?", T_, [(per*k, rf"Multiplied {per} by {k}. The exponent rises by {k} in one {one}, so each step takes less time, not more."), (k, rf"This is how many times the number is multiplied by {b} in one {one}."), (per, rf"In one {one}, the number is multiplied by \({b}^{k} = {b**k}\).")], rf"The number is multiplied by {b} each time \({k}t\) rises by 1, which takes \(\frac{{1}}{{{k}}}\) of one {one}. That is \(\frac{{{per}}}{{{k}}} = {n(T_)}\) {sub}.", near(a*b**(k*float(T_/per)), a*b)
@t('nonlinear-functions', 'hard', True)
def expoints():
    a, b = ri(2, 12), pick(2, 3, 4, 5); i = ri(1, 2); j = i+2; x = j+1
    return rf"The function \(f\) is defined by \(f(x) = ab^x\), where \(a\) and \(b\) are positive constants. If \(f({i}) = {a*b**i}\) and \(f({j}) = {a*b**j}\), what is the value of \(f({x})\)?", a*b**x, rf"Entering \({a*b**j*b*b}\). From \(f({i})\) to \(f({j})\) the value is multiplied by \(b^2 = {b*b}\), but one more step multiplies by \(b = {b}\).", rf"\(\frac{{f({j})}}{{f({i})}} = b^2 = {b*b}\), so \(b = {b}\). One more step gives \(f({x}) = {a*b**j}({b}) = {a*b**x}\).", F(a*b**j, a*b**i) == b*b
@t('nonlinear-functions', 'hard')
def revenue():
    c = ri(2, 9); p = ri(6, 20); a = 2*c*p; w = pick('tickets', 'candles', 'notebooks', 'plants', 'umbrellas')
    return rf"When a shop charges \(p\) dollars for each item, it sells \({a} - {c}p\) {w} per day. What price, in dollars, gives the greatest daily revenue?", p, [(2*p, "At this price nothing is sold, so the revenue is 0."), (a-c*p, f"This is the number of {w} sold at the best price."), (c*p*p, "This is the greatest daily revenue, in dollars.")], rf"Revenue is \(p({a} - {c}p)\), which is 0 at \(p = 0\) and at \(p = {2*p}\). A parabola that opens downward has its greatest value halfway between its zeros, at \(p = {p}\).", max(range(0, 2*p+1), key=lambda z: z*(a-c*z)) == p and len({p, 2*p, a-c*p, c*p*p}) == 4
@t('nonlinear-functions', 'hard')
def compoundrate():
    r, k = pick((10, 2), (20, 2), (30, 2), (40, 2), (50, 2), (10, 3), (20, 3)); a = ri(12, 90)*100; what, by = pick(('investment, in dollars', 'year'), ('population of a town', 'decade'), ('number of subscribers', 'month')); g = (1+F(r, 100))**k; p = (g-1)*100
    f = lambda v: rf"\({float(v):g}\%\)"
    return rf"The function \(V(t) = {n(a)}({1+r/100:g})^t\) gives the value of a quantity after \(t\) periods of equal length. By what percent does the quantity increase over any {['','','two','three'][k]} periods in a row?", f(p), [(f(r*k), f"Added {r}% {['','','twice','three times'][k]}. Each increase is taken of a larger amount than the one before."), (f(r), "This is the increase over one period."), (f(g*100), "This is the final amount as a percent of the starting amount. The increase is 100 less.")], rf"Over {['','','two','three'][k]} periods the quantity is multiplied by \({1+r/100:g}^{k} = {float(g):g}\), an increase of \({float(p):g}\%\).", F(a)*g-a == a*p/100
# ---------- algebra
@t('linear-one-var', 'hard')
def nosolk():
    a, b, c, d = ri(2, 6), ri(2, 9), ri(2, 9), ri(1, 9); k = F(c, a)
    return rf"In the equation \({a}(kx - {b}) = {c}x + {d}\), \(k\) is a constant. If the equation has no solution, what is the value of \(k\)?", k, [(c, rf"The {a} outside the parentheses multiplies \(k\), so \({a}k = {c}\)."), (F(a, c), "Upside down."), (-F(d, b), "Matched the constants. For no solution, the x-coefficients must match and the constants must not.")], rf"Expand: \({a}kx - {a*b} = {c}x + {d}\). There is no solution when the x-coefficients are equal and the constants are not: \({a}k = {c}\), so \(k = {n(k)}\). The constants, \(-{a*b}\) and \({d}\), are different.", k != 1 and a*k == c and -a*b != d
@t('linear-one-var', 'expert', True)
def allsol():
    a, b, m_, q = ri(2, 6), ri(2, 7), ri(2, 9), ri(2, 9); k = a*b-m_; c = F(a*q, 1)
    return rf"In the equation \({a}({b}x + {q}) = {m_}x + kx + c\), \(k\) and \(c\) are constants. If the equation is true for all values of \(x\), what is the value of \(k + c\)?", k+c, rf"Entering \({a*b+a*q}\), which uses \({a*b}\) for \(k\) and forgets the \({m_}x\) that is already on the right side.", rf"Expand: \({a*b}x + {a*q} = ({m_} + k)x + c\). Both parts must match: \(k = {a*b} - {m_} = {k}\) and \(c = {a*q}\), so \(k + c = {k+c}\).", k > 0 and all(a*(b*z+q) == m_*z+k*z+c for z in range(9))
@t('linear-functions', 'hard')
def areaaxes():
    p, q = ri(2, 12), ri(2, 12); m_ = F(-q, p); A = F(p*q, 2); x1 = pick(1, 2, -1, 3); y1 = q+m_*x1; x2 = -x1*2
    y2 = q+m_*x2; ok = p != q and p*q % 2 == 0 and gcd(p, q) == 1 and x1 != p and p > 2
    return rf"In the xy-plane, line \(\ell\) has slope \({n(m_)}\) and passes through the point \(({p}, 0)\). What is the area of the triangle bounded by line \(\ell\), the x-axis, and the y-axis?", A, [(p*q, "This is the area of a rectangle. A triangle has half of it."), (F(p*p, 2), rf"Used {p} for both legs. The y-intercept is \({q}\)."), (F(p+q, 2), "Added the legs instead of multiplying them.")], rf"The line reaches the y-axis at \(y = 0 - ({n(m_)})({p}) = {q}\). The legs of the right triangle are {p} and {q}, so its area is \(\frac{{1}}{{2}}({p})({q}) = {n(A)}\).", ok and near(sum((q+float(m_)*(i+.5)*p/1000)*p/1000 for i in range(1000)), A)
@t('linear-functions', 'expert')
def stepchange():
    a, b, k = pick(-1, 1)*F(ri(1, 9), pick(1, 2, 3, 4)), ri(-9, 9), ri(2, 9); x1 = ri(-4, 4); x2 = x1+a.denominator*ri(1, 3); y1, y2 = a*x1+b, a*x2+b; v = a*k
    return rf"The function \(f\) is linear, with \(f({x1}) = {n(y1)}\) and \(f({x2}) = {n(y2)}\). What is the value of \(f(c + {k}) - f(c)\), where \(c\) is a constant?", v, [(k, "This is the change in the input. Multiply it by the slope."), (a, f"This is the change in \\(f\\) for each 1 unit, but the input changes by {k}."), (-v, "The sign is reversed. Subtract the points in the same order in both parts of the slope.")], rf"The slope is \(\frac{{{n(y2)} - ({n(y1)})}}{{{x2} - ({x1})}} = {n(a)}\). When the input rises by {k}, \(f\) changes by \({k}({n(a)}) = {n(v)}\), whatever \(c\) is.", y1.denominator == 1 and y2.denominator == 1 and x2-x1 != 0 and y1 != y2 and (y2-y1)/(x2-x1)*k == v
@t('linear-two-var', 'hard')
def perpint():
    a, b = ri(2, 7), ri(2, 7); k = ri(1, 4); c = a*b*k; xi = b*k; m_ = F(b, a); yi = -m_*xi
    return rf"In the xy-plane, line \(p\) is the graph of \({a}x + {b}y = {c}\). Line \(q\) is perpendicular to line \(p\) and crosses it on the x-axis. What is the y-intercept of line \(q\)? (Give the y-coordinate.)", yi, [(-yi, r"The slope of line \(q\) is positive, so the line is below the x-axis at \(x = 0\)."), (F(a*xi, b), r"This is the y-intercept of line \(p\)."), (-F(a*xi, b), r"Used the slope of line \(p\) with only its sign changed. A perpendicular slope is also turned upside down.")], rf"Line \(p\) has slope \({n(F(-a,b))}\) and crosses the x-axis at \(({xi}, 0)\). So line \(q\) has slope \({n(m_)}\) and its y-intercept is \(0 - {n(m_)}({xi}) = {n(yi)}\).", gcd(a, b) == 1 and F(-a, b)*m_ == -1 and m_*xi+yi == 0
@t('linear-two-var', 'hard', True)
def collinear():
    m_ = F(sg()*ri(1, 5), pick(1, 2, 3)); d = m_.denominator; x0, y0 = ri(-5, 5), ri(-6, 6); x1, x2 = x0+d*ri(1, 3), x0+d*ri(4, 7); y1, y2 = y0+m_*(x1-x0), y0+m_*(x2-x0)
    return rf"In the xy-plane, the points \(({x0}, {y0})\), \(({x1}, {n(y1)})\), and \(({x2}, k)\) lie on the same line. What is the value of \(k\)?", y2, rf"Adding the change from the first point to the second again. The steps in \(x\) are \({x1-x0}\) and \({x2-x1}\), which need not be equal.", rf"The slope is \(\frac{{{n(y1)} - ({y0})}}{{{x1} - ({x0})}} = {n(m_)}\). From \(x = {x1}\) to \(x = {x2}\) is \({x2-x1}\), so \(k = {n(y1)} + ({x2-x1})({n(m_)}) = {n(y2)}\).", x1-x0 != x2-x1 and (y2-y0)*(x1-x0) == (y1-y0)*(x2-x0)
@t('systems', 'hard')
def boat():
    b, c, t1 = ri(6, 20), ri(1, 5), ri(2, 5); d = (b+c)*t1; t2 = F(d, b-c); ok = t2.denominator == 1 and b-c > 1 and t2 != t1
    return rf"A boat travels {d} kilometers downstream in {t1} hours and returns the same distance upstream in {n(t2)} hours. The boat's speed in still water and the speed of the current are constant. What is the speed of the current, in kilometers per hour?", c, [(b, "This is the speed of the boat in still water."), (2*c, "This is the difference of the two speeds. The current adds in one direction and subtracts in the other, so halve it."), (b-c, "This is the speed upstream.")], rf"Downstream the speed is \(\frac{{{d}}}{{{t1}}} = {b+c}\), and upstream it is \(\frac{{{d}}}{{{n(t2)}}} = {b-c}\). So \(b + c = {b+c}\) and \(b - c = {b-c}\). Subtract: \(2c = {2*c}\), so \(c = {c}\).", ok and [(u, v) for u in range(1, 40) for v in range(1, 40) if u+v == b+c and u-v == b-c] == [(b, c)]
@t('systems', 'hard', True)
def combosys():
    a, b, c, d, k = ri(2, 9), ri(2, 9), ri(2, 9), ri(2, 9), ri(2, 6); x, y = ri(-6, 9), ri(-6, 9); s = a+c; u = b+d
    ok = s == u and a*d-b*c != 0 and x+y != 0 and x != y and s != k
    return rf"\[{a}x + {b}y = {a*x+b*y}\]\[{c}x + {d}y = {c*x+d*y}\]" + "\n\n" + rf"The solution to the given system of equations is \((x, y)\). What is the value of \({k}x + {k}y\)?", k*(x+y), rf"Entering \({x+y}\), the value of \(x + y\). The question asks for {k} times that.", rf"Add the equations: \({s}x + {u}y = {(a+c)*x+(b+d)*y}\), so \(x + y = {x+y}\). Then \({k}x + {k}y = {k}({x+y}) = {k*(x+y)}\).", ok and [(p, q) for p in range(-20, 21) for q in range(-20, 21) if a*p+b*q == a*x+b*y and c*p+d*q == c*x+d*y] == [(x, y)]
@t('systems', 'hard')
def nosystem():
    a, b, k = ri(2, 9), ri(2, 9), pick(2, 3, 4, F(3, 2), F(5, 2)); c = ri(3, 20); d = ri(3, 40); A, B = a*k, b*k
    ok = A.denominator == B.denominator == 1 if isinstance(k, F) else True
    return rf"\[{a}x - {b}y = {c}\]\[{n(A)}x - py = {d}\]" + "\n\n" + rf"In the given system of equations, \(p\) is a constant. If the system has no solution, what is the value of \(p\)?", B, [(-B, rf"The second equation already subtracts \(py\), so \(p\) itself is positive."), (b, "Used the same y-coefficient, but the x-coefficients are not the same."), (A+b-a, "Added the difference between the x-coefficients. The coefficients must be in the same ratio.")], rf"No solution means parallel lines: the coefficients are in the same ratio. \({n(A)}\) is \({n(k)}\) times \({a}\), so \(p = {n(k)}({b}) = {n(B)}\). Since \({n(k)}({c}) \ne {d}\), the lines are different.", ok and a != b and k*c != d and F(A)*b == F(B)*a
@t('inequalities', 'hard')
def transform():
    a, b, lo, w, p, q = ri(2, 6), ri(1, 9), ri(-4, 5), ri(2, 6), ri(2, 5), ri(1, 9); hi = lo+w; L, H = a*lo-b, a*hi-b; ans = -p*lo+q
    return rf"If \({L} \le {a}x - {b} \le {H}\), what is the greatest possible value of \({q} - {p}x\)?", ans, [(q-p*hi, rf"This is the least possible value. Subtracting a larger \(x\) gives a smaller result."), (hi, r"This is the greatest possible value of \(x\)."), (q+p*hi, rf"Added \({p}x\) instead of subtracting it.")], rf"Add {b} and divide by {a}: \({lo} \le x \le {hi}\). \({q} - {p}x\) is greatest when \(x\) is least: \({q} - {p}({lo}) = {ans}\).", max(q-p*F(z, 10) for z in range(lo*10, hi*10+1)) == ans and lo != 0
@t('inequalities', 'expert', True)
def staffing():
    a, b = ri(9, 15), ri(16, 26); N = ri(12, 30); B0 = pick(5, 10)*ri(40, 120); v = [x for x in range(N+1) if a*x+b*(N-x) <= B0]
    ok = 0 < len(v) < N-2 and (b*N-B0) % (b-a) != 0; x = min(v) if v else 0; w1, w2, h = pick(('trainees', 'experienced workers', 'hours'), ('student helpers', 'coaches', 'hours'), ('assistants', 'technicians', 'hours'))
    return rf"A manager must schedule exactly {N} {h} of work, split between {w1}, who are paid ${a} per hour, and {w2}, who are paid ${b} per hour. The total pay can be at most ${B0}. What is the least whole number of hours that must go to {w1}?", x, rf"Rounding \({float(F(b*N-B0,b-a)):.2f}\) down. That schedule costs more than ${B0}.", rf"Let \(x\) be the hours for {w1}: \({a}x + {b}({N} - x) \le {B0}\). Then \({b*N} - {b-a}x \le {B0}\), so \(x \ge \frac{{{b*N-B0}}}{{{b-a}}} \approx {float(F(b*N-B0,b-a)):.2f}\). The least whole number is {x}.", ok
# ---------- data
@t('percentages', 'hard')
def chainpct():
    p, q = pick(10, 20, 25, 30, 40, 50, 60), pick(10, 20, 25, 30, 40, 50, 60, 75); v = F(100-p, 100)*F(100+q, 100)*100; A, B, C = pick(('Ana', 'Ben', 'Cole'), ('Dina', 'Eli', 'Faris'), ('Gita', 'Hugo', 'Iman')); f = lambda z: rf"\({float(z):g}\%\)"; w = pick('saved', 'earned', 'raised')
    return f"The amount that {A} {w} is {p}% less than the amount that {B} {w}. The amount that {B} {w} is {q}% greater than the amount that {C} {w}. The amount that {A} {w} is what percent of the amount that {C} {w}?", f(v), [(f(100-p+q), "Added and subtracted the percents. They are taken of different amounts, so they must be multiplied as factors."), (f(F(100+p, 100)*(100+q)), f"Treated {p}% less as {p}% greater."), (f(F(100-p, 100)*(100-q)), f"Treated {q}% greater as {q}% less.")], rf"Let {C}'s amount be 100. Then {B}'s is \({100+q}\), and {A}'s is \({(100-p)/100:g}({100+q}) = {float(v):g}\), which is \({float(v):g}\%\) of 100.", v == 100+q-F((100+q)*p, 100) and v != 100
@t('percentages', 'expert')
def mixedgrowth():
    p, q, r = pick((10, 30, 15), (5, 20, 10), (10, 40, 20), (4, 20, 12), (5, 30, 20), (12, 30, 24), (8, 20, 11), (10, 25, 13), (6, 18, 10)); x = F(q-r, q-p); tot = x.denominator*ri(3, 20)*pick(5, 10); a = x*tot
    return f"Last year, a club had {tot} members, some juniors and the rest seniors. This year, the number of juniors increased by {p}%, the number of seniors increased by {q}%, and the total number of members increased by {r}%. How many juniors did the club have last year?", a, [(tot-a, "This is the number of seniors last year."), (F(tot*p, p+q), "Split the members in the ratio of the two percents, but the percents are not shares of the club."), (F(tot, 2), f"Assumed equal groups. Then the total would have increased by {n(F(p+q,2))}%." if (p+q) % 2 == 0 else "Assumed equal groups, which would give a different increase in the total.")], rf"Let \(j\) be the juniors last year: \({p/100:g}j + {q/100:g}({tot} - j) = {r/100:g}({tot})\). Then \({float(F(q*tot,100)):g} - {(q-p)/100:g}j = {float(F(r*tot,100)):g}\), so \(j = {n(a)}\).", F(p, 100)*a+F(q, 100)*(tot-a) == F(r, 100)*tot and F(a*p, 100).denominator == 1 and F((tot-a)*q, 100).denominator == 1 and F(tot*p, p+q).denominator == 1
@t('one-var-data', 'hard', True)
def removed():
    k, M, M2 = ri(6, 14), ri(20, 80), None; d = sg()*ri(1, 4); M2 = M+d; v = k*M-(k-1)*M2; w = pick('test scores', 'package weights, in pounds,', 'daily temperatures, in degrees Fahrenheit,', 'ages of the players on a team')
    return f"The mean of {k} {w} is {M}. When one value is removed, the mean of the remaining {k-1} values is {M2}. What value was removed?", v, f"Entering \\({k*M-k*M2}\\), or dividing by {k} twice. After the removal there are {k-1} values, not {k}.", rf"The sum was \({k}({M}) = {k*M}\) and is now \({k-1}({M2}) = {(k-1)*M2}\). The removed value is \({k*M} - {(k-1)*M2} = {v}\).", v > 5 and F(k*M-v, k-1) == M2
@t('one-var-data', 'hard')
def freqmedian():
    vals = list(range(pick(0, 1, 2), 9))[:5]; fr = [ri(2, 12) for _ in vals]; full = [v for v, f in zip(vals, fr) for _ in range(f)]; N = len(full); s = sorted(full); med = F(s[(N-1)//2]+s[N//2], 2); mean = F(sum(full), N); mode = vals[fr.index(max(fr))]
    ok = med.denominator == 1 and mean.denominator <= 4 and fr.count(max(fr)) == 1 and vals[2] != med; w, u, z = pick(('Pets', 'families', 'pets owned by each'), ('Books', 'students', 'books read last month by each'), ('Goals', 'games', 'goals scored in each'), ('Siblings', 'students', 'siblings of each'))
    return f"The frequency table shows the number of {z} of {N} {u}. What is the median number of {w.lower()}?", med, [(vals[2], "This is the middle of the list of different values. Each value must be counted as many times as it occurs."), (mean, "This is the mean."), (mode, "This is the most common value.")], rf"There are {N} values, so the median is {'the value in position '+str((N+1)//2) if N%2 else 'halfway between positions '+str(N//2)+' and '+str(N//2+1)}. Counting up the table, that is {n(med)}.", ok, {"kind": "table", "title": f"{w} and {u}", "unit": "", "head": [f"Number of {w.lower()}", f"Number of {u}"], "rows": [[v, f] for v, f in zip(vals, fr)]}
@t('probability', 'hard')
def twowayx():
    a, b, c = ri(12, 60), ri(12, 60), ri(12, 60); p = pick(F(1, 3), F(2, 5), F(3, 8), F(1, 4), F(3, 5), F(3, 7)); T1 = a/p; d = T1-a       # row 1: a, d ; given P(col1 | row1) = p
    ok = d.denominator == 1 and 10 < d < 90 and len({a, b, c, d}) == 4; tot = a+b+c+d; w = pick(('Yes', 'No', 'Day students', 'Evening students'), ('Bus', 'Bike', 'Grade 9', 'Grade 10'), ('Tea', 'Coffee', 'Office A', 'Office B')); ans = F(d, d+c) if ok else F(1, 2)
    return rf"The table shows some of the results of a survey. If one person from the “{w[2]}” row is chosen at random, the probability that the person is in the “{w[0]}” column is \({n(p)}\). If one person from the “{w[1]}” column is chosen at random, what is the probability that the person is in the “{w[2]}” row?", ans, [(1-p, f"This is the probability of “{w[1]}” among the “{w[2]}” row. The question chooses from the “{w[1]}” column."), (F(d, tot) if ok else 0, "Divided by everyone in the survey and not by the people in the column."), (1-ans, f"This is the probability for the “{w[3]}” row.")], rf"The “{w[2]}” row has \({a} \div {n(p)} = {n(T1)}\) people, so {n(d)} are in the “{w[1]}” column. That column has \({n(d)} + {c} = {n(d+c)}\) people, and \(\frac{{{n(d)}}}{{{n(d+c)}}} = {n(ans)}\).", ok and F(a, a+d) == p, {"kind": "table", "title": "Survey results", "unit": "", "head": ["", w[0], w[1]], "rows": [[w[2], a, "?"], [w[3], b, c]]}
@t('ratios', 'expert')
def cubeunits():
    k, u, v = pick((3, 'foot', 'yard'), (12, 'inch', 'foot'), (10, 'centimeter', 'decimeter')); pl_ = {'foot': 'feet', 'yard': 'yards', 'inch': 'inches', 'centimeter': 'centimeters', 'decimeter': 'decimeters'}; V = ri(2, 9); r = ri(2, 12); m_ = pick('gravel', 'concrete', 'soil', 'foam'); w = 'ounces'
    return rf"A block of {m_} has a volume of {V} cubic {pl_[v]}. The {m_} weighs {r} {w} per cubic {u}. If 1 {v} is equal to {k} {pl_[u]}, what is the weight of the block, in {w}?", V*k**3*r, [(V*k*r, f"Converted once. A cubic {v} is {k} {pl_[u]} long, wide, and high, so it holds \\({k}^3\\) cubic {pl_[u]}."), (V*k*k*r, f"Converted twice, which fits an area. A volume needs \\({k}^3\\)."), (V*r, "Did not convert the units.")], rf"One cubic {v} is \({k}^3 = {k**3}\) cubic {pl_[u]}, so the block is \({V}({k**3}) = {n(V*k**3)}\) cubic {pl_[u]}. Its weight is \({n(V*k**3)}({r}) = {n(V*k**3*r)}\) {w}.", sum(1 for _ in product(range(k), repeat=3))*V*r == V*k**3*r
@t('ratios', 'hard')
def linked():
    a, b, c, d = ri(2, 7), ri(2, 9), ri(2, 7), ri(2, 9); g = b*c//gcd(b, c); x, y, z = a*g//b, g, d*g//c; k = ri(2, 6); ok = gcd(a, b) == gcd(c, d) == 1 and b != c and gcd(gcd(x, y), z) == 1 and x != z; w = pick(('red', 'blue', 'green', 'beads in a box'), ('oak', 'pine', 'birch', 'trees in a park'), ('small', 'medium', 'large', 'shirts in an order'))
    return f"All of the {w[3]} are {w[0]}, {w[1]}, or {w[2]}. The ratio of {w[0]} to {w[1]} is {a} to {b}, and the ratio of {w[1]} to {w[2]} is {c} to {d}. If there are {x*k} {w[0]} ones, how many are there in all?", (x+y+z)*k, [(z*k, f"This is the number of {w[2]} ones."), ((x+y)*k, f"Left out the {w[2]} ones."), (F((a+b+d)*x*k, a), f"Used {a} to {b} to {d}, but {w[1]} is {b} parts in one ratio and {c} in the other.")], rf"Make the {w[1]} parts match at {g}: the ratio of {w[0]} to {w[1]} to {w[2]} is \({x}:{y}:{z}\). One part is \({x*k} \div {x} = {k}\), so there are \({k}({x} + {y} + {z}) = {(x+y+z)*k}\) in all.", ok and F(x, y) == F(a, b) and F(y, z) == F(c, d)
@t('two-var-data', 'hard')
def residual():
    a, b = F(ri(12, 48), 10), ri(4, 40); x, x2 = R.sample([15, 20, 25, 30, 35, 40, 45, 50, 55, 60], 2); d = sg()*ri(2, 9); y = a*x+b+d; ans = a*x2+b; w = pick(('the number of hours a shop is open in a week', 'its weekly sales, in hundreds of dollars'), ('the height of a plant, in centimeters', 'its mass, in grams'), ('the temperature, in degrees Fahrenheit', 'the number of visitors to a park'))
    return rf"A line of best fit for a data set is \(y = {float(a):g}x + b\), where \(b\) is a constant, \(x\) is {w[0]}, and \(y\) is {w[1]}. The data point \(({x}, {n(y)})\) is in the data set, and its actual y-value is {abs(d)} {'greater' if d > 0 else 'less'} than the y-value the line predicts. What y-value does the line predict when \(x = {x2}\)?", ans, [(ans+d, rf"Treated the data point as if it were on the line. It is {abs(d)} {'above' if d > 0 else 'below'} the line."), (ans+2*d, f"Moved from the data point to the line in the wrong direction."), (a*x2, r"Left out the constant \(b\).")], rf"At \(x = {x}\) the line predicts \({n(y)} {pl(-d)} = {n(y-d)}\). From \(x = {x}\) to \(x = {x2}\) the prediction changes by \({float(a):g}({x2-x}) = {n(a*(x2-x))}\), so it is \({n(y-d)} {pl(a*(x2-x))} = {n(ans)}\).", y.denominator == ans.denominator == 1 and (a*x2).denominator == 1 and y-d-a*x == b
@t('statistics', 'hard')
def interval():
    N = ri(8, 60)*100; p, e = ri(22, 70), ri(2, 6); s = ri(9, 30)*10; lo, hi = F(N*(p-e), 100), F(N*(p+e), 100); w = pick(('employees of a company', 'prefer to work from home'), ('residents of a town', 'support a new park'), ('students at a college', 'have a part-time job')); f = lambda a, b: f"Between {n(a)} and {n(b)}".replace('{,}', ',')
    return f"In a random sample of {s} of the {N:,} {w[0]}, {p}% said that they {w[1]}. The margin of error for the estimate is {e} percentage points. Based on the sample, which is the most plausible range for the number of all {N:,} who {w[1]}?", f(lo, hi), [(f(F(s*(p-e), 100), F(s*(p+e), 100)), "This is a range for the people in the sample, not for everyone."), (f(F(N*p, 100)-e, F(N*p, 100)+e), f"Added and subtracted {e} people. The margin of error is {e} percentage points."), (f(F(N*(p-e), 100), F(N*p, 100)), "Used the margin of error on one side only.")], rf"The plausible percents run from \({p-e}\%\) to \({p+e}\%\). Of {N:,} people, that is \({(p-e)/100:g}({n(N)}) = {n(lo)}\) to \({(p+e)/100:g}({n(N)}) = {n(hi)}\).", F(s*(p-e), 100).denominator == 1 and F(s*(p+e), 100).denominator == 1 and F(s*p, 100).denominator == 1 and lo < F(N*p, 100) < hi
# ---------- geometry
@t('circles', 'hard')
def general():
    h, k, r = sg()*ri(1, 9), sg()*ri(1, 9), ri(2, 11); D, E_, C = -2*h, -2*k, r*r-h*h-k*k
    return rf"In the xy-plane, the graph of \(x^2 {pl(D)}x + y^2 {pl(E_)}y = {C}\) is a circle. What is the length of the diameter of the circle?", 2*r, [(r, "This is the radius."), (r*r, "This is the square of the radius."), (2*r*r, "Doubled the square of the radius. Take the square root first.")], rf"Complete both squares: \((x {pl(-h)})^2 + (y {pl(-k)})^2 = {C} + {h*h} + {k*k} = {r*r}\). The radius is {r}, so the diameter is {2*r}.", r not in (2,) and C != 0 and (h+r)**2+D*(h+r)+k*k+E_*k == C
@t('circles', 'expert')
def tangent():
    a, b, r = pick((3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 6, 10), (6, 8, 10), (8, 15, 17), (15, 8, 17)); h, k = ri(-5, 6), ri(-5, 6); px, py = h+a, k+b; m_ = F(-a, b)
    return rf"In the xy-plane, a circle with center \(({h}, {k})\) passes through the point \(({px}, {py})\). What is the slope of the line that is tangent to the circle at \(({px}, {py})\)?", m_, [(F(b, a), "This is the slope of the radius. A tangent is perpendicular to the radius."), (F(a, b), "Turned the slope of the radius upside down but did not change its sign."), (F(-b, a), "Changed the sign of the slope of the radius but did not turn it upside down.")], rf"The radius to the point has slope \(\frac{{{py} - ({k})}}{{{px} - ({h})}} = {n(F(b,a))}\). The tangent is perpendicular to it, so its slope is \({n(m_)}\).", F(b, a)*m_ == -1 and all((px+t_-h)**2+(py+m_*t_-k)**2 > r*r for t_ in (-2, -1, 1, 2))
@t('circles', 'hard')
def sectorarc():
    r = pick(6, 8, 9, 10, 12, 15, 18, 20); th = pick(30, 40, 45, 60, 72, 80, 100, 120, 135, 144, 150); A = F(th, 360)*r*r; L = F(th, 180)*r; s = lambda v: rf"\({n(v)}\pi\)" if v != 1 else r"\(\pi\)"
    return rf"A sector of a circle with radius {r} has an area of \({n(A)}\pi\). What is the length of the arc of the sector?", s(L), [(s(L/2), rf"The arc is \(\frac{{2A}}{{r}}\). This leaves out the 2."), (s(2*r-L), "This is the length of the rest of the circle."), (s(2*r), "This is the length of the whole circle.")], rf"The sector is \(\frac{{{n(A)}\pi}}{{{r*r}\pi}} = {n(F(th,360))}\) of the circle. The whole circle is \({2*r}\pi\) long, so the arc is \({n(F(th,360))}({2*r}\pi) = {s(L)[2:-2]}\).", A.denominator == 1 and L.denominator == 1 and L not in (r, 2*r-L) and A == L*r/2
@t('circles', 'expert', True)
def chord():
    a, d, r = pick((3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 6, 10), (6, 8, 10), (15, 8, 17), (8, 15, 17), (24, 7, 25), (7, 24, 25), (12, 9, 15), (9, 12, 15), (20, 21, 29), (12, 16, 20))
    return rf"A chord of a circle is {2*a} units long. The distance from the center of the circle to the chord is {d} units. What is the radius of the circle?", r, rf"Using the whole chord as a leg of the right triangle. The perpendicular from the center cuts the chord in half, so the leg is {a}.", rf"The perpendicular from the center meets the chord at its midpoint. The right triangle has legs {a} and {d}, so \(r = \sqrt{{{a*a} + {d*d}}} = {r}\).", a*a+d*d == r*r
@t('angles-triangles', 'hard')
def arearatio():
    a, b = pick((2, 3), (3, 4), (2, 5), (3, 5), (4, 5), (1, 3), (5, 6), (3, 7)); k = ri(2, 9); A = a*a*k
    return rf"In triangle \(ABC\), point \(D\) is on side \(AB\) and point \(E\) is on side \(AC\), and \(DE\) is parallel to \(BC\). \(AD = {a}\) and \(DB = {b-a}\). The area of triangle \(ADE\) is {A}. What is the area of quadrilateral \(DBCE\)?", b*b*k-A, [(b*b*k, r"This is the area of the whole triangle \(ABC\)."), (F(A*(b-a), a), "Used the ratio of the lengths. Areas change by the square of that ratio."), (F(A*(b-a)**2, a*a), rf"Squared the ratio of \(DB\) to \(AD\). The similar triangles have sides \(AD\) and \(AB\).")], rf"Triangles \(ADE\) and \(ABC\) are similar, with sides in the ratio \({a}:{b}\), so their areas are in the ratio \({a*a}:{b*b}\). The area of \(ABC\) is \({A} \cdot \frac{{{b*b}}}{{{a*a}}} = {b*b*k}\), and \({b*b*k} - {A} = {b*b*k-A}\).", F(A, b*b*k) == F(a, b)**2
@t('angles-triangles', 'hard')
def isosceles():
    c = ri(12, 68)*2; o = F(180-c, 2)
    return rf"Points \(A\) and \(B\) lie on a circle with center \(O\), and the measure of angle \(AOB\) is \({c}^\circ\). Segment \(AB\) is extended past \(B\) to point \(C\). What is the measure, in degrees, of angle \(OBC\)?", 180-o, [(o, r"This is angle \(OBA\), inside the triangle."), (180-c, r"This is the sum of angles \(OAB\) and \(OBA\)."), (c, r"This is angle \(AOB\).")], rf"\(OA\) and \(OB\) are radii, so angles \(OAB\) and \(OBA\) are equal: \(\frac{{180 - {c}}}{{2}} = {n(o)}\). Angle \(OBC\) makes a straight line with angle \(OBA\): \(180 - {n(o)} = {n(180-o)}\).", o+c == 180-o and len({180-o, o, 180-c, c}) == 4
@t('angles-triangles', 'expert', True)
def parallelalg():
    a, b, x = ri(2, 6), ri(3, 9), ri(8, 24); A1 = a*x+ri(-15, 20); p = A1-a*x; B1 = 180-A1; q = B1-b*x; y = ri(2, 5)
    ok = a != b and 30 < A1 < 150 and p != 0 and q != 0 and A1 != 90 and -90 < q < 90
    return rf"Two parallel lines are cut by a third line. Two of the angles on the same side of the third line and between the parallel lines measure \(({li(a,p)})^\circ\) and \(({li(b,q)})^\circ\). What is the measure, in degrees, of the larger of these two angles?", max(A1, B1), rf"Setting the two expressions equal. These angles are on the same side, so they add to 180. Or entering \({x}\), the value of \(x\).", rf"The angles add to 180: \({li(a+b,p+q)} = 180\), so \(x = {x}\). The angles are \({A1}^\circ\) and \({B1}^\circ\), and the larger is {max(A1,B1)}.", ok and a*x+p+b*x+q == 180
@t('right-triangles', 'hard')
def cofunction():
    a, c = ri(2, 6), ri(1, 5); x = ri(4, 14); b = ri(2, 25); d = 90-a*x-b-c*x
    ok = a != c and d != 0 and 5 < a*x+b < 85 and abs(d) < 60 and F(b-d, c-a).denominator > 0
    return rf"If \(\sin(({li(a,b)})^\circ) = \cos(({li(c,d)})^\circ)\), where both angles are acute, what is the value of \(x\)?", x, [(F(d-b, a-c), "Set the two angles equal. The sine of an angle equals the cosine of its complement, so the angles add to 90."), (F(180-b-d, a+c), "Made the angles add to 180 instead of 90."), (a*x+b, "This is the measure of the first angle, not the value of x.")], rf"The angles are complementary: \({li(a+c,b+d)} = 90\), so \({a+c}x = {90-b-d}\) and \(x = {x}\).", ok and (a*x+b)+(c*x+d) == 90 and 0 < c*x+d < 90
@t('right-triangles', 'expert')
def altitude():
    a, b, c = pick((3, 4, 5), (6, 8, 10), (5, 12, 13), (8, 15, 17), (9, 12, 15), (12, 16, 20), (15, 20, 25), (10, 24, 26), (7, 24, 25), (20, 21, 29)); h = F(a*b, c)
    if R.random() < .5: a, b = b, a
    return rf"In triangle \(ABC\), angle \(C\) is a right angle, \(AC = {a}\), and \(BC = {b}\). Point \(D\) is on side \(AB\), and \(CD\) is perpendicular to \(AB\). What is the length of \(CD\)?", h, [(F(c, 2), r"This is half of \(AB\), the distance from \(C\) to the midpoint of \(AB\)."), (F(a*b, 2), "This is the area of the triangle."), (F(a*a, c), r"This is the length of \(AD\).")], rf"\(AB = \sqrt{{{a*a} + {b*b}}} = {c}\). The area is \(\frac{{1}}{{2}}({a})({b})\) and also \(\frac{{1}}{{2}}({c})(CD)\), so \(CD = \frac{{{a*b}}}{{{c}}}\){'' if h.denominator == c else rf' \(= {n(h)}\)'}.", a*a+b*b == c*c and F(a*a, c)*F(b*b, c) == h*h
@t('right-triangles', 'hard')
def trigsimilar():
    a, b, c = pick((3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29)); k = ri(2, 6)
    if R.random() < .5: a, b = b, a
    return rf"In right triangle \(PQR\), angle \(R\) is the right angle and \(\sin P = \frac{{{a}}}{{{c}}}\). Triangle \(XYZ\) is similar to triangle \(PQR\), where \(X\), \(Y\), and \(Z\) correspond to \(P\), \(Q\), and \(R\), and \(XY = {c*k}\). What is the length of \(XZ\)?", b*k, [(a*k, r"This is \(YZ\), the side opposite angle \(X\)."), (b, r"This is the side of a triangle whose hypotenuse is " + f"{c}. The hypotenuse here is {c*k}."), (c*k-a*k, "Subtracted the sides. Use the Pythagorean theorem.")], rf"\(\sin X = \sin P = \frac{{{a}}}{{{c}}}\), and the hypotenuse is \(XY = {c*k}\), so \(YZ = {a*k}\). Then \(XZ = \sqrt{{{c*k}^2 - {a*k}^2}} = {b*k}\).", a*a+b*b == c*c
@t('area-volume', 'expert')
def pctvolume():
    p, q = pick(10, 20, 25, 50, 40), pick(10, 20, 25, 50, 40); up = R.random() < .5; r = 1+F(p, 100) if up else 1-F(p, 100); h = 1-F(q, 100) if up else 1+F(q, 100); g = r*r*h; ch = (g-1)*100; f = lambda v: f"It {'increases' if v > 0 else 'decreases'} by {float(abs(v)):g}%"; w = pick('cylinder', 'cone')
    a, b = ('increased', 'decreased') if up else ('decreased', 'increased'); s = 1 if up else -1
    return f"The radius of the base of a right circular {w} is {a} by {p}%, and its height is {b} by {q}%. How does the volume of the {w} change?", f(ch), [(f((r*h-1)*100), "Used the change in the radius once. The volume depends on the square of the radius."), (f(F(s*(2*p-q))), "Added the percents. Changes one after another are multiplied as factors."), (f(-ch), "The size of the change is right, but the direction is wrong.")], rf"The volume is proportional to \(r^2h\), so it is multiplied by \({float(r):g}^2({float(h):g}) = {float(g):g}\). It {'increases' if ch > 0 else 'decreases'} by \({float(abs(ch)):g}\%\).", ch != 0 and r*h != 1 and 2*p != q and near((10*float(r))**2*7*float(h)/700, g)
@t('area-volume', 'hard', True)
def cubeface():
    s, k = ri(2, 6), pick(2, 3); S = 6*s*s; V = (k*s)**3
    return rf"The surface area of cube A is {S} square centimeters. The surface area of cube B is {k*k} times the surface area of cube A. What is the volume of cube B, in cubic centimeters?", V, rf"Multiplying the volume of cube A, \({s**3}\), by {k*k}. When the surface area is {k*k} times as great, each edge is {k} times as long.", rf"Each face of cube A has area \(\frac{{{S}}}{{6}} = {s*s}\), so its edge is {s}. An area {k*k} times as great means an edge {k} times as long, \({k*s}\). The volume is \({k*s}^3 = {n(V)}\).", 6*(k*s)**2 == k*k*S
@t('area-volume', 'hard')
def inscribed():
    r = ri(2, 12); s = lambda a, b: rf"\({a}\pi - {b}\)"
    return rf"A square is inscribed in a circle with radius {r}, so that all four of its vertices lie on the circle. What is the area of the region inside the circle and outside the square?", s(r*r, 2*r*r), [(s(r*r, 4*r*r), rf"Used {2*r} as the side of the square. That is its diagonal."), (s(r*r, r*r), rf"Used {r} as the side of the square. That is half of its diagonal."), (s(2*r, 2*r*r), "Used the length of the circle instead of its area.")], rf"The diagonal of the square is the diameter, {2*r}. A square with diagonal \(d\) has area \(\frac{{d^2}}{{2}} = \frac{{{4*r*r}}}{{2}} = {2*r*r}\). The circle has area \({r*r}\pi\), so the region has area \({r*r}\pi - {2*r*r}\).", r != 2 and near((r*rt(2))**2, 2*r*r)
@t('area-volume', 'hard', True)
def melted():
    r, k = ri(2, 6), pick(2, 3, 4, 5); Rb = r*k
    return rf"A solid metal sphere with radius {Rb} centimeters is melted, and all of the metal is used to make identical solid spheres with radius {r} centimeters. How many of the smaller spheres are made?", k**3, rf"Entering \({k}\) or \({k*k}\). The volume changes by the cube of the ratio of the radii.", rf"The radii are in the ratio \(\frac{{{Rb}}}{{{r}}} = {k}\), so the volumes are in the ratio \({k}^3 = {k**3}\).", F(Rb**3, r**3) == k**3

def build():
    out, seen, no = [], set(), 1
    for skill, level, grid, f in T:
        got = tries = 0
        while got < 8:
            tries += 1
            if tries > 30000: print(f"{f.__name__}: only {got}"); break
            try: q, ans, *rest = f()
            except ZeroDivisionError: continue
            fig = rest.pop() if len(rest) == 4 else None
            wrong, why, ok = rest
            key = (q, str(fig))
            if not ok or key in seen: continue
            x = {"id": f"mh-{no:03}", "skill": skill, "level": level, "q": q}
            if fig: x["figure"] = fig
            if grid:
                v = F(ans); txt = str(v); dec = f"{float(v):g}"
                x |= {"type": "grid", "answer": [txt]+([dec] if v.denominator > 1 and F(dec) == v else []), "why": why, "trap": wrong}
                if len(txt.replace('-', '')) > 5: continue
            else:
                c = [(m(ans), "")]+[(m(v), w) for v, w in wrong]
                if len({z[0] for z in c}) < 4: continue
                nums = [re.fullmatch(r'\\\((-?[\d.]+)?(?:\\frac\{(\d+)\}\{(\d+)\})?(?:\\%|\\pi)\\\)', z[0]) for z in c]
                if isinstance(ans, str) and all(nums): c = [z for _, z in sorted(zip([float(g[1] or 1)*(int(g[2])/int(g[3]) if g[2] else 1) for g in nums], c))]
                elif isinstance(ans, str): R.shuffle(c)
                else:
                    val = {m(v): F(v) for v in [ans]+[z[0] for z in wrong]}; c.sort(key=lambda z: val[z[0]])
                x |= {"choices": [z[0] for z in c], "answer": [z[1] for z in c].index(""), "why": why, "wrong": [z[1] for z in c]}
            out.append(x); seen.add(key); got += 1; no += 1
    return out
if __name__ == "__main__":
    from collections import Counter
    out = build()
    Path(__file__).parent.parent.joinpath("js/data/q-math-hard.js").write_text("SAT.addQuestions([\n"+",\n".join(json.dumps(x, ensure_ascii=False) for x in out)+"\n]);\n")
    print(len(T), "patterns,", len(out), Counter(x["level"] for x in out), sorted(Counter(x["answer"] for x in out if "choices" in x).items()))
