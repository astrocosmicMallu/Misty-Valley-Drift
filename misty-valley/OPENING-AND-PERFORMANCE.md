# Opening screen and mobile performance

The opening uses the existing live river scene, an original inline vector mountain/river emblem and system fonts. Its brief entrance animates opacity and transform only, and respects reduced-motion preferences. There are no additional GPU meshes, textures, background videos, perpetual particle effects or render passes. Existing Living Sky and Controls remain available before starting.

Settings on the opening screen change the same persisted graphics choice and sound mute as the in-game Controls drawer. “Listen to the river” explicitly unlocks the existing recorded soundscape; browser autoplay restrictions are respected. The short synthesized menu confirmation uses the existing master gain, so mute applies. Credits link to the original asset and optional-pack credits. Entering gameplay keeps the existing startup flow and optional-download prompts.

The shared water calculation now skips storm-wave trigonometry and caustic storm slopes when storm strength is zero. The active-storm calculations are unchanged. Existing adaptive tiers and player-selected graphics settings remain unchanged; no claim is made that all phones will maintain a particular frame rate.

## Checks

- `npm run build`.
- `tests/opening/opening.mjs`: full-scene desktop, portrait and landscape, graphics, credits, play and original offer flow.
- `tests/opening/mobile-world.mjs`: actual full game, emulated touch phone, mute, keyboard isolation and gameplay.
- `tests/opening/layout.mjs`: reduced-motion layouts from 320×480 through desktop and short landscape, 44px minimum action targets.
- `tests/kayak-physics.mjs` and `tests/river-coupling/numerics.mjs`: boat and coupled weather regressions.
- `tests/river-coupling/render.mjs` and `--gpu`, `tests/hybrid-weather/test.mjs` and `--gpu`: isolated software WebGL and WebGPU checks.

In the same emulated browser, opening scene counts at Very Low remained 50 render calls, 75 geometries and 57 textures before and after. Counts are not frame-time or hardware measurements. Full-scene WebGPU, real phones, battery use and a statistically meaningful before/after FPS comparison remain unverified; no zero-regression FPS guarantee is possible from these tests.
