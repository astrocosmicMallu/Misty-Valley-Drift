# Workspace reduction: second pass

The workspace was measured across `/home/user`, excluding generated `node_modules`, `dist`, `.cache`, `.npm`, `.local`, `.git`, `build` and `__pycache__` directories, which do not count toward persisted snapshots. The pass started at 113,431,632 bytes (108.18 MiB). Measurements vary as tests and documentation are written.

## What changed

- Removed the `fern.glb` and `moss.glb` copies from the 100 MB and 300 MB realism-pack directories. Their SHA-256 hashes and sizes matched the existing models in the 25 MB pack and riverbank pack exactly. Those four copies totaled 429,248 bytes. The 100/300 MB pack loader fetches the identical 25 MB model file, but keeps the original per-pack cache keys so previously cached copies remain valid. Model integrity checks, failure handling and pack-specific cache behavior remain in place. The pack generation script was updated not to re-create these duplicates.
- The promotional archive's title and gameplay screenshots were converted from PNG to lossless WebP. Both images' sizes, color modes and decoded pixels were verified identical. Their PNG *file bytes* are no longer present in the archive; extract and re-export as PNG if needed. The 512px icon PNG and the original lossless icon were retained. The archive shrank by approximately 660,000 bytes. Its README and `RELEASE-QUALITY.md` describe the new filenames.
- User-uploaded references, the original supplied Goldrock logo, runtime textures, HDRs, audio, game models and optional pack content were retained. The four duplicate files were the only removed paths under `public`; SHA-256 comparison found no other public files changed.

## Checks

- Production build passed, with the pre-existing Vite warnings.
- All three realism packs installed in a WebGL fixture; restoring the original scenery and the performance guard passed. All four nature packs installed in the fixture with their respective models and HDRs.
- A dedicated test verified 100/300 MB packs fetch the shared models, preserve the old per-pack cache keys, reinstall from cache without requesting the shared models and repair a deliberately corrupted cached model. Model download failure and riverbank cache recovery tests passed.
- This is a conservative reduction, not an assumption that physical-device performance improved. Real low-end hardware was not tested in this pass. The optional-download fixture used Chromium software WebGL; full-game WebGPU remains unverified. Raw direct URLs for the four removed duplicate model paths no longer exist, but in-game downloads use the retained identical files.

Final measured workspace after documentation and tests: 112,350,804 bytes (107.15 MiB), saving approximately 1,080,828 bytes (1.03 MiB). The final report text itself adds a few bytes.
