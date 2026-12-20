# Under-100-MiB workspace and low-end pass

## Workspace reduction

The 7,050,893-byte `misty-pines-2k.hdr` was removed from the local workspace, not from the feature. It is the optional 800 MB-limit nature pack's environmental lighting, not the base game's HDR, sky, mountains or water. The exact same file is available from its original CC0 creator, Poly Haven: https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/misty_pines_2k.hdr . It was compared byte-for-byte with the former local file and both have SHA-256 `3fcc1574bd6b07bddc2c946a7025d47d48aa4ec84e8454b1ffb22c0c996ec5b3`. No texture resolution, mesh, lighting quality or runtime graphics preset was reduced.

The game downloads this 2K HDR only when the player selects the 800 MB-limit pack, verifies the pinned size and SHA-256 in a secure browser context, and uses the existing Cache Storage key. Requests omit credentials and the referrer; the UI discloses the external download. The download is capped at its expected size. A cached valid copy works without network access if storage remains available. Without a cached copy, the option requires an internet connection and the external host must be available; failure leaves the bundled scene playable. Caching the HDR uses roughly 7 MB on the player's device, independently of the smaller project workspace. The 1K HDR and other nature packs remain local. Direct access to the old local HDR URL no longer works; the game's optional-pack loader maps it to the verified source. `tools/nature-pack/manifests.py` preserves the known size/hash without requiring a local copy.

## Low-end optimization

Riverbed tile updates reuse the existing channel center and width for habitat and depth queries and reuse a color object and constant palette rather than allocating new ones for every stone. This does not reduce stone counts, geometry, material quality or graphics settings. It removes redundant work and temporary allocations, but physical-device FPS improvement and battery impact were not measured. In an isolated software-browser run, mobile update timings varied (old 3.6–21.4 ms and new 3.5–9.9 ms after construction); such short measurements are noisy and do not predict full-game FPS.

## Checks

- Production build passed; existing Vite bundle-size, three-mesh-bvh namespace, and ineffective dynamic import warnings remain.
- `tests/size-100/riverbed.mjs`: 210 geometry/color/instance-buffer arrays per mobile and desktop case matched exactly against the pre-change implementation over seven distances and a quality switch. `tests/performance/run.mjs` and `bank-equality.mjs` passed numerical equivalence.
- `tests/size-100/external-hdr.mjs`: real HTTPS download, opt-in only, no cookie/referrer, checksum validation, offline cached reuse, unavailable host, corrupt data, oversized response and safe failure passed. `tests/nature-packs.mjs` installed all four nature packs using software WebGL; previous shared-model cache, boot recovery, responsive boot and Auto quality tests passed. Production settings test passed for Very Low, Low, Medium and Auto.
- Chromium/SwiftShader fixtures and a small production viewport were tested. Full-game WebGPU, physical low-end devices and long-term external-host availability remain unverified. A no-lag/no-crash guarantee is not possible.

Measured workspace, excluding generated dependencies, builds, caches and other snapshot-excluded directories: 110,293,483 → 103,259,791 bytes (105.18 → 98.48 MiB), saving about 6.71 MiB. The appended measurement adds a few bytes.
