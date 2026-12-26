//! The screen: buttons, stone tray, roll animation and frame loop.
use crate::{gfx::*, math::*, quiz, rules::*, scenes::{self, Stage}};
use std::{cell::RefCell, f32::consts::TAU, rc::Rc};
use wasm_bindgen::{prelude::*, JsCast};
use web_sys::{Element, HtmlCanvasElement, HtmlElement, PointerEvent};

#[derive(Clone, Copy, PartialEq)]
enum Phase { Idle, Charge, Show, Won, Crack }

struct App {
    host: HtmlElement, page: js_sys::Object, gfx: Option<Gfx>, canvas: Option<HtmlCanvasElement>, game: Game,
    phase: Phase, since: f64, now: f64, last: f64, got: usize, card: usize, fresh: bool, chain: u32, fused: bool, asked: bool, paused: bool,
    open: Option<usize>, note: String, lit: f32, look: (f32, f32), drag: Option<(f32, f32)>, scale: f32, slow: f32, fall: f32, tour: bool, calm: bool, running: bool, muted: bool,
}
/// Light groups on after `found` stones: all eleven at the full set.
fn lit(found: usize) -> f32 { [0, 1, 2, 4, 6, 8, 10, 12, 14, 16, 18, N].iter().rposition(|n| found >= *n).unwrap_or(0) as f32 }
type Shared = Rc<RefCell<App>>;

