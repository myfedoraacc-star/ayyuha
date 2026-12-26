//! The screen: buttons, stone tray, roll animation and frame loop.
use crate::{gfx::*, rules::*};
use std::{cell::RefCell, f32::consts::TAU, rc::Rc};
use wasm_bindgen::{prelude::*, JsCast};
use web_sys::{Element, HtmlCanvasElement, HtmlElement, PointerEvent};

#[derive(Clone, Copy, PartialEq)]
enum Phase { Idle, Charge, Show }

struct App {
    host: HtmlElement, on_save: js_sys::Function, gfx: Option<Gfx>, game: Game,
    phase: Phase, since: f64, now: f64, last: f64, got: (usize, bool), chain: u32, fused: bool,
    open: Option<usize>, note: String, lit: f32, look: (f32, f32), drag: Option<(f32, f32)>, scale: f32, slow: f32, calm: bool, running: bool,
}
type Shared = Rc<RefCell<App>>;

fn css(c: [f32; 3]) -> String { format!("rgb({:.0} {:.0} {:.0})", c[0] * 255.0, c[1] * 255.0, c[2] * 255.0) }
fn window() -> web_sys::Window { web_sys::window().unwrap() }
fn random() -> f64 {
    let mut b = [0u8; 8];
    // Without a secure source, fall back to the browser's ordinary one.
    if window().crypto().and_then(|c| c.get_random_values_with_u8_array(&mut b)).is_err() { return js_sys::Math::random(); }
    (u64::from_le_bytes(b) >> 11) as f64 / (1u64 << 53) as f64
}

impl App {
    fn q(&self, s: &str) -> Element { self.host.query_selector(s).unwrap().unwrap() }
    fn save(&self) {
        let theme = self.game.theme.map(|i| css(STONES[i].color.map(|c| 0.10 + c * 0.30))).unwrap_or_default();
        let _ = self.on_save.call2(&JsValue::NULL, &self.game.save().into(), &theme.into());
    }
    fn begin(&mut self, got: (usize, bool), fused: bool) {
        self.got = got; self.fused = fused; self.phase = Phase::Charge; self.since = self.now; self.open = None; self.note.clear();
        self.save(); self.ui();
    }
    fn roll(&mut self, chain: u32) {
        if let Some(got) = self.game.roll(random()) { self.chain = chain; self.begin(got, false); } else { self.chain = 0; }
    }
    /// Seconds of build-up: longer for rare stones, short inside a run of ten.
    fn build_up(&self) -> f64 {
        let odds = STONES[self.got.0].odds;
        if self.calm { 0.2 } else if odds >= 75 { 2.4 } else if self.chain > 0 { 0.45 } else { 1.1 }
    }
    fn show_for(&self) -> f64 { if self.got.1 || STONES[self.got.0].odds >= 40 { 2.6 } else { 0.7 } }

    fn click(&mut self, act: &str, k: usize) {
        match act {
            "roll" if self.phase != Phase::Charge => self.roll(0),
            "ten" if self.phase != Phase::Charge => self.roll(9),
            "stone" => { self.open = if self.open == Some(k) { None } else { Some(k) }; self.ui(); }
            "close" => { self.open = None; self.ui(); }
            "fuse" if self.phase != Phase::Charge => if let Some(got) = self.game.fuse(k) { self.chain = 0; self.begin(got, true); },
            "theme" if self.game.counts[k] > 0 => { self.game.theme = if self.game.theme == Some(k) { None } else { Some(k) }; self.save(); self.ui(); }
            "sky" => match self.phase { Phase::Charge => self.since = -1e9, Phase::Show => { self.chain = 0; self.phase = Phase::Idle; self.ui(); } Phase::Idle => {} },
            _ => {}
        }
    }

