"""Write questions mb-001 to mb-100 into js/data/q-math-basics.js: easy and medium Math for topics that had few of them.
Run: python3 tools/make_math_basics.py  Helpers come from make_game_math.py; a pattern has the same shape there."""
import json
from pathlib import Path
exec(Path(__file__).with_name("make_game_math.py").read_text().split("# ---------- easy")[0])
R.seed(20261228)
sg = lambda: pick(-1, 1)

# ---------- equivalent expressions
@t('equivalent-expressions', 'easy')
def distribute():
    k, a, b, c = ri(2, 6), ri(2, 5), ri(2, 9), ri(2, 9)
    return rf"Which expression is equivalent to \({k}({a}x + {b}) + {c}x\)?", rf"\({k*a+c}x + {k*b}\)", [(rf"\({k*a+c}x + {b}\)", f"Multiplied only the first term by {k}."), (rf"\({k*a}x + {k*b+c}\)", rf"Added \({c}x\) to the number. Only like terms can be combined."), (rf"\({k*(a+c)}x + {k*b}\)", rf"Multiplied \({c}x\) by {k} too, but it is outside the parentheses.")], rf"Multiply out: \({k*a}x + {k*b} + {c}x\). Combine the x-terms: \({k*a+c}x + {k*b}\).", all(k*(a*z+b)+c*z == (k*a+c)*z+k*b for z in range(9))
@t('equivalent-expressions', 'easy')
def squares():
    a = ri(3, 12); p = pick(1, 2, 3, 5)
    s = lambda q: rf"\(({cx(p)} - {q})({cx(p)} + {q})\)"
    return rf"Which expression is equivalent to \({cx(p*p)}^2 - {a*a}\)?", s(a), [(rf"\(({cx(p)} - {a})^2\)", rf"This expands to an expression with a middle term, \(-{2*a*p}x\)."), (rf"\(({cx(p)} + {a})^2\)", rf"This expands to an expression with a middle term, \({2*a*p}x\)."), (rf"\(({cx(p)} - {a*a})({cx(p)} + 1)\)", "The last terms multiply correctly, but the x-terms do not cancel.")], rf"This is a difference of squares: \(({cx(p)})^2 - {a}^2 = ({cx(p)} - {a})({cx(p)} + {a})\).", all(p*p*z*z-a*a == (p*z-a)*(p*z+a) for z in range(9))
@t('equivalent-expressions', 'medium')
def foil():
    a, b, p = ri(2, 9), ri(2, 9), ri(2, 4); e = lambda u, v: rf"\({p}x^2 {pl(u)}x {pl(v)}\)"
    return rf"Which expression is equivalent to \(({p}x + {a})(x - {b})\)?", e(a-p*b, -a*b), [(e(a-b, -a*b), f"Forgot the {p} when multiplying \\({p}x\\) by \\(-{b}\\)."), (e(a-p*b, a*b), "A positive times a negative is negative, so the last term has the wrong sign."), (e(a+p*b, -a*b), rf"The product of \({p}x\) and \(-{b}\) is negative.")], rf"Multiply every pair: \({p}x^2 - {p*b}x + {a}x - {a*b}\). Combine the x-terms: \({p}x^2 {pl(a-p*b)}x - {a*b}\).", abs(a-p*b) > 1 and abs(a-b) > 1 and all((p*z+a)*(z-b) == p*z*z+(a-p*b)*z-a*b for z in range(9))

# ---------- nonlinear equations
@t('nonlinear-equations', 'easy')
def sq():
    r, k = ri(3, 12), ri(2, 30); c = r*r+k
    return rf"What is the positive solution to \(x^2 + {k} = {c}\)?", r, [(c-k, rf"This is the value of \(x^2\). Take its square root."), (F(c-k, 2), "Divided by 2 instead of taking the square root."), (c+k, "Added the constant instead of subtracting it, and did not take a root.")], rf"Subtract {k}: \(x^2 = {r*r}\). The positive number whose square is {r*r} is {r}.", [z for z in range(200) if z*z+k == c] == [r]
@t('nonlinear-equations', 'easy')
def zero():
    a, b = ri(2, 12), ri(2, 12)
    return rf"Which value of \(x\) is a solution to \((x - {a})(x + {b}) = 0\)?", a, [(-a, rf"\(x - {a} = 0\) gives a positive value."), (b, rf"\(x + {b} = 0\) gives a negative value."), (a-b, "Added the two solutions together.")], rf"A product is 0 when one of its factors is 0. \(x - {a} = 0\) gives \(x = {a}\).", a != b and a-b != -b and all((z-a)*(z+b) for z in (-a, b, a-b))
