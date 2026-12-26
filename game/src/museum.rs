//! The Trap Museum: six traps in a hall. The page's scroll moves the camera; a fight brings one trap to life.
use crate::{math::*, rules::*, scenes::{ease, mirror, mix, roll}};
use std::f32::consts::{PI, TAU};

pub const TRAPS: usize = 6;
/// Museum parts sit after the campus props in models.bin. Names as in models/museum.sculta.
const PART: usize = 27;
const HANDLE: usize = 0; const COVER: usize = 1; const LOCK: usize = 2; const LENS: usize = 3; const PANE: usize = 4; const BASE: usize = 5; const JAW: usize = 6;
const PEEL: usize = 7; const STAR: usize = 8; const FRAME: usize = 9; const BULB: usize = 10; const SAND: usize = 11; const DIE: usize = 12;
pub fn stand(k: usize) -> f32 { k as f32 * 3.0 - 7.5 }
const TOP: f32 = 1.12;

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub enum Act { #[default] None, Hit, Strike, Beaten }
/// One exhibit: how awake it is, how golden, and what is happening to it.
#[derive(Clone, Copy, Default)]
pub struct Trap { pub awake: f32, pub gold: f32, pub full: f32 }

#[derive(Default)]
pub struct Draw { pub props: Vec<Prop>, pub gems: Vec<Gem> }
struct Pose<'a> { out: &'a mut Draw, root: M4, fx: [f32; 2], glass: V3 }
impl Pose<'_> {
    fn part(&mut self, part: usize, m: M4) { self.out.props.push(Prop { model: PART + part, m: mul(&self.root, &m), coat: [1.0; 3], fx: self.fx }); }
    fn clear(&mut self, part: usize, m: M4) { self.out.gems.push(Gem { stone: N + PART + part, m: mul(&self.root, &m), tint: self.glass, glow: 0.5 + self.fx[0], alpha: 0.20 }); }
}
fn at(x: f32, y: f32, z: f32) -> M4 { place([x, y, z], 0.0, 0.0, 1.0) }
fn bump(a: f32, from: f32, to: f32) -> f32 { if a <= from || a >= to { 0.0 } else { ((a - from) / (to - from) * PI).sin() } }

/// How long each act lasts, in seconds. A hit starts with the stone's flight.
pub const FLIGHT: f32 = 0.45;
pub fn length(act: Act) -> f32 { match act { Act::None => f32::INFINITY, Act::Hit => 1.3, Act::Strike => 1.3, Act::Beaten => 2.8 } }

