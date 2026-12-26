//! The Detective Agency: one room that fills up as you buy things, and a board where notes are tied to suspects.
use crate::{math::*, scenes::{ease, mix}};

/// Office parts sit after the museum's in models.bin. Names as in models/office.sculta.
const PART: usize = 41;
const BOARDS: usize = 0; const GLOBE: usize = 6; const BALL: usize = 7; const CAT: usize = 8; const TAIL: usize = 9; const PHOTO: usize = 11; const NOTE: usize = 12;
const STRING: usize = 13; const FOLDER: usize = 14; const HANDSET: usize = 15; const RING: usize = 16;
/// The eight things to buy, in order: which parts appear.
const UPGRADES: [&[usize]; 8] = [&[1], &[2], &[3], &[4], &[5], &[GLOBE, BALL], &[CAT, TAIL], &[10]];
pub const STOPS: usize = 4;
pub const SUSPECTS: usize = 4;
pub const NOTES: usize = 5;
const WALL: f32 = -2.86;   // the face of the board
const FLIGHT: f32 = 0.7;

/// A pinned note: whose it is (none for a plain fact), its string's strength, and seconds since it was pinned.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Note { pub on: bool, pub who: Option<usize>, pub sure: bool, pub age: f32 }

#[derive(Default)]
pub struct Room {
    pub shown: [f32; 8], pub people: Option<[V3; SUSPECTS]>, pub notes: [Note; NOTES],
    pub ring: Option<(usize, f32)>, pub shake: f32, pub files: [bool; 3], pub calls: bool,
}
fn at(x: f32, y: f32, z: f32) -> M4 { place([x, y, z], 0.0, 0.0, 1.0) }
fn grow(m: &M4, k: f32) -> M4 { mul(m, &place([0.0; 3], 0.0, 0.0, k)) }
pub fn person(i: usize) -> V3 { [-2.05 + 1.10 * i as f32, 3.17, WALL] }
pub fn slot(i: usize) -> V3 { [-2.20 + 0.90 * i as f32, 1.78 + 0.09 * (i % 2) as f32, WALL] }
/// A unit rod along +Y, laid from `a` to `b`.
fn rod(a: V3, b: V3) -> M4 {
    let d: V3 = std::array::from_fn(|i| b[i] - a[i]); let l = d.iter().map(|x| x * x).sum::<f32>().sqrt().max(1e-4);
    let (x, y) = (d[0] / l, d[1] / l);
    [y, -x, 0.0, 0.0, d[0], d[1], d[2], 0.0, 0.0, 0.0, 1.0, 0.0, a[0], a[1], a[2], 1.0]
}
/// Falls in, squashes, settles.
fn landing(a: f32) -> (f32, f32) { let f = (a / 0.45).min(1.0); let b = if a > 0.45 { (-(a - 0.45) * 7.0).exp() * ((a - 0.45) * 22.0).sin() } else { 0.0 }; ((1.0 - f * f) * 2.6 + 0.05 * b.max(0.0), 1.0 - 0.10 * b) }

