# Path-Tracing Studio: bounded work and guided denoising

## Changes, in requested order

1. **Ordered screen-space tiles.** Studio explicitly selects the pinned megakernel backend, with a project-owned row-major scheduler. One path-tracing tile is submitted per animation-frame update. Maximum tile edges are 128 pixels for mobile/safe devices and 256 for desktop; an explicitly smaller area budget can reduce them further. Edge tiles are clipped, not padded into adjacent regions. Accumulation copies and simple clears remain image-wide; this is a bound on expensive ray dispatch dimensions, not a guarantee of GPU milliseconds or an OS watchdog exemption.
2. **Interactive quality switching.** Camera nudges, focus picking, FOV, aperture, environment, sun and clamp changes invalidate accumulation. The next render update uses half the quality width and height and at most two bounces. After 250 ms without another change, accumulation is discarded and full-quality tiled rendering resumes. BVHs are reused. Controls remain accessible in a collapsible floating panel while rendering. Sun rotations are now absolute/idempotent rather than compounding with repeated updates. Pausing remains user-controlled.
3. **Russian roulette and direct lighting.** Inspection found both already present in three-gpu-pathtracer 0.0.28. The retained kernel starts throughput-based roulette at bounce index 3 and compensates surviving throughput. One-sample next-event estimation chooses analytic lights or importance-sampled sky/environment with MIS at eligible BSDF surface events. Delta transmission and volume events are not incorrectly assigned an extra diffuse direct-light term. No duplicate estimator was added. Existing contribution clamps remain biased firefly suppression, not a substitute for sampling.
4. **Guided GPU à-trous filter.** Three B3-spline passes with increasing spacing use accumulated normals, albedo, actual linear view depth and a radiance edge weight. Depth is measured along the camera-forward axis at the same auxiliary surface chosen for normal/albedo, including surfaces seen through reflection/transmission. It is stored as float bits in a fourth r32uint array layer, retaining the baseline four-storage-texture binding limit. The filter dispatches bounded tiles over successive animation frames. It runs at the selected sample target, or on requested PNG export; it is not a continuously running AI reconstruction. Denoise can be switched off/on in the footer. PNG selects the denoised HDR texture before tone mapping when enabled, including exports before the sample target. Settings changes cancel an in-flight export rather than silently export a stale filtered image.
5. **Safety and lifetime.** UA/touch plus exposed device compute/storage limits select conservative defaults. Safe/mobile mode limits both image axes to 1280 and samples to 128, with local assets by default. Portrait renders preserve camera aspect by scaling width down when height reaches the safety ceiling. Desktop retains 3840 and 4096 selections. Closing terminates pending BVH workers and settles the build await; successful and cancelled builds release owned snapshots. Tracer accumulation/auxiliary textures, denoiser ping-pong textures, background resources and temporary snapshot BVHs are released. Export targets/materials are released in finally blocks. These caps cannot guarantee zero crashes on every driver or on memory-heavy scenes.

## Ownership

- `src/engine/tracing/studioBackend.ts`: bounded scheduler and backend integration.
- `DepthPathKernel.ts`: MIT-derived 0.0.28 shader, project-owned depth-guide addition; accompanying `LICENSE.tracer` retains upstream license.
- `atrousDenoiser.ts`: lightweight tiled filter, no external model weights or downloads.
- `cancellableWorkers.ts`: cancellable, idempotent worker lifetime wrapper.
- `pathStudio.ts`, `studioRig.ts`: lifecycle, UI, interactive changes, export.
- `traceSnapshot.ts`: clears temporary boundsTree references on disposal; existing river/optional-pack snapshot behavior retained.

The tracer dependency is fixed to 0.0.28 because the integration deliberately uses internal shader APIs. Re-run the compute harness when upgrading it. Shader plumbing modules suppress TypeScript checking because those upstream internals have no declarations; this is why runtime WebGPU validation is included.

## Verification

- TypeScript and production build pass. Build retains pre-existing bundler warnings about imports; no missing exports.
- `tests/studio-compute.mjs`: actual isolated WebGPU/software-Vulkan fixture, 96×64, two samples. Asserts bounded dispatches, successful guided filtering, nonuniform GPU radiance readback, mobile options, half-resolution/two-bounce transition, full-quality restoration after inactivity, stable repeated lighting, PNG export, disposal, and mocked worker cancellation. Latest exact values are in `tests/studio-compute-report.json`; `studio-compute-proof.png` is a direct GPU readback of a simple test sphere, NOT a river quality/convergence proof.
- `tests/studio-tactile.mjs`: existing Studio camera/focus/lighting, camera restoration, collisions, push-off, foam/spray, audio event and mocked gamepad checks pass with no errors. Its entry uses the supported P shortcut rather than a fading toolbar button.
- Full river `tests/pathtrace.mjs` attempts did **not** reach tracing: automated startup/Studio entry timed out in the software-GPU environment. Entry now waits for world initialization and programmatically invokes the existing button, but the final adjusted full-world entry has not been rerun. Full river accumulation/convergence and full-world PNG are therefore **not validated by this change**.
- Existing mobile-button test failed its pre-Studio visibility assertion. The new isolated test verifies Studio mobile cap logic, not that unrelated toolbar visibility regression.
- No measured Android/Windows hardware speedup. No demonstrated 40–50% improvement or equivalence of 64–128 filtered samples to 1024 unfiltered samples. Complex water, foliage, thin silhouettes and moving focus require hardware/image comparisons before claiming preserved final quality; this filter can smooth detail or leave noise.

Run sequentially in this small sandbox:

```sh
npx tsc --noEmit
npm run build
node tests/studio-compute.mjs
node tests/studio-tactile.mjs
node tests/pathtrace.mjs
```

The compute harness uses `/studio-harness.html` on the existing Vite port 5173. It intentionally avoids allocating the complete river world so shader errors can be distinguished from software-GPU startup/memory limits.