    fn ui(&self) {
        let (g, found) = (&self.game, self.game.found());
        let ch = &STORY[chapter(found)];
        let next = STORY.iter().find(|c| c.at > found).map(|c| format!("{} at {} stones", c.year, c.at)).unwrap_or("Every light is on".into());
        self.q(".g-story").set_inner_html(&format!("<strong>{}</strong><p>{}</p><small>{found} of {N} stones. {next}.</small>", ch.year, ch.text));
        self.q(".g-rolls").set_inner_html(&format!("<b>{}</b> {}", g.rolls, if g.rolls == 1 { "roll" } else { "rolls" }));
        let busy = self.phase == Phase::Charge;
        self.q(".g-act").set_inner_html(&if g.rolls == 0 && !busy {
            format!("<p class=\"g-empty\">No rolls left. Your next class gives {}.</p><a class=\"btn primary big\" href=\"#/\">Go to class</a>", ROLLS_FULL - g.debt)
        } else {
            let off = if busy { "disabled" } else { "" };
            format!("<button class=\"btn primary big\" data-g=\"roll\" id=\"g-roll\" {off}>Roll</button>{}", if g.rolls > 1 || busy { format!("<button class=\"btn big\" data-g=\"ten\" id=\"g-ten\" {off}>Roll {}</button>", g.rolls.clamp(2, 10)) } else { String::new() })
        });
        // A stone being rolled stays secret in the tray until it is revealed.
        let hide = if busy { Some(self.got.0) } else { None };
        self.q(".g-tray").set_inner_html(&STONES.iter().enumerate().map(|(i, s)| {
            let n = g.counts[i] - (hide == Some(i)) as u32;
            format!("<li><button data-g=\"stone\" data-k=\"{i}\" id=\"g-s{i}\" class=\"{}{}\" style=\"--c:{}\" aria-label=\"{}, 1 in {}, {}\" aria-expanded=\"{}\"><i></i><span>{}</span><small>1 in {}</small>{}</button></li>",
                if n > 0 { "have" } else { "" }, if self.open == Some(i) { " open" } else { "" }, css(s.color), s.name, s.odds, if n > 0 { format!("you have {n}") } else { "not found".into() }, self.open == Some(i),
                s.name, s.odds, if n > 1 { format!("<em>{n}</em>") } else { String::new() })
        }).collect::<String>());
        let card = self.q(".g-card");
        card.set_inner_html(&match self.open {
            None => String::new(),
            Some(i) => {
                let (s, n) = (&STONES[i], g.counts[i]);
                let fuse = if i + 1 == N { "<p>The rarest stone. It can't be fused.</p>".into() } else if g.can_fuse(i) {
                    format!("<button class=\"btn primary\" data-g=\"fuse\" data-k=\"{i}\">Fuse {FUSE} into 1 {}</button>", STONES[i + 1].name)
                } else { format!("<p>Fuse {FUSE} spares into 1 {}. You need {} more.</p>", STONES[i + 1].name, FUSE + 1 - n) };
                let theme = if n > 0 { format!("<button class=\"btn\" data-g=\"theme\" data-k=\"{i}\">{}</button>", if g.theme == Some(i) { "Stop using its color" } else { "Color my desktop" }) } else { String::new() };
                format!("<h2>{}</h2><p>{}</p><p><strong>1 in {}</strong>, you have {n}.</p>{fuse}{theme}<button class=\"btn quiet\" data-g=\"close\">Close</button>", s.name, if n > 0 { s.about } else { "You haven't found this one yet." }, s.odds)
            }
        });
        let _ = card.toggle_attribute_with_force("hidden", self.open.is_none());
        let result = self.q(".g-result");
        result.set_inner_html(&if self.phase == Phase::Show {
            let s = &STONES[self.got.0];
            format!("<b style=\"color:{}\">{}</b><span>{}{}</span>", css(s.color.map(|c| 0.35 + c * 0.65)), s.name, if self.fused { "Fused".into() } else { format!("1 in {}", s.odds) }, if self.got.1 { ". New stone" } else { "" })
        } else if self.phase == Phase::Idle && !self.note.is_empty() { format!("<span>{}</span>", self.note) } else { String::new() });
    }

