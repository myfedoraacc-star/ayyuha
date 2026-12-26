//! Night Campus: roll for twenty-one stones, light the campus, beat your traps in the museum. `rules`, `scenes` and `museum` are plain logic; the rest runs in the browser.
#![cfg_attr(not(target_arch = "wasm32"), allow(dead_code))]
mod math;
mod museum;
pub mod quiz;
pub mod rules;
mod scenes;
#[cfg(target_arch = "wasm32")]
mod shaders;
#[cfg(target_arch = "wasm32")]
mod gfx;
#[cfg(target_arch = "wasm32")]
mod app;
#[cfg(target_arch = "wasm32")]
mod museum_page;
