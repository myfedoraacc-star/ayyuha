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
pub const FUSE: u32 = 3;
pub const ROLLS_FULL: u32 = 20;
pub const ROLLS_SHORT: u32 = 10;
pub const MISS_COST: u32 = 10;
pub const WELCOME: u32 = 10;

pub struct Chapter { pub at: usize, pub year: &'static str, pub text: &'static str }
pub const STORY: [Chapter; 5] = [
    Chapter { at: 0, year: "First year", text: "The campus went dark years ago. You came in through the back gate, and the plinth in the square was still warm." },
    Chapter { at: 3, year: "Second year", text: "Lights in the dormitory. Someone has started leaving books outside your door." },
    Chapter { at: 6, year: "Third year", text: "The cafe is open again. The old porter says the clock tower needs eleven stones, and that nobody has ever found them all." },
    Chapter { at: 9, year: "Final year", text: "The dome is glowing. People have begun to come back, and they ask who turned the lights on." },
    Chapter { at: 11, year: "Graduate", text: "The clock strikes for the first time in years. The whole campus is lit, and your name is on the door of the library." },
];
pub fn chapter(found: usize) -> usize { STORY.iter().rposition(|c| found >= c.at).unwrap_or(0) }

#[derive(Clone, Debug, PartialEq)]
pub struct Game {
    pub rolls: u32,
    /// Rolls still owed for missed classes, taken from the next class. Never more than one miss.
    pub debt: u32,
    pub counts: [u32; N],
    pub total: u32,
    /// Stone whose colour lights the campus and the desktop.
    pub theme: Option<usize>,
    credited: u64,
    weeks: u32,
}

impl Default for Game {
    fn default() -> Self { Game { rolls: WELCOME, debt: 0, counts: [0; N], total: 0, theme: None, credited: 0, weeks: 0 } }
}

impl Game {
    pub fn found(&self) -> usize { self.counts.iter().filter(|c| **c > 0).count() }

