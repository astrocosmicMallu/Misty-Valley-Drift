# Low-end performance without automatic resolution cuts

## Changes

- The local-water solver now computes channel/current terms once per grid row and reuses each cell's bathymetry for both current and wetness. It still simulates and uploads the same grids, at the same cadence, with the same water and boat behavior.
- Aquatic plants read the translation directly from the existing instance matrix instead of decomposing rotation and scale just to get position. A scratch matrix is reused.
- While Auto graphics adapts its tier, it keeps the current scene pixel ratio, reflection buffer scale, shadow-map sizes and light-shaft buffer scale. Auto can still adjust other quality details, including vegetation, shader features and raymarch steps. Explicitly selecting a graphics preset or resolution can still change resolution; Preset remains device- and tier-aware, and Native remains an explicit option. Keeping large buffers can limit Auto's ability to recover GPU performance.
- No movement, simulation timing, world geometry, texture or resolution preset was reduced by these optimizations.

## Verification and limits

- `npm run build` passed. Existing Vite large-chunk, third-party namespace-conflict and ineffective dynamic-import warnings remain.
- `tests/performance/water-row.mjs`: 3,213 reference flow samples matched exactly, and 85 update sequences across mobile/desktop grids and clear/storm conditions produced byte-identical water textures, identical internal arrays and diagnostics. Across interleaved software-browser microbenchmark runs, 60 updates took roughly 100–134 ms reference versus 51–69 ms optimized; this is not an end-to-end FPS measurement.
- `tests/performance/aquatic.mjs`: 48,896 mobile and 91,136 desktop placement, motion, matrix and flow values matched exactly. Timings varied; no consistent end-to-end gain is claimed.
- `tests/performance/no-resolution-drop.mjs` exercised real production Auto tier changes at DPR 2, verifying that scene, reflection, shadow and shaft buffer settings stayed fixed; explicit Native, Preset and manual-tier controls also worked. `tests/visual-quality/production.mjs` verified persisted resolution controls through reload.
- Production Chromium/SwiftShader WebGL2 keyboard/mouse gameplay, water numerics, storm waves, lightning/audio controls, caustics, controller simulation, checkpoint handling and fixed-step 10–120 FPS simulation passed. No runtime errors were captured in the production gameplay test.
- Physical low-end devices, battery/thermal behavior, a full-game WebGPU session, and actual end-to-end frame-time improvement were not verified. Software microbenchmarks do not guarantee smoothness or eliminate all bugs.
