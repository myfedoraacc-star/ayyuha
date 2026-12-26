//! The museum's side of the page: its canvas, frame loop and the calls the site makes.
use crate::{app::{web_error, window}, gfx::*, museum::*, rules::{N, STONES}, scenes::{ease, mix}};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::{prelude::*, JsCast};
use web_sys::{HtmlCanvasElement, HtmlElement};

pub struct Hall {
    host: HtmlElement, gfx: Gfx, traps: [Trap; TRAPS], full: [bool; TRAPS], gold: [bool; TRAPS],
    want: f32, pos: f32, fight: Option<usize>, near: f32, act: Act, since: f64, stone: usize, pace: Pace, calm: bool, running: bool,
}
type Shared = Rc<RefCell<Hall>>;
#[wasm_bindgen]
pub struct Museum { hall: Shared, tick: Tick }

/// Time, and how sharp the picture can be on this computer.
pub struct Pace { pub now: f64, last: f64, pub scale: f32, slow: f32 }
impl Default for Pace { fn default() -> Pace { Pace { now: 0.0, last: 0.0, scale: 1.0, slow: 17.0 } } }
impl Pace {
    fn step(&mut self, ms: f64) -> f32 {
        let dt = ((ms - self.last) / 1000.0).clamp(0.0, 0.1) as f32;
        if self.last > 0.0 && ms - self.last < 2000.0 {
            self.slow = self.slow * 0.95 + (ms - self.last) as f32 * 0.05;
            if self.slow > 26.0 && self.scale > 0.5 { self.scale = (self.scale * 0.85).max(0.5); self.slow = 17.0; }
        }
        self.last = ms; self.now += dt as f64; dt
    }
}
/// A room on the page with its own frame loop, which stops when the page takes the room away.
pub trait Show { fn alive(&self) -> bool; fn running(&mut self) -> &mut bool; fn pace(&mut self) -> &mut Pace; fn frame(&mut self, dt: f32); }
pub type Tick = Rc<RefCell<Option<Closure<dyn FnMut(f64)>>>>;
fn next(tick: &Tick) { let _ = window().request_animation_frame(tick.borrow().as_ref().unwrap().as_ref().unchecked_ref()); }
pub fn run<T: Show + 'static>(show: &Rc<RefCell<T>>, tick: &Tick) {
    if std::mem::replace(show.borrow_mut().running(), true) { return; }
    show.borrow_mut().pace().last = 0.0;
    if tick.borrow().is_none() {
        let (a, k) = (show.clone(), tick.clone());
        *tick.borrow_mut() = Some(Closure::new(move |ms: f64| {
            let mut s = a.borrow_mut();
            if !s.alive() { *s.running() = false; return; }
            let dt = s.pace().step(ms); s.frame(dt);
            next(&k);
        }));
    }
    next(tick);
}
pub fn canvas_in(host: &HtmlElement) -> Result<HtmlCanvasElement, JsValue> {
    host.set_inner_html("<canvas aria-hidden=\"true\"></canvas>");
    Ok(host.query_selector("canvas")?.unwrap().dyn_into()?)
}
pub fn calm() -> bool { window().match_media("(prefers-reduced-motion: reduce)").ok().flatten().is_some_and(|m| m.matches()) }