pub fn layout(r: &Room, t: f32) -> Vec<Prop> {
    let mut out = vec![];
    let mut put = |part: usize, m: M4, coat: V3, fx: [f32; 2]| out.push(Prop { model: PART + part, m, coat, fx });
    let white = [1.0; 3];
    if r.shown[3] < 0.5 { let off = ease(0.0, 0.5, r.shown[3]); put(BOARDS, at(0.4 * off, -2.0 * off, 0.0), white, [0.0; 2]); }
    for (i, parts) in UPGRADES.iter().enumerate() {
        if r.shown[i] <= 0.0 { continue; }
        let (y, k) = landing(r.shown[i]);
        let home = match i { 5 => [-3.45, y, -2.25], 6 => [-0.42, 1.12 + y, 1.12], _ => [0.0, y, 0.0] };
        for &p in *parts {
            let m = at(home[0], home[1], home[2]);
            put(p, match p {
                BALL => mul(&m, &place([0.0, 1.08, 0.0], t * 0.25, 0.0, 1.0)),
                CAT => { let b = 1.0 + 0.025 * (t * 1.6).sin(); let mut s = place([0.0; 3], 0.5, 0.0, 1.0); for v in &mut s[4..7] { *v *= b * k; } mul(&m, &s) }
                TAIL => mul(&mul(&m, &place([0.0; 3], 0.5, 0.0, 1.0)), &place([0.22, 0.07, 0.02], 0.22 * (t * 0.9).sin() + 0.10 * (t * 2.3).sin(), 0.0, 1.0)),
                _ => m,
            }, white, [0.0; 2]);
        }
    }
    // The telephone rattles when a job is waiting.
    let ring = if r.calls && (t * 0.35).fract() < 0.22 { (t * 55.0).sin() } else { 0.0 };
    put(HANDSET, place([2.95, 1.43 + 0.012 * ring.abs(), -2.36], 0.05 * ring, 0.05 * ring, 1.0), white, [0.0; 2]);
    for (i, &closed) in r.files.iter().enumerate() {
        put(FOLDER, place([0.02, 1.12 + 0.055 * i as f32, 0.86], 0.10 - 0.13 * i as f32, 0.0, 1.0), if closed { [0.10, 0.45, 0.20] } else { [0.70, 0.08, 0.05] }, [0.0; 2]);
    }
    if let Some(people) = r.people {
        for (i, c) in people.iter().enumerate() {
            let p = person(i); let marked = r.ring.filter(|(k, _)| *k == i);
            let sway = 0.03 * (i as f32 * 2.1).sin() + 0.12 * r.shake * (t * 40.0).sin();
            let mut m = place(p, 0.0, 0.0, 1.0); m = mul(&m, &crate::scenes::roll(sway));
            put(PHOTO, m, *c, [0.0, marked.map_or(0.0, |(_, a)| 0.35 * ease(0.2, 0.5, a))]);
            if let Some((_, a)) = marked { put(RING, grow(&at(p[0], p[1], p[2] + 0.05), mix(3.0, 1.0, ease(0.0, 0.35, a))), white, [0.0; 2]); }
        }
        for (i, n) in r.notes.iter().enumerate().filter(|(_, n)| n.on) {
            let to = slot(i); let f = ease(0.0, FLIGHT, n.age); let from = [0.4, 1.5, 1.4];
            let p: V3 = std::array::from_fn(|k| mix(from[k], to[k], f)); let arc = 0.5 * (f * std::f32::consts::PI).sin();
            put(NOTE, mul(&place([p[0], p[1] + arc, p[2]], (1.0 - f) * 2.5, 0.0, mix(0.4, 1.0, f)), &crate::scenes::roll(0.05 * (i as f32 * 1.7 + 1.0).sin())), if n.sure { [0.10, 0.50, 0.18] } else { [0.70, 0.08, 0.05] }, [0.0; 2]);
            if let (Some(w), true) = (n.who, n.age > FLIGHT) {
                let k = ease(FLIGHT, FLIGHT + 0.5, n.age); let (a, b) = ([to[0], to[1] + 0.16, WALL + 0.06], [person(w)[0], person(w)[1] - 0.30, WALL + 0.06]);
                put(STRING, rod(a, std::array::from_fn(|j| mix(a[j], b[j], k))), white, [0.0; 2]);
            }
        }
    }
    out
}

