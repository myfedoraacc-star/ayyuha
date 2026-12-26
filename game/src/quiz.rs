//! Math questions made from a seed: the same seed always gives the same question, so a card only stores its number.
//! Every maker works backwards from its answer, and the tests put that answer back into the question.

pub struct Item { pub skill: &'static str, pub q: String, pub choices: Vec<String>, pub answer: usize, pub why: String, pub wrong: Vec<String> }

pub struct Rng(u64);
impl Rng {
    fn next(&mut self) -> u64 { self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15); let mut z = self.0; z = (z ^ z >> 30).wrapping_mul(0xBF58476D1CE4E5B9); z = (z ^ z >> 27).wrapping_mul(0x94D049BB133111EB); z ^ z >> 31 }
    fn int(&mut self, a: i64, b: i64) -> i64 { a + (self.next() % (b - a + 1) as u64) as i64 }
    fn of<T: Copy>(&mut self, list: &[T]) -> T { list[(self.next() % list.len() as u64) as usize] }
    fn sign(&mut self) -> i64 { self.of(&[-1, 1]) }
}
fn gcd(a: i64, b: i64) -> i64 { if b == 0 { a.abs() } else { gcd(b, a % b) } }
fn frac(n: i64, d: i64) -> String {
    let g = gcd(n, d).max(1); let (n, d) = (n / g * d.signum(), d.abs() / g);
    if d == 1 { format!("\\({n}\\)") } else { format!("\\({}\\dfrac{{{}}}{{{d}}}\\)", if n < 0 { "-" } else { "" }, n.abs()) }
}
fn m(n: i64) -> String { format!("\\({n}\\)") }
/// "+ 5" or "- 5".
fn plus(n: i64) -> String { if n < 0 { format!("- {}", -n) } else { format!("+ {n}") } }
/// A term such as "+ 3x"; nothing when the coefficient is 0.
fn term(n: i64, v: &str) -> String { match n { 0 => String::new(), 1 => format!(" + {v}"), -1 => format!(" - {v}"), n if n < 0 => format!(" - {}{v}", -n), n => format!(" + {n}{v}") } }
fn co(n: i64) -> String { match n { 1 => String::new(), -1 => "-".into(), n => n.to_string() } }

/// Right answer first, then three (wrong answer, reason). `None` when two choices coincide: the caller tries again.
fn item(r: &mut Rng, skill: &'static str, q: String, right: String, wrong: [(String, &str); 3], why: String) -> Option<Item> {
    let mut all = vec![(right, "")]; all.extend(wrong);
    for i in 0..4 { for j in 0..i { if all[i].0 == all[j].0 { return None; } } }
    let answer = r.int(0, 3) as usize;
    all.swap(0, answer);
    Some(Item { skill, q, choices: all.iter().map(|c| c.0.clone()).collect(), answer, why, wrong: all.iter().map(|c| c.1.to_string()).collect() })
}

type Maker = fn(&mut Rng) -> Option<Item>;
/// (name, level, maker). Names are saved inside cards: never rename or reorder what a name means.
pub const MAKERS: [(&str, usize, Maker); 21] = [
    ("line", 0, line), ("shift", 0, shift), ("percent", 0, percent), ("value", 0, value), ("mean", 0, mean), ("scale", 0, scale), ("slope", 0, slope),
    ("chain", 1, chain), ("nosol", 1, nosol), ("sum", 1, sum), ("double", 1, double), ("roots", 1, roots), ("newmean", 1, newmean), ("perp", 1, perp),
    ("disc", 2, disc), ("tangent", 2, tangent), ("circle", 2, circle), ("reverse", 2, reverse), ("inf", 2, inf), ("solid", 2, solid), ("factor", 2, factor),
];
pub fn make(name: &str, seed: u32) -> Option<Item> {
    let (_, _, f) = MAKERS.iter().find(|k| k.0 == name)?;
    let mut r = Rng(seed as u64 + 1);
    (0..2000).find_map(|_| f(&mut r))
}