@t('nonlinear-equations', 'easy')
def root():
    r, k = ri(3, 11), ri(2, 20)
    return rf"If \(\sqrt{{x + {k}}} = {r}\), what is the value of \(x\)?", r*r-k, [(r-k, "Subtracted without squaring first."), (r*r+k, "Added the constant instead of subtracting it."), (r*r, rf"This is the value of \(x + {k}\).")], rf"Square both sides: \(x + {k} = {r*r}\). Subtract {k}: \(x = {r*r-k}\).", isqrt(r*r-k+k) == r and r*r > k
@t('nonlinear-equations', 'medium')
def factor():
    a, b = ri(1, 9), ri(2, 12); s, p = a-b, a*b
    return rf"What is the positive solution to \(x^2 {pl(b-a)}x - {p} = 0\)?", a, [(b, "This is the other solution with its sign reversed."), (b-a, "This is the coefficient of x, not a solution."), (p, "This is the product of the two numbers, not a solution.")], rf"Find two numbers that multiply to \(-{p}\) and add to \({b-a}\): \(-{a}\) and \({b}\). Then \((x - {a})(x + {b}) = 0\), so the positive solution is {a}.", b-a > 1 and [z for z in range(1, 400) if z*z+(b-a)*z-p == 0] == [a]
@t('nonlinear-equations', 'medium')
def rational():
    d, q, h = ri(2, 9), ri(2, 9), ri(1, 9)
    return rf"If \(\frac{{{d*q}}}{{x - {h}}} = {q}\), what is the value of \(x\)?", d+h, [(d, rf"This is the value of \(x - {h}\)."), (d-h, f"Subtracted {h} instead of adding it."), (d*q*q+h, "Multiplied by the right side instead of dividing by it.")], rf"Multiply both sides by \(x - {h}\): \({d*q} = {q}(x - {h})\). Divide by {q}: \(x - {h} = {d}\), so \(x = {d+h}\).", F(d*q, d) == q
@t('nonlinear-equations', 'medium')
def absval():
    a, b = ri(2, 9), ri(3, 15)
    return rf"What is the sum of the solutions to \(|x - {a}| = {b}\)?", 2*a, [(2*b, rf"The two solutions are the same distance from {a}, not from {b}."), (a+b, "This is only the greater solution."), (0, "The solutions are opposites only when nothing is subtracted from x.")], rf"\(x - {a} = {b}\) gives \(x = {a+b}\), and \(x - {a} = -{b}\) gives \(x = {a-b}\). Their sum is \({2*a}\).", sum(z for z in range(-99, 99) if abs(z-a) == b) == 2*a

# ---------- nonlinear functions
@t('nonlinear-functions', 'easy')
def evalq():
    a, b, x = ri(2, 5), ri(1, 12), ri(2, 6)
    return rf"The function \(f\) is defined by \(f(x) = {a}x^2 + {b}\). What is the value of \(f({x})\)?", a*x*x+b, [((a*x)**2+b, f"Multiplied by {a} before squaring. The exponent belongs only to x."), (2*a*x+b, "Doubled the input instead of squaring it."), (a*(x*x+b), f"Multiplied the constant by {a} too.")], rf"Square first: \({x}^2 = {x*x}\). Then \({a}({x*x}) + {b} = {a*x*x+b}\).", sum([x*x]*a)+b == a*x*x+b
@t('nonlinear-functions', 'easy')
def startval():
    a, r = ri(12, 90)*10, pick(2, 3); who, by, unit = pick(('bacteria in a dish', 'hour', 'hours'), ('views on a video', 'day', 'days'), ('fish in a lake', 'year', 'years'), ('members in a club', 'month', 'months'))
    return rf"The function \(P(t) = {a}({r})^t\) models the number of {who} after \(t\) {unit}. What does the number {a} represent?", f"The number of {who} at the start", [(f"The number of {who} after one {by}", rf"After one {by} the number is \({a*r}\)."), (f"The number of {who} added each {by}", f"The number is multiplied each {by}, so the amount added keeps changing."), (f"The number of {unit} until the number of {who} is {r} times as great", f"That takes one {by}.")], rf"When \(t = 0\), \(({r})^0 = 1\), so \(P(0) = {a}\).", a*r**0 == a
