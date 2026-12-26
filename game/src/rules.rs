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

pub const STONES: [Stone; 21] = [
    s("Chalk", 6, [0.93, 0.93, 0.88], "Left on every blackboard on campus."),
    s("Ink", 6, [0.32, 0.45, 1.0], "One drop from the pen that signed the first diploma."),
    s("Brick", 7, [0.95, 0.42, 0.28], "Fell off the dormitory. Nobody noticed."),
    s("Moss", 8, [0.42, 0.88, 0.36], "It only grows where people stop to read."),
    s("Acorn", 10, [0.80, 0.56, 0.30], "Buried by a squirrel that meant to come back."),
    s("Amber", 12, [1.0, 0.66, 0.12], "A lamp that forgot how to go out."),
    s("Copper", 16, [1.0, 0.50, 0.32], "Hums when someone nearby is thinking hard."),
    s("Candle", 22, [1.0, 0.80, 0.50], "Burned through a whole night before an exam, and passed."),
    s("Rain", 30, [0.40, 0.78, 1.0], "The same storm, held still."),
    s("Frost", 45, [0.80, 0.93, 1.0], "From the one morning the fountain froze."),
    s("Neon", 60, [1.0, 0.24, 0.55], "The cafe sign has been looking for it for years."),
    s("Storm", 90, [0.64, 0.56, 1.0], "It struck the clock tower once. The clock has been late ever since."),
    s("Glass", 150, [0.62, 1.0, 0.92], "Cut from the first pane of the dome."),
    s("Midnight", 220, [0.42, 0.40, 0.92], "Belongs to the owl that lives above the reading room."),
    s("Comet", 300, [0.55, 0.88, 1.0], "Passes once in a lifetime. You were looking up."),
    s("Aurora", 400, [0.45, 1.0, 0.62], "Seen once over the observatory, and never explained."),
    s("Nebula", 600, [0.86, 0.42, 1.0], "Stars are still being made inside it."),
    s("Eclipse", 1000, [1.0, 0.86, 0.36], "The clock stopped the night it appeared."),
    s("Pulsar", 2000, [0.40, 1.0, 1.0], "It ticks more exactly than any clock on campus."),
    s("Crown", 4000, [1.0, 0.74, 0.20], "Worn by no one. It has been waiting for somebody to finish."),
    s("Infinity", 10000, [1.0, 0.95, 0.98], "Every other stone, seen from the end."),
];
/// Where the eleven stones of older saves sit in the list now.
const OLD: [usize; 11] = [0, 1, 2, 3, 5, 6, 8, 10, 12, 15, 17];
pub const N: usize = STONES.len();
pub const FUSE: u32 = 2;
pub const ROLLS_FULL: u32 = 6;
pub const ROLLS_SHORT: u32 = 3;
pub const MISS_COST: u32 = 3;
pub const WELCOME: u32 = 10;

/// The first rare stone. Luck multiplies these, and the common ones make room.
pub const RARE: usize = 5;
/// This many rolls in a row without a rare stone never happens: the last one is rare for certain.
pub const PITY: u32 = 8;
/// Rolls for opening the campus on a new day.
pub const DAILY: u32 = 3;

/// Right answers in a row bend the odds.
pub fn luck(combo: u32) -> f64 { match combo { 0..=1 => 1.0, 2..=3 => 1.5, 4..=6 => 2.0, _ => 3.0 } }
fn rare(luck: f64) -> f64 { (RARE..N).map(|k| luck / STONES[k].odds as f64).sum() }
fn chance(i: usize, luck: f64) -> f64 {
    if i == 0 { return 1.0 - (1..N).map(|k| chance(k, luck)).sum::<f64>(); }
    if i >= RARE { luck / STONES[i].odds as f64 } else { (1.0 - rare(luck)) / (1.0 - rare(1.0)) / STONES[i].odds as f64 }
}
/// The "1 in N" to print for the current luck.
pub fn one_in(i: usize, luck: f64) -> u32 { (1.0 / chance(i, luck)).round() as u32 }
/// Question level behind each stone: 0 easy, 1 medium, 2 hard, 3 expert.
pub fn level(stone: usize) -> usize { match stone { 0..=3 => 0, 4..=8 => 1, 9..=14 => 2, _ => 3 } }