fn line(r: &mut Rng) -> Option<Item> {
    let (a, x, b) = (r.int(3, 9), r.sign() * r.int(2, 12), r.sign() * r.int(3, 20));
    let c = a * x + b;
    item(r, "linear-one-var", format!("If \\({a}x {} = {c}\\), what is the value of \\(x\\)?", plus(b)), m(x),
        [(m(-x), "This has the wrong sign."), (m(a * x), "This is the value of the x-term. Divide it by the coefficient."), (frac(c + b, a), "The constant was moved to the other side without changing its sign.")],
        format!("Move the constant: \\({a}x = {}\\). Divide by {a}: \\(x = {x}\\).", c - b))
}
fn shift(r: &mut Rng) -> Option<Item> {
    let (k, a, p) = (r.int(4, 15), r.int(2, 9), r.int(2, 6));
    let add = r.int(1, 12);
    item(r, "linear-one-var", format!("If \\(x + {a} = {k}\\), what is the value of \\({p}x + {}\\)?", p * a + add), m(p * k + add),
        [(m(k - a), "This is the value of x, not of the expression."), (m(p * k), "This leaves out the extra constant."), (m(p * (k - a) + add), "This leaves out part of the constant term.")],
        format!("\\({p}x + {} = {p}(x + {a}) + {add} = {p}({k}) + {add} = {}\\). You never need \\(x\\) itself.", p * a + add, p * k + add))
}
fn percent(r: &mut Rng) -> Option<Item> {
    let (p, n) = (r.of(&[15, 20, 25, 30, 35, 40, 45, 60, 65, 70, 80]), r.int(4, 30) * 20);
    let what = r.of(&["tickets for a concert", "seeds in a tray", "books on a cart", "members of a club"]);
    let tail = r.of(&["were counted by noon", "were labeled on Monday"]);
    item(r, "percentages", format!("Of the {n} {what}, {p}% {tail}. How many {tail}?"), m(n * p / 100),
        [(m(n - n * p / 100), "This is the number that were not."), (m(n * p / 10), "The decimal point is one place off."), (m(n - p), "The percent was subtracted as if it were a count.")],
        format!("\\({n} \\times \\dfrac{{{p}}}{{100}} = {}\\).", n * p / 100))
}
fn value(r: &mut Rng) -> Option<Item> {
    let (a, b, x) = (r.sign() * r.int(2, 9), r.sign() * r.int(2, 15), -r.int(2, 8));
    item(r, "linear-functions", format!("The function \\(f\\) is defined by \\(f(x) = {a}x {}\\). What is the value of \\(f({x})\\)?", plus(b)), m(a * x + b),
        [(m(-a * x + b), "The negative sign of the input was dropped."), (m(a * x - b), "The constant was given the wrong sign."), (m(a + x + b), "The coefficient was added to the input instead of multiplied.")],
        format!("\\({a}({x}) {} = {}\\).", plus(b), a * x + b))
}
fn mean(r: &mut Rng) -> Option<Item> {
    let v: Vec<i64> = (0..4).map(|_| r.int(6, 30)).collect();
    let (avg, s) = (r.int(12, 26), v.iter().sum::<i64>());
    let x = 5 * avg - s;
    if !(2..=60).contains(&x) { return None; }
    item(r, "one-var-data", format!("The mean of the five numbers {}, {}, {}, {}, and \\(n\\) is {avg}. What is the value of \\(n\\)?", v[0], v[1], v[2], v[3]), m(x),
        [(m(avg), "This is the mean, not the missing number."), (m(4 * avg - s), "The total was found for four numbers instead of five."), (m(x + avg), "The total was found for six numbers instead of five.")],
        format!("The total must be \\(5 \\times {avg} = {}\\). The known numbers add to {s}, so \\(n = {} - {s} = {x}\\).", 5 * avg, 5 * avg))
}
fn scale(r: &mut Rng) -> Option<Item> {
    let (a, k, b) = (r.int(3, 9), r.int(2, 6), r.int(4, 14));
    if a == b { return None; }
    item(r, "angles-triangles", format!("Triangle \\(ABC\\) is similar to triangle \\(DEF\\), where \\(A\\), \\(B\\), and \\(C\\) correspond to \\(D\\), \\(E\\), and \\(F\\). If \\(AB = {a}\\), \\(DE = {}\\), and \\(BC = {b}\\), what is \\(EF\\)?", a * k), m(b * k),
        [(m(b + a * k - a), "The same amount was added to each side. Similar figures multiply."), (m(a * k), "This is the length of DE."), (m(b * k * k), "The scale factor was used twice, as for area.")],
        format!("The scale factor is \\({} \\div {a} = {k}\\), so \\(EF = {b} \\times {k} = {}\\).", a * k, b * k))
}
fn slope(r: &mut Rng) -> Option<Item> {
    let (x1, y1, dx, dy) = (r.int(-6, 4), r.int(-6, 6), r.int(2, 7), r.sign() * r.int(1, 9));
    let (x2, y2) = (x1 + dx, y1 + dy);
    item(r, "linear-functions", format!("In the \\(xy\\)-plane, a line passes through the points \\(({x1}, {y1})\\) and \\(({x2}, {y2})\\). What is the slope of the line?"), frac(dy, dx),
        [(frac(-dy, dx), "The points were taken in a different order on top and bottom."), (frac(dx, dy), "This is the change in x over the change in y."), (frac(-dx, dy), "This is the slope of a perpendicular line.")],
        format!("\\(\\dfrac{{y_2 - y_1}}{{x_2 - x_1}} = \\dfrac{{{y2} - ({y1})}}{{{x2} - ({x1})}} = \\dfrac{{{dy}}}{{{dx}}}\\)."))
}

