//! What moves on campus: one scene for each special stone, and the residents who stay once it is won.
use crate::{math::*, rules::*};
use std::f32::consts::{PI, TAU};

/// Props in the order of models/props.sculta. Drawn solid, or as a gem through `N + prop`.
const BODY: usize = 0; const LEG: usize = 1; const UMBRELLA: usize = 2; const CAT: usize = 3; const LANTERN: usize = 4; const GEAR: usize = 5; const CANDLE: usize = 6;
const WHALE: usize = 7; const FLUKES: usize = 8; const SNOW: usize = 9; const CUP: usize = 10; const BOLT: usize = 11; const PETAL: usize = 12; const OWL: usize = 13; const WING: usize = 14;
const COMET: usize = 15; const FOX: usize = 16; const PAW: usize = 17; const BRUSH: usize = 18; const GALAXY: usize = 19; const SUN: usize = 20; const MOON: usize = 21; const ORRERY: usize = 22;
const PULSAR: usize = 23; const CROWN: usize = 24; const BAND: usize = 25; const SHAFT: usize = 26;

/// Stones by the names used here. A test keeps them in step with the rules.
pub const AMBER: usize = 5; const COPPER: usize = 6; const WAX: usize = 7; const RAIN: usize = 8; const FROST: usize = 9; const NEON: usize = 10; const STORM: usize = 11; const GLASS: usize = 12;
const MIDNIGHT: usize = 13; const COMETS: usize = 14; pub const AURORA: usize = 15; const NEBULA: usize = 16; pub const ECLIPSE: usize = 17; const PULSE: usize = 18; const KING: usize = 19; const INFINITY: usize = 20;

/// What a scene does to the camera and the weather.
pub struct Stage { pub gems: Vec<Gem>, pub props: Vec<Prop>, pub back: f32, pub up: f32, pub yaw: f32, pub rain: f32, pub lights: f32, pub omen: f32, pub flash: f32 }
impl Stage {
    pub fn new() -> Stage { Stage { gems: vec![], props: vec![], back: 0.0, up: 0.0, yaw: 0.0, rain: 1.0, lights: 1.0, omen: 0.0, flash: 0.0 } }
    fn solid(&mut self, model: usize, m: M4) { self.props.push(Prop { model, m, coat: [1.0; 3], fx: [0.0; 2] }); }
    fn glass(&mut self, model: usize, m: M4, tint: V3, glow: f32, alpha: f32) { self.gems.push(Gem { stone: N + model, m, tint, glow, alpha }); }
}

/// Seconds a win stays on screen.
pub fn length(stone: usize) -> f32 {
    match stone { AMBER => 6.5, COPPER => 5.0, WAX => 6.0, RAIN => 8.0, FROST => 6.0, NEON => 5.5, STORM => 5.0, GLASS => 6.0, MIDNIGHT => 7.0, COMETS => 5.5, AURORA => 8.0, NEBULA => 7.0, ECLIPSE => 10.0, PULSE => 7.0, KING => 7.5, INFINITY => 11.0, _ => 3.2 }
}

pub fn ease(a: f32, b: f32, x: f32) -> f32 { let k = ((x - a) / (b - a)).clamp(0.0, 1.0); k * k * (3.0 - 2.0 * k) }
pub fn mix(a: f32, b: f32, k: f32) -> f32 { a + (b - a) * k }
fn hash(i: usize, k: f32) -> f32 { ((i as f32 * 12.9898 + k * 78.233).sin() * 43758.547).rem_euclid(1.0) }
/// Spin that turns a model's nose toward a direction on the ground.
fn facing(dx: f32, dz: f32) -> f32 { (-dx).atan2(-dz) }
pub fn roll(a: f32) -> M4 { let (s, c) = a.sin_cos(); [c, s, 0.0, 0.0, -s, c, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0] }
pub fn mirror() -> M4 { [-1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0] }
fn hue(h: f32) -> V3 { std::array::from_fn(|i| 0.55 + 0.45 * (TAU * (h + i as f32 / 3.0)).cos()) }

