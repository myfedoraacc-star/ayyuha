//! Night Campus: roll for eleven stones, light the campus. `rules` is plain logic; the rest runs in the browser.
pub mod quiz;
pub mod rules;
#[cfg(target_arch = "wasm32")]
mod shaders;
#[cfg(target_arch = "wasm32")]
mod gfx;
#[cfg(target_arch = "wasm32")]
mod sound;
#[cfg(target_arch = "wasm32")]
mod app;