fn chain(r: &mut Rng) -> Option<Item> {
    let (u, d) = (r.of(&[10, 20, 30, 40, 50, 60]), r.of(&[10, 20, 25, 30, 40, 50]));
    let end = (100 + u) * (100 - d); let net = end - 10000;   // hundredths of a percent
    if net % 100 != 0 || net == 0 { return None; }
    let say = |n: i64| if n < 0 { format!("{}% less", -n) } else { format!("{n}% greater") };
    if u == d { return None; }
    item(r, "percentages", format!("The price of a coat was increased by {u}%, and the new price was then decreased by {d}%. How does the final price compare with the original price?"), format!("It is {}.", say(net / 100)),
        [(format!("It is {}.", say(u - d)), "The two percents were combined as if they had the same base."), (format!("It is {}.", say(-net / 100)), "The size is right, but the direction is reversed."), (format!("It is {}.", say(u + d)), "Both changes were treated as increases.")],
        format!("Multiply the factors: \\({} \\times {} = {}\\). That is {} than the original.", (100 + u) as f64 / 100.0, (100 - d) as f64 / 100.0, end as f64 / 10000.0, say(net / 100)))
}
fn nosol(r: &mut Rng) -> Option<Item> {
    let (p, q, b) = (r.int(2, 7), r.int(2, 8), r.sign() * r.int(1, 9));
    let c = p * b + r.sign() * r.int(1, 9);
    if c == 0 { return None; }
    item(r, "linear-one-var", format!("\\[{p}({q}x {}) = kx {}\\]\n\nIn the equation, \\(k\\) is a constant. The equation has no solution. What is the value of \\(k\\)?", plus(b), plus(c)), m(p * q),
        [(m(q), "The number outside the parentheses was not distributed."), (m(p + q), "The factors were added instead of multiplied."), (m(-p * q), "The coefficients must be equal, not opposite.")],
        format!("Distribute: \\({}x {} = kx {}\\). There is no solution when the \\(x\\)-coefficients match and the constants do not, so \\(k = {}\\).", p * q, plus(p * b), plus(c), p * q))
}
fn sum(r: &mut Rng) -> Option<Item> {
    let (a, b, x, y) = (r.int(2, 9), r.int(2, 9), r.int(-6, 12), r.int(-6, 12));
    if a == b || x == y || x + y == 0 { return None; }
    item(r, "systems", format!("\\[{a}x + {b}y = {}\\]\\[{b}x + {a}y = {}\\]\n\nThe solution to the system is \\((x, y)\\). What is the value of \\(x + y\\)?", a * x + b * y, b * x + a * y), m(x + y),
        [(m((a + b) * (x + y)), "This is the sum of the equations before dividing."), (m(x), "This is only x."), (m(x - y), "This comes from subtracting the equations, not adding them.")],
        format!("Add the equations: \\({}x + {}y = {}\\). Divide by {}: \\(x + y = {}\\).", a + b, a + b, (a + b) * (x + y), a + b, x + y))
}
fn double(r: &mut Rng) -> Option<Item> {
    let (n, h, k) = (r.int(3, 25) * 10, r.int(2, 6), r.int(3, 5));
    let f = r.of(&[2i64, 3]);
    let word = if f == 2 { "doubles" } else { "triples" };
    item(r, "nonlinear-functions", format!("A culture starts with {n} cells, and the number of cells {word} every {h} hours. How many cells are there after {} hours?", h * k), m(n * f.pow(k as u32)),
        [(m(n * f * k), "The growth was treated as linear."), (m(n * f.pow(k as u32 - 1)), "One growth period is missing."), (m(n * f.pow(k as u32 + 1)), "One growth period too many.")],
        format!("{} hours is \\({} \\div {h} = {k}\\) periods, so the count is \\({n}({f})^{{{k}}} = {}\\).", h * k, h * k, n * f.pow(k as u32)))
}
fn roots(r: &mut Rng) -> Option<Item> {
    let (a, b) = (r.int(2, 11), -r.int(1, 10));
    if a == -b { return None; }
    item(r, "nonlinear-equations", format!("\\[x^2{} {} = 0\\]\n\nWhat is the positive solution to the equation?", term(-(a + b), "x"), plus(a * b)), m(a),
        [(m(-b), "This is the negative solution with its sign removed."), (m((a + b).abs()), "This is the size of the sum of the solutions."), (m(-a * b), "This is the size of the product of the solutions.")],
        format!("Factor: \\((x - {a})(x + {}) = 0\\). The solutions are {a} and {b}, and the positive one is {a}.", -b))
}
fn newmean(r: &mut Rng) -> Option<Item> {
    let (n, a, d) = (r.int(4, 9), r.int(50, 80), r.sign() * r.int(1, 4));
    let x = (n + 1) * (a + d) - n * a;
    item(r, "one-var-data", format!("The mean of {n} test scores is {a}. When one more score is included, the mean of all {} scores is {}. What is the added score?", n + 1, a + d), m(x),
        [(m(a + d), "This is the new mean, not the new score."), (m(a + 2 * d), "This averages the old mean and the new score as if there were only two scores."), (m(a + n * d), "This counts the change for the old scores but not for the new one.")],
        format!("Old total: \\({n} \\times {a} = {}\\). New total: \\({} \\times {} = {}\\). The difference is {x}.", n * a, n + 1, a + d, (n + 1) * (a + d)))
}
fn perp(r: &mut Rng) -> Option<Item> {
    let (a, b, c) = (r.int(2, 9), r.sign() * r.int(2, 9), r.int(1, 20));
    if gcd(a, b) != 1 { return None; }
    item(r, "linear-two-var", format!("Line \\(p\\) is defined by \\({a}x{} = {c}\\). Line \\(q\\) is perpendicular to line \\(p\\) in the \\(xy\\)-plane. What is the slope of line \\(q\\)?", term(b, "y")), frac(b, a),
        [(frac(-a, b), "This is the slope of line p."), (frac(-b, a), "This is the reciprocal, but its sign was not changed."), (frac(a, b), "The sign was changed, but not the fraction.")],
        format!("Line \\(p\\) has slope {}. The perpendicular slope is its negative reciprocal, {}.", frac(-a, b), frac(b, a)))
}

