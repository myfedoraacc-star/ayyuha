//! Night Campus: roll for twenty-one stones, light the campus, beat your traps in the museum, run the agency. `rules`, `scenes`, `museum` and `office` are plain logic; the rest runs in the browser.
#![cfg_attr(not(target_arch = "wasm32"), allow(dead_code))]
mod math;
mod museum;
mod office;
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
#[cfg(target_arch = "wasm32")]
mod office_page;
