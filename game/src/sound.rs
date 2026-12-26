//! Every sound is made here from tones and filtered noise; there are no audio files.
use wasm_bindgen::JsValue;
use web_sys::*;

pub struct Sound { ctx: AudioContext, out: GainNode, rain: GainNode, pad: GainNode, noise: AudioBuffer }

impl Sound {
    /// Call from a click: browsers keep audio off until then.
    pub fn new() -> Result<Sound, JsValue> {
        let ctx = AudioContext::new()?;
        let out = ctx.create_gain()?; out.gain().set_value(0.8);
        let soft = ctx.create_dynamics_compressor()?;
        out.connect_with_audio_node(&soft)?; soft.connect_with_audio_node(&ctx.destination())?;
        let rate = ctx.sample_rate(); let len = (rate * 4.0) as usize;
        let (mut seed, mut low) = (22222u32, 0.0f32);
        let mut data: Vec<f32> = (0..len).map(|_| { seed = seed.wrapping_mul(1664525).wrapping_add(1013904223); let w = seed as f32 / u32::MAX as f32 * 2.0 - 1.0; low += (w - low) * 0.35; low * 0.7 + w * 0.3 }).collect();
        // Fade the end into the start so the loop has no seam.
        let fade = (rate * 0.25) as usize;
        for i in 0..fade { let k = i as f32 / fade as f32; data[len - fade + i] = data[len - fade + i] * (1.0 - k) + data[i] * k; }
        data.drain(..fade);
        let noise = ctx.create_buffer(1, data.len() as u32, rate)?; noise.copy_to_channel(&data, 0)?;

        let (rain, pad) = (ctx.create_gain()?, ctx.create_gain()?);
        rain.gain().set_value(0.0); pad.gain().set_value(0.0);
        rain.connect_with_audio_node(&out)?; pad.connect_with_audio_node(&out)?;
        for (kind, freq, vol, speed) in [(BiquadFilterType::Lowpass, 900.0, 0.9, 0.8), (BiquadFilterType::Bandpass, 4200.0, 0.35, 1.0)] {
            let (src, f, g) = (ctx.create_buffer_source()?, ctx.create_biquad_filter()?, ctx.create_gain()?);
            src.set_buffer(Some(&noise)); src.set_loop(true); src.playback_rate().set_value(speed);
            f.set_type(kind); f.frequency().set_value(freq); g.gain().set_value(vol);
            src.connect_with_audio_node(&f)?; f.connect_with_audio_node(&g)?; g.connect_with_audio_node(&rain)?; src.start()?;
        }
        // A quiet chord that grows as the campus lights up.
        for (i, freq) in [110.0, 164.8, 220.6, 277.2].into_iter().enumerate() {
            let (o, g) = (ctx.create_oscillator()?, ctx.create_gain()?);
            o.set_type(OscillatorType::Triangle); o.frequency().set_value(freq); g.gain().set_value(0.5 / (i + 1) as f32);
            o.connect_with_audio_node(&g)?; g.connect_with_audio_node(&pad)?; o.start()?;
        }
        Ok(Sound { ctx, out, rain, pad, noise })
    }
    pub fn wake(&self) { if self.ctx.state() == AudioContextState::Suspended { let _ = self.ctx.resume(); } }
    /// Rain and chord. `lit` runs from 0 to 1; `None` fades both out.
    pub fn ambience(&self, lit: Option<f32>) {
        let now = self.ctx.current_time();
        for (g, v) in [(&self.rain, lit.map_or(0.0, |_| 0.16)), (&self.pad, lit.map_or(0.0, |l| 0.012 + 0.03 * l))] { let _ = g.gain().cancel_scheduled_values(now); let _ = g.gain().set_target_at_time(v, now, 0.5); }
    }
    pub fn mute(&self, on: bool) { let _ = self.out.gain().set_target_at_time(if on { 0.0 } else { 0.8 }, self.ctx.current_time(), 0.05); }