/// Trap `k` at time `t`, `a` seconds into `act`.
pub fn pose(out: &mut Draw, k: usize, tr: Trap, act: Act, a: f32, t: f32) {
    let x = stand(k); let w = tr.awake; let t = t + k as f32 * 1.7;
    // The handle swings down while its trap is awake.
    out.props.push(Prop { model: PART + HANDLE, m: place([x + 1.0, 0.72, 0.36], 0.0, mix(-0.42, 0.95, ease(0.0, 1.0, w)), 1.0), coat: [1.0; 3], fx: [tr.gold, 0.0] });
    let hit = if act == Act::Hit { a - FLIGHT } else { -1.0 };
    let recoil = if hit > 0.0 { (-hit * 5.0).exp() } else { 0.0 };
    let lunge = if act == Act::Strike { bump(a, 0.25, 1.05) } else { 0.0 }; let back = if act == Act::Strike { bump(a, 0.0, 0.35) } else { 0.0 };
    let fall = if act == Act::Beaten { a / length(act) } else { 0.0 };
    let spin = ease(0.0, 0.75, fall) * TAU * 3.0; let hop = ease(0.0, 0.35, fall) * (1.0 - ease(0.6, 0.85, fall)) * 0.9;
    let size = mix(0.86, 1.0, tr.full.max(tr.gold)) * (1.0 + 0.14 * w) * (1.0 - 0.10 * recoil);
    let root = mul(&place([x + recoil * (hit * 46.0).sin() * 0.16, TOP + hop + 0.02 * w * (t * 2.0).sin(), 1.5 * lunge - 0.25 * back - 0.45 * recoil], spin, 0.35 * lunge - 0.22 * back - 0.25 * recoil, size), &roll(recoil * (hit * 38.0).sin() * 0.20));
    let mut p = Pose { out, root, fx: [tr.gold, (recoil + 0.25 * lunge).min(1.0)], glass: if tr.gold > 0.5 { [1.0, 0.80, 0.40] } else { [0.55, 0.90, 1.0] } };
    let breath = (t * 1.1).sin(); let snap = lunge.max(w * 0.5 * (1.0 + (t * 4.2).sin()));
    match k {
        0 => {
            // The book: two halves on one spine. Awake, it stands up and chews.
            let up = mix(0.45, 1.18, w); let open = mix(0.05 + 0.02 * breath, 0.30 + 0.85 * snap, w);
            let lay = mul(&at(0.0, 0.42 + 0.22 * w, 0.05), &place([0.0; 3], 0.0, up, 1.0));
            let half = mul(&lay, &roll(open)); p.part(COVER, half); p.part(COVER, mul(&lay, &mul(&mirror(), &roll(open))));
            p.part(LOCK, mul(&at(0.0, mix(0.72, 0.30, w), mix(0.32, 0.62, w)), &mul(&place([0.0; 3], 0.0, mix(0.4, 0.0, w), mix(1.0, 0.9, w)), &roll(0.10 * breath + 0.35 * w * (t * 5.0).sin()))));
        }
        1 => {
            // The lens leans on its bent grip and stares.
            let m = mul(&at(0.0, 0.08, 0.0), &mul(&roll(0.05 * breath + w * 0.24 * (t * 2.6).sin() + 0.2 * lunge), &place([0.0; 3], w * 0.55 * (t * 1.7).sin(), 0.0, 1.0)));
            p.part(LENS, m); p.clear(PANE, m);
        }
        2 => {
            // Jaws on a hinge. Asleep they sit half open around the bait.
            let open = mix(0.62 + 0.03 * breath, 0.25 + 1.12 * (1.0 - snap), w) * (1.0 - 0.9 * lunge);
            p.part(BASE, at(0.0, 0.0, 0.0));
            for turn in [0.0, PI] { p.part(JAW, mul(&place([0.0, 0.14, 0.0], turn, 0.0, 1.0), &place([0.0; 3], 0.0, FRAC - open, 1.0))); }
        }
        3 => {
            // The peel skids about on its feet, with stars going round.
            let j = (t * 3.4).sin().abs() * w; p.part(PEEL, mul(&at(0.22 * w * (t * 1.9).sin(), 0.30 * j, 0.0), &mul(&roll(0.22 * w * (t * 3.4).sin()), &place([0.0; 3], t * (0.05 + 2.2 * w), 0.0, 1.0 + 0.10 * (j - 0.5) * w))));
            for i in 0..5 { let an = TAU * i as f32 / 5.0 + t * (0.4 + 2.0 * w); p.part(STAR, place([0.75 * an.cos(), 1.35 + 0.07 * (t * 2.0 + i as f32).sin(), 0.5 * an.sin()], t + i as f32, 0.0, 0.8 + 0.5 * w)); }
        }
        4 => {
            // The hourglass turns itself over; awake, it cannot wait.
            let beat = mix(9.0, 1.9, w); let turns = (t / beat).floor() + ease(0.72, 1.0, (t / beat).fract());
            let m = mul(&at(0.0, 0.95 + 0.30 * w, 0.0), &roll(turns * PI + lunge * PI));
            p.part(FRAME, m); p.part(SAND, m); p.clear(BULB, m);
        }
        _ => {
            // The die tips one face at a time; awake, it never settles.
            let beat = mix(7.0, 0.7, w); let turns = (t / beat).floor() + ease(0.6, 1.0, (t / beat).fract()); let edge = bump((t / beat).fract(), 0.6, 1.0);
            p.part(DIE, mul(&at(0.0, 0.60 + 0.22 * edge + 0.35 * w, 0.0), &mul(&roll(-turns * PI / 2.0), &place([0.0; 3], 0.5 + 0.8 * w * t, 0.0, 1.0))));
        }
    }
}
const FRAC: f32 = PI / 2.0;

/// A stone thrown at trap `k`: `a` seconds after leaving the hand.
pub fn throw(out: &mut Draw, k: usize, stone: usize, a: f32) {
    if a >= FLIGHT { return; }
    let g = a / FLIGHT; let x = stand(k);
    out.gems.push(Gem { stone, m: place([mix(x - 1.5, x, g), mix(1.2, 1.95, g) + 0.55 * (g * PI).sin(), mix(3.4, 0.3, g)], a * 16.0, a * 9.0, 0.24), tint: STONES[stone].color, glow: 2.4, alpha: 0.95 });
}

