//! Matrices, and the two kinds of thing the renderer draws besides the campus.
pub type V3 = [f32; 3];
pub type M4 = [f32; 16];
pub fn mul(a: &M4, b: &M4) -> M4 { std::array::from_fn(|i| (0..4).map(|k| a[k * 4 + i % 4] * b[i / 4 * 4 + k]).sum()) }
/// Move, spin about Y, tilt about X, scale.
pub fn place(at: V3, spin: f32, tilt: f32, s: f32) -> M4 {
    let ((sy, cy), (sx, cx)) = (spin.sin_cos(), tilt.sin_cos());
    [cy * s, 0.0, -sy * s, 0.0, sy * sx * s, cx * s, cy * sx * s, 0.0, sy * cx * s, -sx * s, cy * cx * s, 0.0, at[0], at[1], at[2], 1.0]
}

/// Half the view's width and height, one metre from the eye.
pub fn lens(aspect: f32) -> (f32, f32) { let ty = if aspect < 1.0 { 0.62 } else { 0.44 }; (ty * aspect, ty) }
/// A solid moving model. `coat` colours the parts made to take it.
/// `fx`: how golden it is, and how hot it glows, both 0 to 1.
pub struct Prop { pub model: usize, pub m: M4, pub coat: V3, pub fx: [f32; 2] }
pub struct Gem { pub stone: usize, pub m: M4, pub tint: V3, pub glow: f32, pub alpha: f32 }