fn disc(r: &mut Rng) -> Option<Item> {
    let (a, h) = (r.int(2, 5), r.int(2, 8));
    let b = 2 * a * h;
    item(r, "nonlinear-equations", format!("\\[{a}x^2 - {b}x + c = 0\\]\n\nIn the equation, \\(c\\) is a constant. The equation has exactly one solution. What is the value of \\(c\\)?"), m(a * h * h),
        [(m(4 * a * h * h), "The 4 in the discriminant was left out when solving for c."), (m(h * h), "This works only when the leading coefficient is 1."), (m(b * b), "This is only the first part of the discriminant.")],
        format!("One solution means \\(b^2 - 4ac = 0\\): \\({b}^2 = 4({a})c\\), so \\(c = \\dfrac{{{}}}{{{}}} = {}\\).", b * b, 4 * a, a * h * h))
}
fn tangent(r: &mut Rng) -> Option<Item> {
    let (d, mm, c) = (2 * r.int(2, 6), r.sign() * r.int(1, 5), r.int(5, 40));
    let b = mm - d;   // x^2 + (b - m)x + c - k has a double root at d/2
    let k = c - d * d / 4;
    item(r, "nonlinear-equations", format!("In the \\(xy\\)-plane, the graph of \\(y = {}x + k\\) intersects the graph of \\(y = x^2{} {}\\) at exactly one point. What is the value of the constant \\(k\\)?", co(mm), term(b, "x"), plus(c)), m(k),
        [(m(c), "This is the parabola's y-intercept."), (m(c + d * d / 4), "The sign was lost when solving for k."), (m(c - d * d), "The discriminant was not divided by 4.")],
        format!("Set them equal: \\(x^2 - {d}x + ({c} - k) = 0\\). One solution means \\({} - 4({c} - k) = 0\\), so \\({c} - k = {}\\) and \\(k = {k}\\).", d * d, d * d / 4))
}
fn circle(r: &mut Rng) -> Option<Item> {
    let (h, k, rad) = (r.sign() * r.int(1, 7), r.sign() * r.int(1, 7), r.int(3, 11));
    let f = rad * rad - h * h - k * k;
    if f == 0 || f == rad { return None; }
    let near = if f > 0 { format!("\\(\\sqrt{{{f}}}\\)") } else { m(rad + 1) };
    item(r, "circles", format!("\\[x^2 + y^2{}{} = {f}\\]\n\nThe equation represents a circle in the \\(xy\\)-plane. What is the radius of the circle?", term(-2 * h, "x"), term(-2 * k, "y")), m(rad),
        [(m(rad * rad), "This is the square of the radius."), (near, if f > 0 { "The squares were not completed before taking the root." } else { "The squares were added incorrectly." }), (m(2 * rad), "This is the diameter.")],
        format!("Complete both squares by adding {} and {} to each side: \\((x {})^2 + (y {})^2 = {}\\). The radius is {rad}.", h * h, k * k, plus(-h), plus(-k), rad * rad))
}
fn reverse(r: &mut Rng) -> Option<Item> {
    let (u, d, o) = (r.of(&[20, 25, 40, 50]), r.of(&[10, 20, 30, 40]), r.int(2, 20) * 20);
    let up = o * (100 + u); if up * (100 - d) % 10000 != 0 { return None; }
    let end = up * (100 - d) / 10000;
    let net = 100 + u - d;
    if net == 100 || end * 100 % net != 0 { return None; }
    item(r, "percentages", format!("A store raised the price of a lamp by {u}% and later reduced the new price by {d}%. The final price was ${end}. What was the original price?"), format!("${o}"),
        [(format!("${}", end * 100 / net), "The two percents were combined before dividing."), (format!("${}", up / 100), "This is the price after the increase."), (format!("${end}"), "This is the final price.")],
        format!("The original price \\(P\\) satisfies \\(P \\times {} \\times {} = {end}\\), so \\(P = {o}\\).", (100 + u) as f64 / 100.0, (100 - d) as f64 / 100.0))
}
fn inf(r: &mut Rng) -> Option<Item> {
    let (a, b, c, t) = (r.int(2, 7), r.sign() * r.int(2, 7), r.int(2, 9), r.int(2, 5));
    if a == b { return None; }
    item(r, "systems", format!("\\[{a}x{} = {c}\\]\\[px{} = q\\]\n\nIn the system, \\(p\\) and \\(q\\) are constants. The system has infinitely many solutions. What is the value of \\(p + q\\)?", term(b, "y"), term(b * t, "y")), m(t * (a + c)),
        [(m(a + c), "The first equation was not multiplied."), (m(t * a), "This is only p."), (m(t * a + c), "The constant was not multiplied.")],
        format!("The second equation must be {t} times the first, because \\({} = {t} \\times ({b})\\). So \\(p = {}\\), \\(q = {}\\), and \\(p + q = {}\\).", b * t, a * t, c * t, t * (a + c)))
}
fn solid(r: &mut Rng) -> Option<Item> {
    let (k, v) = (r.of(&[2, 3, 4, 5]), r.int(2, 15) * 3);
    let s = r.of(&["cylinder", "cone", "sphere", "pyramid", "cube"]);
    item(r, "area-volume", format!("Two {s}s are similar. The surface area of the larger {s} is {} times the surface area of the smaller {s}. If the volume of the smaller {s} is {v} cubic centimeters, what is the volume, in cubic centimeters, of the larger {s}?", k * k), m(v * k * k * k),
        [(m(v * k * k), "The area ratio was used for volume."), (m(v * k), "The length ratio was used for volume."), (m(v * k.pow(4)), "The area ratio was squared.")],
        format!("Areas scale by \\(k^2 = {}\\), so \\(k = {k}\\). Volumes scale by \\(k^3 = {}\\), and \\({v} \\times {} = {}\\).", k * k, k.pow(3), k.pow(3), v * k.pow(3)))
}
fn factor(r: &mut Rng) -> Option<Item> {
    let (z, a, b) = (r.sign() * r.int(2, 4), r.sign() * r.int(1, 6), r.sign() * r.int(1, 9));
    let c = -(z.pow(3) + a * z * z + b * z);
    if c == 0 { return None; }
    item(r, "nonlinear-functions", format!("\\[p(x) = x^3{}{} + c\\]\n\nIn the function, \\(c\\) is a constant. If \\(x {}\\) is a factor of \\(p(x)\\), what is the value of \\(c\\)?", term(a, "x^2"), term(b, "x"), plus(-z)), m(c),
        [(m(-c), "The sign was not changed when solving for c."), (m(z.pow(3) - a * z * z + b * z), "This comes from substituting the opposite of the zero."), (m(-z), "This is the constant in the factor.")],
        format!("If \\(x {}\\) is a factor, then \\(p({z}) = 0\\). So \\({} + c = 0\\), and \\(c = {c}\\).", plus(-z), -c))
}