fn css(c: [f32; 3]) -> String { format!("rgb({:.0} {:.0} {:.0})", c[0] * 255.0, c[1] * 255.0, c[2] * 255.0) }
pub fn window() -> web_sys::Window { web_sys::window().unwrap() }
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
        call(&self.page, "save", &[self.game.save().into(), theme.into()]);
    }
    /// The page picks a question for a stone; the card keeps its id.
    fn asker(&self) -> impl Fn(usize) -> String {
        let page = self.page.clone();
        move |stone| call(&page, "pick", &[(stone as u32).into(), (level(stone) as u32).into()]).as_string().filter(|q| !q.is_empty() && !q.contains([',', ';', '|'])).unwrap_or_else(|| "gen:line:1".into())
    }
    /// Rain plays only while the campus is on screen. The page owns the recording.
    fn rain(&self) { call(&self.page, "rain", &[(self.running && !self.paused && !self.muted).into()]); }
    fn begin(&mut self, card: usize, fused: bool) {
        self.card = card; self.got = self.game.cards[card].stone; self.fused = fused; self.asked = false; self.fresh = false; self.tour = false; self.phase = Phase::Charge; self.since = self.now; self.open = None; self.note.clear();
        self.save(); self.ui();
    }
    fn roll(&mut self, chain: u32) {
        let ask = self.asker();
        if let Some(k) = self.game.roll(random(), ask) { self.chain = chain; self.begin(k, false); } else { self.chain = 0; }
    }
    fn deal(&mut self) { self.asked = true; call(&self.page, "deal", &[(self.card as u32).into()]); }
    /// Seconds of build-up: longer for rare stones, short inside a run of ten.
    fn build_up(&self) -> f64 {
        let odds = STONES[self.got].odds;
        if self.calm { 0.2 } else if odds >= 75 { 2.4 } else if self.chain > 0 { 0.45 } else { 1.1 }
    }
    fn show_for(&self) -> f64 { if STONES[self.got].odds >= 40 { 2.0 } else { 0.7 } }
    fn busy(&self) -> bool { self.phase == Phase::Charge || self.chain > 0 }

    fn click(&mut self, act: &str, k: usize) {
        if act != "sound" { self.rain(); }
        match act {
            "roll" if !self.busy() => self.roll(0),
            "ten" if !self.busy() => self.roll(self.game.rolls.min(10) - 1),
            "bag" => { self.chain = 0; call(&self.page, "bag", &[]); }
            "sound" => { self.muted = !self.muted; self.rain(); call(&self.page, "mute", &[self.muted.into()]); self.ui(); }
            "stone" => { self.open = if self.open == Some(k) { None } else { Some(k) }; self.ui(); }
            "close" => { self.open = None; self.ui(); }
            "fuse" if !self.busy() => { let ask = self.asker(); if let Some(card) = self.game.fuse(k, ask) { self.begin(card, true); } }
            "theme" if self.game.counts[k] > 0 => { self.game.theme = if self.game.theme == Some(k) { None } else { Some(k) }; self.save(); self.ui(); }
            "scene" if !self.busy() && self.game.counts[k] > 0 => { self.open = None; self.show_scene(k); }
            "sky" => match self.phase { Phase::Won if self.tour => self.next_scene(), Phase::Won => { self.phase = Phase::Idle; self.fresh = false; self.ui(); } Phase::Charge => self.since = -1e9, Phase::Show if self.chain == 0 && !self.asked => self.deal(), _ => {} },
            _ => {}
        }
    }

    fn show_scene(&mut self, stone: usize) { self.got = stone; self.fresh = false; self.phase = Phase::Won; self.since = self.now; self.ui(); }
    fn next_scene(&mut self) { if self.got + 1 < N { self.show_scene(self.got + 1); } else { self.tour = false; self.phase = Phase::Idle; self.ui(); } }

    fn ui(&self) {
        let (g, found) = (&self.game, self.game.found());
        let ch = &STORY[chapter(found)];
        let next = STORY.iter().find(|c| c.at > found).map(|c| format!("{} at {} stones", c.year, c.at)).unwrap_or("Every light is on".into());
        self.q(".g-story").set_inner_html(&format!("<strong>{}</strong><p>{}</p><small>{found} of {N} stones. {next}.</small>", ch.year, ch.text));
        self.q(".g-rolls").set_inner_html(&format!("<b>{}</b> {}{}<button class=\"g-mute\" data-g=\"sound\" id=\"g-mute\">Rain {}</button>", g.rolls, if g.rolls == 1 { "roll" } else { "rolls" }, if g.combo > 0 { format!("<small>{} right in a row{}</small>", g.combo, if g.luck() > 1.0 { format!("<br><mark>Luck x{}</mark>", g.luck()) } else { String::new() }) } else { String::new() }, if self.muted { "off" } else { "on" }));
        let sure = PITY - g.dry.min(PITY - 1);
        let busy = self.busy(); let waiting = g.cards.iter().filter(|c| c.state != State::Solved).count();
        let bag = format!("<button class=\"btn\" data-g=\"bag\" id=\"g-bag\">Inventory{}</button>", if waiting > 0 { format!(" ({waiting})") } else { String::new() });
        self.q(".g-act").set_inner_html(&if g.rolls == 0 && !busy {
            format!("<p class=\"g-empty\">No rolls left. Come back tomorrow for {DAILY}, or take a class for {}.</p>{bag}<a class=\"btn\" href=\"#/\">Go to class</a>", ROLLS_FULL - g.debt)
        } else {
            let off = if busy { "disabled" } else { "" };
            format!("<p class=\"g-sure\">{}</p><button class=\"btn primary big\" data-g=\"roll\" id=\"g-roll\" {off}>Roll</button>{}{bag}", if sure == 1 { "Next roll is rare for certain".to_string() } else { format!("Rare stone within {sure} rolls") }, if g.rolls > 1 || busy { format!("<button class=\"btn\" data-g=\"ten\" id=\"g-ten\" {off}>Roll {}</button>", g.rolls.clamp(2, 10)) } else { String::new() })
        });
        let luck = g.luck();
        self.q(".g-tray").set_inner_html(&STONES.iter().enumerate().map(|(i, s)| {
            let (n, odds) = (g.counts[i], one_in(i, luck));
            format!("<li><button data-g=\"stone\" data-k=\"{i}\" id=\"g-s{i}\" class=\"{}{}\" style=\"--c:{}\" aria-label=\"{}, 1 in {}, {}\" aria-expanded=\"{}\"><i></i><span>{}</span><small>1 in {}</small>{}</button></li>",
                if n > 0 { "have" } else { "" }, if self.open == Some(i) { " open" } else { "" }, css(s.color), s.name, odds, if n > 0 { format!("you have {n}") } else { "not found".into() }, self.open == Some(i),
                s.name, odds, if n > 1 { format!("<em>{n}</em>") } else { String::new() })
        }).collect::<String>());
        let card = self.q(".g-card");
        card.set_inner_html(&match self.open {
            None => String::new(),
            Some(i) => {
                let (s, n) = (&STONES[i], g.counts[i]);
                let fuse = if i + 1 == N { "<p>The rarest stone. It can't be fused.</p>".into() } else if g.can_fuse(i) {
                    format!("<button class=\"btn primary\" data-g=\"fuse\" data-k=\"{i}\">Fuse {FUSE} for a sealed {}</button><p>You still have to solve its question.</p>", STONES[i + 1].name)
                } else { format!("<p>Fuse {FUSE} spares for a sealed {}. You need {} more.</p>", STONES[i + 1].name, FUSE + 1 - n) };
                let theme = if n > 0 { format!("<button class=\"btn\" data-g=\"theme\" data-k=\"{i}\">{}</button>", if g.theme == Some(i) { "Stop using its color" } else { "Use its color on Today" }) } else { String::new() };
                let scene = if n > 0 && i >= scenes::AMBER { format!("<button class=\"btn\" data-g=\"scene\" data-k=\"{i}\">Watch its scene</button>") } else { String::new() };
                format!("<h2>{}</h2><p>{}</p><p><strong>1 in {}</strong>, you have {n}. {} questions.</p>{fuse}{scene}{theme}<button class=\"btn quiet\" data-g=\"close\">Close</button>", s.name, if n > 0 { s.about } else { "You haven't won this one yet." }, one_in(i, luck), ["Easy", "Medium", "Hard", "Expert"][level(i)])
            }
        });
        let _ = card.toggle_attribute_with_force("hidden", self.open.is_none());
        let result = self.q(".g-result");
        let s = &STONES[self.got];
        let line = match self.phase {
            Phase::Show if self.fused => format!("Sealed. {} question", ["Easy", "Medium", "Hard", "Expert"][level(self.got)]),
            Phase::Show => format!("1 in {}. {} question", one_in(self.got, luck), ["Easy", "Medium", "Hard", "Expert"][level(self.got)]),
            Phase::Won if self.tour => format!("1 in {}. Tap the campus for the next one", STONES[self.got].odds),
            Phase::Won => if self.fresh { "New stone. A light comes on".into() } else { "Yours".into() },
            Phase::Crack => "Cracked. Try it again tomorrow".into(),
            _ => String::new(),
        };
        result.set_inner_html(&if !line.is_empty() {
            format!("<b style=\"color:{}\">{}</b><span>{line}</span>", css(s.color.map(|c| 0.35 + c * 0.65)), s.name)
        } else if self.phase == Phase::Idle && !self.note.is_empty() { format!("<span>{}</span>", self.note) } else { String::new() });
    }

    fn frame(&mut self, ms: f64) {
        let dt = ((ms - self.last) / 1000.0).clamp(0.0, 0.1) as f32;
        // Drop the resolution on slow machines instead of dropping frames.
        if self.last > 0.0 && ms - self.last < 2000.0 {
            self.slow = self.slow * 0.95 + (ms - self.last) as f32 * 0.05;
            if self.slow > 26.0 && self.scale > 0.5 { self.scale = (self.scale * 0.85).max(0.5); self.slow = 17.0; }
        }
        self.last = ms; self.now += dt as f64;
        let age = self.now - self.since;
        match self.phase {
            Phase::Charge if age > self.build_up() => { self.phase = Phase::Show; self.since = self.now; self.ui(); }
            Phase::Show if self.chain > 0 && age > self.show_for() => { let c = self.chain - 1; if self.game.rolls == 0 { self.chain = 0; } else { self.roll(c); if c == 0 { self.fresh = true; } } }
            // One roll opens its question; a run of rolls ends in the inventory.
            Phase::Show if self.chain == 0 && !self.asked && age > 1.5 => if self.fresh && !self.fused { self.fresh = false; self.asked = true; self.phase = Phase::Idle; self.ui(); call(&self.page, "bag", &[]); } else { self.deal(); }
            Phase::Won if self.tour && age > scenes::length(self.got) as f64 => self.next_scene(),
            Phase::Won | Phase::Crack if age > if self.phase == Phase::Won && !self.calm { scenes::length(self.got) as f64 } else { 3.2 } => { self.phase = Phase::Idle; self.fresh = false; self.ui(); }
            _ => {}
        }
        // The campus has eleven groups of lights. They come on across the twenty-one stones.
        let lights = lit(self.game.found());
        self.lit += (lights - self.lit).clamp(-dt * 1.2, dt * 1.2);

        let t = self.now as f32; let age = (self.now - self.since) as f32;
        let mut stage = Stage::new();
        scenes::residents(&mut stage, &self.game.counts, if self.calm { 0.0 } else { t });
        if !self.calm { match self.phase { Phase::Won => scenes::play(&mut stage, self.got, age, t), Phase::Charge => scenes::shaft(&mut stage, self.got, (age / self.build_up() as f32).clamp(0.0, 1.0).powi(2)), Phase::Show => scenes::shaft(&mut stage, self.got, (1.0 - age / 1.5).max(0.0)), _ => {} } }
        self.fall += dt * stage.rain;
        let mut gems = vec![];
        for (i, s) in STONES.iter().enumerate() {
            if self.game.counts[i] == 0 { continue; }
            let a = TAU * i as f32 / N as f32;
            gems.push(Gem { stone: i, m: place([2.45 * a.sin(), 0.98 + 0.05 * (t * 1.3 + a * 2.0).sin(), 2.45 * a.cos()], t * 0.5 + a, 0.0, 0.25), tint: s.color, glow: 1.3, alpha: 0.86 });
        }
        let (mut charge, mut burst, mut flash, mut dof, mut tint) = (0.0, 1.0, 0.0, 0.55, self.theme());
        match self.phase {
            Phase::Charge => {
                let k = (age / self.build_up() as f32).clamp(0.0, 1.0); charge = k; dof = 0.55 + 0.9 * k;
                // Shapes flicker past and slow down; the glow hints at how rare it is.
                let i = if k > 0.86 { self.got } else { ((k * (2.0 - k) * 34.0) as usize * 7 + 3) % N };
                let c = STONES[i].color; tint = if k > 0.6 { STONES[self.got].color } else { [0.8, 0.9, 1.0] };
                gems.push(Gem { stone: i, m: place([0.0, 2.45, 0.0], t * (2.0 + 9.0 * k), 0.25, 0.42 + 0.16 * k), tint: c.map(|x| x * 0.6 + 0.2), glow: 0.6 + 2.0 * k, alpha: 0.7 });
            }
            Phase::Crack => {
                // Colour drains out and the stone sinks back into the plinth.
                let k = (age / 2.4).min(1.0); let c = STONES[self.got].color; dof = 1.0; tint = [0.6, 0.65, 0.7];
                gems.push(Gem { stone: self.got, m: place([0.0, 2.45 - 1.6 * k * k, 0.0], 0.4 + k, 0.12 + 1.1 * k, 0.74 * (1.0 - 0.6 * k)), tint: c.map(|x| x * (1.0 - k) * 0.8 + 0.12), glow: 0.5 * (1.0 - k), alpha: 0.85 });
            }
            Phase::Show | Phase::Won => {
                let c = STONES[self.got].color; tint = c; dof = 1.45; burst = (age / 1.5).min(1.0);
                if !self.calm { flash = (0.55 - age * 1.8).max(0.0) * if STONES[self.got].odds >= 75 { 1.2 } else if self.phase == Phase::Won { 0.9 } else { 0.4 }; }
                let pop = 1.0 - (-age * 9.0).exp() * (age * 16.0).cos();
                gems.push(Gem { stone: self.got, m: place([0.0, 2.45 + 0.05 * (t * 1.6).sin(), 0.0], t * 0.9, 0.12, 0.74 * pop), tint: c, glow: 1.7, alpha: 0.88 });
            }
            Phase::Idle => {}
        }
        flash += stage.flash;
        // Sharp all the way through a scene: it plays all over the campus.
        if self.phase == Phase::Won && self.got >= scenes::AMBER && !self.calm { dof = 0.35; }
        gems.append(&mut stage.gems);
        let sway = if self.calm { 0.0 } else { (t * 0.11).sin() * 0.16 };
        let (yaw, pitch) = (self.look.0 + sway + stage.yaw, self.look.1);
        let (w, h) = (self.host.client_width() as f32, self.host.client_height() as f32);
        if w < 2.0 || h < 2.0 { return; }
        let near = if self.phase == Phase::Idle { 0.0 } else { 1.0 - (-age * 2.0).exp() } * if self.calm { 0.0 } else { 2.6 } - stage.back;
        let r = if w < h { 14.5 } else { 14.2 } - near;
        let eye = [yaw.sin() * r * pitch.cos(), 2.6 + r * pitch.sin(), yaw.cos() * r * pitch.cos()];
        let omen = if self.game.counts[scenes::ECLIPSE] > 0 && !(self.phase == Phase::Won && self.got == scenes::ECLIPSE) { 2.0 } else if self.game.counts[scenes::AURORA] > 0 && !(self.phase == Phase::Won && self.got == scenes::AURORA) { 1.0 } else { stage.omen };
        let theme = self.theme();
        let dpr = (window().device_pixel_ratio() as f32).min(1.6) * self.scale;
        let look = [0.0, if w < h { 2.2 } else { 1.9 } + stage.up, 0.0];
        if let Some(gfx) = self.gfx.as_mut() {
            gfx.draw(&Frame { t, hub: [0.0, 2.45, 0.0], eye, look, lit: self.lit * stage.lights, omen, theme, gems, props: stage.props, rain: self.fall, charge, burst, tint, flash, dof }, (w * dpr) as i32, (h * dpr) as i32);
        }
    }
    fn theme(&self) -> [f32; 3] { self.game.theme.map_or([1.0, 0.80, 0.30], |i| STONES[i].color) }
}