@t('nonlinear-functions', 'easy')
def yint():
    a, b, c = ri(2, 6), sg()*ri(2, 9), sg()*ri(3, 15)
    return rf"In the xy-plane, the graph of \(y = {a}x^2 {pl(b)}x {pl(c)}\) crosses the y-axis at the point \((0, k)\). What is the value of \(k\)?", c, [(-c, "The sign is reversed."), (a+b+c, rf"This is the value of y when \(x = 1\)."), (b, "This is the coefficient of x.")], rf"On the y-axis, \(x = 0\). Then \(y = {a}(0)^2 {pl(b)}(0) {pl(c)} = {c}\).", a*0+b*0+c == c
@t('nonlinear-functions', 'medium')
def vertex():
    a, h, k = ri(2, 5), ri(2, 9), sg()*ri(3, 15)
    return rf"The function \(g\) is defined by \(g(x) = {a}(x - {h})^2 {pl(k)}\). What is the minimum value of \(g(x)\)?", k, [(h, "This is the value of x where the minimum happens."), (a*h*h+k, rf"This is \(g(0)\)."), (-k, "The sign is reversed.")], rf"A square is never negative, so \({a}(x - {h})^2\) is at least 0. It is 0 when \(x = {h}\), and then \(g(x) = {k}\).", min(a*(z-h)**2+k for z in range(-50, 50)) == k
@t('nonlinear-functions', 'medium')
def growth():
    p, k = pick(5, 10, 20, 25, 50), ri(2, 9)*100; what, by, unit = pick(('A town has', 'year', 'residents'), ('A forum has', 'month', 'members'), ('A colony has', 'week', 'ants')); g = 1+F(p, 100); s = lambda v: rf"\({k}({float(v):g})^t\)"
    return rf"{what} {k} {unit}. The number of {unit} increases by {p}% each {by}. Which expression gives the number of {unit} after \(t\) {by}s?", s(g), [(s(F(p, 100)), f"This keeps only {p}% each {by}. Add the whole amount too."), (s(1-F(p, 100)), "This is a decrease, not an increase."), (rf"\({k} + {float(k*F(p,100)):g}t\)", f"This adds the same amount each {by}, but the percent is taken of a number that grows.")], rf"An increase of {p}% means multiplying by \(1 + {p/100:g} = {float(g):g}\) each {by}, so after \(t\) {by}s the number is \({k}({float(g):g})^t\).", k*g == k+k*F(p, 100)
@t('nonlinear-functions', 'medium')
def axis():
    a = ri(1, 7); b = a+2*ri(1, 5); k = pick(2, 3, 4)
    return rf"The graph of \(y = {k}(x - {a})(x - {b})\) in the xy-plane is a parabola. What is the x-coordinate of its vertex?", F(a+b, 2), [(a+b, "This is the sum of the two x-intercepts. The vertex is halfway between them."), (F(b-a, 2), "This is half the distance between the x-intercepts, not the point halfway."), (F(k*(a+b), 2), rf"The factor {k} stretches the graph up and down, and does not move it sideways.")], rf"The graph crosses the x-axis at {a} and {b}. The vertex is halfway: \(\frac{{{a} + {b}}}{{2}} = {(a+b)//2}\).", min(range(-60, 60), key=lambda z: k*(z-a)*(z-b)) == (a+b)//2

# ---------- data
@t('two-var-data', 'easy')
def predict():
    a, b, x = ri(2, 9), ri(5, 40), ri(3, 12); u, v = pick(('hours studied', 'quiz points'), ('the age of a tree in years', 'its height in feet'), ('ads shown', 'visits to a page'), ('kilometers driven', 'fuel cost in cents'))
    return rf"A scatterplot compares {u}, \(x\), with {v}, \(y\). The line of best fit is \(y = {a}x + {b}\). What does the line predict for \(y\) when \(x = {x}\)?", a*x+b, [(a*x, "Left out the constant."), (a+b+x, "Added the slope and the input instead of multiplying them."), (a*(x+b), "Multiplied the constant by the slope too.")], rf"Replace \(x\) with {x}: \({a}({x}) + {b} = {a*x+b}\).", sum([a]*x)+b == a*x+b
