# Boot failure and recovery

## Reproduced issue
The early loading fallback listened for failure of **any** module script. A failed unrelated or preview-injected script could therefore display the "game files could not be loaded" overlay even when the actual game entry later loaded. A deterministic production-HTML test reproduced exactly that false overlay. The screenshot alone cannot identify whether this was the sole cause on a particular device.

The handler now reacts only to the development or built game entry. It rechecks whether the game has already loaded before showing an error. For a genuine entry failure, it performs at most one automatic page reload in a 60-second window to recover from transient network errors or a stale HTML/chunk pairing. If storage is blocked or the second attempt fails, it shows the retry screen without looping. Manual retry resets that guard; successful initialization also clears it. The message explains that the live preview should be used rather than a file viewer that blocks the game's network requests. No game save data is cleared.

## Verification
- `npm run build` passed.
- `node tests/boot-recovery/run.mjs`: unrelated-script false alarm; transient entry failure; persistent failure and manual retry; unavailable session storage.
- `node tests/boot-recovery/real-game.mjs`: actual production game automatically recovered from a deliberately failed first entry request, reached its menu and started the journey under Chromium software WebGL.
- `node tests/release/production.mjs`, `tests/loading/bootstrap.mjs`, `tests/loading/fixture.mjs`, `tests/loading/game.mjs`, `tests/typography/run.mjs`, `tests/release/checkpoint.mjs` and `tests/release/audio.mjs` passed. The loading tests include a delayed scene asset and a failed scene asset.
- `node tests/river-coupling/render.mjs` and `--gpu` passed isolated WebGL and WebGPU render checks. Full-game WebGPU, other browsers and physical devices were not verified in this environment.

Production preview serves the generated `dist/` directory. Rebuild with `npm run build` before starting `npm run preview` after restoring the workspace; generated build output and dependencies are excluded from snapshots.
