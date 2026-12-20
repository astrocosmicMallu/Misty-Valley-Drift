# Low-end performance pass

## Changes

- Terrain rebuilds share a chapter calculation across each row instead of repeating it for each bank vertex. Bank habitat and grass rebuilds reuse channel/chapter values that were already calculated. These changes do not lower resolution, instance counts, effects, water, or graphics presets.
- Auto graphics includes very long visible frame stalls in its measurements, and can step down after three sustained slow samples rather than waiting for ten. A single simulated isolated stall did not trigger a downgrade; recovery still requires two fast windows and uses the existing cooldown. When switching *to Auto*, the tier restarts using the normal device-aware Auto starting tier instead of inheriting the previous manual tier. Explicit user-selected tiers are never automatically changed.
- The existing adaptive system and lower-quality settings remain the ways to reduce GPU load on a slower device; this optimization does not guarantee a specific frame rate.

## Verification

- `npm run build` passed; existing Vite bundle-size/namespace-conflict and ineffective dynamic-import warnings remain.
- `tests/performance/landscape-rebuild.mjs` exercised the actual landscape update at four distances with real Three.js geometry and instance matrices, but no GPU rendering. All 18,759 terrain vertices at each distance matched the reference; 3,296 sampled grass matrices across distances matched exactly.
- `tests/performance/terrain-row.mjs`, `grass-rebuild.mjs`, `bank-equality.mjs`, `fish-equality.mjs` and `run.mjs` passed numerical comparisons. The isolated timing varies widely with sandbox load: one run measured terrain calculations 2.4 → 1.7 ms and grass 15.5 → 14.1 ms; another concurrent run measured 1.4 → 1.1 ms and 31.2 → 18.0 ms. These are microbenchmarks, not end-to-end FPS, and cannot establish equivalent gains on a physical device.
- `tests/performance/adaptive-low-end.mjs` passed sustained-slow, long-stall, recovery and single-hitch cases. With simulated two-second frames, Auto stepped from Low to Very Low after 10 seconds. This is a simulated input test, not measured game performance.
- `tests/low-end/production-quality.mjs` loaded the production game through Chromium/SwiftShader at a tiny viewport and verified explicit Very Low, Low and Medium persist, and Auto starts at Low for that mobile-sized viewport. Production loading/settings/audio, boot first/returning paths, recovery, and intro scheduling tests also passed.
- `tests/performance/quality-world.mjs` timed out at its 180-second game-load wait with a mobile emulation viewport in the software-rendered sandbox. A prior full-world benchmark also timed out. Full mobile gameplay frame times, physical low-end PCs and phones, Safari/Firefox and full-game WebGPU were not verified here. The actual terrain rebuild test uses real Three.js data but deliberately does not measure GPU execution; terrain rebuilds can still cause stalls.