/// JSON in the same shape as the written questions.
pub fn json(id: &str, name: &str, i: &Item) -> String {
    let s = |t: &str| format!("\"{}\"", t.replace('\\', "\\\\").replace('"', "\\\"").replace('\n', "\\n"));
    let l = |v: &[String]| v.iter().map(|t| s(t)).collect::<Vec<_>>().join(",");
    let level = ["easy", "medium", "hard"][MAKERS.iter().find(|k| k.0 == name).map_or(0, |k| k.1)];
    format!("{{\"id\":{},\"skill\":\"{}\",\"level\":\"{level}\",\"q\":{},\"choices\":[{}],\"answer\":{},\"why\":{},\"wrong\":[{}]}}", s(id), i.skill, s(&i.q), l(&i.choices), i.answer, s(&i.why), l(&i.wrong))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_maker_gives_four_different_choices_and_repeats_from_its_seed() {
        for (name, _, _) in MAKERS {
            let mut spots = [0; 4];
            for seed in 0..3000 {
                let i = make(name, seed).unwrap_or_else(|| panic!("{name} {seed}"));
                assert_eq!(i.choices.len(), 4);
                for (k, c) in i.choices.iter().enumerate() { assert_eq!(i.wrong[k].is_empty(), k == i.answer, "{name} {seed}"); assert!(!i.choices[..k].contains(c)); }
                assert!(!i.q.contains("--") && !i.q.contains("+ -") && !i.q.contains(" 1x"), "{name} {seed}: {}", i.q);
                assert_eq!(i.q, make(name, seed).unwrap().q);
                spots[i.answer] += 1;
            }
            assert!(spots.iter().all(|n| *n > 600), "{name} {spots:?}");
        }
        assert!(make("nope", 1).is_none());
    }
    /// Prints samples as JSON lines; tools/check_generated.py solves them again from the text alone.
    #[test]
    #[ignore]
    fn print_samples() { for (n, _, _) in MAKERS { for seed in 0..150 { println!("ITEM{}", json(&format!("gen:{n}:{seed}"), n, &make(n, seed).unwrap())); } } }
}
