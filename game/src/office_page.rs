//! The agency's side of the page.
use crate::{app::web_error, gfx::*, math::*, museum_page::{canvas_in, calm, run, Pace, Show, Tick}, office::*, scenes::{ease, mix}};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::prelude::*;
use web_sys::HtmlElement;

pub struct Agency {
    host: HtmlElement, gfx: Gfx, room: Room, owned: usize, pace: Pace, want: f32, pos: f32, at_board: bool, near: f32, spark: Option<(V3, V3, f32)>, calm: bool, running: bool,
}
impl Show for Agency {
    fn alive(&self) -> bool { self.host.is_connected() && !self.gfx.lost() }
    fn running(&mut self) -> &mut bool { &mut self.running }
    fn pace(&mut self) -> &mut Pace { &mut self.pace }
    fn frame(&mut self, dt: f32) {
        let go = |from: f32, to: f32, rate: f32| if self.calm { to } else { from + (to - from) * (1.0 - (-dt * rate).exp()) };
        self.pos = go(self.pos, self.want, 6.0); self.near = go(self.near, self.at_board as u8 as f32, 5.0);
        let r = &mut self.room; let step = if self.calm { 9.0 } else { dt };
        for i in 0..self.owned { r.shown[i] += step; }
        for n in r.notes.iter_mut().filter(|n| n.on) { n.age += step; }
        if let Some((_, a)) = &mut r.ring { *a += step; }
        r.shake = (r.shake - dt * 1.4).max(0.0);
        let (w, h) = (self.host.client_width() as f32, self.host.client_height() as f32);
        if w < 2.0 || h < 2.0 { return; }
        let t = if self.calm { 0.0 } else { self.pace.now as f32 };
        let aspect = w / h; let (mut eye, mut look) = walk(self.pos, aspect); let (e, l) = board(aspect); let n = ease(0.0, 1.0, self.near);
        for i in 0..3 { eye[i] = mix(eye[i], e[i], n); look[i] = mix(look[i], l[i], n); }
        let (mut hub, mut burst, mut tint) = ([look[0], look[1] + 0.3, look[2].max(-2.6)], 1.0, [1.0, 0.75, 0.35]);
        if let Some((at, color, a)) = &mut self.spark { *a += dt; hub = *at; tint = *color; burst = (*a / 1.1).min(1.0); if *a > 1.1 || self.calm { self.spark = None; burst = 1.0; } }
        // What gives light: the desk lamp, the coffee's steam, the open window.
        let on = |i: usize| ease(0.45, 0.9, self.room.shown[i]);
        let dpr = (crate::app::window().device_pixel_ratio() as f32).min(1.6) * self.pace.scale;
        self.gfx.draw(&Frame { t, hub, eye, look, lit: 11.0, omen: 0.0, theme: [on(0), on(4), on(3)], gems: vec![], props: layout(&self.room, t), rain: 0.0, charge: 0.0, burst, tint, flash: 0.0, dof: mix(0.55, 0.12, n.max(1.0 - (self.pos - 2.0).abs().min(1.0))) }, (w * dpr) as i32, (h * dpr) as i32);
    }
}

#[wasm_bindgen]
pub struct Office { room: Rc<RefCell<Agency>>, tick: Tick }
#[wasm_bindgen]
impl Office {
    #[wasm_bindgen(constructor)]
    pub fn new(host: HtmlElement) -> Result<Office, JsValue> {
        let gfx = Gfx::new(canvas_in(&host)?, Set::Office).inspect_err(web_error)?;
        Ok(Office { room: Rc::new(RefCell::new(Agency { host, gfx, room: Room::default(), owned: 0, pace: Pace::default(), want: 0.0, pos: 0.0, at_board: false, near: 0.0, spark: None, calm: calm(), running: false })), tick: Tick::default() })
    }
    pub fn start(&self) { run(&self.room, &self.tick); }
    pub fn scroll(&self, p: f32) { self.room.borrow_mut().want = p; }
    /// The stop under a point of the picture (-1 to 1), or -1.
    pub fn pick(&self, x: f32, y: f32) -> i32 {
        let a = self.room.borrow(); let aspect = a.host.client_width() as f32 / a.host.client_height().max(1) as f32; let (eye, look) = walk(a.pos, aspect);
        pick(eye, look, x, y, aspect).map_or(-1, |k| k as i32)
    }
    /// How many upgrades are owned, cases closed, and whether a job is waiting. With `fresh`, the newest upgrade drops in.
    pub fn set(&self, owned: usize, closed: usize, calls: bool, fresh: bool) {
        let mut a = self.room.borrow_mut(); a.owned = owned.min(8);
        for i in 0..8 { a.room.shown[i] = if i + 1 == owned && fresh { 0.01 } else if i < owned { 9.0 } else { 0.0 }; }
        a.room.files = std::array::from_fn(|i| i < closed); a.room.calls = calls;
        if fresh { let p = [[-0.95, 1.4, 0.6], [1.6, 0.6, 0.2], [-4.1, 1.5, -1.75], [-4.3, 2.6, 0.7], [-4.0, 1.3, 0.7], [-3.45, 1.1, -2.25], [-0.42, 1.3, 1.12], [-0.4, 4.1, -2.8]][owned.clamp(1, 8) - 1]; a.spark = Some((p, [1.0, 0.75, 0.30], -0.4)); }
    }
    /// The four people on the board, as twelve colour values from 0 to 1. Empty for no case.
    pub fn people(&self, c: &[f32]) { let mut a = self.room.borrow_mut(); a.room.people = (c.len() == 12).then(|| std::array::from_fn(|i| [c[i * 3], c[i * 3 + 1], c[i * 3 + 2]])); a.room.ring = None; a.room.shake = 0.0; }
    /// Pin note `i` for person `who` (-1 for nobody), or take it down with `on` false. `fresh` makes it fly in.
    pub fn note(&self, i: usize, on: bool, who: i32, sure: bool, fresh: bool) {
        let mut a = self.room.borrow_mut();
        if i < NOTES { let was = a.room.notes[i]; a.room.notes[i] = Note { on, who: usize::try_from(who).ok().filter(|w| *w < SUSPECTS), sure, age: if fresh { 0.0 } else { 9.0 } };
            if sure && !was.sure && was.on && !fresh { a.spark = Some((slot(i), [0.35, 1.0, 0.45], 0.0)); } }
    }
    pub fn board(&self, on: bool) { self.room.borrow_mut().at_board = on; }
    /// The accusation: right rings the photo, wrong shakes the board.
    pub fn accuse(&self, who: usize, right: bool) {
        let mut a = self.room.borrow_mut();
        if right && who < SUSPECTS { a.room.ring = Some((who, 0.0)); a.spark = Some((person(who), [1.0, 0.65, 0.20], -0.35)); } else { a.room.shake = 1.0; }
    }
}
