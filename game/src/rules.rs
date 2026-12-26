//! Game rules: odds, rolls, fusing, attendance. No browser code, so `cargo test` covers it.

pub struct Stone {
    pub name: &'static str,
    /// Drops 1 roll in `odds`. The first stone takes whatever is left over.
    pub odds: u32,
    pub color: [f32; 3],
    pub about: &'static str,
}
const fn s(name: &'static str, odds: u32, color: [f32; 3], about: &'static str) -> Stone {
    Stone { name, odds, color, about }
}

pub const STONES: [Stone; 11] = [
    s("Chalk", 4, [0.93, 0.93, 0.88], "Left on every blackboard on campus."),
    s("Ink", 4, [0.32, 0.45, 1.0], "One drop from the pen that signed the first diploma."),
    s("Brick", 5, [0.95, 0.42, 0.28], "Fell off the dormitory. Nobody noticed."),
    s("Moss", 8, [0.42, 0.88, 0.36], "It only grows where people stop to read."),
    s("Amber", 12, [1.0, 0.66, 0.12], "A lamp that forgot how to go out."),
    s("Copper", 20, [1.0, 0.50, 0.32], "Hums when someone nearby is thinking hard."),
    s("Rain", 40, [0.40, 0.78, 1.0], "The same storm, held still."),
    s("Neon", 75, [1.0, 0.24, 0.55], "The cafe sign has been looking for it for years."),
    s("Glass", 150, [0.62, 1.0, 0.92], "Cut from the first pane of the dome."),
    s("Aurora", 400, [0.45, 1.0, 0.62], "Seen once over the observatory, and never explained."),
    s("Eclipse", 1000, [1.0, 0.86, 0.36], "The clock stopped the night it appeared."),
];
pub const N: usize = STONES.len();
pub const FUSE: u32 = 2;
pub const ROLLS_FULL: u32 = 6;
pub const ROLLS_SHORT: u32 = 3;
pub const MISS_COST: u32 = 3;
pub const WELCOME: u32 = 10;

/// Right answers in a row bend the odds of the rarer stones (1 in 12 and up).
pub fn luck(combo: u32) -> f64 { match combo { 0..=2 => 1.0, 3..=5 => 1.5, _ => 2.0 } }
fn chance(i: usize, luck: f64) -> f64 {
    if i == 0 { return 1.0 - (1..N).map(|k| chance(k, luck)).sum::<f64>(); }
    if STONES[i].odds >= 12 { luck / STONES[i].odds as f64 } else { 1.0 / STONES[i].odds as f64 }
}
/// The "1 in N" to print for the current luck.
pub fn one_in(i: usize, luck: f64) -> u32 { (1.0 / chance(i, luck)).round() as u32 }
/// Question level behind each stone: 0 easy, 1 medium, 2 hard, 3 expert.
pub fn level(stone: usize) -> usize { match stone { 0..=2 => 0, 3..=5 => 1, 6..=8 => 2, _ => 3 } }

pub struct Chapter { pub at: usize, pub year: &'static str, pub text: &'static str }
pub const STORY: [Chapter; 5] = [
    Chapter { at: 0, year: "First year", text: "The campus went dark years ago. The plinth in the square still asks questions, and every right answer turns a stone back into light." },
    Chapter { at: 3, year: "Second year", text: "Lights in the dormitory. Someone has started leaving books outside your door." },
    Chapter { at: 6, year: "Third year", text: "The cafe is open again. The old porter says the clock tower needs eleven stones, and that nobody has ever found them all." },
    Chapter { at: 9, year: "Final year", text: "The dome is glowing. People have begun to come back, and they ask who turned the lights on." },
    Chapter { at: 11, year: "Graduate", text: "The clock strikes for the first time in years. The whole campus is lit, and your name is on the door of the library." },
];
pub fn chapter(found: usize) -> usize { STORY.iter().rposition(|c| found >= c.at).unwrap_or(0) }

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum State { Sealed, Cracked, Solved }