fn whale(s: &mut Stage, m: M4, t: f32, tint: V3, alpha: f32) {
    s.glass(WHALE, m, tint, 1.5, alpha);
    s.glass(FLUKES, mul(&m, &place([0.0, 0.0, 2.75], 0.0, (t * 2.6).sin() * 0.34, 1.0)), tint, 1.5, alpha);
}
fn owl(s: &mut Stage, m: M4, flap: f32) {
    s.solid(OWL, m);
    let w = mul(&place([0.28, 0.12, 0.0], 0.0, 0.0, 1.0), &roll(flap));
    s.solid(WING, mul(&m, &w)); s.solid(WING, mul(&m, &mul(&mirror(), &w)));
}
fn fox(s: &mut Stage, m: M4, stride: f32, alpha: f32) {
    let tint = [0.45, 1.0, 0.62];
    s.glass(FOX, m, tint, 2.0, alpha);
    for (i, (x, z)) in [(-0.14, -0.38), (0.14, -0.38), (-0.14, 0.36), (0.14, 0.36)].into_iter().enumerate() {
        let swing = (stride + [0.0, 0.5, 3.4, 3.9][i]).sin() * 0.75;
        s.glass(PAW, mul(&m, &place([x, -0.05, z], 0.0, swing, 1.0)), tint, 2.0, alpha);
    }
    s.glass(BRUSH, mul(&m, &place([0.0, 0.08, 0.42], (stride * 0.5).sin() * 0.25, -0.35 + (stride).sin() * 0.12, 1.0)), [0.6, 0.8, 1.0], 2.4, alpha);
}

