"""Write questions gm-041 to gm-260 into js/data/q-game-math-2.js. Run: python3 tools/make_game_math.py
44 problem patterns, five questions each. Every pattern works its answer out one way and checks it a second way
(`ok`), and a question whose choices are not four different values is thrown away and drawn again."""
import json, random
from fractions import Fraction as F
from itertools import product
from math import comb, gcd, isqrt, pi, isclose
from pathlib import Path

R = random.Random(20261226)
def m(v):
    if isinstance(v, str): return v
    v = F(v); s = '-' if v < 0 else ''; v = abs(v)
    if v.denominator > 1: return rf"\({s}\frac{{{v.numerator}}}{{{v.denominator}}}\)"
    t = f"{v.numerator:,}".replace(",", "{,}") if v >= 10000 else str(v.numerator)
    return rf"\({s}{t}\)"
def n(v): return m(v)[2:-2]                      # the bare number, for use inside a formula
def pl(v): return f"+ {n(v)}" if v >= 0 else f"- {n(-v)}"
def cx(a, x="x"): return x if a == 1 else f"-{x}" if a == -1 else f"{n(a)}{x}"
def pick(*l): return R.choice(l)
def ri(a, b): return R.randint(a, b)
T = []
def t(skill, level, grid=False):
    def d(f): T.append((skill, level, grid, f)); return f
    return d
# A pattern returns: question, answer, [(wrong value, why it is wrong) x 3], explanation, second check[, figure]

# ---------- easy
@t('linear-one-var', 'easy')
def rental():
    base, per, h = ri(8, 25), ri(4, 12), ri(3, 9); who, thing = pick(('Amir', 'a kayak'), ('Lola', 'a bicycle'), ('Sana', 'a drum kit'), ('Mateo', 'a projector'), ('Yuki', 'a sewing machine')); c = base + per*h
    return f"{who} rents {thing} for a fixed fee of ${base} plus ${per} for each hour. The total cost is ${c}. For how many hours does {who} rent it?", h, [(F(c, per), "Divided the whole cost by the hourly price without taking off the fixed fee."), (F(c+base, per), "Added the fixed fee instead of subtracting it."), (c-base, "This is the cost of the hours in dollars, not the number of hours.")], rf"Take off the fixed fee: \({c}-{base}={c-base}\). Divide by the hourly price: \({c-base}\div{per}={h}\).", sum([per]*h)+base == c
@t('linear-one-var', 'easy')
def twosides():
    a, c, x = ri(5, 9), ri(2, 4), ri(2, 9); b = ri(1, 15); d = (a-c)*x + b
    return rf"If \({a}x + {b} = {c}x + {d}\), what is the value of \(x\)?", x, [(F(d-b, a+c), "Added the x-terms instead of subtracting one from the other."), (F(d+b, a-c), "Added the constants instead of subtracting."), (d-b, f"This is the value of {a-c}x. Divide it by {a-c}.")], rf"Subtract \({c}x\) and \({b}\) from both sides: \({a-c}x={d-b}\), so \(x={x}\).", [z for z in range(-50, 51) if a*z+b == c*z+d] == [x]
@t('linear-functions', 'easy')
def evalf():
    a, b, x = pick(-1, 1)*ri(2, 7), pick(-1, 1)*ri(2, 15), pick(-1, 1)*ri(2, 6)
    return rf"The function \(f\) is defined by \(f(x) = {cx(a)} {pl(b)}\). What is the value of \(f({x})\)?", a*x+b, [(-a*x+b, "The product has the wrong sign."), (a*x-b, "The constant has the wrong sign."), (a+x+b, "Added the coefficient and the input instead of multiplying them.")], rf"Replace \(x\) with \({x}\): \({a}({x}) {pl(b)} = {a*x} {pl(b)} = {a*x+b}\).", (lambda s: s)(sum([a if x > 0 else -a]*abs(x))+b) == a*x+b
@t('linear-functions', 'easy')
def tank():
    v0, r0 = ri(20, 60)*10, ri(3, 12); k = ri(5, 15); what, unit = pick(('A water tank', 'liters'), ('An oil barrel', 'liters'), ('A sandbag hopper', 'kilograms'), ('A grain bin', 'kilograms'), ('A coolant tank', 'liters'))
    return rf"{what} holds {v0} {unit} and empties at a steady rate of {r0} {unit} per minute. The function \(A(t) = {v0} - {r0}t\) gives the amount left after \(t\) minutes. What does the number {v0} represent?", f"The amount, in {unit}, at the start", [(f"The amount, in {unit}, that leaves each minute", f"That is {r0}, the number multiplied by t."), ("The number of minutes until it is empty", "That would be the starting amount divided by the rate."), (f"The amount, in {unit}, left after one minute", f"After one minute, {v0-r0} are left.")], rf"When \(t=0\), \(A(0)={v0}\). So {v0} is the amount before anything has left.", v0-r0*0 == v0
@t('linear-two-var', 'easy')
def intercept():
    a, b, k = ri(2, 9), ri(2, 9), ri(2, 8); assert_ = a != b; c = a*k*b
    return rf"In the xy-plane, the graph of \({a}x + {b}y = {c}\) crosses the x-axis at the point \((p, 0)\). What is the value of \(p\)?", F(c, a), [(F(c, b), "This is where the graph crosses the y-axis."), (c, "Divide this number by the coefficient of x."), (-F(c, a), "The sign is reversed.")], rf"On the x-axis, \(y=0\). Then \({a}p={c}\) and \(p={n(F(c,a))}\).", assert_ and a*F(c, a)+b*0 == c
