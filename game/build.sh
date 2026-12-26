#!/bin/sh
# Build the game into ../campus. Needs Rust with the wasm32 target and wasm-bindgen 0.2.131.
set -e
cd "$(dirname "$0")"
CARGO=${CARGO:-cargo}
$CARGO test --quiet
$CARGO build --release --target wasm32-unknown-unknown
wasm-bindgen --target no-modules --no-typescript --out-dir ../campus --out-name campus target/wasm32-unknown-unknown/release/night_campus.wasm
ls -l ../campus
