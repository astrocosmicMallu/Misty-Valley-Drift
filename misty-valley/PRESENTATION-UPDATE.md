# Presentation and menu update

## Design

The title experience begins with a short, skippable cinematic overture using the existing hand-drawn mountain/river crest and a lightweight, locally hosted opening landscape (approximately 125 KB WebP). A restrained light layer and the logo/menu entrance run only on the title; the artwork fades away and its animation stops during play. The opening retains the existing real loading progress and the pre-load quality choice. System fonts, CSS effects and existing Three.js functionality avoid new runtime dependencies. Reduced-motion settings disable the ornamental transitions.

The overture runs once per browser tab by default, transitions automatically to the menu after about 24 seconds (updated in the cinematic presentation follow-up), and offers Escape/Skip or an explicit gesture to listen to existing ambient audio. It is omitted for reduced-motion users; no audio autoplays.

Settings, About, Credits and the pause panel share the same palette, type hierarchy and modal patterns. The existing field guide, journal, sky, weather, camera, resource/download and quality controls remain available. Optional resource dialogs retain their original choices and are scrollable on short screens.

## Navigation and settings

- **Begin journey** starts the game; there is no cross-session Continue button because game saves are not implemented.
- During play, open **Controls → Pause** or use Escape when another dialog/panel or pointer lock is not active. Pause stops the simulation clock, clears held inputs and suspends audio. Resume restores timing without a large time jump.
- Pause → **Restart journey** asks for confirmation and invokes the existing kayak reset; journal progress and world settings remain. Pause → **Settings** returns to pause when closed. Pause → **Return to main menu** asks for confirmation and retains the current journey only while the page remains open; the title's **Resume journey** returns to it. Reloading or closing the page does not preserve the journey.
- Settings exposes the existing Auto/manual graphics choices, a persistent master volume and mute, and fullscreen when the browser permits it. Reset explicitly resets graphics and audio to their defaults, not every unrelated control or journal preference. The game has ambient effects but no separate music track or independent music/effects buses, so separate sliders are not presented.
- Stored audio and graphics preferences are best effort; private browsing or blocked storage may prevent persistence. Audio starts only after a user gesture, and all existing audio routes through the same master bus.
- The sequential optional-download offers, including the dragonfly, wait while the game is paused or the player is back at the title.

There is no browser Exit button, save/load screen or language selector. About identifies the creator as “Made by DEEJU” and links to their provided GitHub profile. The Credits screen retains links to the existing asset and audio attribution.

## Checks

- `npm run build` passed.
- `node tests/presentation/layout.mjs`: title and all opening dialogs at seven desktop, tablet, phone and short-landscape dimensions; touch target heights, scrolling, Escape and the locally served image.
- `node tests/presentation/integration.mjs`: emulated phone About/Credits, sound and graphics persistence/defaults, optional offers, pause settings, Escape, main-menu return and same-session resume. The returned menu also ignores gameplay restart hotkeys.
- `node tests/presentation/live-pause.mjs`: actual running animation loop stops its clock during pause and title return; the initial optional offer waits until resume.
- `node tests/performance/quality-world.mjs`, `node tests/graphics-quality.mjs`, `node tests/kayak-physics.mjs`, `node tests/river-coupling/numerics.mjs`: mobile quality changes, rendered WebGL graphics settings and existing gameplay/river regressions passed. A browser fullscreen enter/exit check also passed in Chromium.

These are automated Chromium/SwiftShader tests and responsive emulation, not a certification on physical phones or all browsers. Audio was checked for state and persistence, not subjectively mastered on speakers. Real-device FPS, battery use, thermals, browser-specific fullscreen behaviour and full-game WebGPU were not measured in this pass.

## Cinematic presentation follow-up checks

- `node tests/presentation/cinematic.mjs`: intro layout/skip at five sizes including short landscape, opt-in sound, session behavior and reduced motion.
- `node tests/presentation/integration.mjs` and `live-pause.mjs`: confirmed restart, cancel, menu return, settings, actual simulation pause, and session resume.
- Full-game WebGL/SwiftShader with motion enabled: intro opens after load, skip reaches menu, and About shows the requested credit.
- `node tests/loading/game.mjs`, `node tests/presentation/layout.mjs`, `node tests/performance/run.mjs` and `npm run build` passed.

Audio depends on browser interaction policy; the new intro uses existing river recordings rather than an original score. Physical-device performance and full-game WebGPU were not validated in this pass.