@t('two-var-data', 'easy')
def slope():
    a, b = ri(2, 12), ri(15, 60); u, v, one, un = pick(('weeks of training', 'push-ups done', 'week', 'push-ups'), ('days since planting', 'height of a plant in millimeters', 'day', 'millimeters'), ('years of work', 'daily pay in dollars', 'year', 'dollars'), ('minutes of heating', 'temperature in degrees', 'minute', 'degrees'))
    return rf"A line of best fit for {v}, \(y\), and {u}, \(x\), is \(y = {a}x + {b}\). What is the best meaning of the number {a}?", f"The predicted increase, in {un}, for each extra {one}", [(f"The predicted value, in {un}, at the start", f"That is {b}, the value when x is 0."), (f"The predicted value, in {un}, after one {one}", f"That is {a+b}."), (f"The number of {one}s needed for an increase of one", "This turns the rate upside down.")], rf"When \(x\) goes up by 1, \(y\) goes up by {a}. So {a} is the predicted change for each {one}.", a*1+b-b == a
@t('statistics', 'easy')
def estimate():
    n0, p = pick(50, 80, 100, 200), pick(10, 15, 20, 25, 30, 40, 60); N = pick(600, 900, 1200, 2000, 3000); k = F(n0*p, 100); who, do = pick(('students at a school', 'walk to school'), ('members of one library', 'read e-books'), ('workers at a company', 'take the bus'), ('visitors to a park', 'bring a dog'))
    return f"In a random sample of {n0} of the {N} {who}, {k} {do}. Based on the sample, what is the best estimate of the number of all {N} {who} who {do}?", F(N*p, 100), [(k, "This is the number in the sample only."), (N-F(N*p, 100), "This estimates the people who do not."), (F(N, 1)/n0*(100 if k == p else p), "Used the percent as if it were the number in the sample." if k != p else "Used the sample size instead of the number counted.")], rf"The share in the sample is \(\frac{{{k}}}{{{n0}}} = {p/100:g}\). Then \({p/100:g} \times {N} = {F(N*p,100)}\).", k.denominator == 1 and k/n0*N == F(N*p, 100)
@t('statistics', 'medium')
def margin():
    p, e = ri(30, 70), ri(2, 6); who = pick('voters in a city support a new bridge', 'students in a district eat breakfast', 'homes in a county have a garden', 'users of an app pay for it')
    f = lambda a, b: f"Between {a}% and {b}%"
    return f"From a random sample, researchers estimate that {p}% of {who}, with a margin of error of {e} percentage points. Which range is most reasonable for the true percent?", f(p-e, p+e), [(f(p, p+e), "The true value can also be below the estimate."), (f(p-2*e, p+2*e), "Used twice the margin of error on each side."), (f(p-e, p), "The true value can also be above the estimate.")], rf"Go one margin of error each way: \({p}-{e}={p-e}\) and \({p}+{e}={p+e}\).", (p-e+p+e)/2 == p

# ---------- geometry
@t('circles', 'easy')
def eqradius():
    r, h, k = ri(3, 12), ri(1, 9), ri(1, 9)
    return rf"In the xy-plane, a circle has the equation \((x - {h})^2 + (y - {k})^2 = {r*r}\). What is the radius of the circle?", r, [(r*r, "This is the radius squared."), (F(r*r, 2), "Divided by 2 instead of taking the square root."), (2*r, "This is the diameter.")], rf"The right side of the equation is \(r^2\). So \(r^2 = {r*r}\) and \(r = {r}\).", r != 4 and isqrt(r*r) == r
@t('circles', 'easy')
def circum():
    d = 2*ri(3, 15); r = d//2; s = lambda v: rf"\({v}\pi\)"
    return f"A circle has a radius of {r} centimeters. What is its circumference, in centimeters?", s(d), [(s(r), f"The circumference is \\(2\\pi r\\), so double this."), (s(r*r), rf"This is the area, \(\pi r^2\), in square centimeters."), (s(2*d), "Doubled twice. The radius is already half of the diameter.")], rf"The circumference is \(2\pi r = 2\pi({r}) = {d}\pi\).", 2*r == d and r != 4
