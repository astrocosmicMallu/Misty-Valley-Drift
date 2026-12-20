# Nature archive packs: sources and licenses

The selected Internet Archive collections identify their contents as CC0. Their assets are Poly Haven works; Poly Haven's license permits use and redistribution under CC0: https://polyhaven.com/license . The game serves optimized local derivatives only after the user requests a pack, except the 800 MB option downloads its exact 2K HDRI from Poly Haven on demand and caches it when browser storage is available. Attribution is appreciated but not required; no endorsement is implied.

## Texture sources

- Forest Floor — eye-candy.xyz: https://archive.org/download/Nature_assets_textures/forest_floor_1k.gltf.zip ; https://polyhaven.com/a/forest_floor
- Dry River Pebbles — Amal Kumar: https://archive.org/download/Nature_assets_textures/dry_river_pebbles_1k.gltf.zip ; https://polyhaven.com/a/dry_river_pebbles
- Forest Leaves 02 — Rob Tuytel: https://archive.org/download/Nature_assets_textures/forest_leaves_02_2k.gltf.zip ; https://polyhaven.com/a/forest_leaves_02
- Rock 04 and Pine Bark, and the Fern 02 / Moss 01 models, reuse the previous opt-in pack files. Details: `REALISM_CREDITS.md`.

Selected diffuse and OpenGL tangent-space normal images were converted to WebP at their native 1K or 2K size. The source GLTF files for texture assets were material-preview spheres (107,390 triangles), and are not used in the game.

## Model and HDRI sources

- Boulder 01 — Rico Cilliers: https://archive.org/download/Nature_assets_Models/boulder_01_1k.gltf.zip ; https://polyhaven.com/a/boulder_01 . Its 66,122 source triangles were simplified to 1,800, with UVs, normals and 1K color/normal/roughness images preserved. Instancing is capped at four boulders; none cast shadows.
- Misty Pines — Greg Zaal: https://archive.org/download/nature_assets_HDRIs/misty_pines_1k.hdr and https://archive.org/download/nature_assets_HDRIs/misty_pines_2k.hdr ; https://polyhaven.com/a/misty_pines . The 1K HDRI is local; the exact 2K HDRI is downloaded on demand from https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/misty_pines_2k.hdr and verified against its existing SHA-256. The HDRI affects optional environmental material lighting, not the procedural visible sky or the water's real-scene reflection.

The archive downloads were checked against the Internet Archive metadata MD5 and size before conversion. Individual served files have SHA-256 hashes in the per-pack manifests. Shared assets are not duplicated inside the workspace. The available 200/400/600/800 MB labels are maximum download budgets, not claims about file sizes or GPU memory.
