# Sharper low-end presets and gameplay timing

## What changed

- Previously Very Low and Low capped the whole scene at 0.55 and 0.70 render pixels per CSS pixel. They now cap at 1.0 by default (or the device pixel ratio if below 1), so they are no longer automatically sub-CSS-pixel. Higher-density screens can still be capped below physical/native pixels.
- Settings → Graphics → Render resolution separates screen sharpness from effects: Preset, Native (full device pixel ratio), Performance (up to 0.75 CSS pixels), and Minimum (up to 0.55 CSS pixels). This choice is saved independently of graphics tier; lower resolutions are explicit choices, not an automatic downgrade. Native can be very costly, particularly on high-DPI displays.
- Very Low/Low reflection scales increased from 0.15/0.25 to 0.18/0.28 of the current drawing-buffer dimensions. Their volumetric shafts now use scales 0.105/0.15 and 10/14 base steps instead of 0.09/0.13 and 8/12. These effects remain cheaper and softer than Medium, and still respond to existing controls and environmental conditions.
- Faint existing caustic energy on the riverbed and underwater receivers has a slightly lower cutoff. The effect still follows sun, cloud, submersion and user strength; it is not a path-traced caustic simulation.
- Reused stratified ray origins and wave calculations in the caustic map update. In the exercised cases, optimized and reference caustic textures were byte-for-byte equal. This is a CPU-side change, not evidence of a GPU frame-rate gain.
- Fixed-step gameplay now permits up to 100 ms of catch-up per frame rather than 50 ms. In a synthetic test it follows real time at 10–120 FPS and advances the per-step time monotonically; longer stalls are deliberately capped to prevent unbounded catch-up. This reduces simulation slow-motion at 10–20 FPS, but does not make rendering faster and adds potential CPU work during slow frames. Physics, collisions and input bindings remain in place.

## Performance trade-off

Lowering internal resolution normally *reduces* GPU work; it does not inherently cause lag. Actual bottlenecks could be GPU fill, expensive materials/reflections/shadows, CPU work, browser/device throttling or memory pressure. Raising resolution and offscreen effect detail costs more GPU work. Compared with the old default at device pixel ratio ≥ 1, the new scene buffer has approximately 3.31× as many pixels on Very Low and 2.04× on Low. The CPU optimization may offset some CPU work but cannot be assumed to compensate for GPU cost. Choose Performance or Minimum explicitly if a device struggles. No frame-rate or no-lag guarantee is made.

## Verification

- `npm run build` passed. Existing bundle-size, three-mesh-bvh namespace conflict and ineffective-dynamic-import warnings remain.
- Production Chromium/SwiftShader WebGL2: main menu, keyboard/mouse movement, Very Low/Low rendered shafts, menu music lifecycle, saving and returning to menu passed without captured console/page errors. A second production test at device pixel ratio 2 verified Preset, Native, Performance and Minimum pixel ratios, independence from quality tier, persistence across reload and real reflection-scale values. Its first reload attempt hit Playwright's 30-second navigation timeout; a later run with a 120-second timeout passed.
- Isolated WebGL2 and WebGPU: actual terrain caustics changed rendered pixels, sun shafts responded to visibility and shadows, and water reflection anchoring and real water material reflection passed with camera movement. Actual terrain, grass and pebble materials rendered. Full-game WebGPU was not revalidated.
- Caustic reference comparison covered mobile and desktop ray counts, clear and storm, broad and local fields, and two times; all tested texture bytes matched. In one variable software-sandbox run, average local-fill times ranged from ~5.2–12.5 ms optimized versus ~5.8–13.9 ms reference, but these are tiny microbenchmarks, not gameplay or physical-device FPS measurements.
- Fixed-step simulated timing passed 10, 15, 30, 60 and 120 FPS and a bounded long-stall case. Adaptive-tier, controller input, checkpoint and responsive menu tests passed.
- Physical low-end phones/PCs, battery/thermal behavior, full-game WebGPU and every gameplay path remain untested. Browser/software-renderer results cannot guarantee real-device performance or the absence of errors.
