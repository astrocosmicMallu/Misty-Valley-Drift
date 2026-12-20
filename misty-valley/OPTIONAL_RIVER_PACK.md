# Optional riverbank pack

## Use
**Living sky → Resources → Riverbank model pack → Download & enable**.

Nothing under `/optional/river-bank-v1/` is requested at startup. The ten asset files total **1,239,120 bytes (~1.24 MB)**, plus a small manifest. The prepared pack can be switched off without another download, or removed with its dedicated Cache Storage contents. If persistent browser storage is unavailable, it can still load for the current session. Cached downloads are not automatically activated on a later visit: enable them explicitly.

Loading uses **GLTFLoader.parseAsync** on fetched/cached GLBs. Models are not pasted into the scene as individual meshes. Four InstancedMesh batches provide moss, mixed bank grasses, low weeds and ferns. Plant maps use alpha testing, not blended transparency/sorting. Wind sway uses the existing landscape clock. There is no ZIP extraction, runtime mesh simplification or full texture resizing in the gameplay loop.

## Source study and decisions
Source: https://archive.org/details/River_assets ; archive and underlying Poly Haven resources identify CC0 licensing. Full credits: `public/optional/river-bank-v1/CREDITS.md`. Audit: `tools/river-pack/source-audit.json`.

- **Moss 01**: 24-triangle source sprig, grouped into small 12-sprig patches. Eligible rock sites are projected onto actual existing rock surfaces and filtered by height, slope and proximity to the river; bank patches require near-waterline moisture. Rock projections are cached until the existing rock layout changes.
- **Grass Medium 01**: selected 290-triangle tall variant, combined into three-tuft patches. Upper-bank soil, slope and patch suitability govern placement.
- **Weed Plant 02**: selected variant reduced from 1,766 to 449 triangles, mixed among grass across upper banks. This is a low rosette form, not an invented tall weed.
- **Fern 02**: selected variant reduced from 784 to 599 triangles, favoring the moister lower-bank band.
- **Dry River Pebbles / Coast Sand Rocks 02**: each supplied GLTF is a **107,390-triangle texture-preview sphere**. These spheres are deliberately not scattered. Their PBR textures are applied to the game's existing pebble/rock geometry, preserving silhouettes, collision footprints and buoyancy behavior. Wet shading and pebble caustics remain integrated.
- Dense bark-debris scans and unrelated shrubs/trees/HDRs are not included; existing litter and forest systems remain.

The archive's plant JPEGs had no alpha channel. Matching **original 1K Poly Haven alpha masks** were restored into RGBA atlases rather than guessing a black-key mask. Selected variants omit the layout translations used to display variants together in the source files.

## Stable natural placement and budgets
Existing grass and fern batches are hidden while the pack is active, not left underneath extra models. Other scenery is unchanged. Rotation and scale vary deterministically; world-anchored placement remains stable across recycling-cell boundaries. Distance limits are 72 m, with size taper from 54 m; cliffs and unsuitable sites may have fewer plants. Four plant batches use at most:

| Tier | Grass patches | Weed plants | Ferns | Moss patches |
|---|---:|---:|---:|---:|
| High | 320 | 80 | 96 | 128 |
| Balanced | 198 | 49 | 59 | 79 |
| Low | 115 | 28 | 34 | 46 |

All batches receive scene shadows but do not cast additional vegetation shadow-map draws. PBR surfaces reuse existing rock/pebble batches. Base-color/alpha maps are 1K; normals and roughness maps are 512px. Approximate added decoded GPU texture storage is **40 MiB including mipmaps**; compressed download size is not GPU memory use. Instancing and file compression do not make assets free.

Textures are initialized and model/surface programs are compiled against the existing lighting before the scene is switched. Installation still takes time, especially on software renderers; this is not a guarantee of a hitch-free install on every browser.

A conservative frame-interval guard compares sustained performance with the pre-pack baseline (20% tolerance and a 20 ms floor), after an eight-second warmup. Two slow windows restore bundled scenery while keeping the download. Persistent very slow frames are included; invalid/very long isolated stalls and installation intervals are excluded. This is a heuristic, not GPU timing or a promise of identical FPS.

## Verification
`tests/optional-river-pack.mjs` passed on WebGL2 and WebGPU:
- zero pack asset requests before opt-in;
- download, preparation and rendering;
- alpha-tested instanced geometry and quality-tier budgets;
- stable world placement: **125 shared grass positions** across a 32 m recycling-boundary move in the test;
- disabling restores original vegetation/materials;
- Cache Storage reuse after disposing prepared scene resources, with **no new network request** (not a full browser-reload test);
- removal and synthetic slowdown fallback; no captured rendering/page errors.

Balanced test view:
| Measurement | Bundled | Optional active |
|---|---:|---:|
| WebGL foliage geometry budget | 1,065,400 triangles | 250,914 triangles |
| WebGPU foliage geometry budget | 1,978,600 triangles | 250,914 triangles |
| WebGL full callback triangle submissions | 14,569,148 | 12,940,176 |
| Callback draw count, both backends | 10 | 10 |

Different bundled foliage counts reflect the existing compatibility-backend limits. WebGPU's renderer triangle counter reported zero, so its foliage budget is calculated from geometry and instance counts rather than presented as a submitted-triangle measurement. These are bounded test-view workload checks, **not hardware FPS benchmarks**; draw counts can differ elsewhere. Callback timing under SwiftShader is not used as proof of hardware performance.

GL river and close-up bank images were inspected. `tests/optional-pack-guard.mjs` separately covers stable performance, sustained slowdown, persistent 2 FPS and installation intervals. Kayak physics and production build passed. Studio snapshot translation was connected to the active optional batches and hidden baseline vegetation is omitted; that hook is type/build checked, not a newly completed heavy path-tracing regression.

## Rebuild the derivative pack
Requires the project's existing meshoptimizer dependency, Python requests and Pillow:

```
python tools/river-pack/fetch_sources.py
python tools/river-pack/prepare.py
node tools/river-pack/build.mjs
```

Set `RIVER_ASSET_SOURCE` to change the staging directory. The default is `/home/user/river-assets-source`. Build scripts preserve original UV/normal seams while simplifying selected geometry, compact vertices, embed WebP textures and produce the GLB/manifest files. Source checksums and contributor details are in the audit. Source staging files (~38 MB), duplicate embedded-atlas intermediates and generated dist were removed after validation. Increment the directory/cache version when shipping different pack contents.
