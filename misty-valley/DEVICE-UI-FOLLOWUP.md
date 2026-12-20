# Low-end and interface follow-up

## Changes

- The Controls drawer now presents its existing actions as larger labelled tiles. Clicking a label activates the existing underlying control, and keyboard users can still focus the real buttons. A Settings shortcut uses the existing pause → settings flow; closing settings returns to Pause, and the game clock actually remains paused.
- The settings shortcut is shown during gameplay only, while the title keeps its original Settings button. The drawer and settings remain scrollable in short landscape layouts.
- Precompute the fixed seeds of the existing 160 dust particles and 24 mist instances rather than recalculating their deterministic random values every frame. Their animated positions, sizes, counts, materials and camera alignment are unchanged. The update also reuses its constant mist color and avoids a temporary sun-position vector.
- Reuse a constant foliage tint and calculate the shared mountain X position once per landscape update. Terrain, vegetation counts, water, lighting and quality tiers are unchanged.

## Tests

- `npm run build`.
- `node tests/performance/atmosphere-equality.mjs`: compares all 16 matrix components for every particle/mist instance over 50 frames against the former formulas; max error 0. In one software-browser microbenchmark of 200 consecutive instance updates, the median was approximately 12 ms before and 7.5 ms after. This is a narrow CPU test, not a device FPS result.
- `node tests/performance/quality-world.mjs`: all mobile graphics choices and persisted state, plus exact terrain and riverbed vertex comparisons.
- `node tests/presentation/integration.mjs`: shortcut through its label, actual pause/settings/resume, and scroll/navigation at 360 × 240, plus existing settings and main-menu flow.
- `node tests/compact-ui.mjs`, `node tests/kayak-touch.mjs`, `node tests/presentation/layout.mjs`, `node tests/ui-polish/run.mjs`, `node tests/performance/run.mjs`, `node tests/performance/fish-equality.mjs` and `node tests/performance/hull-equality.mjs` passed.

These are Chromium/SwiftShader and emulated-device checks, not a physical phone or full-game WebGPU benchmark. No real-device FPS, frame-time, battery or thermal results were measured; performance improvement across every device cannot be guaranteed. Auto quality still adapts as it did previously; manual graphics presets remain available and unchanged.