/// Where the camera stands. 0 the whole office, 1 the desk, 2 the board, 3 the telephone. Returns (eye, look).
pub fn walk(p: f32, aspect: f32) -> (V3, V3) {
    let tall = aspect < 1.0;
    let stop = |i: usize| -> (V3, V3) { match (i, tall) {
        (0, false) => ([4.1, 3.35, 7.0], [-0.55, 1.62, -0.8]), (0, true) => ([3.6, 3.6, 8.6], [-0.35, 1.35, -0.6]),
        (1, false) => ([1.5, 3.0, 4.4], [0.0, 1.0, 0.4]), (1, true) => ([1.3, 3.3, 5.0], [0.0, 0.75, 0.4]),
        (2, _) => board(aspect),
        (_, false) => ([1.05, 2.3, -0.1], [3.1, 1.15, -2.4]), (_, true) => ([0.7, 2.6, 0.2], [3.1, 0.95, -2.4]),
    } };
    let p = p.clamp(0.0, (STOPS - 1) as f32); let i = (p.floor() as usize).min(STOPS - 2); let k = ease(0.1, 0.9, p - i as f32);
    let ((a, b), (c, d)) = (stop(i), stop(i + 1));
    (std::array::from_fn(|n| mix(a[n], c[n], k)), std::array::from_fn(|n| mix(b[n], d[n], k)))
}
/// Close enough to fill the picture with the board, whatever its shape.
pub fn board(aspect: f32) -> (V3, V3) {
    let (tx, ty) = lens(aspect); let d = (1.36 / ty).max(2.55 / tx);
    ([-0.15, 2.62 + 0.10 * (d - 3.0).max(0.0), WALL + d], [-0.4, 2.50, WALL])
}
/// The stop under a point of the picture, given as -1 to 1.
pub fn pick(eye: V3, look: V3, x: f32, y: f32, aspect: f32) -> Option<usize> {
    let hit = |lo: V3, hi: V3| {
        let c: Vec<(f32, f32)> = (0..8).filter_map(|k| project(eye, look, [if k & 1 == 0 { lo[0] } else { hi[0] }, if k & 2 == 0 { lo[1] } else { hi[1] }, if k & 4 == 0 { lo[2] } else { hi[2] }], aspect)).collect();
        c.len() == 8 && x > c.iter().map(|p| p.0).fold(f32::MAX, f32::min) && x < c.iter().map(|p| p.0).fold(f32::MIN, f32::max) && y > c.iter().map(|p| p.1).fold(f32::MAX, f32::min) && y < c.iter().map(|p| p.1).fold(f32::MIN, f32::max)
    };
    if hit([-1.45, 0.0, 0.1], [1.45, 1.5, 1.5]) { Some(1) } else if hit([2.5, 0.0, -2.8], [3.8, 1.6, -1.9]) { Some(3) } else if hit([-2.9, 1.2, -2.95], [2.1, 3.8, -2.8]) { Some(2) } else { None }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn everything_stays_in_the_room() {
        for f in 0..400 { let a = f as f32 * 0.02;
            let r = Room { shown: std::array::from_fn(|i| if i <= f % 9 { a } else { 0.0 }), people: Some([[0.5; 3]; SUSPECTS]), notes: std::array::from_fn(|i| Note { on: true, who: (i > 0).then_some(i % 4), sure: i > 2, age: a }), ring: Some((f % 4, a)), shake: 0.5, calls: true, ..Default::default() };
            for p in layout(&r, a * 3.0) {
                assert!((PART..PART + 17).contains(&p.model) && p.m.iter().all(|x| x.is_finite()));
                assert!(p.m[12].abs() < 5.0 && p.m[13] > -2.1 && p.m[13] < 5.0 && p.m[14].abs() < 3.5, "part {} left the room", p.model - PART);
            }
        }
    }
    #[test]
    fn strings_end_on_the_right_photo() {
        for i in 0..NOTES { for w in 0..SUSPECTS {
            let mut r = Room { people: Some([[0.5; 3]; SUSPECTS]), ..Default::default() }; r.notes[i] = Note { on: true, who: Some(w), sure: false, age: 9.0 };
            let s = layout(&r, 0.0).into_iter().find(|p| p.model == PART + STRING).unwrap().m;
            let end = [s[12] + s[4], s[13] + s[5]]; assert!((end[0] - person(w)[0]).abs() < 1e-3 && (end[1] - person(w)[1] + 0.30).abs() < 1e-3);
        } }
    }
    #[test]
    fn the_board_fits_every_screen_and_clicks_land() {
        for aspect in [0.45, 0.8, 1.6, 2.4, 6.0] {
            let (e, l) = walk(2.0, aspect);
            for i in 0..SUSPECTS { let p = person(i); let q = project(e, l, [p[0], p[1] + 0.37, p[2]], aspect).unwrap(); assert!(q.0.abs() < 1.0 && q.1.abs() < 1.0, "photo {i} at {aspect}: {q:?}"); }
            for i in 0..NOTES { let p = slot(i); let q = project(e, l, [p[0], p[1] - 0.2, p[2]], aspect).unwrap(); assert!(q.0.abs() < 1.0 && q.1.abs() < 1.0, "note {i} at {aspect}: {q:?}"); }
            assert_eq!(pick(e, l, 0.0, 0.1, aspect), Some(2));
        }
        for (stop, want) in [(1.0, 1), (3.0, 3)] { let (e, l) = walk(stop, 1.6); assert_eq!(pick(e, l, 0.0, 0.0, 1.6), Some(want)); }
    }
    #[test]
    fn parts_match_the_model_file() { assert_eq!(PART + 2 + crate::rules::N, 64); }
}