/// Where the camera stands for scroll position `p`: 0 the doors, 1 to 6 the traps, 7 the far end. Returns (eye, look).
pub fn walk(p: f32, tall: bool) -> (V3, V3) {
    let stop = |i: i32| -> (V3, V3) {
        match (i, tall) {
            (0, false) => ([-1.4, 2.5, 12.4], [0.0, 2.25, 0.0]), (0, true) => ([0.0, 2.6, 13.0], [0.0, 1.5, 0.0]),
            (7, false) => ([12.6, 3.3, 8.6], [2.0, 1.1, -0.6]), (7, true) => ([11.8, 3.4, 9.6], [3.2, 0.4, -0.6]),
            (_, false) => { let x = stand(i as usize - 1); ([x - 1.0, 2.65, 6.5], [x - 0.05, 1.18, 0.0]) }
            _ => { let x = stand(i as usize - 1); ([x - 1.0, 2.8, 7.4], [x + 0.05, 0.85, 0.0]) }
        }
    };
    let p = p.clamp(0.0, 7.0); let i = p.floor().min(6.0); let k = ease(0.12, 0.88, p - i); let ((a, b), (c, d)) = (stop(i as i32), stop(i as i32 + 1));
    // Step back a little between two exhibits, so the next one comes into view.
    let away = bump(p - i, 0.0, 1.0) * if (1.0..6.0).contains(&p) { 0.9 } else { 0.0 };
    let mut eye: V3 = std::array::from_fn(|n| mix(a[n], c[n], k)); eye[2] += away;
    (eye, std::array::from_fn(|n| mix(b[n], d[n], k)))
}

/// The trap under a point of the picture, given as -1 to 1 from left to right and bottom to top.
pub fn pick(eye: V3, look: V3, x: f32, y: f32, aspect: f32) -> Option<usize> {
    let unit = |v: V3| { let l = v.iter().map(|a| a * a).sum::<f32>().sqrt(); v.map(|a| a / l) };
    let dot = |a: V3, b: V3| a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let f = unit(std::array::from_fn(|i| look[i] - eye[i])); let r = unit([-f[2], 0.0, f[0]]); let u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    let (tx, ty) = lens(aspect);
    let seen = |p: V3| { let d: V3 = std::array::from_fn(|i| p[i] - eye[i]); let z = dot(d, f); (dot(d, r) / (z * tx), dot(d, u) / (z * ty)) };
    (0..TRAPS).find(|&k| { let s = stand(k); let (a, b) = (seen([s - 1.3, 1.6, 0.0]).0, seen([s + 1.3, 1.6, 0.0]).0); x > a && x < b && y > seen([s, 0.0, 0.0]).1 && y < seen([s, 3.3, 0.0]).1 })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_trap_moves_without_breaking() {
        for k in 0..TRAPS { for act in [Act::None, Act::Hit, Act::Strike, Act::Beaten] { for f in 0..200 {
            let a = f as f32 * 0.02; let mut d = Draw::default(); let tr = Trap { awake: (f % 11) as f32 / 10.0, gold: (f % 7) as f32 / 6.0, full: 1.0 };
            pose(&mut d, k, tr, act, a, f as f32 * 0.31); throw(&mut d, k, 9, a);
            assert!(d.props.len() >= 2 && d.props.iter().all(|p| (PART..PART + 13).contains(&p.model)));
            for m in d.props.iter().map(|p| &p.m).chain(d.gems.iter().map(|g| &g.m)) {
                assert!(m.iter().all(|x| x.is_finite())); assert!((m[12] - stand(k)).abs() < 2.4 && m[13] > 0.0 && m[14].abs() < 4.0, "trap {k} left its stand");
            }
        } } }
    }
    #[test]
    fn a_click_finds_the_trap_it_landed_on() {
        for (tall, aspect) in [(false, 1.5), (true, 0.5)] { for k in 0..TRAPS {
            let (e, l) = walk(k as f32 + 1.0, tall);
            assert_eq!(pick(e, l, 0.0, 0.1, aspect), Some(k)); assert_eq!(pick(e, l, 0.0, 0.99, aspect), None);
        } }
        let (e, l) = walk(3.0, false);
        assert_eq!(pick(e, l, 0.75, 0.1, 1.5), Some(3)); assert_eq!(pick(e, l, -0.75, 0.1, 1.5), Some(1));
    }
    #[test]
    fn the_walk_is_continuous_and_stays_in_the_hall() {
        for tall in [false, true] { let mut last = walk(0.0, tall).0; for i in 1..=1400 {
            let (e, l) = walk(i as f32 * 0.005, tall); let step = (0..3).map(|n| (e[n] - last[n]).powi(2)).sum::<f32>().sqrt();
            assert!(step < 0.2, "jump at {i}"); assert!(e[2] > 3.2 && e[1] > 0.5 && e[2] > l[2]); last = e;
        } }
    }
}