    fn frame(&mut self, ms: f64) {
        let dt = ((ms - self.last) / 1000.0).clamp(0.0, 0.1) as f32;
        // Drop the resolution on slow machines instead of dropping frames.
        if self.last > 0.0 && ms - self.last < 400.0 {
            self.slow = self.slow * 0.95 + (ms - self.last) as f32 * 0.05;
            if self.slow > 26.0 && self.scale > 0.5 { self.scale = (self.scale * 0.85).max(0.5); self.slow = 17.0; }
        }
        self.last = ms; self.now += dt as f64;
        let age = self.now - self.since;
        match self.phase {
            Phase::Charge if age > self.build_up() => { self.phase = Phase::Show; self.since = self.now; self.ui(); }
            Phase::Show if self.chain > 0 && age > self.show_for() => { let c = self.chain - 1; self.roll(c); if self.game.rolls == 0 { self.chain = 0; } }
            Phase::Show if age > 4.0 => { self.phase = Phase::Idle; self.ui(); }
            _ => {}
        }
        let secret = self.phase == Phase::Charge && self.got.1;
        let found = self.game.found() - secret as usize;
        self.lit += (found as f32 - self.lit).clamp(-dt * 1.2, dt * 1.2);

        let t = self.now as f32; let age = (self.now - self.since) as f32;
        let mut gems = vec![];
        for (i, s) in STONES.iter().enumerate() {
            let n = self.game.counts[i] - (self.phase == Phase::Charge && self.got.0 == i) as u32;
            if n == 0 { continue; }
            let a = TAU * i as f32 / N as f32;
            gems.push(Gem { stone: i, m: place([2.45 * a.sin(), 0.98 + 0.05 * (t * 1.3 + a * 2.0).sin(), 2.45 * a.cos()], t * 0.5 + a, 0.0, 0.30), tint: s.color, glow: 1.3, alpha: 0.86 });
        }
        let (mut charge, mut burst, mut flash, mut dof, mut tint) = (0.0, 1.0, 0.0, 0.55, self.theme());
        match self.phase {
            Phase::Charge => {
                let k = (age / self.build_up() as f32).clamp(0.0, 1.0); charge = k; dof = 0.55 + 0.9 * k;
                // Shapes flicker past and slow down; the glow hints at how rare it is.
                let i = if k > 0.86 { self.got.0 } else { ((k * (2.0 - k) * 34.0) as usize * 7 + 3) % N };
                let c = STONES[i].color; tint = if k > 0.6 { STONES[self.got.0].color } else { [0.8, 0.9, 1.0] };
                gems.push(Gem { stone: i, m: place([0.0, 2.45, 0.0], t * (2.0 + 9.0 * k), 0.25, 0.42 + 0.16 * k), tint: c.map(|x| x * 0.6 + 0.2), glow: 0.6 + 2.0 * k, alpha: 0.7 });
            }
            Phase::Show => {
                let c = STONES[self.got.0].color; tint = c; dof = 1.45; burst = (age / 1.5).min(1.0);
                if !self.calm { flash = (0.55 - age * 1.8).max(0.0) * if STONES[self.got.0].odds >= 75 { 1.2 } else { 0.4 }; }
                let pop = 1.0 - (-age * 9.0).exp() * (age * 16.0).cos();
                gems.push(Gem { stone: self.got.0, m: place([0.0, 2.45 + 0.05 * (t * 1.6).sin(), 0.0], t * 0.9, 0.12, 0.74 * pop), tint: c, glow: 1.7, alpha: 0.88 });
            }
            Phase::Idle => {}
        }
        let sway = if self.calm { 0.0 } else { (t * 0.11).sin() * 0.16 };
        let (yaw, pitch) = (self.look.0 + sway, self.look.1);
        let (w, h) = (self.host.client_width() as f32, self.host.client_height() as f32);
        if w < 2.0 || h < 2.0 { return; }
        let near = if self.phase == Phase::Idle { 0.0 } else { 1.0 - (-age * 2.0).exp() } * if self.calm { 0.0 } else { 2.6 };
        let r = if w < h { 14.0 } else { 13.5 } - near;
        let eye = [yaw.sin() * r * pitch.cos(), 2.6 + r * pitch.sin(), yaw.cos() * r * pitch.cos()];
        let omen = if self.game.counts[10] > 0 && !(secret && self.got.0 == 10) { 2.0 } else if self.game.counts[9] > 0 && !(secret && self.got.0 == 9) { 1.0 } else { 0.0 };
        let theme = self.theme();
        let dpr = (window().device_pixel_ratio() as f32).min(1.6) * self.scale;
        let look = [0.0, if w < h { 2.6 } else { 2.9 }, 0.0];
        if let Some(gfx) = self.gfx.as_mut() {
            gfx.draw(&Frame { t, eye, look, lit: self.lit, omen, theme, gems, charge, burst, tint, flash, dof }, (w * dpr) as i32, (h * dpr) as i32);
        }
    }
    fn theme(&self) -> [f32; 3] { self.game.theme.map_or([1.0, 0.80, 0.30], |i| STONES[i].color) }
}

