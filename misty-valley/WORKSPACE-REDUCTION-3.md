# Workspace reduction: lossless optional-model textures

## What changed

- Re-encoded the embedded PNG textures in the optional deer, shrike, forest bush and forest billboard GLBs as lossless WebP. Resolution and all decoded RGBA pixels are identical, including transparent pixels. Mesh/index data, skeletons, animation streams, materials, nodes and accessors match the original GLBs. The GPU still receives the same texture dimensions and pixels; no geometry, rendering presets or quality settings were reduced.
- The four model files decreased by 2,565,524 bytes: wildlife download 8,085,716 → 6,191,440 bytes and dense-forest download 3,919,372 → 3,248,124 bytes. UI size labels, manifest sizes and SHA-256 hashes, and attribution were updated. Other assets and the opt-in behavior remain.
- These GLBs now require `EXT_texture_webp` and a browser that supports WebP; the core game already uses WebP assets. Re-encoding can change image decoding time during optional pack installation, but no per-frame model logic or decoded GPU texture size was changed. A sustained-FPS improvement or zero performance change has not been established on physical devices.
- Cached original GLBs do not match the new manifest hash, so the first installation after this update will download the new versions; existing gameplay and unrelated caches are unaffected. In a migration test with the actual old cached GLB files, both wildlife and forest re-fetched them and installed successfully.

## Verification

- `tests/workspace-reduction/lossless-models.py` checks preserved image RGBA hashes, original model/skin/animation/accessor/material metadata hashes and original non-image buffer-view byte hashes against `lossless-model-reference.json`. Four model files passed.
- `tests/wildlife/wildlife.mjs`, `tests/wildlife/guards.mjs`, `tests/dense-forest.mjs` and `tests/dense-forest-guards.mjs` passed installation, software-WebGL rendering, animation/placement, cache, restore and performance-guard scenarios. Simulated stale cache recovery also passed.
- `npm run build` and production loading/settings/audio regression passed; Vite still reports existing bundle/namespace/import warnings. Tests used Chromium software WebGL; full game WebGPU, physical mobile devices and Safari/Firefox remain unverified. Runtime performance, exact browser decoder timings and battery usage were not benchmarked on real devices.
- `tools/workspace/lossless-glb-textures.py` documents the lossless conversion. If source pack preparation regenerates the GLBs, re-run the converter and update manifests and displayed sizes before release. Original pre-conversion RGBA and geometry hashes are retained in the test reference.

Workspace measure after tests and documentation (excluding generated `node_modules`, `dist`, caches and other snapshot-excluded folders): 112,350,989 → 109,833,707 bytes (107.15 → 104.75 MiB), approximately 2.40 MiB saved. The final measurement note adds a few bytes.