/// The scene for a stone that was just won, `a` seconds in. Common stones have none.
pub fn play(s: &mut Stage, stone: usize, a: f32, t: f32) {
    let d = length(stone); let k = a / d; let env = ease(0.0, 0.12, k) * (1.0 - ease(0.88, 1.0, k));
    match stone {
        AMBER => {
            for i in 0..34 {
                let age = a - 0.2 - i as f32 * 0.09; if age < 0.0 { continue; }
                let (an, r) = (i as f32 * 2.4, 1.8 + 5.0 * hash(i, 1.0));
                s.solid(LANTERN, place([an.sin() * r + (t * 0.6 + an).sin() * 0.25, 0.4 + age * (0.95 + 0.5 * hash(i, 2.0)), an.cos() * r], t * 0.4 + an, 0.1 * (t + an).sin(), (age * 2.0).min(1.0) * 0.95 * env));
            }
            s.back = 1.6 * env; s.up = 1.6 * ease(0.1, 0.8, k) * env;
        }
        COPPER => {
            let turn = a * a * 0.35 + a * 0.3;
            for i in 0..5 {
                let x = i as f32 - 2.0; let sign = if i % 2 == 0 { 1.0 } else { -1.0 };
                let m = place([x * 1.96, 3.1 + 0.62 * (i % 2) as f32 - (1.0 - ease(0.0, 0.16, k)) * 5.0, -1.3], 0.0, 0.0, 0.98 * env.max(0.02));
                s.solid(GEAR, mul(&m, &roll(sign * turn + if i % 2 == 1 { PI / 14.0 } else { 0.0 })));
            }
            s.back = -0.6 * env;
        }
        WAX => {
            for i in 0..46 {
                let (an, r) = (i as f32 * 2.4, 1.7 + 5.6 * (i as f32 / 46.0).sqrt()); let up = ease(0.02 + i as f32 * 0.006, 0.34 + i as f32 * 0.006, k);
                s.solid(CANDLE, place([an.sin() * r, mix(-0.8, 2.6 + 2.6 * hash(i, 3.0), up) + 0.09 * (t * 1.4 + an).sin(), an.cos() * r], an, 0.0, 1.15 * env.max(0.01)));
            }
            s.lights = 1.0 - 0.9 * env; s.back = 0.9 * env; s.up = 0.9 * env;
        }
        RAIN => {
            // A leap out of the wet ground, over the plinth and back in.
            let at = |k: f32| { let th = mix(-2.0, 2.0, k); [7.0 * th.sin(), -3.0 + 9.4 * (PI * k).sin(), 1.4 - 5.4 * th.cos()] };
            let p = at(k); let q = at(k + 0.01); let (dx, dy, dz) = (q[0] - p[0], q[1] - p[1], q[2] - p[2]);
            whale(s, place(p, facing(dx, dz), dy.atan2((dx * dx + dz * dz).sqrt()), 1.15), t, [0.42, 0.80, 1.0], 0.72);
            s.rain = 1.0 - 0.93 * env; s.back = 3.4 * env; s.up = 1.4 * env;
        }
        FROST => {
            s.glass(SNOW, mul(&place([0.0, 3.0, -1.5], 0.0, 0.0, 2.7 * ease(0.0, 0.25, k) * env.max(0.01)), &roll(a * 0.35)), [0.75, 0.92, 1.0], 1.8, 0.5);
            for i in 0..36 {
                let (an, r) = (i as f32 * 2.4, 1.5 + 6.0 * hash(i, 4.0)); let y = 8.5 - (a * 0.9 + 8.0 * hash(i, 5.0)).rem_euclid(8.0);
                s.glass(SNOW, mul(&place([an.sin() * r, y, an.cos() * r], t * 0.7 + an, 0.5, 0.36 * env), &roll(t + an)), [0.85, 0.95, 1.0], 1.6, 0.6);
            }
            s.rain = 1.0 - env; s.back = 0.8 * env; s.up = 0.5 * env;
        }
        NEON => {
            // Flickers like an old tube, then holds.
            let on = a > 1.5 || (0.3..0.7).contains(&a) || a > 1.0;
            if on { s.solid(CUP, mul(&place([0.0, 4.5, -1.6], 0.0, 0.0, 1.55 * env.max(0.01)), &roll((t * 1.7).sin() * 0.05))); }
            s.back = 0.4 * env; s.up = 0.9 * env;
        }
        STORM => {
            for (i, (at, x, z, size)) in [(0.35, -9.0, -12.0, 1.7), (1.0, 8.5, -11.0, 1.6), (1.65, 0.6, -14.0, 1.25), (2.3, -4.6, -6.0, 1.3), (2.9, 5.2, -7.0, 1.4), (3.6, 0.45, -0.2, 1.45)].into_iter().enumerate() {
                let age = a - at; if !(0.0..0.34).contains(&age) { continue; }
                s.solid(BOLT, place([x, if i == 2 { 17.0 + 8.2 * size } else { 8.2 * size + if i > 4 { 2.6 } else { 0.0 } }, z], if i % 2 == 0 { 0.0 } else { PI }, 0.0, size));
                // Soft flashes, well under three a second: hard ones can hurt people with photosensitive epilepsy.
                s.flash = (0.34 - age) * if i > 4 { 0.5 } else { 0.22 };
            }
            s.rain = 1.0 + 0.9 * env; s.back = 2.6 * env; s.up = 1.5 * env;
        }
        GLASS => {
            for ring in 0..3 {
                let open = ease(0.06 + 0.07 * ring as f32, 0.42 + 0.07 * ring as f32, k);
                for i in 0..9 {
                    let an = TAU * (i as f32 + 0.5 * ring as f32) / 9.0 + a * 0.16;
                    let tilt = mix(1.5, 0.12 + 0.44 * ring as f32, open);
                    s.glass(PETAL, place([0.0, 1.5 + 0.12 * ring as f32, 0.0], an, tilt, (1.75 - 0.3 * ring as f32) * env.max(0.01)), hue(i as f32 / 9.0 + a * 0.05 + ring as f32 * 0.1), 1.3, 0.42);
                }
            }
            s.back = 0.2 * env; s.yaw = 0.3 * env * (a * 0.5).sin();
        }
        MIDNIGHT => {
            // Down from the clock tower, once and a half round the plinth, and home.
            let at = |k: f32| { let r = mix(3.3, 13.0, 1.0 - ease(0.0, 0.3, k) * (1.0 - ease(0.72, 1.0, k))); let th = PI + 11.0 * k; [r * th.sin(), mix(3.6, 10.5, ((r - 3.3) / 9.7).powf(0.8)), r * th.cos()] };
            let (p, q) = (at(k), at(k + 0.008)); let glide = ease(0.35, 0.5, k) * (1.0 - ease(0.55, 0.7, k));
            let m = place(p, facing(q[0] - p[0], q[2] - p[2]), (q[1] - p[1]) * 1.2, 1.15);
            owl(s, mul(&m, &roll(-0.35)), mix((t * 11.0).sin() * 0.75, 0.12, glide));
            s.lights = 1.0 - 0.75 * env; s.back = 1.0 * env; s.up = 0.8 * env;
        }
        COMETS => {
            let mut fly = |go: f32, x: f32, y: f32, z: f32, size: f32, sp: f32| { let g = (a - go) * sp; if (0.0..46.0).contains(&g) { s.solid(COMET, place([x + g * 0.93, y - g * 0.26, z], facing(1.0, 0.0), -0.27, size)); } };
            fly(0.3, -21.0, 13.0, -6.0, 1.5, 15.0);
            for i in 0..16 { fly(1.4 + i as f32 * 0.17, -24.0 + 16.0 * hash(i, 8.0), 13.0 + 7.0 * hash(i, 9.0), -8.0 - 9.0 * hash(i, 10.0), 0.35 + 0.35 * hash(i, 11.0), 17.0); }
            s.flash = 0.10 * (1.0 - ((a - 1.75) * 3.0).abs()).max(0.0); s.lights = 1.0 - 0.6 * env; s.rain = 1.0 - 0.8 * env; s.back = 2.6 * env; s.up = 2.0 * env;
        }
        AURORA => {
            // The fox runs round the square, then up the air. Its tail paints the sky.
            let at = |k: f32| { let up = ease(0.42, 0.95, k); let r = mix(4.2, 8.5, up); let th = -0.6 + 13.0 * k; [r * th.sin(), 0.76 + 8.5 * up, r * th.cos() - 2.0 * up] };
            for i in 0..6 {
                let b = k - i as f32 * 0.010; if b < 0.0 { continue; }
                let (p, q) = (at(b), at(b + 0.005)); let l = ((q[0] - p[0]).powi(2) + (q[2] - p[2]).powi(2)).sqrt();
                fox(s, place(p, facing(q[0] - p[0], q[2] - p[2]), (q[1] - p[1]).atan2(l), 1.25), (a - i as f32 * 0.08) * 13.0, [0.8, 0.26, 0.18, 0.12, 0.08, 0.05][i] * env);
            }
            s.omen = ease(0.25, 0.7, k); s.lights = 1.0 - 0.7 * env; s.rain = 1.0 - env; s.back = 2.8 * env; s.up = 2.2 * ease(0.35, 0.8, k) * env;
        }
        NEBULA => {
            let m = place([0.0, 2.9, -0.4], 0.35, 0.42, 1.35 * ease(0.0, 0.4, k) * env.max(0.01));
            s.solid(GALAXY, mul(&m, &place([0.0; 3], a * 0.9 + 3.0 * (1.0 - ease(0.0, 0.5, k)), 0.0, 1.0)));
            s.lights = 1.0 - 0.95 * env; s.rain = 1.0 - env; s.back = 1.6 * env; s.up = 0.6 * env;
        }
        ECLIPSE => {
            let sun = [0.0, mix(-2.0, 6.7, ease(0.0, 0.22, k)), -5.0]; let slide = mix(-7.0, 7.0, ease(0.12, 0.42, k) * 0.5 + ease(0.62, 0.9, k) * 0.5);
            let full = ease(0.36, 0.42, k) * (1.0 - ease(0.62, 0.67, k));
            s.solid(SUN, place(sun, t * 0.2, 0.0, 1.9 * env.max(0.01)));
            s.solid(MOON, place([slide, sun[1] - 0.18, -3.0], 0.0, 0.0, 1.72 * env.max(0.01)));
            for i in 0..4 { s.solid(ORRERY, place([0.0, 2.45, 0.0], t * (0.9 - 0.2 * i as f32), 0.35 + 0.5 * i as f32, (1.3 + 0.5 * i as f32) * ease(0.02, 0.3, k) * env.max(0.01))); }
            s.lights = 1.0 - full; s.rain = 1.0 - full.max(0.6 * env); s.flash = 0.22 * (1.0 - ((k - 0.645) * 16.0).abs()).max(0.0); s.back = 2.6 * env; s.up = 1.9 * env;
            if full > 0.5 { s.omen = 1.0; }
        }
        PULSE => {
            let m = place([0.0, 5.0, -2.0], a * 3.4, 1.15, 1.25 * env.max(0.01));
            s.solid(PULSAR, m);
            // Each time a beam sweeps past the camera, the square lights up.
            s.flash = 0.09 * (a * 3.4).cos().abs().powi(24) * env; s.lights = 0.25 + 0.75 * (1.0 - env); s.rain = 1.0 - 0.7 * env; s.back = 2.4 * env; s.up = 1.3 * env;
        }
        KING => {
            let down = ease(0.04, 0.45, k);
            s.solid(CROWN, place([0.0, mix(11.0, 3.35, down) + 0.06 * (t * 1.5).sin(), 0.0], a * 0.7, 0.10 * (1.0 - down), 1.25 * env.max(0.01)));
            s.glass(SHAFT, place([0.0, 1.0, -2.2], 0.0, 0.0, 1.5), [1.0, 0.78, 0.30], 1.0, 0.05 * env);
            for i in 0..20 { let an = TAU * i as f32 / 20.0 + a * 0.25; let up = ease(0.35 + 0.012 * i as f32, 0.5 + 0.012 * i as f32, k); s.solid(CANDLE, place([an.sin() * 4.4, mix(-0.8, 1.7, up), an.cos() * 4.4], 0.0, 0.0, 1.5 * env.max(0.01))); }
            s.flash = 0.18 * (1.0 - ((k - 0.45) * 14.0).abs()).max(0.0); s.lights = 1.0 - 0.6 * env; s.back = 0.8 * env; s.up = 0.9 * env;
        }
        INFINITY => {
            let m = mul(&place([0.0, 4.7, -1.4], 0.25 * (a * 0.6).sin(), 0.0, 1.35 * ease(0.0, 0.2, k) * env.max(0.01)), &roll(0.0));
            s.solid(BAND, m);
            // Every stone, commonest to rarest, travels the band.
            for (i, st) in STONES.iter().enumerate() {
                let come = ease(0.1 + 0.015 * i as f32, 0.2 + 0.015 * i as f32, k); let u = TAU * i as f32 / N as f32 + a * 0.55; let w = 1.0 + u.cos() * u.cos();
                let at = mul(&m, &place([3.0 * u.sin() / w, 3.9 * u.sin() * u.cos() / w, 0.38 - 0.35 * u.cos()], t + i as f32, 0.2, 0.30 * come));
                s.gems.push(Gem { stone: i, m: at, tint: st.color, glow: 2.2, alpha: 0.9 });
            }
            s.solid(GALAXY, mul(&place([0.0, 6.5, -9.0], 0.0, 1.0, 2.6 * ease(0.3, 0.6, k) * env.max(0.01)), &place([0.0; 3], a * 0.4, 0.0, 1.0)));
            for i in 0..18 { let g = a - 5.0 - i as f32 * 0.22; if g > 0.0 { s.solid(COMET, place([-22.0 + 10.0 * hash(i, 12.0) + g * 15.0, 15.0 + 5.0 * hash(i, 13.0) - g * 4.0, -10.0], facing(1.0, 0.0), -0.27, 0.45)); } }
            s.flash = 0.22 * (1.0 - ((k - 0.42) * 16.0).abs()).max(0.0); s.omen = ease(0.4, 0.6, k); s.lights = 1.0 - 0.8 * env * (1.0 - ease(0.42, 0.5, k)); s.rain = 1.0 - env; s.back = 3.4 * env; s.up = 2.0 * env;
        }
        _ => {}
    }
}

