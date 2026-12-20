# Workspace size reduction

Measured on this project with `du -sb --exclude=node_modules --exclude=dist --exclude=.git .`:

- Before: 114,659,482 bytes (109.35 MiB).
- After: approximately 103.1 million bytes (98.3 MiB); around **11.6 MB / 11.0 MiB saved**. Small test/report files can make this number vary.

`node_modules`, `dist`, Vite caches and other generated output are already excluded from persistent workspace snapshots and are not counted here. Removing them would not create equivalent persistent headroom.

## What was changed

- Removed 16 generated opening and presentation screenshot outputs, not source files or game assets. Historical pre-redesign `tests/opening/before-*` images and other reference proofs remain. Existing test scripts can create new screenshots when run; regenerated images consume workspace space again.
- The optional path-tracing Studio's **2K HDR environment** is no longer stored in the project. On selecting **2K PBR + HDR** and starting the Studio build, the exact 7,301,510-byte Sunset Forest HDR downloads from Poly Haven and is verified against the original SHA-256. Twelve 2K surface maps remain in the game, so the full option transfers about 20.8 MB in total if none is cached, including 7.3 MB from Poly Haven.
- The 2K environment is cached by the browser when storage is available. The Studio has a button to remove that cache. A Studio session cancels its in-flight HDR request when closed. The user is told if the file cannot be obtained; Studio does not silently substitute lower-quality imagery.
- Normal gameplay, its graphics presets, standard 1K Studio environment, dragonfly and all existing optional packs remain in the workspace and are unchanged. No game texture resolution, geometry, shader or quality profile was reduced.

## Trade-offs and offline use

The initial 2K Studio download needs a network connection and can take longer than the old local request. It contacts Poly Haven only after the player starts a 2K Studio build. Subsequent offline use depends on browser cache retention; private mode, storage restrictions, cache removal or upstream availability can prevent the 2K option from loading. The standard Studio and game do not depend on this download. If needed for an offline deployment, restore the exact file at `public/assets/ultra/forest-2k.hdr` before deploying; the loader can use it as a fallback when the upstream download fails. Obtain it from `https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/sunset_forest_2k.hdr` and verify SHA-256 `17a84a9a9a7d355b30adbe0d587cea851d10055ced62f7aa1e1234f21bca3feb`.

The visual content is byte-identical to the old HDR; the decoded texture hashes and 2048 × 1024 resolution were checked against the local original before removal. This does **not** guarantee identical initialization latency or real-device FPS. No physical-phone or full-game WebGPU FPS benchmark was performed for this change.

## Checks

- `npm run build`
- `node tests/storage/hdr.mjs`: verified network download, original decoded pixel hash, cached offline use, cache removal, cancellation and missing-network error.
- `node tests/storage/studio-ui.mjs`: disclosure, no automatic HDR request on opening Studio, and the working cache-removal control.
- `node tests/storage/game.mjs`: full game startup and optional offers, mobile Studio open/close, no 2K HDR fetch.
- `node tests/storage/snapshot.mjs`: actual game snapshot with standard environment while network blocked and full 2K snapshot with identical decoded environment and the 2K surface maps.
- `node tests/performance/run.mjs`, `node tests/presentation/layout.mjs`: existing river numerical equality and responsive title/dialog layouts.

These browser checks use Chromium and SwiftShader; actual WebGPU path-traced convergence and on-device performance were not remeasured.