pub struct Chapter { pub at: usize, pub year: &'static str, pub text: &'static str }
pub const STORY: [Chapter; 5] = [
    Chapter { at: 0, year: "First year", text: "The campus went dark years ago. The plinth in the square still asks questions, and every right answer turns a stone back into light." },
    Chapter { at: 4, year: "Second year", text: "Lights in the dormitory. Someone has started leaving books outside your door." },
    Chapter { at: 8, year: "Third year", text: "The cafe is open again. The old porter says the clock tower needs twenty-one stones, and that nobody has ever found them all." },
    Chapter { at: 14, year: "Final year", text: "The dome is glowing. People have begun to come back, and they ask who turned the lights on." },
    Chapter { at: N, year: "Graduate", text: "The clock strikes for the first time in years. The whole campus is lit, and your name is on the door of the library." },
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
    /// Made by fusing, so solving it gives no roll back.
    pub fused: bool,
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
    /// Rolls since the last rare stone.
    pub dry: u32,
    /// Last day the daily rolls were given.
    seen: u32,
}

impl Default for Game {
    fn default() -> Self { Game { rolls: WELCOME, debt: 0, counts: [0; N], total: 0, combo: 0, cards: vec![], theme: None, credited: 0, weeks: 0, dry: 0, seen: 0 } }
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
        self.cards.push(Card { stone, state: State::Sealed, day: 0, risked: false, fused: false, q });
        self.cards.len() - 1
    }
    /// Spend a roll. `ask` names a question for the stone. Returns the new card's index.
    pub fn roll(&mut self, unit: f64, ask: impl FnOnce(usize) -> String) -> Option<usize> {
        if self.rolls == 0 { return None; }
        self.rolls -= 1;
        self.total += 1;
        // Rare stones own the low end of 0..1, so a certain rare one is the same draw, squeezed into that end.
        let l = self.luck();
        let stone = Self::pick(if self.dry + 1 >= PITY { unit * rare(l) * 0.999_999 } else { unit }, l);
        self.dry = if stone >= RARE { 0 } else { self.dry + 1 };
        Some(self.seal(stone, ask(stone)))
    }
    pub fn open(&self, k: usize, day: u32) -> bool {
        self.cards.get(k).is_some_and(|c| c.state == State::Sealed || c.state == State::Cracked && day > c.day)
    }
    /// The first visit of a day gives rolls. Returns how many.
    pub fn visit(&mut self, day: u32) -> u32 {
        if day <= self.seen { return 0; }
        self.seen = day;
        self.rolls += DAILY;
        DAILY
    }
    /// A right answer wins the stone and gives the roll back, so a run lasts until a miss. A wrong one cracks it until a later day.
    pub fn answer(&mut self, k: usize, right: bool, day: u32) -> bool {
        if !self.open(k, day) { return false; }
        let first = self.cards[k].state == State::Sealed;
        let c = &mut self.cards[k];
        c.day = day;
        if right {
            c.state = State::Solved;
            self.counts[c.stone] += 1;
            if first { self.combo += 1; if !c.fused && !c.risked { self.rolls += 1; } }
        } else {
            // A lost gamble falls back to the stone that was at stake.
            if c.risked { c.stone -= 1; c.risked = false; }
            c.state = State::Cracked;
            self.combo = 0;
        }
        true
    }
    /// The stone won last goes back to its question, to be repaired on a later day.
    pub fn crack(&mut self, day: u32) -> Option<usize> {
        let counts = self.counts;
        let c = self.cards.iter_mut().rev().find(|c| c.state == State::Solved && counts[c.stone] > 0)?;
        c.state = State::Cracked; c.day = day; c.risked = false;
        self.counts[c.stone] -= 1;
        Some(c.stone)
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
        let k = self.seal(i + 1, ask(i + 1));
        self.cards[k].fused = true;
        Some(k)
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
        let cards: Vec<String> = self.cards.iter().map(|c| format!("{},{},{},{},{}", c.stone, c.state as u8, c.day, if c.fused { 2 } else { c.risked as u8 }, c.q)).collect();
        format!("3|{}|{}|{:x}|{:x}|{}|{}|{}|{}|{}|{}|{}", self.rolls, self.debt, self.credited, self.weeks,
            self.theme.map_or(-1, |t| t as i32), self.total, counts.join(","), self.combo, cards.join(";"), self.dry, self.seen)
    }
    /// Reads this version, version 2, which had eleven stones, and version 1, which had no questions.
    pub fn load(text: &str) -> Option<Game> {
        let p: Vec<&str> = text.split('|').collect();
        if !(p.len() == 12 && p[0] == "3" || p.len() == 10 && p[0] == "2" || p.len() == 8 && p[0] == "1") { return None; }
        let old = p[0] != "3";
        let list: Vec<u32> = p[7].split(',').map(|x| x.parse().ok()).collect::<Option<_>>()?;
        if list.len() != if old { OLD.len() } else { N } { return None; }
        let mut counts = [0; N];
        for (i, n) in list.into_iter().enumerate() { counts[if old { OLD[i] } else { i }] = n; }
        let place = |i: usize| if old { OLD.get(i).copied() } else { Some(i).filter(|i| *i < N) };
        let theme: i32 = p[5].parse().ok()?;
        let card = |t: &str| -> Option<Card> {
            let f: Vec<&str> = t.splitn(5, ',').collect();
            if f.len() != 5 || f[4].is_empty() { return None; }
            let stone = place(f[0].parse().ok()?)?;
            let risked = f[3] == "1";
            if risked && stone == 0 { return None; }
            Some(Card { stone, state: match f[1] { "0" => State::Sealed, "1" => State::Cracked, "2" => State::Solved, _ => return None }, day: f[2].parse().ok()?, risked, fused: f[3] == "2", q: f[4].into() })
        };
        Some(Game {
            rolls: p[1].parse().ok()?, debt: p[2].parse::<u32>().ok()?.min(MISS_COST),
            credited: u64::from_str_radix(p[3], 16).ok()?, weeks: u32::from_str_radix(p[4], 16).ok()?,
            theme: usize::try_from(theme).ok().and_then(place), total: p[6].parse().ok()?, counts,
            dry: p.get(10).map_or(Some(0), |c| c.parse().ok())?, seen: p.get(11).map_or(Some(0), |c| c.parse().ok())?,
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
        for (seed, l) in [(88172645463325252, 1.0), (1234567, 1.5), (987654321, 2.0), (55555, 3.0)] {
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
        let before = g.rolls;
        for _ in 0..3 { let k = g.roll(0.9999, q).unwrap(); g.answer(k, true, 6); }
        assert_eq!((g.combo, g.luck(), g.rolls), (3, 1.5, before), "right answers give the roll back");
        g.rolls = 0;
        assert_eq!(g.roll(0.5, q), None);
        assert!(!g.answer(99, true, 6));
    }

    #[test]
    fn a_dry_spell_ends_in_a_rare_stone_and_days_pay_once() {
        let mut g = Game { rolls: 0, ..Game::default() };
        assert_eq!((g.visit(1000), g.visit(1000), g.visit(1001), g.rolls), (DAILY, 0, DAILY, 2 * DAILY));
        g.rolls = 20;
        let got: Vec<usize> = (0..PITY).map(|_| { let k = g.roll(0.9999, q).unwrap(); g.cards[k].stone }).collect();
        assert_eq!(got, [0, 0, 0, 0, 0, 0, 0, RARE]);
        assert_eq!(g.dry, 0);
    }

    /// Owning a stone, or owning all the others, never changes what a roll gives.
    #[test]
    fn a_stone_is_never_given_because_others_are_taken() {
        let full = |but: usize| { let mut g = Game { rolls: 9, counts: [5; N], ..Game::default() }; g.counts[but] = 0; g };
        for i in 0..1000 {
            let u = i as f64 / 1000.0; let empty = { let mut g = Game::default(); let k = g.roll(u, q).unwrap(); g.cards[k].stone };
            for but in 0..N { let mut g = full(but); let k = g.roll(u, q).unwrap(); assert_eq!(g.cards[k].stone, empty); }
        }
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
    fn a_lost_fight_cracks_one_stone_and_a_later_answer_repairs_it() {
        let mut g = Game::default();
        assert_eq!(g.crack(5), None, "nothing to lose");
        for u in [0.9999, 0.30] { let k = g.roll(u, q).unwrap(); g.answer(k, true, 1); }
        let (last, before) = (g.cards[1].stone, g.counts);
        assert_eq!(g.crack(5), Some(last));
        assert_eq!(g.counts[last], before[last] - 1);
        assert!(!g.open(1, 5) && g.answer(1, true, 6));
        assert_eq!(g.counts, before);
    }

    #[test]
    fn fusing_keeps_the_last_stone_and_asks_a_question() {
        let mut g = Game::default();
        g.counts[0] = 2;
        assert_eq!(g.fuse(0, q), None);
        g.counts[0] = 3;
        let k = g.fuse(0, q).unwrap();
        assert_eq!((g.counts[0], g.counts[1], g.cards[k].stone), (1, 0, 1));
        let rolls = g.rolls; g.answer(k, true, 1); assert_eq!(g.rolls, rolls, "fusing must not print rolls");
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
        assert_eq!((old.rolls, old.found(), old.cards.len(), old.counts[8], old.counts[5]), (9, 6, 0, 0, 1));
        let two = Game::load("2|7|0|1|0|10|11|1,0,0,0,0,0,0,0,0,0,2|3|10,0,0,0,x;4,1,9,1,y").unwrap();
        assert_eq!((two.rolls, two.counts[17], two.theme, two.combo, two.cards[0].stone, two.cards[1].stone), (7, 2, Some(17), 3, 17, 5));
        for bad in ["", "1|2", "4|0|0|0|0|-1|0|0,0,0,0,0,0,0,0,0,0,0", "3|0|0|0|0|-1|0|0,0,0,0,0,0,0,0,0,0,0|0||0|0", "1|0|0|0|0|-1|0|0,0", "2|0|0|0|0|-1|0|0,0,0,0,0,0,0,0,0,0,0|0|99,0,0,0,x", "2|0|0|0|0|-1|0|0,0,0,0,0,0,0,0,0,0,0|0|0,0,0,1,x"] {
            assert_eq!(Game::load(bad), None, "{bad}");
        }
    }

    /// Every class attended, realistic accuracy, spares fused: how far does the set get?
    #[test]
    fn a_full_course_of_play() {
        let right = [0.93, 0.82, 0.65, 0.5];
        let mut r = Rng(0x9E3779B97F4A7C15);
        let (runs, mut done, mut asked, mut when, mut found) = (400usize, 0, 0u32, vec![], vec![]);
        for _ in 0..runs {
            let mut g = Game::default();
            for class in 0..39u32 {
                let day = class + 1;
                g.sync(&[(class, false)], &[]); g.visit(day);
                if g.found() == N { when.push(class); done += 1; break; }
                loop {
                    let next = (0..g.cards.len()).find(|&k| g.open(k, day));
                    if let Some(k) = next { let ok = r.unit() < right[level(g.cards[k].stone)]; g.answer(k, ok, day); asked += 1; }
                    else if g.roll(r.unit(), q).is_some() || (0..N).any(|i| g.fuse(i, q).is_some()) {}
                    else { break; }
                }
            }
            found.push(g.found());
        }
        when.sort();
        found.sort();
        println!("stones found by the last class, median {}", found[runs / 2]);
        println!("half are complete by class {}, a tenth by {}", when.get(when.len() / 2).unwrap_or(&99), when.get(when.len() / 10).unwrap_or(&99));
        println!("complete {:.1}%, questions in all {:.1} a class", 100.0 * done as f64 / runs as f64, asked as f64 / runs as f64 / 39.0);
        assert!(done * 100 >= runs * 75);
        
    }
}
