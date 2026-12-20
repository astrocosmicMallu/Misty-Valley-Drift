# Loading experience

The initial loading screen is part of `index.html`, so it is visible before the main game module finishes downloading. It reuses the existing local opening artwork and crest, and uses CSS rather than an additional canvas, texture, render pass or dependency. The subtle light sweep and spinner run only while loading; reduced-motion preferences disable them and transitions. No artificial wait is inserted before the menu.

## What the indicator measures

The displayed percentage is labelled **Scene files**. It is the Three.js loading manager's count of completed versus currently known scene files, not an estimate of total time, bytes, shader compilation or all startup work. Additional files can be discovered by a glTF loader, so the percentage can occasionally decrease as its denominator changes. The text explicitly says that more setup follows. Until a file count is known the bar is indeterminate, with no invented percentage.

Separate status messages identify real work: renderer preparation, scene loading, environmental light/paddler preparation, world construction, and the first frame. Scene-file completion can show 100% while later work continues; the screen disappears only after the first render call returns and the existing game controls are ready; GPU presentation can still be asynchronous. The pre-loading graphics selector remains usable. Menu interactions and gameplay shortcuts are isolated until ready.

If a critical asset, renderer, first frame, or main module fails, the spinner is replaced by a retry screen rather than claiming success. The main-module error screen is independently embedded in HTML and also works in the built production page.

## Checks

- `npm run build`
- `node tests/loading/fixture.mjs`: determinate/indeterminate progress and expanding totals, accessibility, and layouts from 320 × 480 to desktop and 360 × 240 landscape.
- `node tests/loading/animation.mjs`: animated spinner/haze, measured bar position, immediate menu readiness, and animation shutdown.
- `node tests/loading/bootstrap.mjs`: loading display and recovery if the main module cannot load.
- `node tests/loading/game.mjs`: an intentionally delayed real asset confirms live loading progress, disabled background HUD, original graphics selector, first-frame transition and failed-asset recovery on an emulated phone.
- `node tests/presentation/integration.mjs`, `node tests/presentation/layout.mjs`, `node tests/performance/run.mjs`: opening settings, in-game pause/menu flow, responsive layouts and numerical river regression.
- Built production HTML was separately tested with its main module blocked; the retry UI appeared at 360 × 240.

Tests used Chromium and SwiftShader. Physical-device loading speed, battery and frame timing were not measured.