/// One question in the inventory, with the stone it guards.
#[derive(Clone, Debug, PartialEq)]
pub struct Card {
    pub stone: usize,
    pub state: State,
    /// Day it was last answered. A cracked stone can be tried again on a later day.
    pub day: u32,
    /// Won stone put at stake for the next rarity.
    pub risked: bool,
    pub q: String,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Game {
    pub rolls: u32,
    /// Rolls still owed for missed classes, taken from the next class. Never more than one miss.
    pub debt: u32,
    pub counts: [u32; N],
    pub total: u32,
    pub combo: u32,
    pub cards: Vec<Card>,
    /// Stone whose colour lights the campus and the desktop.
    pub theme: Option<usize>,
    credited: u64,
    weeks: u32,
}

impl Default for Game {
    fn default() -> Self { Game { rolls: WELCOME, debt: 0, counts: [0; N], total: 0, combo: 0, cards: vec![], theme: None, credited: 0, weeks: 0 } }
}

impl Game {
    pub fn found(&self) -> usize { self.counts.iter().filter(|c| **c > 0).count() }
    pub fn luck(&self) -> f64 { luck(self.combo) }

    /// `unit` is a random number in 0..1. Each stone owns a slice as wide as its printed chance.
    pub fn pick(unit: f64, luck: f64) -> usize {
        let mut edge = 0.0;
        for i in (1..N).rev() {
            edge += chance(i, luck);
            if unit < edge { return i; }
        }
        0
    }
    fn seal(&mut self, stone: usize, q: String) -> usize {
        self.cards.push(Card { stone, state: State::Sealed, day: 0, risked: false, q });
        self.cards.len() - 1
    }
    /// Spend a roll. `ask` names a question for the stone. Returns the new card's index.
    pub fn roll(&mut self, unit: f64, ask: impl FnOnce(usize) -> String) -> Option<usize> {
        if self.rolls == 0 { return None; }
        self.rolls -= 1;
        self.total += 1;
        let stone = Self::pick(unit, self.luck());
        Some(self.seal(stone, ask(stone)))
    }
    pub fn open(&self, k: usize, day: u32) -> bool {
        self.cards.get(k).is_some_and(|c| c.state == State::Sealed || c.state == State::Cracked && day > c.day)
    }
    /// A right answer wins the stone. A wrong one cracks it until a later day.
    pub fn answer(&mut self, k: usize, right: bool, day: u32) -> bool {
        if !self.open(k, day) { return false; }
        let first = self.cards[k].state == State::Sealed;
        let c = &mut self.cards[k];
        c.day = day;
        if right {
            c.state = State::Solved;
            self.counts[c.stone] += 1;
            if first { self.combo += 1; }
        } else {
            // A lost gamble falls back to the stone that was at stake.
            if c.risked { c.stone -= 1; c.risked = false; }
            c.state = State::Cracked;
            self.combo = 0;
        }
        true
    }
    /// Right after a win: stake the stone on a harder question for the next one up.
    pub fn risk(&mut self, k: usize, ask: impl FnOnce(usize) -> String) -> bool {
        let Some(c) = self.cards.get_mut(k) else { return false };
        if c.state != State::Solved || c.risked || c.stone + 1 >= N || self.counts[c.stone] == 0 { return false; }
        self.counts[c.stone] -= 1;
        c.stone += 1;
        c.state = State::Sealed;
        c.risked = true;
        c.q = ask(c.stone);
        true
    }
    /// Fusing always leaves one stone in the socket, and gives a sealed stone to solve.
    pub fn can_fuse(&self, i: usize) -> bool { i + 1 < N && self.counts[i] > FUSE }
    pub fn fuse(&mut self, i: usize, ask: impl FnOnce(usize) -> String) -> Option<usize> {
        if !self.can_fuse(i) { return None; }
        self.counts[i] -= FUSE;
        Some(self.seal(i + 1, ask(i + 1)))
    }

    /// `classes`: (index, short) of finished classes. `missed`: (week, missed classes) of finished weeks.
    /// Each class and each week counts once. Returns (rolls earned, rolls lost).
    pub fn sync(&mut self, classes: &[(u32, bool)], missed: &[(u32, u32)]) -> (u32, u32) {
        let (mut earned, mut lost) = (0, 0);
        for &(i, short) in classes {
            if i >= 64 || self.credited >> i & 1 == 1 { continue; }
            self.credited |= 1 << i;
            let pay = if short { ROLLS_SHORT } else { ROLLS_FULL };
            let owed = self.debt.min(pay);
            self.debt -= owed;
            self.rolls += pay - owed;
            earned += pay - owed;
        }
        for &(w, n) in missed {
            if w >= 32 || self.weeks >> w & 1 == 1 { continue; }
            self.weeks |= 1 << w;
            let cost = n.min(7) * MISS_COST;
            let taken = cost.min(self.rolls);
            self.rolls -= taken;
            self.debt = (self.debt + cost - taken).min(MISS_COST);
            lost += taken;
        }
        (earned, lost)
    }