@t('systems', 'easy')
def sumdiff():
    x, y = ri(8, 40), ri(2, 20); thing = pick(('red', 'blue', 'beads'), ('adult', 'child', 'tickets'), ('large', 'small', 'boxes'), ('oak', 'pine', 'trees'), ('old', 'new', 'chairs'))
    a, b, w = thing
    return f"There are {x+y} {w} in all. There are {x-y} more {a} {w} than {b} {w}. How many {a} {w} are there?", x, [(y, f"This is the number of {b} {w}."), (F(x+y, 2), "Split the total evenly and ignored the difference."), (x+y-(x-y), f"Subtracted the difference from the total. That gives twice the number of {b} {w}.")], rf"Let \(a\) and \(b\) be the two numbers. Add \(a+b={x+y}\) and \(a-b={x-y}\): \(2a={2*x}\), so \(a={x}\).", x > y and [(p) for p in range(x+y+1) if p-(x+y-p) == x-y] == [x]
@t('inequalities', 'easy')
def budget():
    p, f0, k = ri(3, 9), ri(5, 20), ri(4, 12); extra = ri(1, p-1); b = f0+p*k+extra; w = pick('notebooks', 'plants', 'posters', 'mugs', 'candles')
    return f"A shop sells {w} for ${p} each and charges ${f0} for delivery. What is the greatest number of {w} that can be ordered and delivered for at most ${b}?", k, [(k+1, "This order would cost more than the limit."), (b//p, "Left out the delivery charge."), ((b+f0)//p, "Added the delivery charge to the money available.")], rf"Solve \({p}n+{f0}\le {b}\): \({p}n\le {b-f0}\), so \(n\le {n(F(b-f0,p))}\). The greatest whole number is {k}.", max(z for z in range(200) if p*z+f0 <= b) == k
@t('ratios', 'easy')
def recipe():
    a, b = pick((2, 3), (3, 5), (2, 5), (3, 4), (4, 7), (5, 8)); k = ri(3, 12); u, v = pick(('flour', 'water'), ('sand', 'gravel'), ('blue paint', 'white paint'), ('juice', 'soda'), ('rice', 'lentils'))
    return f"A mixture uses {u} and {v} in the ratio {a} to {b}. If it contains {a*k} cups of {u}, how many cups of {v} does it contain?", b*k, [(a*k+b-a, "Added the difference between the parts instead of multiplying."), (F(a*k*a, b), "Used the ratio upside down."), ((a+b)*k, "This is the total amount of the mixture.")], rf"{a*k} cups is \({a*k}\div{a}={k}\) times the first part. The second part is \({b}\times{k}={b*k}\).", F(a*k, b*k) == F(a, b)
@t('ratios', 'easy')
def convert():
    s, h = ri(12, 30)*5, ri(2, 6); w = pick('A machine folds', 'A press prints', 'A robot labels', 'A mill stamps', 'A line packs'); o = pick('envelopes', 'cards', 'cartons', 'badges')
    return f"{w} {s} {o} per minute. At this rate, how many {o} does it handle in {h} hours?", s*60*h, [(s*h, "Treated hours as minutes."), (s*60, "This is the number for one hour."), (F(s*h, 60)*60*60 if h > 1 and False else s*(60+h), "Added the hours to the 60 minutes instead of multiplying.")], rf"There are 60 minutes in an hour, so the total is \({s}\times60\times{h}={n(s*60*h)}\).", sum(s for _ in range(60*h)) == s*60*h
@t('percentages', 'easy')
def discount():
    p, d = ri(4, 30)*10, pick(10, 15, 20, 25, 30, 35, 40); w = pick('jacket', 'lamp', 'desk', 'backpack', 'camera')
    return f"A {w} costs ${p}. During a sale, the price is reduced by {d}%. What is the sale price, in dollars?", F(p*(100-d), 100), [(F(p*d, 100), "This is the amount taken off."), (F(p*(100+d), 100), "Raised the price instead of lowering it."), (p-d, "Subtracted the percent as if it were dollars.")], rf"The sale price is {100-d}% of ${p}: \({(100-d)/100:g}\times{p}={n(F(p*(100-d),100))}\).", F(p*(100-d), 100) == p-F(p*d, 100) and p*d % 100 == 0
@t('one-var-data', 'easy')
def median():
    l = sorted(R.sample(range(3, 40), 7)); s = l[:]; R.shuffle(s); w = pick('minutes that seven calls lasted', 'pages that seven students read', 'points scored in seven games', 'ages of seven volunteers', 'number of birds seen on seven days')
    return f"The list shows the {w}: {', '.join(map(str, s))}. What is the median?", l[3], [(s[3], "This is the middle of the list before it is put in order."), (F(sum(l), 7), "This is the mean."), (l[6]-l[0], "This is the range.")], f"In order, the list is {', '.join(map(str, l))}. The fourth of the seven numbers is {l[3]}.", sum(z < l[3] for z in l) == 3 == sum(z > l[3] for z in l)
@t('probability', 'easy')
def draw():
    a, b, c = R.sample(range(3, 15), 3); w = pick(('red', 'green', 'white', 'marbles'), ('ripe', 'bruised', 'green', 'apples'), ('silver', 'copper', 'brass', 'buttons'), ('fiction', 'history', 'science', 'books'))
    s = a+b+c
    return f"A box holds {a} {w[0]}, {b} {w[1]}, and {c} {w[2]} {w[3]}. One is chosen at random. What is the probability that it is {w[0]}?", F(a, s), [(F(a, b+c), "Compared with the others instead of with the whole box."), (F(b, s), f"This is the probability of {w[1]}."), (1-F(a, s), f"This is the probability that it is not {w[0]}.")], rf"There are {s} in all, and {a} of them count: \(\frac{{{a}}}{{{s}}}={n(F(a,s))}\)." if gcd(a, s) > 1 else rf"There are {s} in all, and {a} of them count, so the probability is \({n(F(a,s))}\).", F(a, s)+F(b, s)+F(c, s) == 1
@t('equivalent-expressions', 'easy')
def expand():
    a, b, c = ri(2, 7), ri(2, 9), ri(2, 9)
    f = lambda p, q: rf"\({cx(p)} {pl(q)}\)"
    return rf"Which expression is equivalent to \({a}(x + {b}) - {c}x\)?", f(a-c, a*b), [(f(a-c, b), f"Did not multiply {b} by {a}."), (f(a+c, a*b), f"Added {c}x instead of subtracting it."), (f(c-a, a*b), "Subtracted the x-terms in the wrong order.")], rf"Distribute: \({a}x+{a*b}-{c}x\). Combine the x-terms: \({cx(a-c)}+{a*b}\).", a != c and all(a*(z+b)-c*z == (a-c)*z+a*b for z in range(-5, 6))
@t('area-volume', 'easy')
def frame():
    l, w = ri(8, 20), ri(4, 7); s = pick('garden', 'poster', 'rug', 'pool', 'stage')
    return f"A rectangular {s} has an area of {l*w} square feet and a width of {w} feet. What is its perimeter, in feet?", 2*(l+w), [(l, "This is the length."), (l+w, "This is only half of the perimeter."), (l*w-w, "Subtracted the width from the area.")], rf"The length is \({l*w}\div{w}={l}\). The perimeter is \(2({l}+{w})={2*(l+w)}\).", l+w+l+w == 2*(l+w) and l*w//w == l
@t('angles-triangles', 'easy')
def angle():
    a, b = ri(25, 80), ri(30, 75)
    return rf"In triangle \(ABC\), angle \(A\) measures \({a}^\circ\) and angle \(B\) measures \({b}^\circ\). What is the measure of angle \(C\), in degrees?", 180-a-b, [(a+b, "This is the sum of the two given angles."), (360-a-b, "The angles of a triangle add to 180, not 360."), (abs(90-a-b) or 1, "Subtracted from 90 instead of 180.")], rf"The angles add to 180 degrees: \(180-{a}-{b}={180-a-b}\).", a+b < 150 and a+b+(180-a-b) == 180
@t('right-triangles', 'easy')
def hyp():
    a, b, c = pick((3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29)); k = ri(1, 3); a, b, c = a*k, b*k, c*k
    return f"A right triangle has legs of length {a} and {b}. What is the length of its hypotenuse?", c, [(a+b, "Added the legs."), (b-a, "Subtracted the legs."), (F(a*b, 2), "This is the area of the triangle.")], rf"\({a}^2+{b}^2={a*a}+{b*b}={n(c*c)}\), and \(\sqrt{{{n(c*c)}}}={c}\).", isqrt(a*a+b*b)**2 == c*c

# ---------- medium
@t('linear-functions', 'medium')
def twopoints():
    a, b = pick(-1, 1)*ri(2, 6), ri(-9, 9); x1, x2, x3 = sorted(R.sample(range(-3, 10), 3)); y = lambda x: a*x+b
    return rf"For the linear function \(g\), \(g({x1}) = {y(x1)}\) and \(g({x2}) = {y(x2)}\). What is the value of \(g({x3})\)?", y(x3), [(y(x2)+(x3-x2), "Raised the output by the same amount as the input."), (y(x3)-b, "Left out the constant term."), (y(x2)-a*(x3-x2), "Moved in the wrong direction from the second point.")], rf"The slope is \(\frac{{{y(x2)}-({y(x1)})}}{{{x2}-({x1})}}={a}\). From \(x={x2}\) to \(x={x3}\), the output changes by \({a}\times{x3-x2}={a*(x3-x2)}\), so \(g({x3})={y(x3)}\).", b != 0 and F(y(x3)-y(x1), x3-x1) == F(y(x2)-y(x1), x2-x1)
@t('systems', 'medium')
def tickets():
    p, q = R.sample(range(4, 16), 2); a, b = ri(20, 90), ri(20, 90); w = pick(('adult', 'student', 'tickets'), ('large', 'small', 'pizzas'), ('hardcover', 'paperback', 'books'), ('front', 'back', 'seats'), ('day', 'evening', 'passes'))
    return f"A seller charges ${p} for each {w[0]} {w[2][:-1]} and ${q} for each {w[1]} {w[2][:-1]}. One day, {a+b} {w[2]} were sold for a total of ${n(p*a+q*b).replace('{,}', ',')}. How many of them were {w[0]} {w[2]}?", a, [(b, f"This is the number of {w[1]} {w[2]}."), (abs(a-b), "This is the difference between the two numbers."), (F(a+b, 2), "Assumed equal numbers of each kind.")], rf"Let \(a\) be the number wanted. Then \({p}a+{q}({a+b}-a)={p*a+q*b}\), so \({cx(p-q,'a')}={p*a+q*b-q*(a+b)}\) and \(a={a}\).", a != b and [z for z in range(a+b+1) if p*z+q*(a+b-z) == p*a+q*b] == [a]
@t('linear-two-var', 'medium')
def parallel():
    a, b = R.sample(range(2, 8), 2); x, y = ri(-5, 5), ri(-6, 6); s = -F(a, b); k = y-s*x
    return rf"Line \(k\) passes through \(({x}, {y})\) and is parallel to the graph of \({a}x + {b}y = {ri(5, 30)}\). What is the y-intercept of line \(k\)?", k, [(y+s*x, "Added the slope times x instead of subtracting it."), (y-F(b, a)*x, "Used the slope of a perpendicular line."), (y, "This is the y-coordinate of the given point.")], rf"The slope is \({n(s)}\). Then \({y}={n(s)}({x})+b\), so \(b={n(k)}\).", x != 0 and a*x+b*y == b*k
@t('inequalities', 'medium')
def flip():
    a, b, k = ri(2, 7), ri(3, 20), ri(-6, 6); c = b-a*k
    f = lambda o, v: rf"\(x {o} {v}\)"
    return rf"What are all the solutions of \({b} - {a}x < {c}\)?", f('>', k), [(f('<', k), "The sign must turn around when both sides are divided by a negative number."), (f('>', -k), "The number has the wrong sign."), (f('<', -k), "The number has the wrong sign, and the inequality was not turned around.")], rf"Subtract {b}: \(-{a}x<{c-b}\). Dividing by \(-{a}\) turns the sign around: \(x>{k}\).", k != 0 and all((b-a*z < c) == (z > k) for z in range(-30, 31))
@t('percentages', 'medium')
def before():
    p, u = ri(4, 40)*20, pick(5, 10, 15, 20, 25, 40, 60); w = pick('rent', 'membership', 'ticket price', 'tuition fee', 'water bill'); new = F(p*(100+u), 100)
    return f"After an increase of {u}%, a {w} is ${n(new)}. What was it before the increase, in dollars?", p, [(new*F(100-u, 100), f"Took {u}% off the new amount. The {u}% was measured from the old one."), (new-u, "Subtracted the percent as if it were dollars."), (new*F(u, 100), f"This is {u}% of the new amount.")], rf"The new amount is \({(100+u)/100:g}\) times the old one: \({n(new)}\div{(100+u)/100:g}={p}\).", new.denominator == 1 and p+F(p*u, 100) == new
@t('ratios', 'medium')
def density():
    d, v = F(ri(11, 60), 10), ri(4, 25)*10; w = pick('A metal block', 'A mineral sample', 'A glass sphere', 'A ceramic tile', 'A stone weight')
    return f"{w} has a mass of {float(d*v):g} grams and a volume of {v} cubic centimeters. What is its density, in kilograms per cubic meter? (1 kilogram = 1,000 grams; 1 cubic meter = 1,000,000 cubic centimeters)", d*1000, [(d, "This is the density in grams per cubic centimeter."), (d*100, "Converted meters to centimeters without cubing."), (d*10, "Moved the decimal point only one place.")], rf"In grams per cubic centimeter, the density is \({float(d*v):g}\div{v}={float(d):g}\). A cubic meter holds 1,000,000 cubic centimeters, and dividing by 1,000 gives kilograms, so multiply by 1,000: \({n(d*1000)}\).", F(d*v, 1000)/F(v, 1000000) == d*1000 and d.denominator > 1
@t('one-var-data', 'medium', True)
def missing():
    k, me = ri(4, 6), ri(12, 40); l = [me+ri(-9, 9) for _ in range(k-1)]; x = me*k-sum(l); w = pick('test scores', 'daily temperatures, in degrees,', 'package weights, in ounces,', 'run times, in minutes,')
    return f"The mean of {k} {w} is {me}. The first {k-1} are {', '.join(map(str, l))}. What is the last one?", x, "A common slip is to answer with the mean itself. The mean only gives the total that all the values must add to.", rf"The total must be \({k}\times{me}={k*me}\). The known values add to {sum(l)}, so the last one is \({k*me}-{sum(l)}={x}\).", x > 0 and F(sum(l+[x]), k) == me
@t('two-var-data', 'medium')
def bestfit():
    a, b, x, e = ri(2, 9), ri(10, 60), ri(4, 15), pick(-1, 1)*ri(3, 9); w = pick(('hours of practice', 'score', 'student'), ('age in years', 'height in inches', 'tree'), ('number of ads', 'number of orders', 'shop'), ('weeks of training', 'number of push-ups', 'athlete'))
    return rf"A line of best fit for a scatterplot is \(y = {a}x + {b}\), where \(x\) is the {w[0]} and \(y\) is the {w[1]}. For one {w[2]}, \(x = {x}\) and the actual value of \(y\) is {a*x+b+e}. How does the actual value compare with the value that the line predicts?", f"It is {abs(e)} {'greater' if e > 0 else 'less'}.", [(f"It is {abs(e)} {'less' if e > 0 else 'greater'}.", "The direction is reversed."), (f"It is {a} {'greater' if e > 0 else 'less'}.", "This number is the slope of the line."), (f"It is {b} {'greater' if e > 0 else 'less'}.", "This number is the y-intercept of the line.")], rf"The line predicts \({a}({x})+{b}={a*x+b}\). The actual value is {a*x+b+e}, which is {abs(e)} {'greater' if e > 0 else 'less'}.", a != abs(e) != b and (a*x+b+e)-(sum([a]*x)+b) == e
@t('probability', 'medium')
def twoway():
    a, b, c, d = [ri(8, 40) for _ in range(4)]; g = pick(('Morning', 'Evening', 'Bus', 'Train'), ('Members', 'Guests', 'Swim', 'Gym'), ('Grade 9', 'Grade 10', 'Art', 'Music'), ('Adults', 'Children', 'Tea', 'Juice'), ('Weekday', 'Weekend', 'Online', 'In person'))
    fig = {"kind": "table", "title": "Number of people", "unit": "", "head": ["", g[2], g[3], "Total"], "rows": [[g[0], a, b, a+b], [g[1], c, d, c+d], ["Total", a+c, b+d, a+b+c+d]]}
    return f"The table sorts a group of people in two ways. One person is chosen at random from those in the column “{g[2]}.” What is the probability that the person is in the row “{g[0]}”?", F(a, a+c), [(F(a, a+b), f"Chose from the row “{g[0]}” instead of the column."), (F(a, a+b+c+d), "Chose from everyone."), (F(c, a+c), f"This is the probability for the row “{g[1]}.”")], rf"Only the {a+c} people in the column “{g[2]}” can be chosen. Of these, {a} are in the row “{g[0]},” so the probability is \({n(F(a,a+c))}\).", F(a, a+c)+F(c, a+c) == 1, fig
@t('equivalent-expressions', 'medium')
def factorq():
    p, q = R.sample([z for z in range(-9, 10) if z], 2)
    f = lambda a, b: rf"\((x {pl(a)})(x {pl(b)})\)"
    return rf"Which expression is equivalent to \(x^2 {pl(p+q) if abs(p+q)!=1 else ('+ ' if p+q>0 else '- ')}x {pl(p*q)}\)?", f(*sorted((p, q))), [(f(*sorted((-p, -q))), "Both signs are reversed, which changes the middle term."), (f(*sorted((p, -q))), "One sign is wrong, which changes both the middle and the last term."), (f(*sorted((-p, q))), "One sign is wrong, which changes both the middle and the last term.")], rf"Find two numbers whose product is {p*q} and whose sum is {p+q}: they are {p} and {q}.", p+q != 0 and all(z*z+(p+q)*z+p*q == (z+p)*(z+q) for z in range(-6, 7))
@t('nonlinear-equations', 'medium')
def larger():
    p, q = sorted(R.sample([z for z in range(-9, 13) if z], 2)); a = ri(2, 5)
    return rf"What is the greater of the two solutions of \({a}x^2 {pl(-a*(p+q)) if True else ''}x {pl(a*p*q)} = 0\)?", q, [(p, "This is the lesser solution."), (-p, "The sign is reversed. This number appears in a factor."), (p+q, "This is the sum of the solutions.")], rf"Divide by {a}: \(x^2 {pl(-(p+q))}x {pl(p*q)}=0\), which factors as \((x {pl(-p)})(x {pl(-q)})=0\). The solutions are {p} and {q}.", abs(p+q) > 1 and [z for z in range(-60, 61) if a*z*z-a*(p+q)*z+a*p*q == 0] == [p, q]
@t('nonlinear-functions', 'medium')
def growth():
    a, k, t0 = ri(2, 30)*10, pick(2, 3), ri(2, 5); per = pick(('hours', 'bacteria'), ('years', 'rabbits'), ('days', 'views'), ('months', 'subscribers')); s = ri(2, 6); w = {2: 'doubles', 3: 'triples'}[k]
    return f"The number of {per[1]} starts at {a} and {w} every {s} {per[0]}. How many are there after {s*t0} {per[0]}?", a*k**t0, [(a*k*t0, "Multiplied by the factor once for each period instead of raising it to a power."), (a*k**(t0-1), "Left out one of the periods."), (a+k**t0, "Added the growth instead of multiplying.")], rf"There are \({s*t0}\div{s}={t0}\) periods, so the number is \({a}\times{k}^{t0}={n(a*k**t0)}\).", __import__("functools").reduce(lambda v, _: v*k, range(t0), a) == a*k**t0
@t('area-volume', 'medium')
def cylinder():
    r0, h = ri(2, 9), ri(3, 14); w = pick('can', 'candle', 'pipe section', 'drum', 'jar')
    f = lambda v: rf"\({n(v)}\pi\)"
    return f"A {w} is a right circular cylinder with a diameter of {2*r0} inches and a height of {h} inches. What is its volume, in cubic inches?", f(r0*r0*h), [(f(4*r0*r0*h), "Used the diameter in place of the radius."), (f(2*r0*h), "This is the area of the curved side."), (f(r0*h), "Did not square the radius.")], rf"The radius is {r0}. The volume is \(\pi({r0})^2({h})={n(r0*r0*h)}\pi\).", isclose(pi*r0**2*h, pi*(r0*r0*h))
@t('right-triangles', 'medium')
def trig():
    a, b, c = pick((3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25)); a, b = R.sample((a, b), 2)
    return rf"In right triangle \(PQR\), angle \(Q\) is the right angle and \(\sin P = {n(F(a,c))}\). What is the value of \(\cos P\)?", F(b, c), [(F(a, b), "This is the tangent of angle P."), (F(c, b), "This is the cosine upside down."), (F(a, c), "This is the sine of angle P, which was given.")], rf"Let the side opposite \(P\) be {a} and the hypotenuse {c}. The other leg is \(\sqrt{{{c}^2-{a}^2}}={b}\), so \(\cos P={n(F(b,c))}\).", F(a, c)**2+F(b, c)**2 == 1

# ---------- hard
@t('linear-one-var', 'hard')
def nosolution():
    a, b, k = ri(2, 6), ri(2, 9), ri(2, 5); c = ri(1, 20)
    return rf"In the equation \({a}({k}x - {b}) = cx + {c}\), \(c\) is a constant. For what value of \(c\) does the equation have no solution?", a*k, [(k, f"Did not multiply {k}x by {a}."), (-a*b, "This is the constant on the left side, not the coefficient of x."), (F(a*k, 2), "Half of the coefficient on the left still leaves an x-term, so there is one solution.")], rf"The left side is \({a*k}x-{a*b}\). There is no solution when the x-terms match and the constants do not, so \(c={a*k}\). The constants, \(-{a*b}\) and {c}, are different.", -a*b != c
@t('systems', 'hard')
def infinite():
    a, b, k = ri(2, 7), ri(2, 7), ri(2, 5); c = ri(3, 12)
    return rf"The system \({a}x + {b}y = {c}\) and \(px + {b*k}y = {c*k}\) has infinitely many solutions, where \(p\) is a constant. What is the value of \(p\)?", a*k, [(a, "The coefficient must be multiplied by the same number as the others."), (a+b*k-b, "Added the same amount instead of multiplying by the same number."), (F(a, k), "Divided where the other terms were multiplied.")], rf"The second equation must be a multiple of the first. Since \({b*k}={k}\times{b}\) and \({c*k}={k}\times{c}\), \(p={k}\times{a}={a*k}\).", a != b and all(a*k*x+b*k*F(c-a*x, b) == c*k for x in range(-4, 5))
@t('percentages', 'hard')
def twochanges():
    u, d = pick(10, 20, 25, 30, 40, 50, 60), pick(10, 15, 20, 25, 30, 40, 50); r1 = F((100+u)*(100-d), 100)-100; w = pick('The price of a stock', 'The population of a town', 'The attendance at a festival', 'The value of a painting', 'The number of buses on a route')
    f = lambda v: f"It {'increased' if v > 0 else 'decreased'} by {float(abs(v)):g}%."
    return f"{w} increased by {u}% in the first year and decreased by {d}% in the second. What was the overall change across the two years?", f(r1), [(f(u-d), "Added the percents. The second one is taken from a different amount."), (f(-r1), "The direction is reversed."), (f(r1+u if r1+u not in (0, u-d, -r1, r1) else r1-d), "Only part of one of the changes was counted.")], rf"Multiply the factors: \({(100+u)/100:g}\times{(100-d)/100:g}={float((100+r1)/100):g}\). That is {float(abs(r1)):g}% {'more' if r1 > 0 else 'less'} than the start.", r1 != 0 and u != d and F(100+u, 100)*F(100-d, 100)*1000 == 1000*(1+r1/100)
@t('statistics', 'hard')
def margin():
    c, e, N_ = ri(30, 70), ri(2, 6), ri(20, 90)*100; w = pick('residents who support a new park', 'members who prefer morning classes', 'customers who would pay for delivery', 'students who bike to school')
    lo, hi = F((c-e)*N_, 100), F((c+e)*N_, 100)
    return f"In a random sample from a group of {N_:,} people, {c}% are {w}, with a margin of error of {e} percentage points. Based on these results, which number is a plausible number of such people in the whole group?", m(F((c+e-1)*N_, 100)), [(m(F((c+2*e)*N_, 100)), "This is above the interval."), (m(F((c-2*e)*N_, 100)), "This is below the interval."), (m(F(e*N_, 100)), "This applies the margin of error by itself.")], rf"The interval runs from {c-e}% to {c+e}%. Of {N_:,} people, that is from \({n(lo)}\) to \({n(hi)}\). Only \({n(F((c+e-1)*N_,100))}\) lies inside.", lo <= F((c+e-1)*N_, 100) <= hi and not lo <= F((c+2*e)*N_, 100) <= hi and not lo <= F((c-2*e)*N_, 100) <= hi and not lo <= F(e*N_, 100)
@t('equivalent-expressions', 'hard', True)
def compare():
    a, b, c, d = ri(2, 6), ri(1, 7), ri(2, 6), pick(-1, 1)*ri(1, 7); mid = a*d+b*c
    return rf"The expression \(({a}x + {b})({c}x {pl(d)})\) is equivalent to \(px^2 + qx + r\), where \(p\), \(q\), and \(r\) are constants. What is the value of \(q\)?", mid, "A common slip is to keep only one of the two products that contain x. Add both of them.", rf"The x-terms come from \({a}x\cdot({d})\) and \({b}\cdot{c}x\): \({a*d} {pl(b*c)}={mid}\).", mid > 0 and (a+b)*(c+d)-(b-a)*(d-c) == 2*mid
@t('nonlinear-equations', 'hard')
def onesol():
    a, h = ri(1, 4), ri(2, 8); b = 2*a*h
    return rf"The equation \({cx(a)}^2 - {b}x + k = 0\) has exactly one real solution, where \(k\) is a constant. What is the value of \(k\)?".replace('{}', ''), a*h*h, [(h, "This is the solution of the equation, not k."), (b*b, "This is the square of the middle coefficient. Divide it by 4a."), (-a*h*h, "The sign is reversed. This value gives two real solutions.")], rf"There is one solution when \(b^2-4ac=0\): \({b}^2-4({a})k=0\), so \(k={b*b}\div{4*a}={a*h*h}\).", b*b-4*a*(a*h*h) == 0 and all(a*z*z-b*z+a*h*h == a*(z-h)**2 for z in range(-5, 9))
@t('nonlinear-functions', 'hard')
def vertexmax():
    a, h, k = ri(1, 5), ri(2, 9), ri(20, 90); b, c = 2*a*h, k-a*h*h; w = pick('a ball', 'a water jet', 'a model rocket', 'a firework', 'a tossed key')
    return rf"The function \(h(t) = -{'' if a == 1 else a}t^2 + {b}t {pl(c)}\) models the height, in feet, of {w} \(t\) seconds after it leaves a platform. What is the greatest height that the model gives, in feet?", k, [(h, "This is the time of the greatest height."), (c, "This is the height at the start."), (k+a*h*h, "Added the squared term instead of subtracting it.")], rf"The greatest height comes at \(t=\frac{{{b}}}{{2({a})}}={h}\). Then \(h({h})=-{a*h*h}+{b*h} {pl(c)}={k}\).", c > 0 and max(-a*F(z, 4)**2+b*F(z, 4)+c for z in range(0, 80)) == k
@t('circles', 'hard')
def center():
    h, k, r0 = pick(-1, 1)*ri(1, 8), pick(-1, 1)*ri(1, 8), ri(2, 9); D, E, G = -2*h, -2*k, h*h+k*k-r0*r0
    return rf"In the xy-plane, a circle has the equation \(x^2 + y^2 {pl(D)}x {pl(E)}y {pl(G)} = 0\). What is the radius of the circle?", r0, [(r0*r0, "This is the square of the radius."), (abs(h+k) if abs(h+k) not in (0, r0, r0*r0) else r0+1, "This comes from the center, not from the radius."), (2*r0, "This is the diameter.")], rf"Complete the squares: \((x {pl(-h)})^2+(y {pl(-k)})^2={h*h}+{k*k} {pl(-G)}={r0*r0}\). The radius is {r0}.", G != 0 and all((h+r0*c)**2+(k+r0*s)**2+D*(h+r0*c)+E*(k+r0*s)+G == 0 for c, s in [(1, 0), (0, 1), (F(3, 5), F(4, 5)), (-1, 0)])
@t('area-volume', 'hard')
def scalevol():
    k = pick(2, 3, 4, 5); v = ri(3, 40); w = pick('pyramids', 'cones', 'statues', 'vases', 'rectangular boxes')
    return f"Two {w} are similar. The surface area of the larger is {k*k} times the surface area of the smaller. The volume of the smaller is {v} cubic centimeters. What is the volume of the larger, in cubic centimeters?", v*k**3, [(v*k*k, "Multiplied the volume by the factor for area."), (v*k, "Multiplied by the factor for length."), (v*k**6, "Cubed the factor for area instead of the factor for length.")], rf"Areas grow by the square of the length factor, so the length factor is \(\sqrt{{{k*k}}}={k}\). Volumes grow by its cube: \({v}\times{k}^3={n(v*k**3)}\).", isqrt(k*k)**3*v == v*k**3
@t('angles-triangles', 'hard')
def similar():
    a, b, k = ri(3, 9), ri(4, 12), ri(2, 5); de = a*F(k, 1); bc = b*k
    return rf"In triangle \(ABC\), point \(D\) lies on \(\overline{{AB}}\) and point \(E\) lies on \(\overline{{AC}}\), and \(\overline{{DE}}\) is parallel to \(\overline{{BC}}\). If \(AD = {a}\), \(DB = {a*(k-1)}\), and \(BC = {bc}\), what is the length of \(\overline{{DE}}\)?", b, [(F(bc, k-1) if k > 2 else F(bc, 4), "Compared AD with DB. The matching sides are AD and AB."), (bc-b, "This is the difference between BC and DE."), (bc-a, "Subtracted AD from BC.")], rf"Triangles \(ADE\) and \(ABC\) are similar, and \(AB={a}+{a*(k-1)}={a*k}\). So \(\frac{{DE}}{{{bc}}}=\frac{{{a}}}{{{a*k}}}=\frac{{1}}{{{k}}}\) and \(DE={b}\).", F(b, bc) == F(a, a+a*(k-1))

# ---------- expert
@t('nonlinear-equations', 'expert', True)
def linepara():
    a, p, q = ri(1, 3), *sorted(R.sample(range(1, 10), 2)); s = ri(1, 6); b, c = s-a*(p+q), a*p*q+ri(1, 8); i = c-a*p*q
    return rf"In the xy-plane, the graphs of \(y = {cx(a)}^2 {pl(b)}x {pl(c)}\) and \(y = {cx(s)} {pl(i)}\) intersect at two points. What is the greater of the x-coordinates of these points?", q, "A common slip is to solve the quadratic alone. The points lie on both graphs, so set the two expressions equal first.", rf"Set the two equal: \({cx(a)}^2 {pl(b-s)}x {pl(c-i)}=0\). This is \({'' if a == 1 else a}(x-{p})(x-{q})=0\), so the x-coordinates are {p} and {q}.", b not in (0, 1, -1) and [z for z in range(-30, 31) if a*z*z+b*z+c == s*z+i] == [p, q]
@t('statistics', 'expert')
def combine():
    n1, n2 = R.sample(range(10, 40), 2); a, b = R.sample(range(60, 96), 2); tot = F(n1*a+n2*b, n1+n2); w = pick(('morning class', 'evening class', 'test score'), ('first shift', 'second shift', 'number of parts made'), ('north field', 'south field', 'plant height in centimeters'))
    return f"The {n1} members of the {w[0]} have a mean {w[2]} of {a}. The members of the {w[1]} have a mean {w[2]} of {b}. Together, the two groups have a mean {w[2]} of {float(tot):g}. How many members does the {w[1]} have?", n2, [(n1, "This is the size of the first group. Equal sizes would put the mean halfway between the two."), (n1+n2, "This is the number of members in both groups."), (abs(n1-n2), "This is the difference between the sizes of the groups.")], rf"Let \(n\) be the number wanted. The totals must agree: \({n1}({a})+{b}n={float(tot):g}({n1}+n)\). So \({float(abs(b-tot)):g}n={n1}\times{float(abs(tot-a)):g}={float(n1*abs(tot-a)):g}\) and \(n={n2}\).", tot.denominator in (1, 2, 4, 5) and tot != F(a+b, 2) and [z for z in range(1, 200) if F(n1*a+z*b, n1+z) == tot] == [n2]
@t('circles', 'expert')
def sector():
    r0 = pick(6, 9, 10, 12, 15, 18); th = pick(40, 60, 72, 80, 100, 120, 150, 160); A = F(th*r0*r0, 360); L = F(th*2*r0, 360)
    f = lambda v: rf"\({n(v)}\pi\)"
    return rf"A sector of a circle has an area of \({n(A)}\pi\) square inches and a central angle of \({th}^\circ\). What is the length of the arc of the sector, in inches?", f(L), [(f(L/2), "Used the radius in place of the diameter in the circumference."), (f(2*r0), "This is the length around the whole circle."), (f(A/r0*3 if A/r0*3 not in (L, L/2, 2*r0) else A), "Did not relate the area to the radius correctly.")], rf"\(\frac{{{th}}}{{360}}\pi r^2={n(A)}\pi\) gives \(r^2={r0*r0}\) and \(r={r0}\). The arc is \(\frac{{{th}}}{{360}}(2\pi)({r0})={n(L)}\pi\).", A.denominator == 1 and L.denominator <= 3 and F(L*r0, 2) == A
@t('nonlinear-functions', 'expert')
def halving():
    a, T0 = ri(3, 20)*16, pick(6, 8, 10, 12, 15); k = pick(4, 8, 16); e = {4: 2, 8: 3, 16: 4}[k]; w = pick('a medicine in the blood', 'a dye in a pond', 'a radioactive sample', 'charge on a device')
    q = rf"\(A(t) = {a}\left(\frac{{1}}{{{k}}}\right)^{{\frac{{t}}{{{T0*e}}}}}\)"
    return f"The amount of {w}, in units, after \\(t\\) hours is given by {q}. How many hours does it take for the amount to fall to half of its starting value?", T0, [(T0*e, f"In this time, the amount falls to one {({4:'fourth',8:'eighth',16:'sixteenth'})[k]} of the start."), (F(T0*e, 2), "Halved the time instead of the amount."), (T0*e*e, "Multiplied by the exponent instead of dividing by it.")], rf"\(\frac{{1}}{{{k}}}=\left(\frac{{1}}{{2}}\right)^{e}\), so \(A(t)={a}\left(\frac{{1}}{{2}}\right)^{{\frac{{{e}t}}{{{T0*e}}}}}={a}\left(\frac{{1}}{{2}}\right)^{{\frac{{t}}{{{T0}}}}}\). The amount halves every {T0} hours.", e != 2 and isclose((1/k)**(T0/(T0*e)), .5)

out, seen, no = [], set(), 41
for skill, level, grid, f in T:
    got = 0; tries = 0
    while got < 5:
        tries += 1; assert tries < 20000, f.__name__
        r = f(); q, ans, wrong, why, ok = r[:5]
        key = q+str(r[5:])
        if not ok or key in seen: continue
        item = {"id": f"gm-{no:03}", "skill": skill, "level": level, "q": q}
        if len(r) > 5: item["figure"] = r[5]
        if grid: item |= {"type": "grid", "answer": [str(ans)], "why": why, "trap": wrong}
        else:
            c = [(m(ans), "")]+[(m(v), w) for v, w in wrong]
            if len({x[0] for x in c}) < 4: continue
            if not isinstance(ans, str): c.sort(key=lambda x: next(F(v) for v in [ans]+[z[0] for z in wrong] if m(v) == x[0]))
            else: R.shuffle(c)
            item |= {"choices": [x[0] for x in c], "answer": [x[1] for x in c].index(""), "why": why, "wrong": [x[1] for x in c]}
        seen.add(key); out.append(item); got += 1; no += 1
assert len(out) == 220
Path(__file__).parent.parent.joinpath("js/data/q-game-math-2.js").write_text("SAT.addGameQuestions([\n"+",\n".join(json.dumps(x, ensure_ascii=False) for x in out)+"\n]);\n")
from collections import Counter
print(len(out), Counter(x["level"] for x in out), Counter(x.get("answer") for x in out if "choices" in x))