impl Show for Hall {
    fn alive(&self) -> bool { self.host.is_connected() && !self.gfx.lost() }
    fn running(&mut self) -> &mut bool { &mut self.running }
    fn pace(&mut self) -> &mut Pace { &mut self.pace }
    fn frame(&mut self, dt: f32) {
        let ease_to = |from: f32, to: f32, rate: f32| if self.calm { to } else { from + (to - from) * (1.0 - (-dt * rate).exp()) };
        self.pos = ease_to(self.pos, self.want, 6.0); self.near = ease_to(self.near, self.fight.is_some() as u8 as f32, 4.0);
        let a = (self.pace.now - self.since) as f32;
        if a > length(self.act) { self.act = Act::None; }
        for k in 0..TRAPS {
            let on = self.fight == Some(k); let t = &mut self.traps[k]; let go = |from: f32, to: f32, rate: f32| from + (to - from).clamp(-dt * rate, dt * rate);
            t.awake = go(t.awake, on as u8 as f32, 1.6); t.full = go(t.full, self.full[k] as u8 as f32, 1.5);
            t.gold = go(t.gold, (self.gold[k] && !(on && self.act == Act::Beaten && a < 1.4)) as u8 as f32, 0.9);
        }
        let (w, h) = (self.host.client_width() as f32, self.host.client_height() as f32);
        if w < 2.0 || h < 2.0 { return; }
        let t = if self.calm { 0.0 } else { self.pace.now as f32 };
        let mut d = Draw::default();
        for k in 0..TRAPS { let on = self.fight == Some(k) && !self.calm; pose(&mut d, k, self.traps[k], if on { self.act } else { Act::None }, a, t); }
        let (mut eye, mut look) = walk(self.pos, w < h); let mut hub = [look[0].clamp(-7.5, 7.5), 1.75, 0.0];
        let (mut burst, mut tint, mut charge, mut flash) = (1.0, [1.0, 0.75, 0.35], 0.0, 0.0);
        if let Some(k) = self.fight {
            let x = stand(k); let n = ease(0.0, 1.0, self.near); // A low, wide strip needs a closer look.
            let wide = ((w / h - 1.4) / 2.6).clamp(0.0, 1.0);
            let close = ([x - 0.7, mix(2.05, 1.95, wide), mix(5.0, 3.7, wide)], [x + mix(0.1, -0.25, wide), mix(1.72, 1.80, wide), 0.0]);
            for i in 0..3 { eye[i] = mix(eye[i], close.0[i], n); look[i] = mix(look[i], close.1[i], n); }
            hub = [mix(hub[0], x, n), 1.85, 0.0];
            if !self.calm { match self.act {
                Act::Hit => { throw(&mut d, k, self.stone, a); tint = STONES[self.stone].color; burst = if a > FLIGHT { ((a - FLIGHT) / 0.8).min(1.0) } else { 1.0 }; }
                Act::Strike => { let j = (-(a - 0.65).abs() * 9.0).exp() * 0.10; eye[0] += j * (a * 60.0).sin(); eye[1] += j * (a * 47.0).cos(); tint = [1.0, 0.22, 0.10]; flash = 0.10 * j / 0.10; }
                Act::Beaten => { charge = (1.0 - a / 1.4).max(0.0); if a > 1.4 { burst = ((a - 1.4) / 1.3).min(1.0); } }
                Act::None => {}
            } }
        }
        let dpr = (window().device_pixel_ratio() as f32).min(1.6) * self.pace.scale;
        self.gfx.draw(&Frame { t, hub, eye, look, lit: 11.0, omen: 0.0, theme: [1.0, 0.70, 0.34], gems: d.gems, props: d.props, rain: 0.0, charge, burst, tint, flash, dof: mix(0.75, 0.5, self.near) }, (w * dpr) as i32, (h * dpr) as i32);
    }
}

#[wasm_bindgen]
impl Museum {
    #[wasm_bindgen(constructor)]
    pub fn new(host: HtmlElement) -> Result<Museum, JsValue> {
        let gfx = Gfx::new(canvas_in(&host)?, Set::Hall).inspect_err(web_error)?;
        Ok(Museum { hall: Rc::new(RefCell::new(Hall { host, gfx, traps: Default::default(), full: [false; TRAPS], gold: [false; TRAPS], want: 0.0, pos: 0.0, fight: None, near: 0.0, act: Act::None, since: 0.0, stone: 0, pace: Pace::default(), calm: calm(), running: false })), tick: Tick::default() })
    }
    pub fn start(&self) { run(&self.hall, &self.tick); }
    /// Exhibit `k`: does it hold mistakes, and was it ever emptied.
    pub fn set(&self, k: usize, full: bool, gold: bool) { let mut h = self.hall.borrow_mut(); if k < TRAPS { h.full[k] = full; h.gold[k] = gold; } }
    /// 0 the doors, 1 to 6 the traps, 7 the far end.
    pub fn scroll(&self, p: f32) { self.hall.borrow_mut().want = p; }
    /// The trap under a point of the picture (see `pick`), or -1.
    pub fn pick(&self, x: f32, y: f32) -> i32 {
        let h = self.hall.borrow(); let aspect = h.host.client_width() as f32 / h.host.client_height().max(1) as f32; let (eye, look) = walk(h.pos, aspect < 1.0);
        pick(eye, look, x, y, aspect).map_or(-1, |k| k as i32)
    }
    pub fn fight(&self, k: Option<usize>) { let mut h = self.hall.borrow_mut(); h.fight = k.filter(|k| *k < TRAPS); h.act = Act::None; }
    fn act(&self, act: Act) { let mut h = self.hall.borrow_mut(); h.act = act; h.since = h.pace.now; }
    pub fn hit(&self, stone: usize) { self.hall.borrow_mut().stone = stone.min(N - 1); self.act(Act::Hit); }
    pub fn strike(&self) { self.act(Act::Strike); }
    pub fn beaten(&self) { self.act(Act::Beaten); }
}