/// A shaft of light out of the plinth while a stone forms. Rarer stones shine brighter.
pub fn shaft(s: &mut Stage, stone: usize, k: f32) {
    let power = match STONES[stone].odds { 0..=11 => 0.0, 12..=59 => 0.10, 60..=299 => 0.18, _ => 0.28 };
    if power > 0.0 { s.glass(SHAFT, place([0.0, 1.2, 0.0], 0.0, 0.0, 0.5 + 0.6 * k), STONES[stone].color, 2.0, power * k); }
}

/// Where someone is after walking `s` metres to and fro along a path, and which way they face.
fn stroll(path: &[(f32, f32)], s: f32) -> (f32, f32, f32) {
    let leg = |i: usize| { let ((a, b), (c, d)) = (path[i], path[i + 1]); ((c - a).hypot(d - b), c - a, d - b) };
    let full: f32 = (0..path.len() - 1).map(|i| leg(i).0).sum(); let r = s.rem_euclid(2.0 * full);
    let (mut left, sign) = if r < full { (r, 1.0) } else { (2.0 * full - r, -1.0) };
    for i in 0..path.len() - 1 {
        let (l, dx, dz) = leg(i);
        if left <= l || i + 2 == path.len() { let k = (left / l).min(1.0); return (path[i].0 + dx * k, path[i].1 + dz * k, facing(dx * sign, dz * sign)); }
        left -= l;
    }
    unreachable!()
}
const PATHS: [&[(f32, f32)]; 6] = [
    &[(-7.7, 2.3), (-6.4, 4.0), (-3.4, 4.9), (0.0, 5.4), (3.6, 4.9), (7.0, 4.4), (15.0, 5.2)],
    &[(-17.0, 6.1), (-6.0, 5.9), (6.0, 6.2), (17.0, 6.0)],
    &[(0.0, -7.4), (-3.0, -6.2), (-6.6, -4.4), (-8.6, -4.0), (-12.8, -5.0)],
    &[(0.4, -7.4), (3.2, -6.0), (6.9, -3.6), (7.0, 0.4), (6.9, 5.2)],
    &[(-15.0, 5.4), (-12.0, 5.0), (-7.0, 5.2), (-6.9, 0.2), (-6.7, -3.4), (-3.4, -5.6), (3.6, -5.4), (9.8, -4.4)],
    &[(-3.6, 5.8), (-3.4, 4.2), (-3.7, 0.0), (-3.2, -3.4), (0.0, -4.6), (3.2, -3.4), (3.7, 0.0), (3.4, 4.2), (3.6, 5.8)],
];
const COATS: [V3; 8] = [[0.30, 0.055, 0.05], [0.42, 0.27, 0.07], [0.05, 0.13, 0.15], [0.30, 0.26, 0.19], [0.05, 0.07, 0.17], [0.19, 0.07, 0.11], [0.08, 0.13, 0.075], [0.34, 0.15, 0.06]];
const BROLLY: [V3; 7] = [[0.035, 0.04, 0.05], [0.36, 0.04, 0.045], [0.05, 0.10, 0.26], [0.46, 0.31, 0.05], [0.03, 0.17, 0.16], [0.045, 0.045, 0.055], [0.30, 0.10, 0.17]];

