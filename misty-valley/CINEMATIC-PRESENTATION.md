# Cinematic presentation upgrade (historical)

> This records an earlier version. The menu, intro, typography and saved-journey behavior have since changed; see `MENU-INTRO-UPDATE.md` for the current implementation and validation.

## What changed

- The existing full-screen menu now hides the gameplay toolbar. Its new **New journey** action starts the original game; after returning from Pause, **Continue journey** resumes the same in-memory journey. **Restart kayak** asks for confirmation and uses the existing kayak reset. Journal progress, world time and settings are not reset. There is no cross-session journey save, and no unsupported browser Quit button.
- The new Field Guide uses simple original line symbols and descriptions of existing in-game grayling, chub, dippers, squirrels, forests and river life. It is not a scientific field-identification illustration.
- The existing intro is now a 24-second, optional sequence of slow zooms and cross-fades across the existing local alpine-lake, forest-river and waterfall artwork. It shows the requested title and tagline. Skip, Escape and Space work; Space activates the sound button normally when that button has focus. It can be disabled or replayed in Settings, including while the game is paused. Replaying returns to the paused menu; it never changes the gameplay camera or creates another renderer. System reduced motion skips automatic playback; an explicit replay shows a still with skip available.
- The title uses the existing animated light layer over a still landscape. Intro audio and credits ambience use the existing local nature soundscape after an explicit gesture; no music autoplay or new music recording was added. There is no simulated moving foliage or flowing water in the still-image menu.
- The simulation and game rendering callback stop after the first frame while the title/intro is shown, and resume on starting the journey. Returning to the title stops the callback again. The same renderer and gameplay camera are retained. Three.js may continue its internal animation scheduling; no claim is made that every browser/GPU goes completely idle.
- Settings groups the existing fullscreen, graphics presets, master volume/mute and haptics with new working camera sensitivity, interface reduced-motion, intro preference/replay, optional FPS display and active renderer information. Choices apply immediately and are stored best-effort in browser storage. **Apply & back** closes the panel. Reset restores these supported preferences but does not exit fullscreen.
- Normal C, H and on-screen shutter captures still download a PNG and now also attempt to save the same photograph to a browser-local IndexedDB gallery. Gallery images can be viewed, downloaded again or deleted. The gallery holds up to 30 photos and does not delete old photos automatically. Storage failure/full quota is reported and does not prevent the normal download. Existing downloaded photographs are not imported automatically, and the separate path-tracing Studio export is not added to this gallery.
- The existing loading screen and genuine tracked scene-file progress remain intact. Credits retain the original asset/audio links and creator attribution, with an optional button for existing river ambience.

## Not implemented / limitations

- The intro is an animated sequence of still artwork, **not** an aerial or ground-level 3D camera flythrough, nor a live volumetric-light cinematic. This avoids touching the gameplay camera and adding a second rendering workload on low-end devices.
- The browser does not expose an independent display-resolution or VSync switch here. UI scaling, individual shadow/foliage/water/AO switches, and separate river/bird/wind/effects buses have not been added. Graphics presets affect those renderer features together; the existing field guide also has shaft and caustic controls. There are no nonfunctional placeholders for unavailable options.
- Continue is same-tab only, not a saved game across reloads. The FPS counter measures frame callbacks over wall time, not a GPU benchmark. Image quality, performance, storage availability, browser autoplay/fullscreen behavior and thumbnails vary by device.
- A physical phone/PC performance, audio mastering and full-game WebGPU run were not verified. The full game was exercised on Chromium software WebGL. The isolated coupled-water WebGPU shader test passed, but that is not full-game WebGPU certification. A live numeric FPS check under the loaded SwiftShader harness timed out; the FPS sampling algorithm was tested separately with deterministic timestamps and the counter's visibility was tested in-game.

## Checks

- `npm run build` passed. A built production preview was exercised in Chromium/SwiftShader: loading, Space skip, hidden title HUD, menu settings and local asset responses.
- `node tests/cinematic-upgrade/run.mjs`: desktop/mobile layouts, guide, settings persistence/reset, intro preference/replay/Space/Escape/auto-completion, local gallery persistence/view/delete, and deterministic FPS sampling.
- `node tests/cinematic-upgrade/game.mjs`: actual in-game PNG download and gallery view, FPS toggle, pause/menu return and confirmed kayak restart.
- `node tests/presentation/integration.mjs`: menu, settings, real pause, intro replay during pause and same-tab resume; `tests/presentation/live-pause.mjs` checks title and pause clocks stop and resume.
- `node tests/presentation/layout.mjs`, `tests/presentation/cinematic.mjs`, `tests/backgrounds/screens.mjs`, `tests/loading/fixture.mjs`, `tests/loading/bootstrap.mjs`, `tests/ui-polish/run.mjs`, `tests/compact-ui.mjs`, `tests/kayak-touch.mjs`, `tests/performance/run.mjs`, and both `tests/river-coupling/render.mjs` and `--gpu` passed in the stated environments.
