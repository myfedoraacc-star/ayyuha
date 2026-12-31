//! A small WebGL 2 renderer: planar reflection, scene, gems, particles, then blur, bloom and focus.
use crate::{math::*, shaders as sh};
use std::{cell::RefCell, collections::HashMap};
use wasm_bindgen::{JsCast, JsValue};
use web_sys::{HtmlCanvasElement, WebGl2RenderingContext as Gl, *};

fn sub(a: V3, b: V3) -> V3 { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn dot(a: V3, b: V3) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
fn cross(a: V3, b: V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn unit(a: V3) -> V3 { let l = dot(a, a).sqrt(); a.map(|x| x / l) }
struct Prog { p: WebGlProgram, u: RefCell<HashMap<&'static str, Option<WebGlUniformLocation>>> }
struct Target { fb: WebGlFramebuffer, tex: WebGlTexture, w: i32, h: i32 }
struct Buffers { scene: WebGlFramebuffer, color: WebGlRenderbuffer, zbuf: WebGlRenderbuffer, resolved: Target, depth: WebGlTexture, refl: Target, refl_z: WebGlRenderbuffer, soft: [Target; 2], bloom: [Target; 2] }

pub struct Frame {
    pub t: f32, pub hub: V3, pub eye: V3, pub look: V3, pub lit: f32, pub omen: f32, pub theme: V3,
    pub gems: Vec<Gem>, pub props: Vec<Prop>, pub rain: f32, pub charge: f32, pub burst: f32, pub tint: V3, pub flash: f32, pub dof: f32,
}

/// Which place this renderer draws.
#[derive(Clone, Copy, PartialEq)]
pub enum Set { Campus, Hall, Office }

pub struct Gfx {
    gl: Gl, pub canvas: HtmlCanvasElement,
    scene: Prog, floor: Prog, gem: Prog, sky: Prog, rain: Prog, spark: Prog, blur: Prog, post: Prog, leaf: Prog, steam: Prog, key: Prog, moon: WebGlTexture, svp: M4, hall: bool, set: Set,
    mesh: WebGlVertexArrayObject, empty: WebGlVertexArrayObject, ranges: Vec<(i32, i32)>,
    hdr: bool, samples: i32, buf: Option<Buffers>, size: (i32, i32),
}

const MODELS: &[u8] = include_bytes!("models.bin");
const FULL: i32 = 4;

impl Gfx {
    pub fn new(canvas: HtmlCanvasElement, set: Set) -> Result<Gfx, JsValue> {
        let opt = js_sys::Object::new();
        for (k, v) in [("antialias", false), ("alpha", false)] { js_sys::Reflect::set(&opt, &k.into(), &v.into())?; }
        let gl: Gl = canvas.get_context_with_context_options("webgl2", &opt)?.ok_or("no WebGL 2")?.dyn_into()?;
        let hdr = gl.get_extension("EXT_color_buffer_float")?.is_some();
        let samples = gl.get_parameter(Gl::MAX_SAMPLES)?.as_f64().unwrap_or(0.0).min(4.0) as i32;
        let hall = set != Set::Campus;   // indoors
        let prog = |v: &str, f: &str| program(&gl, v, f, set);
        let (scene, floor, gem) = (prog(sh::SCENE_VS, sh::SCENE_FS)?, prog(sh::FLOOR_VS, sh::FLOOR_FS)?, prog(sh::SCENE_VS, sh::GEM_FS)?);
        let (sky, rain, spark) = (prog(sh::SKY_VS, sh::SKY_FS)?, prog(sh::RAIN_VS, sh::RAIN_FS)?, prog(sh::SPARK_VS, sh::SPARK_FS)?);
        let (leaf, steam) = (prog(sh::LEAF_VS, sh::LEAF_FS)?, prog(sh::STEAM_VS, sh::STEAM_FS)?);
        let (blur, post) = (prog(sh::SKY_VS, sh::BLUR_FS)?, prog(sh::SKY_VS, sh::POST_FS)?);

        // models.bin: how many models, their vertex counts, in the order given in models/build.py.
        let head = 4 + 4 * i32::from_le_bytes(MODELS[..4].try_into().unwrap()) as usize;
        let mut ranges = vec![]; let mut at = 0;
        for c in MODELS[4..head].chunks(4) { let n = i32::from_le_bytes(c.try_into().unwrap()); ranges.push((at, n)); at += n; }
        let mesh = gl.create_vertex_array().ok_or("vao")?;
        gl.bind_vertex_array(Some(&mesh));
        gl.bind_buffer(Gl::ARRAY_BUFFER, gl.create_buffer().as_ref());
        gl.buffer_data_with_u8_array(Gl::ARRAY_BUFFER, &MODELS[head..], Gl::STATIC_DRAW);
        for (i, n, kind, off) in [(0, 3, Gl::SHORT, 0), (1, 4, Gl::BYTE, 8), (2, 4, Gl::UNSIGNED_BYTE, 12)] { gl.enable_vertex_attrib_array(i); gl.vertex_attrib_pointer_with_i32(i, n, kind, true, 16, off); }
        let empty = gl.create_vertex_array().ok_or("vao")?;
        let key = prog(sh::MOON_VS, sh::MOON_FS)?;
        let moon = shadow_map(&gl).ok_or("shadows")?;
        let g = Gfx { gl, canvas, moon, svp: [0.0; 16], hall, set, key, scene, floor, gem, sky, rain, spark, leaf, steam, blur, post, mesh, empty, ranges, hdr, samples, buf: None, size: (0, 0) };
        Ok(g)
    }
    /// The part of the model file that never moves.
    fn place(&self) -> (i32, i32) { match self.set { Set::Campus => self.ranges[0], Set::Hall => self.ranges[42 + crate::rules::N], Set::Office => *self.ranges.last().unwrap() } }
    pub fn lost(&self) -> bool { self.gl.is_context_lost() }

    fn loc(&self, p: &Prog, n: &'static str) -> Option<WebGlUniformLocation> { p.u.borrow_mut().entry(n).or_insert_with(|| self.gl.get_uniform_location(&p.p, n)).clone() }
    fn f(&self, p: &Prog, n: &'static str, v: f32) { self.gl.uniform1f(self.loc(p, n).as_ref(), v) }
    fn v2(&self, p: &Prog, n: &'static str, x: f32, y: f32) { self.gl.uniform2f(self.loc(p, n).as_ref(), x, y) }
    fn v3(&self, p: &Prog, n: &'static str, v: V3) { self.gl.uniform3f(self.loc(p, n).as_ref(), v[0], v[1], v[2]) }
    fn m4(&self, p: &Prog, n: &'static str, v: &M4) { self.gl.uniform_matrix4fv_with_f32_array(self.loc(p, n).as_ref(), false, v) }
    fn tex(&self, p: &Prog, n: &'static str, slot: u32, t: &WebGlTexture) {
        self.gl.active_texture(Gl::TEXTURE0 + slot); self.gl.bind_texture(Gl::TEXTURE_2D, Some(t)); self.gl.uniform1i(self.loc(p, n).as_ref(), slot as i32);
    }
    fn begin(&self, p: &Prog, f: &Frame, vp: &M4) {
        self.gl.use_program(Some(&p.p));
        self.f(p, "t", f.t); self.v3(p, "cam", f.eye); self.v3(p, "hub", f.hub); self.v3(p, "theme", f.theme); self.f(p, "lit", f.lit); self.f(p, "omen", f.omen); self.m4(p, "vp", vp);
        self.m4(p, "svp", &self.svp); self.tex(p, "moon", 5, &self.moon);
    }

    fn texture(&self, format: u32, w: i32, h: i32, filter: u32) -> Option<WebGlTexture> {
        let gl = &self.gl; let t = gl.create_texture();
        gl.active_texture(Gl::TEXTURE0); gl.bind_texture(Gl::TEXTURE_2D, t.as_ref()); gl.tex_storage_2d(Gl::TEXTURE_2D, 1, format, w, h);
        for (k, v) in [(Gl::TEXTURE_MIN_FILTER, filter), (Gl::TEXTURE_MAG_FILTER, filter), (Gl::TEXTURE_WRAP_S, Gl::CLAMP_TO_EDGE), (Gl::TEXTURE_WRAP_T, Gl::CLAMP_TO_EDGE)] { gl.tex_parameteri(Gl::TEXTURE_2D, k, v as i32); }
        t
    }
    fn target(&self, w: i32, h: i32) -> Option<Target> {
        let (w, h) = (w.max(1), h.max(1));
        let tex = self.texture(if self.hdr { Gl::RGBA16F } else { Gl::RGBA8 }, w, h, Gl::LINEAR)?;
        let fb = self.gl.create_framebuffer()?;
        self.gl.bind_framebuffer(Gl::FRAMEBUFFER, Some(&fb));
        self.gl.framebuffer_texture_2d(Gl::FRAMEBUFFER, Gl::COLOR_ATTACHMENT0, Gl::TEXTURE_2D, Some(&tex), 0);
        Some(Target { fb, tex, w, h })
    }
    fn renderbuffer(&self, format: u32, samples: i32, w: i32, h: i32) -> Option<WebGlRenderbuffer> {
        let r = self.gl.create_renderbuffer()?;
        self.gl.bind_renderbuffer(Gl::RENDERBUFFER, Some(&r));
        self.gl.renderbuffer_storage_multisample(Gl::RENDERBUFFER, samples, format, w, h);
        Some(r)
    }
    fn resize(&mut self, w: i32, h: i32) -> Option<()> {
        if self.size == (w, h) && self.buf.is_some() { return Some(()); }
        let gl = self.gl.clone();
        if let Some(b) = self.buf.take() {
            for t in [&b.resolved, &b.refl, &b.soft[0], &b.soft[1], &b.bloom[0], &b.bloom[1]] { gl.delete_texture(Some(&t.tex)); gl.delete_framebuffer(Some(&t.fb)); }
            for r in [&b.color, &b.zbuf, &b.refl_z] { gl.delete_renderbuffer(Some(r)); }
            gl.delete_texture(Some(&b.depth)); gl.delete_framebuffer(Some(&b.scene));
        }
        self.size = (w, h); self.canvas.set_width(w as u32); self.canvas.set_height(h as u32);
        let color = self.renderbuffer(if self.hdr { Gl::RGBA16F } else { Gl::RGBA8 }, self.samples, w, h)?;
        let zbuf = self.renderbuffer(Gl::DEPTH_COMPONENT24, self.samples, w, h)?;
        let scene = gl.create_framebuffer()?;
        gl.bind_framebuffer(Gl::FRAMEBUFFER, Some(&scene));
        gl.framebuffer_renderbuffer(Gl::FRAMEBUFFER, Gl::COLOR_ATTACHMENT0, Gl::RENDERBUFFER, Some(&color));
        gl.framebuffer_renderbuffer(Gl::FRAMEBUFFER, Gl::DEPTH_ATTACHMENT, Gl::RENDERBUFFER, Some(&zbuf));
        let resolved = self.target(w, h)?;
        let depth = self.texture(Gl::DEPTH_COMPONENT24, w, h, Gl::NEAREST)?;
        gl.framebuffer_texture_2d(Gl::FRAMEBUFFER, Gl::DEPTH_ATTACHMENT, Gl::TEXTURE_2D, Some(&depth), 0);
        let refl = self.target(w / 2, h / 2)?;
        let refl_z = self.renderbuffer(Gl::DEPTH_COMPONENT24, 0, refl.w, refl.h)?;
        gl.framebuffer_renderbuffer(Gl::FRAMEBUFFER, Gl::DEPTH_ATTACHMENT, Gl::RENDERBUFFER, Some(&refl_z));
        let soft = [self.target(w / 2, h / 2)?, self.target(w / 2, h / 2)?];
        let bloom = [self.target(w / 4, h / 4)?, self.target(w / 4, h / 4)?];
        self.buf = Some(Buffers { scene, color, zbuf, resolved, depth, refl, refl_z, soft, bloom });
        Some(())
    }

    fn world(&self, f: &Frame, vp: &M4, flip: f32, basis: &[V3; 3], fov: (f32, f32)) {
        let gl = &self.gl;
        gl.clear(Gl::COLOR_BUFFER_BIT | Gl::DEPTH_BUFFER_BIT);
        gl.disable(Gl::BLEND); gl.enable(Gl::DEPTH_TEST); gl.depth_func(Gl::LEQUAL); gl.depth_mask(false);
        gl.bind_vertex_array(Some(&self.empty));
        let p = &self.sky; self.begin(p, f, vp);
        self.v3(p, "right", basis[0]); self.v3(p, "up", basis[1]); self.v3(p, "fwd", basis[2]); self.v2(p, "fov", fov.0, fov.1); self.f(p, "flip", flip);
        gl.draw_arrays(Gl::TRIANGLE_STRIP, 0, FULL);
        gl.depth_mask(true);
        gl.bind_vertex_array(Some(&self.mesh));
        let p = &self.scene; self.begin(p, f, vp);
        self.m4(p, "m", &place([0.0; 3], 0.0, 0.0, 1.0)); self.f(p, "flip", flip);
        self.v2(p, "fx", 0.0, 0.0);
        let (at, n) = self.place(); gl.draw_arrays(Gl::TRIANGLES, at, n);
        for q in &f.props {
            let (at, n) = self.ranges[2 + crate::rules::N + q.model];
            self.m4(p, "m", &q.m); self.v3(p, "coat", q.coat); self.v2(p, "fx", q.fx[0], q.fx[1]); gl.draw_arrays(Gl::TRIANGLES, at, n);
        }
    }
    fn gems(&self, f: &Frame, vp: &M4, flip: f32) {
        let gl = &self.gl; let p = &self.gem;
        gl.bind_vertex_array(Some(&self.mesh)); self.begin(p, f, vp); self.f(p, "flip", flip);
        gl.enable(Gl::BLEND); gl.blend_func(Gl::SRC_ALPHA, Gl::ONE_MINUS_SRC_ALPHA); gl.enable(Gl::CULL_FACE);
        let dome = Gem { stone: usize::MAX, m: place([0.0; 3], 0.0, 0.0, 1.0), tint: [0.35, 0.95, 0.90], glow: 0.25 + 0.5 * (f.lit / 9.0).min(1.0), alpha: 0.16 };
        for g in std::iter::once(&dome).skip(self.hall as usize).chain(&f.gems) {
            let (at, n) = self.ranges[g.stone.wrapping_add(2)];
            self.m4(p, "m", &g.m); self.v3(p, "tint", g.tint); self.f(p, "glow", g.glow); self.f(p, "alpha", g.alpha);
            // Far faces first, so the near ones blend over them. The mirror image flips the winding.
            for back in [true, false] {
                gl.cull_face(if back == (flip > 0.0) { Gl::FRONT } else { Gl::BACK });
                gl.depth_mask(!back && g.stone != usize::MAX); self.f(p, "back", back as i32 as f32);
                gl.draw_arrays(Gl::TRIANGLES, at, n);
            }
        }
        gl.depth_mask(true); gl.disable(Gl::CULL_FACE); gl.disable(Gl::BLEND);
    }
    fn blur(&self, src: &WebGlTexture, to: &[Target; 2], cut: f32, spread: f32) {
        let (gl, p) = (&self.gl, &self.blur);
        gl.use_program(Some(&p.p));
        for (i, s) in [src, &to[0].tex].into_iter().enumerate() {
            gl.bind_framebuffer(Gl::FRAMEBUFFER, Some(&to[i].fb)); gl.viewport(0, 0, to[i].w, to[i].h);
            self.tex(p, "src", 0, s); self.f(p, "corners", (cut == 0.0 && i == 0) as i32 as f32); self.f(p, "cut", if i == 0 { cut } else { 0.0 });
            let d = spread / if i == 0 { to[0].w } else { to[0].h } as f32;
            self.v2(p, "step_", if i == 0 { d } else { 0.0 }, if i == 0 { 0.0 } else { d });
            gl.draw_arrays(Gl::TRIANGLE_STRIP, 0, FULL);
        }
    }

    pub fn draw(&mut self, f: &Frame, w: i32, h: i32) {
        if self.resize(w, h).is_none() { return; }
        match self.set { Set::Campus => self.shadows([1.0, 4.0, -7.0], [-0.46, 0.74, 0.49], 24.0, &f.props), Set::Office => self.shadows([0.0, 1.5, 0.0], [0.42, 0.80, 0.62], 6.5, &f.props), Set::Hall => self.shadows([f.hub[0], 1.5, -0.4], [-0.28, 0.84, 0.46], 6.5, &f.props) };
        let (gl, b) = (&self.gl, self.buf.as_ref().unwrap());
        let aspect = w as f32 / h as f32;
        let (tx, ty) = lens(aspect);
        let (near, far) = (0.2f32, 140.0f32);
        let fwd = unit(sub(f.look, f.eye)); let right = unit(cross(fwd, [0.0, 1.0, 0.0])); let up = cross(right, fwd);
        let view = [right[0], up[0], -fwd[0], 0.0, right[1], up[1], -fwd[1], 0.0, right[2], up[2], -fwd[2], 0.0, -dot(right, f.eye), -dot(up, f.eye), dot(fwd, f.eye), 1.0];
        let proj = [1.0 / tx, 0.0, 0.0, 0.0, 0.0, 1.0 / ty, 0.0, 0.0, 0.0, 0.0, (far + near) / (near - far), -1.0, 0.0, 0.0, 2.0 * far * near / (near - far), 0.0];
        let vp = mul(&proj, &view); let basis = [right, up, fwd];

        // Mirror image of the campus for the wet ground.
        gl.bind_framebuffer(Gl::FRAMEBUFFER, Some(&b.refl.fb)); gl.viewport(0, 0, b.refl.w, b.refl.h);
        self.world(f, &vp, -1.0, &basis, (tx, ty)); self.gems(f, &vp, -1.0);

        gl.bind_framebuffer(Gl::FRAMEBUFFER, Some(&b.scene)); gl.viewport(0, 0, w, h);
        self.world(f, &vp, 1.0, &basis, (tx, ty));
        gl.bind_vertex_array(Some(&self.empty));
        let p = &self.floor; self.begin(p, f, &vp); self.tex(p, "refl", 0, &b.refl.tex); self.v2(p, "res", w as f32, h as f32);
        gl.draw_arrays(Gl::TRIANGLE_STRIP, 0, FULL);
        let p = &self.leaf; self.begin(p, f, &vp); gl.draw_arrays_instanced(Gl::TRIANGLES, 0, 6, match self.set { Set::Campus => 9300, Set::Hall => 1750, Set::Office => 0 });
        self.gems(f, &vp, 1.0);
        gl.enable(Gl::BLEND); gl.blend_func(Gl::ONE, Gl::ONE); gl.depth_mask(false); gl.bind_vertex_array(Some(&self.empty));
        if !self.hall { self.begin(&self.rain, f, &vp); self.f(&self.rain, "fall", f.rain); gl.draw_arrays(Gl::LINES, 0, 1800); }
        let p = &self.steam; self.begin(p, f, &vp); self.f(p, "px", h as f32 * 0.11); gl.draw_arrays(Gl::POINTS, 0, match self.set { Set::Campus => 30, Set::Hall => 34, Set::Office => (f.theme[1] * 9.0) as i32 });
        let p = &self.spark; self.begin(p, f, &vp);
        self.f(p, "charge", f.charge); self.f(p, "burst", f.burst); self.f(p, "px", h as f32 * 0.11); self.v3(p, "tint", f.tint);
        gl.draw_arrays(Gl::POINTS, 0, 380);
        gl.depth_mask(true); gl.disable(Gl::BLEND); gl.disable(Gl::DEPTH_TEST);

        gl.bind_framebuffer(Gl::READ_FRAMEBUFFER, Some(&b.scene)); gl.bind_framebuffer(Gl::DRAW_FRAMEBUFFER, Some(&b.resolved.fb));
        gl.blit_framebuffer(0, 0, w, h, 0, 0, w, h, Gl::COLOR_BUFFER_BIT | Gl::DEPTH_BUFFER_BIT, Gl::NEAREST);
        self.gl.use_program(Some(&self.blur.p)); self.tex(&self.blur, "depth", 1, &b.depth); self.f(&self.blur, "asp", aspect);
        self.blur(&b.resolved.tex, &b.soft, 0.0, 1.0);
        self.blur(&b.resolved.tex, &b.bloom, if self.hdr { 0.75 } else { 0.55 }, 1.25);
        gl.bind_framebuffer(Gl::FRAMEBUFFER, None); gl.viewport(0, 0, w, h);
        let p = &self.post; gl.use_program(Some(&p.p));
        for (i, (n, t)) in [("sharp", &b.resolved.tex), ("soft", &b.soft[1].tex), ("bloom", &b.bloom[1].tex), ("depth", &b.depth)].into_iter().enumerate() { self.tex(p, n, i as u32, t); }
        self.f(p, "asp", aspect); self.f(p, "t", f.t); self.f(p, "focus", dot(sub(f.hub, f.eye), fwd)); self.f(p, "dof", f.dof); self.f(p, "flash", f.flash); self.v3(p, "tint", f.tint);
        gl.draw_arrays(Gl::TRIANGLE_STRIP, 0, FULL);
        // Leave no texture bound that the next frame draws into.
        for i in 0..4 { gl.active_texture(Gl::TEXTURE0 + i); gl.bind_texture(Gl::TEXTURE_2D, None); }
    }
}

const SHADOW: i32 = 2048;
fn shadow_map(gl: &Gl) -> Option<WebGlTexture> {
    let t = gl.create_texture()?;
    gl.active_texture(Gl::TEXTURE0); gl.bind_texture(Gl::TEXTURE_2D, Some(&t)); gl.tex_storage_2d(Gl::TEXTURE_2D, 1, Gl::DEPTH_COMPONENT24, SHADOW, SHADOW);
    for (k, v) in [(Gl::TEXTURE_MIN_FILTER, Gl::LINEAR), (Gl::TEXTURE_MAG_FILTER, Gl::LINEAR), (Gl::TEXTURE_WRAP_S, Gl::CLAMP_TO_EDGE), (Gl::TEXTURE_WRAP_T, Gl::CLAMP_TO_EDGE), (Gl::TEXTURE_COMPARE_MODE, Gl::COMPARE_REF_TO_TEXTURE), (Gl::TEXTURE_COMPARE_FUNC, Gl::LEQUAL)] { gl.tex_parameteri(Gl::TEXTURE_2D, k, v as i32); }
    gl.bind_texture(Gl::TEXTURE_2D, None);
    Some(t)
}
impl Gfx {
    /// Draw what the key light sees, `reach` metres around `at`.
    fn shadows(&mut self, at: V3, toward: V3, reach: f32, props: &[Prop]) -> Option<()> {
        let (near, far) = (1.0f32, 90.0f32); let toward = unit(toward); let eye: V3 = std::array::from_fn(|i| at[i] + toward[i] * 45.0);
        let fwd = toward.map(|x| -x); let right = unit(cross(fwd, [0.0, 1.0, 0.0])); let up = cross(right, fwd);
        let view = [right[0], up[0], -fwd[0], 0.0, right[1], up[1], -fwd[1], 0.0, right[2], up[2], -fwd[2], 0.0, -dot(right, eye), -dot(up, eye), dot(fwd, eye), 1.0];
        let ortho = [1.0 / reach, 0.0, 0.0, 0.0, 0.0, 1.0 / reach, 0.0, 0.0, 0.0, 0.0, -2.0 / (far - near), 0.0, 0.0, 0.0, -(far + near) / (far - near), 1.0];
        self.svp = mul(&ortho, &view);
        let gl = &self.gl; let fb = gl.create_framebuffer()?;
        gl.active_texture(Gl::TEXTURE0 + 5); gl.bind_texture(Gl::TEXTURE_2D, None);
        gl.bind_framebuffer(Gl::FRAMEBUFFER, Some(&fb));
        gl.framebuffer_texture_2d(Gl::FRAMEBUFFER, Gl::DEPTH_ATTACHMENT, Gl::TEXTURE_2D, Some(&self.moon), 0);
        gl.draw_buffers(&js_sys::Array::of1(&Gl::NONE.into())); gl.read_buffer(Gl::NONE);
        gl.viewport(0, 0, SHADOW, SHADOW); gl.enable(Gl::DEPTH_TEST); gl.depth_func(Gl::LEQUAL); gl.depth_mask(true); gl.clear(Gl::DEPTH_BUFFER_BIT);
        gl.bind_vertex_array(Some(&self.mesh)); gl.use_program(Some(&self.key.p)); self.m4(&self.key, "svp", &self.svp);
        gl.enable(Gl::POLYGON_OFFSET_FILL); gl.polygon_offset(1.5, 3.0);
        let still = [(self.place(), place([0.0; 3], 0.0, 0.0, 1.0), 0.0)];
        for ((at, n), m, bend) in still.into_iter().chain(props.iter().map(|q| (self.ranges[2 + crate::rules::N + q.model], q.m, q.fx[0]))) { self.m4(&self.key, "m", &m); self.v2(&self.key, "fx", bend, 0.0); gl.draw_arrays(Gl::TRIANGLES, at, n); }
        gl.disable(Gl::POLYGON_OFFSET_FILL); gl.bind_framebuffer(Gl::FRAMEBUFFER, None); gl.delete_framebuffer(Some(&fb));
        Some(())
    }
}

fn program(gl: &Gl, vs: &str, fs: &str, set: Set) -> Result<Prog, JsValue> {
    let p = gl.create_program().ok_or("program")?;
    for (kind, src) in [(Gl::VERTEX_SHADER, vs), (Gl::FRAGMENT_SHADER, fs)] {
        let s = gl.create_shader(kind).ok_or("shader")?;
        gl.shader_source(&s, &format!("#version 300 es\n{}{}{src}", match set { Set::Campus => "", Set::Hall => "#define HALL\n", Set::Office => "#define HALL\n#define ROOM\n" }, sh::COMMON)); gl.compile_shader(&s); gl.attach_shader(&p, &s);
        if !gl.get_shader_parameter(&s, Gl::COMPILE_STATUS).as_bool().unwrap_or(false) { return Err(gl.get_shader_info_log(&s).unwrap_or_default().into()); }
    }
    gl.link_program(&p);
    if !gl.get_program_parameter(&p, Gl::LINK_STATUS).as_bool().unwrap_or(false) { return Err(gl.get_program_info_log(&p).unwrap_or_default().into()); }
    Ok(Prog { p, u: Default::default() })
}