/// Everyone who has come back. One more student walks the campus for each stone found.
pub fn residents(s: &mut Stage, counts: &[u32; N], t: f32) {
    let found = counts.iter().filter(|c| **c > 0).count(); let have = |i: usize| counts[i] > 0;
    for i in 0..found.min(16) {
        let pace = 0.95 + 0.4 * hash(i, 20.0); let walked = t * pace + 60.0 * hash(i, 21.0);
        let (x, z, spin) = stroll(PATHS[i % PATHS.len()], walked); let step = walked * 3.9; let side = 0.35 * (hash(i, 22.0) - 0.5);
        // The hips drop as the legs part, so the standing foot stays on the ground.
        let m = place([x + side, -0.09 * step.sin().powi(2), z + side], spin + 0.05 * step.sin(), 0.04, 0.94 + 0.12 * hash(i, 23.0)); let coat = COATS[i % COATS.len()];
        s.props.push(Prop { model: BODY, m, coat, fx: [0.0; 2] });
        for (sx, ph) in [(-0.1, 0.0), (0.1, PI)] { s.props.push(Prop { model: LEG, m: mul(&m, &place([sx, 0.8, 0.0], 0.0, (step + ph).sin() * 0.52, 1.0)), coat: [1.0; 3], fx: [0.10 + 0.95 * (step + ph).cos().max(0.0), 0.0] }); }
        if i % 3 != 2 { s.props.push(Prop { model: UMBRELLA, m: mul(&m, &place([0.27, 1.75, -0.2], 0.4, 0.10, 1.0)), coat: BROLLY[i % BROLLY.len()], fx: [0.0; 2] }); }
    }
    if found >= 2 { s.solid(CAT, place([1.35, 0.38, 2.05], 0.6 + 0.25 * (t * 0.3).sin(), 0.0, 1.15)); }
    if have(AMBER) { for i in 0..6 { let an = i as f32 * 1.9 + t * 0.03; s.solid(LANTERN, place([an.sin() * (6.0 + i as f32), 5.6 + (i % 3) as f32 * 1.1 + 0.3 * (t * 0.4 + an).sin(), an.cos() * 5.0 - 5.0], t * 0.2 + an, 0.0, 0.8)); } }
    if have(WAX) { for i in 0..8 { let x = [-3.3, -2.75, -2.2, -1.65, 1.65, 2.2, 2.75, 3.3][i]; s.solid(CANDLE, place([x, 0.55, -8.45], 0.0, 0.0, 0.75)); } }
    if have(NEON) { s.solid(CUP, place([-9.4, 5.9, 0.9], 0.0, 0.0, 0.85)); }
    // Two meshed gears on the side of the lab, under the band of light.
    if have(COPPER) { for i in 0..2 { let k = i as f32; s.solid(GEAR, mul(&place([10.1 + 1.6 * k, 5.3 + 0.5 * k, -5.0], 0.0, 0.0, 0.8), &roll((1.0 - 2.0 * k) * t * 0.35 + k * PI / 14.0))); } }
    if have(RAIN) { let an = t * 0.05; whale(s, place([an.sin() * 19.0, 13.5 + (t * 0.21).sin(), -17.0 + an.cos() * 9.0], facing(an.cos() * 19.0, -an.sin() * 9.0), 0.0, 1.35), t * 0.5, [0.40, 0.72, 0.95], 0.5); }
    if have(MIDNIGHT) { s.solid(OWL, place([5.2, 4.32, 2.6], PI + 0.5 * (t * 0.23).sin().powi(3), 0.95, 0.8)); }
    if have(AURORA) { let an = -t * 0.24; fox(s, place([an.sin() * 3.45, 0.66, an.cos() * 3.45], facing(-an.cos(), an.sin()), 0.0, 0.95), t * 5.0, 0.55); }
    if have(COMETS) { let g = t.rem_euclid(17.0) * 14.0; if g < 60.0 { s.solid(COMET, place([-30.0 + g, 19.0 - g * 0.14, -24.0], facing(1.0, 0.0), -0.14, 0.8)); } }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn scenes_match_the_stones_and_stay_finite() {
        for (i, n) in [(AMBER, "Amber"), (COPPER, "Copper"), (WAX, "Candle"), (RAIN, "Rain"), (FROST, "Frost"), (NEON, "Neon"), (STORM, "Storm"), (GLASS, "Glass"), (MIDNIGHT, "Midnight"), (COMETS, "Comet"), (AURORA, "Aurora"), (NEBULA, "Nebula"), (ECLIPSE, "Eclipse"), (PULSE, "Pulsar"), (KING, "Crown"), (INFINITY, "Infinity")] { assert_eq!(STONES[i].name, n); }
        for stone in 0..N {
            let mut most = 0;
            for f in 0..240 {
                let mut s = Stage::new(); play(&mut s, stone, length(stone) * f as f32 / 240.0, f as f32); residents(&mut s, &[1; N], f as f32 * 1.7);
                let ms = s.gems.iter().map(|g| &g.m).chain(s.props.iter().map(|p| &p.m));
                for m in ms { assert!(m.iter().all(|x| x.is_finite()), "{stone} {f}"); }
                assert!(s.props.iter().all(|p| p.model <= SHAFT) && (0.0..=1.0).contains(&s.lights) && s.rain >= 0.0);
                if stone >= AMBER { let mut own = Stage::new(); play(&mut own, stone, length(stone) * f as f32 / 240.0, 0.0); most = most.max(own.gems.len() + own.props.len()); }
            }
            assert!(stone < AMBER || most > 0, "{} has no scene", STONES[stone].name);
        }
    }
}