    pub fn save(&self) -> String {
        let counts: Vec<String> = self.counts.iter().map(u32::to_string).collect();
        let cards: Vec<String> = self.cards.iter().map(|c| format!("{},{},{},{},{}", c.stone, c.state as u8, c.day, c.risked as u8, c.q)).collect();
        format!("2|{}|{}|{:x}|{:x}|{}|{}|{}|{}|{}", self.rolls, self.debt, self.credited, self.weeks,
            self.theme.map_or(-1, |t| t as i32), self.total, counts.join(","), self.combo, cards.join(";"))
    }
    /// Reads this version and version 1, which had no questions.
    pub fn load(text: &str) -> Option<Game> {
        let p: Vec<&str> = text.split('|').collect();
        if !(p.len() == 10 && p[0] == "2" || p.len() == 8 && p[0] == "1") { return None; }
        let list: Vec<u32> = p[7].split(',').map(|x| x.parse().ok()).collect::<Option<_>>()?;
        let theme: i32 = p[5].parse().ok()?;
        let card = |t: &str| -> Option<Card> {
            let f: Vec<&str> = t.splitn(5, ',').collect();
            if f.len() != 5 || f[4].is_empty() { return None; }
            let stone: usize = f[0].parse().ok()?;
            let risked = f[3] == "1";
            if stone >= N || risked && stone == 0 { return None; }
            Some(Card { stone, state: match f[1] { "0" => State::Sealed, "1" => State::Cracked, "2" => State::Solved, _ => return None }, day: f[2].parse().ok()?, risked, q: f[4].into() })
        };
        Some(Game {
            rolls: p[1].parse().ok()?, debt: p[2].parse::<u32>().ok()?.min(MISS_COST),
            credited: u64::from_str_radix(p[3], 16).ok()?, weeks: u32::from_str_radix(p[4], 16).ok()?,
            theme: usize::try_from(theme).ok().filter(|t| *t < N), total: p[6].parse().ok()?, counts: list.try_into().ok()?,
            combo: p.get(8).map_or(Some(0), |c| c.parse().ok())?,
            cards: match p.get(9) { Some(t) if !t.is_empty() => t.split(';').map(card).collect::<Option<_>>()?, _ => vec![] },
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    struct Rng(u64);
    impl Rng { fn unit(&mut self) -> f64 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17; (self.0 >> 11) as f64 / (1u64 << 53) as f64 } }
    fn q(_: usize) -> String { "x".into() }

    #[test]
    fn drops_match_the_printed_odds_at_every_luck() {
        for (seed, l) in [(88172645463325252, 1.0), (1234567, 1.5), (987654321, 2.0)] {
            let (mut r, mut c, n) = (Rng(seed), [0u32; N], 4_000_000);
            for _ in 0..n { c[Game::pick(r.unit(), l)] += 1; }
            for i in 0..N {
                let got = n as f64 / c[i] as f64;
                assert!((got / one_in(i, l) as f64 - 1.0).abs() < 0.13, "{} luck {l}: 1 in {got:.1}, printed {}", STONES[i].name, one_in(i, l));
            }
        }
        for i in 0..N { assert_eq!(one_in(i, 1.0), STONES[i].odds); }
    }

    #[test]
    fn classes_and_weeks_count_once() {
        let mut g = Game::default();
        assert_eq!(g.sync(&[(0, false), (1, true)], &[]), (9, 0));
        assert_eq!(g.sync(&[(0, false), (1, true)], &[]), (0, 0));
        assert_eq!(g.sync(&[], &[(1, 1)]), (0, 3));
        assert_eq!(g.sync(&[], &[(1, 1)]), (0, 0));
        assert_eq!(g.rolls, 16);
    }

    #[test]
    fn a_bad_fortnight_costs_at_most_half_the_next_class_and_no_stones() {
        let mut g = Game { rolls: 0, ..Game::default() };
        g.counts[9] = 1;
        g.sync(&[], &[(1, 4), (2, 4)]);
        assert_eq!((g.rolls, g.debt, g.counts[9]), (0, 3, 1));
        assert_eq!(g.sync(&[(3, false)], &[]).0, 3);
        assert_eq!(g.sync(&[(4, false)], &[]).0, 6);
    }

    #[test]
    fn right_answers_win_and_wrong_ones_wait_a_day() {
        let mut g = Game::default();
        let k = g.roll(0.9999, q).unwrap();
        assert_eq!((g.cards[k].stone, g.found()), (0, 0));
        assert!(g.answer(k, false, 5));
        assert!(!g.open(k, 5) && !g.answer(k, true, 5));
        assert!(g.answer(k, true, 6));
        assert_eq!((g.counts[0], g.combo), (1, 0));
        assert!(!g.answer(k, true, 9), "a stone is won once");
        for _ in 0..3 { let k = g.roll(0.9999, q).unwrap(); g.answer(k, true, 6); }
        assert_eq!((g.combo, g.luck()), (3, 1.5));
        g.rolls = 0;
        assert_eq!(g.roll(0.5, q), None);
        assert!(!g.answer(99, true, 6));
    }

    #[test]
    fn a_gamble_moves_up_or_falls_back() {
        let mut g = Game::default();
        let k = g.roll(0.9999, q).unwrap();
        assert!(!g.risk(k, q), "nothing won yet");
        g.answer(k, true, 1);
        assert!(g.risk(k, q));
        assert_eq!((g.counts[0], g.cards[k].stone), (0, 1));
        let mut lost = g.clone();
        g.answer(k, true, 1);
        assert_eq!((g.counts[0], g.counts[1]), (0, 1));
        assert!(!g.risk(k, q), "one gamble per stone");
        lost.answer(k, false, 1);
        assert_eq!((lost.cards[k].stone, lost.counts[1]), (0, 0));
        lost.answer(k, true, 2);
        assert_eq!(lost.counts[0], 1);
    }

    #[test]
    fn fusing_keeps_the_last_stone_and_asks_a_question() {
        let mut g = Game::default();
        g.counts[0] = 2;
        assert_eq!(g.fuse(0, q), None);
        g.counts[0] = 3;
        let k = g.fuse(0, q).unwrap();
        assert_eq!((g.counts[0], g.counts[1], g.cards[k].stone), (1, 0, 1));
        g.counts[N - 1] = 9;
        assert_eq!(g.fuse(N - 1, q), None);
    }

    #[test]
    fn saves_round_trip_old_saves_load_and_junk_is_refused() {
        let mut g = Game::default();
        g.sync(&[(38, false)], &[(9, 2)]);
        g.theme = Some(7);
        for i in 0..4 { let k = g.roll(0.2 * i as f64, |s| format!("gen:line:{s}")).unwrap(); g.answer(k, i != 2, 40); }
        assert_eq!(Game::load(&g.save()), Some(g));
        let old = Game::load("1|9|0|1|0|-1|11|2,1,5,1,1,1,0,0,0,0,0").unwrap();
        assert_eq!((old.rolls, old.found(), old.cards.len()), (9, 6, 0));
        for bad in ["", "1|2", "3|0|0|0|0|-1|0|0,0,0,0,0,0,0,0,0,0,0", "1|0|0|0|0|-1|0|0,0", "2|0|0|0|0|-1|0|0,0,0,0,0,0,0,0,0,0,0|0|99,0,0,0,x", "2|0|0|0|0|-1|0|0,0,0,0,0,0,0,0,0,0,0|0|0,0,0,1,x"] {
            assert_eq!(Game::load(bad), None, "{bad}");
        }
    }

    /// Every class attended, realistic accuracy, spares fused: is the set complete by the last class?
    #[test]
    fn full_attendance_usually_finishes_the_set() {
        let right = [0.93, 0.82, 0.65, 0.5];
        let mut r = Rng(0x9E3779B97F4A7C15);
        let (runs, mut done, mut asked) = (1500, 0, 0u32);
        for _ in 0..runs {
            let mut g = Game::default();
            for class in 0..39u32 {
                let day = class + 1;
                g.sync(&[(class, false)], &[]);
                loop {
                    let next = (0..g.cards.len()).find(|&k| g.open(k, day));
                    if let Some(k) = next { let ok = r.unit() < right[level(g.cards[k].stone)]; g.answer(k, ok, day); asked += 1; }
                    else if g.roll(r.unit(), q).is_some() || (0..N).any(|i| g.fuse(i, q).is_some()) {}
                    else { break; }
                }
            }
            if g.found() == N { done += 1; }
        }
        println!("complete {:.1}%, questions per class {:.1}", 100.0 * done as f64 / runs as f64, asked as f64 / runs as f64 / 39.0);
        assert!(done * 100 >= runs * 85);
    }
}