@t('circles', 'medium')
def arc():
    a = pick(30, 40, 45, 60, 72, 90, 120); r = pick(6, 9, 10, 12, 15, 18, 20, 24); L = F(a, 360)*2*r; s = lambda v: rf"\({v}\pi\)"
    return rf"A circle has a radius of {r}. An arc of the circle is cut off by a central angle of \({a}^\circ\). What is the length of the arc?", s(L), [(s(2*r), "This is the length of the whole circle."), (s(L*r/2), "This is the area of the slice, not the length of the arc."), (s(L/2), "Used the radius instead of the diameter for the circumference.")], rf"The arc is \(\frac{{{a}}}{{360}}\) of the circle. The whole circle is \(2\pi({r}) = {2*r}\pi\), so the arc is \({L}\pi\).", L.denominator == 1 and L % 2 == 0 and L*360 == a*2*r
@t('circles', 'medium')
def center():
    h, k, r = ri(2, 9), ri(2, 9), ri(2, 9); s = lambda a, b: rf"\(({a}, {b})\)"
    return rf"In the xy-plane, a circle has the equation \((x + {h})^2 + (y - {k})^2 = {r*r}\). What are the coordinates of its center?", s(-h, k), [(s(h, -k), "Both signs are reversed. The equation subtracts the coordinates of the center."), (s(h, k), rf"\(x + {h}\) is the same as \(x - (-{h})\), so the first coordinate is negative."), (s(-h, -k), rf"\(y - {k}\) already subtracts, so the second coordinate is positive.")], rf"A circle with center \((a, b)\) has the equation \((x - a)^2 + (y - b)^2 = r^2\). Here \(a = -{h}\) and \(b = {k}\).", (-h+h)**2+(k-k)**2 == 0
@t('angles-triangles', 'medium')
def similar():
    a, b, k = ri(3, 9), ri(4, 12), pick(2, 3, 4, F(3, 2), F(5, 2))
    return rf"Triangle \(ABC\) is similar to triangle \(DEF\), where \(A\) corresponds to \(D\) and \(B\) corresponds to \(E\). \(AB = {a}\), \(BC = {b}\), and \(DE = {a*k}\). What is the length of \(EF\)?", b*k, [(b+a*k-a, "Added the difference. Similar figures are scaled by multiplying."), (F(b)/k, "Divided by the scale factor instead of multiplying."), (a*k, r"This is the length of \(DE\).")], rf"The scale factor is \(\frac{{{a*k}}}{{{a}}} = {n(F(k))}\). Then \(EF = {b} \times {n(F(k))} = {b*k}\).", a != b and F(a*k).denominator == 1 and F(b*k).denominator == 1 and F(a*k)/a == F(b*k)/b
@t('angles-triangles', 'medium')
def exterior():
    a, b = ri(25, 80), ri(25, 80)
    return rf"In triangle \(PQR\), the measure of angle \(P\) is \({a}^\circ\) and the measure of angle \(Q\) is \({b}^\circ\). Side \(QR\) is extended past \(R\) to point \(S\). What is the measure, in degrees, of angle \(PRS\)?", a+b, [(180-a-b, r"This is the angle inside the triangle at \(R\)."), (180-a, rf"Subtracted only angle \(P\) from 180."), (180-b, rf"Subtracted only angle \(Q\) from 180.")], rf"The angle inside at \(R\) is \(180 - {a} - {b} = {180-a-b}\). Angle \(PRS\) makes a straight line with it: \(180 - {180-a-b} = {a+b}\).", 180-(180-a-b) == a+b and a != b

out, seen, no = [], set(), 1
for skill, level, grid, f in T:
    got = tries = 0
    while got < 4:
        tries += 1; assert tries < 20000, f.__name__
        q, ans, wrong, why, ok = f(); c = [(m(ans), "")]+[(m(v), w) for v, w in wrong]
        if not ok or q in seen or len({x[0] for x in c}) < 4: continue
        if isinstance(ans, str): R.shuffle(c)
        else: c.sort(key=lambda x: next(F(v) for v in [ans]+[z[0] for z in wrong] if m(v) == x[0]))
        out.append({"id": f"mb-{no:03}", "skill": skill, "level": level, "q": q, "choices": [x[0] for x in c], "answer": [x[1] for x in c].index(""), "why": why, "wrong": [x[1] for x in c]})
        seen.add(q); got += 1; no += 1
Path(__file__).parent.parent.joinpath("js/data/q-math-basics.js").write_text("SAT.addQuestions([\n"+",\n".join(json.dumps(x, ensure_ascii=False) for x in out)+"\n]);\n")
from collections import Counter
print(len(out), Counter(x["level"] for x in out), Counter(x["answer"] for x in out))