#[wasm_bindgen]
pub struct Campus { app: Shared, tick: Rc<RefCell<Option<Closure<dyn FnMut(f64)>>>> }

#[wasm_bindgen]
impl Campus {
    /// `on_save(save, desktop_color)` runs after every change.
    #[wasm_bindgen(constructor)]
    pub fn new(host: HtmlElement, save: &str, on_save: js_sys::Function) -> Result<Campus, JsValue> {
        host.set_inner_html("<canvas data-g=\"sky\" aria-label=\"Night view of your campus. Drag to look around.\" role=\"img\"></canvas><div class=\"g-story\"></div><div class=\"g-rolls\"></div><div class=\"g-result\" role=\"status\"></div><div class=\"g-card\" hidden></div><div class=\"g-bottom\"><div class=\"g-act\"></div><ul class=\"g-tray\"></ul></div>");
        let canvas: HtmlCanvasElement = host.query_selector("canvas")?.unwrap().dyn_into()?;
        let calm = window().match_media("(prefers-reduced-motion: reduce)")?.is_some_and(|m| m.matches());
        let gfx = Gfx::new(canvas);
        let note = match &gfx { Err(e) => { web_error(e); "This browser can't show the 3D campus. You can still roll.".into() } Ok(_) => String::new() };
        let app: Shared = Rc::new(RefCell::new(App {
            host: host.clone(), on_save, gfx: gfx.ok(), game: Game::load(save).unwrap_or_default(), phase: Phase::Idle, since: 0.0, now: 0.0, last: 0.0, got: (0, false), chain: 0, fused: false,
            open: None, note, lit: 0.0, look: (0.0, 0.16), drag: None, scale: 1.0, slow: 17.0, calm, running: false,
        }));
        app.borrow().ui();
        let a = app.clone();
        listen(&host, "click", move |e: web_sys::Event| {
            let Some(b) = e.target().and_then(|t| t.dyn_into::<Element>().ok()).and_then(|t| t.closest("[data-g]").ok().flatten()) else { return };
            let (act, k) = (b.get_attribute("data-g").unwrap(), b.get_attribute("data-k").and_then(|k| k.parse().ok()).unwrap_or(0));
            let id = b.id();
            a.borrow_mut().click(&act, k);
            // Buttons are redrawn, so give the keyboard its place back.
            if !id.is_empty() { if let Some(el) = window().document().unwrap().get_element_by_id(&id) { let _ = el.unchecked_into::<HtmlElement>().focus(); } }
        });
        let a = app.clone();
        listen(&host, "pointerdown", move |e: web_sys::Event| { let e: PointerEvent = e.unchecked_into(); if e.target().is_some_and(|t| t.has_type::<HtmlCanvasElement>()) { a.borrow_mut().drag = Some((e.client_x() as f32, e.client_y() as f32)); } });
        let a = app.clone();
        listen(&window(), "pointermove", move |e: web_sys::Event| {
            let e: PointerEvent = e.unchecked_into(); let mut a = a.borrow_mut();
            if let Some((x, y)) = a.drag { let (nx, ny) = (e.client_x() as f32, e.client_y() as f32); a.drag = Some((nx, ny)); a.look.0 = (a.look.0 - (nx - x) * 0.004).clamp(-0.75, 0.75); a.look.1 = (a.look.1 + (ny - y) * 0.003).clamp(-0.06, 0.55); }
        });
        for n in ["pointerup", "pointercancel"] { let a = app.clone(); listen(&window(), n, move |_: web_sys::Event| a.borrow_mut().drag = None); }

        let tick: Rc<RefCell<Option<Closure<dyn FnMut(f64)>>>> = Rc::default();
        let (a, k) = (app.clone(), tick.clone());
        *tick.borrow_mut() = Some(Closure::new(move |ms: f64| {
            let mut app = a.borrow_mut();
            // The study site takes the game off the page when you leave; stop drawing then.
            if !app.host.is_connected() || app.gfx.as_ref().is_some_and(Gfx::lost) { app.running = false; return; }
            app.frame(ms);
            let _ = window().request_animation_frame(k.borrow().as_ref().unwrap().as_ref().unchecked_ref());
        }));
        Ok(Campus { app, tick })
    }
    pub fn resume(&self) {
        let mut a = self.app.borrow_mut();
        if a.running { return; }
        a.running = true; a.last = 0.0;
        let _ = window().request_animation_frame(self.tick.borrow().as_ref().unwrap().as_ref().unchecked_ref());
    }
    /// `classes`: "0:0,1:1" (class:short). `missed`: "1:2" (finished week:missed classes).
    pub fn sync(&self, classes: &str, missed: &str) {
        let pairs = |s: &str| -> Vec<(u32, u32)> { s.split(',').filter_map(|p| { let (a, b) = p.split_once(':')?; Some((a.parse().ok()?, b.parse().ok()?)) }).collect() };
        let mut a = self.app.borrow_mut();
        let c: Vec<(u32, bool)> = pairs(classes).into_iter().map(|(i, s)| (i, s == 1)).collect();
        let before = a.game.clone();
        let (won, lost) = a.game.sync(&c, &pairs(missed));
        if a.game == before { return; }
        a.note = match (won, lost) { (0, 0) => "You owe rolls for a missed class.".into(), (w, 0) => format!("Class attended: {w} rolls"), (0, l) => format!("Missed class: {l} rolls lost"), (w, l) => format!("{w} rolls earned, {l} lost for missed classes") };
        a.save(); a.ui();
    }
    pub fn load(&self, save: &str) { let mut a = self.app.borrow_mut(); a.game = Game::load(save).unwrap_or_default(); a.phase = Phase::Idle; a.chain = 0; a.open = None; a.ui(); }
    /// For trying the game out in the preview.
    pub fn give(&self, n: u32) { let mut a = self.app.borrow_mut(); a.game.rolls += n; a.save(); a.ui(); }
}

fn listen(t: &web_sys::EventTarget, name: &str, f: impl FnMut(web_sys::Event) + 'static) {
    let c = Closure::<dyn FnMut(web_sys::Event)>::new(f);
    let _ = t.add_event_listener_with_callback(name, c.as_ref().unchecked_ref());
    c.forget();   // lives as long as the page: the game is created once
}
#[wasm_bindgen]
extern "C" { #[wasm_bindgen(js_namespace = console, js_name = warn)] fn web_error(e: &JsValue); }