#[wasm_bindgen]
pub struct Campus { app: Shared, tick: Rc<RefCell<Option<Closure<dyn FnMut(f64)>>>> }

#[wasm_bindgen]
impl Campus {
    /// `page` is the site's side: save(text, color), pick(stone, level) -> question id, deal(card), bag().
    #[wasm_bindgen(constructor)]
    pub fn new(host: HtmlElement, save: &str, page: js_sys::Object) -> Result<Campus, JsValue> {
        host.set_inner_html("<canvas data-g=\"sky\" aria-label=\"Night view of your campus. Drag to look around.\" role=\"img\"></canvas><div class=\"g-story\"></div><div class=\"g-rolls\"></div><div class=\"g-result\" role=\"status\"></div><div class=\"g-card\" hidden></div><div class=\"g-bottom\"><div class=\"g-act\"></div><ul class=\"g-tray\"></ul></div>");
        let canvas: HtmlCanvasElement = host.query_selector("canvas")?.unwrap().dyn_into()?;
        let calm = window().match_media("(prefers-reduced-motion: reduce)")?.is_some_and(|m| m.matches());
        let app: Shared = Rc::new(RefCell::new(App {
            host: host.clone(), page, gfx: None, canvas: Some(canvas), game: Game::load(save).unwrap_or_default(), phase: Phase::Idle, since: 0.0, now: 0.0, last: 0.0, got: 0, card: 0, fresh: false, chain: 0, fused: false, asked: false, paused: false,
            open: None, note: String::new(), lit: 0.0, look: (0.0, 0.16), drag: None, scale: 1.0, slow: 17.0, fall: 0.0, tour: false, calm, running: false, muted: false,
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

        // The frame loop stops by itself in a hidden tab; the rain has to be told.
        let a = app.clone(); let doc = window().document().unwrap();
        listen(&doc.clone(), "visibilitychange", move |_: web_sys::Event| { let a = a.borrow(); if doc.hidden() { call(&a.page, "rain", &[false.into()]); } else { a.rain(); } });
        let tick: Rc<RefCell<Option<Closure<dyn FnMut(f64)>>>> = Rc::default();
        let (a, k) = (app.clone(), tick.clone());
        *tick.borrow_mut() = Some(Closure::new(move |ms: f64| {
            let mut app = a.borrow_mut();
            // The study site takes the game off the page when you leave; stop drawing then.
            if !app.host.is_connected() || app.paused || app.gfx.as_ref().is_some_and(Gfx::lost) { app.running = false; app.rain(); return; }
            app.frame(ms);
            let _ = window().request_animation_frame(k.borrow().as_ref().unwrap().as_ref().unchecked_ref());
        }));
        Ok(Campus { app, tick })
    }
    /// Stop drawing while a question covers the campus.
    pub fn pause(&self) { let mut a = self.app.borrow_mut(); a.paused = true; a.rain(); }
    pub fn set_muted(&self, on: bool) { let mut a = self.app.borrow_mut(); a.muted = on; a.ui(); }
    pub fn resume(&self) {
        let mut a = self.app.borrow_mut();
        a.paused = false;
        if a.running { return; }
        // Set up the drawing on the first visit: the museum uses this game's stones without ever showing the campus.
        if let Some(c) = a.canvas.take() { match Gfx::new(c, Set::Campus) { Ok(g) => a.gfx = Some(g), Err(e) => { web_error(&e); a.note = "This browser can't show the 3D campus. You can still roll.".into(); a.ui(); } } }
        a.running = true; a.rain(); a.last = 0.0;
        let _ = window().request_animation_frame(self.tick.borrow().as_ref().unwrap().as_ref().unchecked_ref());
    }
    /// `classes`: "0:0,1:1" (class:short). `missed`: "1:2" (finished week:missed classes).
    pub fn sync(&self, classes: &str, missed: &str, day: u32) {
        let pairs = |s: &str| -> Vec<(u32, u32)> { s.split(',').filter_map(|p| { let (a, b) = p.split_once(':')?; Some((a.parse().ok()?, b.parse().ok()?)) }).collect() };
        let mut a = self.app.borrow_mut();
        let c: Vec<(u32, bool)> = pairs(classes).into_iter().map(|(i, s)| (i, s == 1)).collect();
        let before = a.game.clone();
        let (won, lost) = a.game.sync(&c, &pairs(missed)); let daily = a.game.visit(day);
        if a.game == before { return; }
        a.note = match (won, lost) { (0, 0) if daily > 0 => format!("Welcome back: {daily} rolls for today"), (0, 0) => "You owe rolls for a missed class.".into(), (w, 0) => format!("Class attended: {w} rolls"), (0, l) => format!("Missed class: {l} rolls lost"), (w, l) => format!("{w} rolls earned, {l} lost for missed classes") };
        if daily > 0 && (won, lost) != (0, 0) { a.note += &format!(", and {daily} for today"); }
        a.save(); a.ui();
    }
    pub fn load(&self, save: &str) { let mut a = self.app.borrow_mut(); a.game = Game::load(save).unwrap_or_default(); a.phase = Phase::Idle; a.chain = 0; a.open = None; a.ui(); }
    /// Every card as "stone,state,day,risked,question", newest last.
    pub fn cards(&self) -> Vec<JsValue> { self.app.borrow().game.cards.iter().map(|c| format!("{},{},{},{},{}", c.stone, c.state as u8, c.day, c.risked as u8, c.q).into()).collect() }
    pub fn can_open(&self, k: usize, day: u32) -> bool { self.app.borrow().game.open(k, day) }
    /// Record an answer. The stone moves when the page calls `reveal`.
    pub fn answer(&self, k: usize, right: bool, day: u32) -> bool {
        let mut a = self.app.borrow_mut();
        let Some(stone) = a.game.cards.get(k).map(|c| c.stone) else { return false };
        a.fresh = right && a.game.counts[stone] == 0;
        if !a.game.answer(k, right, day) { return false; }
        a.card = k; a.got = a.game.cards[k].stone; a.save(); a.ui(); true
    }
    pub fn can_risk(&self, k: usize) -> bool { self.app.borrow().game.cards.get(k).is_some_and(|c| c.state == State::Solved && !c.risked && c.stone + 1 < N) }
    pub fn risk(&self, k: usize) -> bool { let mut a = self.app.borrow_mut(); let ask = a.asker(); if !a.game.risk(k, ask) { return false; } a.fresh = false; a.save(); a.ui(); true }
    /// Back to the campus after a question: 1 won, 2 cracked, 0 neither.
    pub fn reveal(&self, how: u32) { let mut a = self.app.borrow_mut(); a.phase = match how { 1 => Phase::Won, 2 => Phase::Crack, _ => Phase::Idle }; a.since = a.now; a.chain = 0; if how != 1 { a.fresh = false; }
        a.ui(); }
    /// "name|odds now|css colour|level" for each stone.
    pub fn stones(&self) -> Vec<JsValue> { let l = self.app.borrow().game.luck(); STONES.iter().enumerate().map(|(i, s)| format!("{}|{}|{}|{}", s.name, one_in(i, l), css(s.color), level(i)).into()).collect() }
    /// A generated question as JSON, or nothing for an unknown name.
    pub fn question(&self, name: &str, seed: u32) -> Option<String> { quiz::make(name, seed).map(|i| quiz::json(&format!("gen:{name}:{seed}"), name, &i)) }
    /// Generator names for a level.
    pub fn makers(&self, level: usize) -> Vec<JsValue> { quiz::MAKERS.iter().filter(|k| k.1 == level).map(|k| k.0.into()).collect() }
    /// Every unlock scene in turn, for the preview.
    pub fn tour(&self) { let mut a = self.app.borrow_mut(); a.tour = true; a.chain = 0; a.open = None; a.show_scene(scenes::AMBER); }
    /// How many of each stone you own.
    pub fn counts(&self) -> Vec<u32> { self.app.borrow().game.counts.to_vec() }
    /// A lost fight cracks the stone won last. Returns its index, or -1 with nothing to lose.
    pub fn crack(&self, day: u32) -> i32 { let mut a = self.app.borrow_mut(); let s = a.game.crack(day); a.save(); a.ui(); s.map_or(-1, |s| s as i32) }
    /// Rolls for a won fight, and for trying the game out in the preview.
    pub fn give(&self, n: u32) { let mut a = self.app.borrow_mut(); a.game.rolls += n; a.save(); a.ui(); }
}

fn call(page: &js_sys::Object, name: &str, args: &[JsValue]) -> JsValue {
    let Ok(f) = js_sys::Reflect::get(page, &name.into()).and_then(|f| f.dyn_into::<js_sys::Function>()) else { return JsValue::NULL };
    f.apply(page, &args.iter().collect::<js_sys::Array>()).unwrap_or(JsValue::NULL)
}
fn listen(t: &web_sys::EventTarget, name: &str, f: impl FnMut(web_sys::Event) + 'static) {
    let c = Closure::<dyn FnMut(web_sys::Event)>::new(f);
    let _ = t.add_event_listener_with_callback(name, c.as_ref().unchecked_ref());
    c.forget();   // lives as long as the page: the game is created once
}
#[wasm_bindgen]
extern "C" { #[wasm_bindgen(js_namespace = console, js_name = warn)] pub fn web_error(e: &JsValue); }