    /// `unit` is a random number in 0..1. Exact odds: each stone owns a slice 1/odds wide.
    pub fn pick(unit: f64) -> usize {
        let mut edge = 0.0;
        for i in (1..N).rev() {
            edge += 1.0 / STONES[i].odds as f64;
            if unit < edge { return i; }
        }
        0
    }
    /// Returns the stone and whether it is new.
    pub fn roll(&mut self, unit: f64) -> Option<(usize, bool)> {
        if self.rolls == 0 { return None; }
        self.rolls -= 1;
        self.total += 1;
        let i = Self::pick(unit);
        self.counts[i] += 1;
        Some((i, self.counts[i] == 1))
    }
    /// Fusing always leaves one stone in the socket.
    pub fn can_fuse(&self, i: usize) -> bool { i + 1 < N && self.counts[i] > FUSE }
    pub fn fuse(&mut self, i: usize) -> Option<(usize, bool)> {
        if !self.can_fuse(i) { return None; }
        self.counts[i] -= FUSE;
        self.counts[i + 1] += 1;
        Some((i + 1, self.counts[i + 1] == 1))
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
        format!("1|{}|{}|{:x}|{:x}|{}|{}|{}", self.rolls, self.debt, self.credited, self.weeks,
            self.theme.map_or(-1, |t| t as i32), self.total, counts.join(","))
    }
    pub fn load(text: &str) -> Option<Game> {
        let p: Vec<&str> = text.split('|').collect();
        if p.len() != 8 || p[0] != "1" { return None; }
        let list: Vec<u32> = p[7].split(',').map(|x| x.parse().ok()).collect::<Option<_>>()?;
        let theme: i32 = p[5].parse().ok()?;
        Some(Game {
            rolls: p[1].parse().ok()?, debt: p[2].parse::<u32>().ok()?.min(MISS_COST),
            credited: u64::from_str_radix(p[3], 16).ok()?, weeks: u32::from_str_radix(p[4], 16).ok()?,
            theme: usize::try_from(theme).ok().filter(|t| *t < N), total: p[6].parse().ok()?, counts: list.try_into().ok()?,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    struct Rng(u64);
    impl Rng { fn unit(&mut self) -> f64 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17; (self.0 >> 11) as f64 / (1u64 << 53) as f64 } }

    #[test]
    fn drops_match_the_printed_odds() {
        let (mut r, mut c, n) = (Rng(88172645463325252), [0u32; N], 4_000_000);
        for _ in 0..n { c[Game::pick(r.unit())] += 1; }
        for i in 0..N {
            let got = n as f64 / c[i] as f64;
            assert!((got / STONES[i].odds as f64 - 1.0).abs() < 0.06, "{} 1 in {got:.1}", STONES[i].name);
        }
        assert_eq!(Game::pick(0.0), N - 1);
        assert_eq!(Game::pick(0.999999), 0);
    }

    #[test]
    fn classes_and_weeks_count_once() {
        let mut g = Game::default();
        assert_eq!(g.sync(&[(0, false), (1, true)], &[]), (30, 0));
        assert_eq!(g.sync(&[(0, false), (1, true)], &[]), (0, 0));
        assert_eq!(g.rolls, 40);
        assert_eq!(g.sync(&[], &[(1, 1)]), (0, 10));
        assert_eq!(g.sync(&[], &[(1, 1)]), (0, 0));
        assert_eq!(g.rolls, 30);
    }

    #[test]
    fn a_bad_fortnight_costs_at_most_half_the_next_class_and_no_stones() {
        let mut g = Game { rolls: 0, ..Game::default() };
        g.counts[9] = 1;
        g.sync(&[], &[(1, 4), (2, 4)]);
        assert_eq!((g.rolls, g.debt, g.counts[9]), (0, 10, 1));
        assert_eq!(g.sync(&[(3, false)], &[]).0, 10);
        assert_eq!(g.sync(&[(4, false)], &[]).0, 20);
    }

    #[test]
    fn fusing_keeps_the_last_stone_and_rolls_run_out() {
        let mut g = Game { rolls: 1, ..Game::default() };
        g.counts[0] = 3;
        assert_eq!(g.fuse(0), None);
        g.counts[0] = 4;
        assert_eq!(g.fuse(0), Some((1, true)));
        assert_eq!((g.counts[0], g.counts[1]), (1, 1));
        g.counts[N - 1] = 9;
        assert_eq!(g.fuse(N - 1), None);
        assert!(g.roll(0.5).is_some());
        assert_eq!(g.roll(0.5), None);
    }

    #[test]
    fn saves_round_trip_and_junk_is_refused() {
        let mut g = Game::default();
        g.sync(&[(38, false)], &[(9, 2)]);
        g.theme = Some(7);
        g.counts[10] = 2;
        assert_eq!(Game::load(&g.save()), Some(g));
        for bad in ["", "1|2", "2|0|0|0|0|-1|0|0,0,0,0,0,0,0,0,0,0,0", "1|0|0|0|0|-1|0|0,0", "1|x|0|0|0|-1|0|0,0,0,0,0,0,0,0,0,0,0"] {
            assert_eq!(Game::load(bad), None, "{bad}");
        }
    }

    /// Someone who attends everything and fuses spares: how often is the set complete by the end?
    #[test]
    fn full_attendance_usually_finishes_the_set() {
        let mut r = Rng(0x9E3779B97F4A7C15);
        let (runs, mut done, mut late, mut half) = (4000, 0, 0, 0);
        for _ in 0..runs {
            let mut g = Game::default();
            for class in 0..39 {
                g.sync(&[(class, false)], &[]);
                while g.roll(r.unit()).is_some() {}
                for i in 0..N { while g.can_fuse(i) { g.fuse(i); } }
                if class == 19 && g.found() == N { half += 1; }
            }
            if g.found() == N { done += 1; } else { late += N - g.found(); }
        }
        println!("complete {:.1}%, halfway {:.1}%, stones missing otherwise {:.2}", 100.0 * done as f64 / runs as f64, 100.0 * half as f64 / runs as f64, late as f64 / (runs - done).max(1) as f64);
        assert!(done * 100 >= runs * 85);
    }
}