    /// A struck note: fast start, long fade. `bend` slides the pitch by that factor.
    fn note(&self, kind: OscillatorType, freq: f32, after: f64, long: f64, vol: f32, bend: f32) -> Result<(), JsValue> {
        let at = self.ctx.current_time() + after;
        let (o, g) = (self.ctx.create_oscillator()?, self.ctx.create_gain()?);
        o.set_type(kind); o.frequency().set_value_at_time(freq, at)?; o.frequency().exponential_ramp_to_value_at_time(freq * bend, at + long)?;
        g.gain().set_value_at_time(0.0001, at)?; g.gain().exponential_ramp_to_value_at_time(vol, at + 0.012)?; g.gain().exponential_ramp_to_value_at_time(0.0001, at + long)?;
        o.connect_with_audio_node(&g)?; g.connect_with_audio_node(&self.out)?;
        o.start_with_when(at)?; o.stop_with_when(at + long + 0.05)
    }
    fn burst(&self, freq: f32, to: f32, after: f64, long: f64, vol: f32) -> Result<(), JsValue> {
        let at = self.ctx.current_time() + after;
        let (s, f, g) = (self.ctx.create_buffer_source()?, self.ctx.create_biquad_filter()?, self.ctx.create_gain()?);
        s.set_buffer(Some(&self.noise)); f.set_type(BiquadFilterType::Bandpass);
        f.frequency().set_value_at_time(freq, at)?; f.frequency().exponential_ramp_to_value_at_time(to, at + long)?;
        g.gain().set_value_at_time(vol, at)?; g.gain().exponential_ramp_to_value_at_time(0.0001, at + long)?;
        s.connect_with_audio_node(&f)?; f.connect_with_audio_node(&g)?; g.connect_with_audio_node(&self.out)?;
        let s: &AudioScheduledSourceNode = s.as_ref();
        s.start_with_when(at)?; s.stop_with_when(at + long + 0.05)
    }
    fn bell(&self, freq: f32, after: f64, long: f64, vol: f32) -> Result<(), JsValue> {
        for (m, v, l) in [(1.0, 1.0, 1.0), (2.01, 0.45, 0.6), (3.02, 0.22, 0.4), (5.4, 0.10, 0.2)] { self.note(OscillatorType::Sine, freq * m, after, long * l, vol * v, 1.0)?; }
        Ok(())
    }

    pub fn tap(&self) { let _ = self.note(OscillatorType::Sine, 620.0, 0.0, 0.07, 0.07, 0.8); }
    /// Quickening ticks and a rising sweep, as long as the build-up.
    pub fn spin(&self, long: f64) {
        let n = (long * 13.0).max(3.0) as i32;
        for i in 0..n { let k = i as f64 / n as f64; let _ = self.note(OscillatorType::Triangle, 330.0 + 520.0 * k as f32, long * (1.0 - (1.0 - k).powf(1.7)), 0.08, 0.11 + 0.09 * k as f32, 0.7); }
        let _ = self.burst(300.0, 3800.0, 0.0, long, 0.05);
    }
    /// Higher and fuller for rarer stones.
    pub fn reveal(&self, stone: usize) {
        const SCALE: [f32; 11] = [262.0, 294.0, 330.0, 392.0, 440.0, 523.0, 587.0, 659.0, 784.0, 880.0, 1047.0];
        let _ = self.bell(SCALE[stone.min(10)], 0.0, 1.0 + stone as f64 * 0.12, 0.17);
        if stone >= 3 { let _ = self.bell(SCALE[stone.min(10)] * 1.5, 0.09, 1.2, 0.08); }
        if stone >= 6 { for i in 0..5 { let _ = self.bell(SCALE[stone.min(10)] * [1.0, 1.25, 1.5, 2.0, 2.5][i], 0.2 + i as f64 * 0.09, 1.6, 0.06); } }
        if stone >= 9 { let _ = self.burst(500.0, 7000.0, 0.0, 1.6, 0.10); let _ = self.bell(131.0, 0.0, 3.5, 0.2); }
    }
    pub fn right(&self) { let _ = self.bell(659.0, 0.0, 0.5, 0.11); let _ = self.bell(988.0, 0.11, 0.8, 0.11); }
    pub fn wrong(&self) { let _ = self.note(OscillatorType::Triangle, 247.0, 0.0, 0.28, 0.13, 0.94); let _ = self.note(OscillatorType::Triangle, 185.0, 0.17, 0.45, 0.13, 0.9); }
    /// The stone settles; a new one also throws a switch and lights hum on.
    pub fn won(&self, new: bool) {
        for (i, f) in [523.0, 659.0, 784.0, 1047.0].into_iter().enumerate() { let _ = self.bell(f, i as f64 * 0.09, 0.9, 0.09); }
        if new { let _ = self.burst(180.0, 90.0, 0.55, 0.12, 0.6); let _ = self.note(OscillatorType::Sawtooth, 110.0, 0.62, 1.1, 0.035, 1.01); let _ = self.note(OscillatorType::Sine, 220.0, 0.62, 1.4, 0.06, 1.0); }
    }
    pub fn crack(&self) {
        for (i, f) in [2600.0, 3400.0, 1900.0].into_iter().enumerate() { let _ = self.burst(f, f * 0.4, i as f64 * 0.07, 0.13, 0.5); }
        let _ = self.note(OscillatorType::Sine, 196.0, 0.1, 1.1, 0.14, 0.5);
    }
    pub fn fuse(&self) { let _ = self.note(OscillatorType::Sine, 262.0, 0.0, 0.5, 0.12, 1.5); let _ = self.note(OscillatorType::Sine, 523.0, 0.0, 0.5, 0.10, 0.75); let _ = self.bell(784.0, 0.45, 0.9, 0.12); }
    /// The clock tower strikes when a new year begins.
    pub fn toll(&self, times: usize) { for i in 0..times { let _ = self.bell(147.0, 1.0 + i as f64 * 1.1, 3.2, 0.26); } }
}
