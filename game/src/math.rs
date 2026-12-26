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
/// Where a point lands in the picture, -1 to 1 from left to right and bottom to top. None behind the eye.
pub fn project(eye: V3, look: V3, p: V3, aspect: f32) -> Option<(f32, f32)> {
    let unit = |v: V3| { let l = v.iter().map(|a| a * a).sum::<f32>().sqrt(); v.map(|a| a / l) };
    let dot = |a: V3, b: V3| a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let f = unit(std::array::from_fn(|i| look[i] - eye[i])); let r = unit([-f[2], 0.0, f[0]]); let u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    let (tx, ty) = lens(aspect); let d: V3 = std::array::from_fn(|i| p[i] - eye[i]); let z = dot(d, f);
    (z > 0.05).then(|| (dot(d, r) / (z * tx), dot(d, u) / (z * ty)))
}
/// A solid moving model. `coat` colours the parts made to take it.
/// `fx`: how golden it is, and how hot it glows, both 0 to 1.
pub struct Prop { pub model: usize, pub m: M4, pub coat: V3, pub fx: [f32; 2] }
pub struct Gem { pub stone: usize, pub m: M4, pub tint: V3, pub glow: f32, pub alpha: f32 }
