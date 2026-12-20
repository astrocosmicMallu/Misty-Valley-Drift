# Optional riverbank pack · CC0 sources

User-provided collection: https://archive.org/details/River_assets . Archive metadata identifies these as CC0 Poly Haven assets: https://creativecommons.org/publicdomain/zero/1.0/ . The game serves optimized local derivatives only when requested; it does not fetch this archive at startup.

Original resources and contributors:
- Moss 01 — Rob Tuytel: https://polyhaven.com/a/moss_01
- Grass Medium 01 — Rob Tuytel (photography), Rico Cilliers (modeling): https://polyhaven.com/a/grass_medium_01
- Weed Plant 02 — Rob Tuytel (photography), Rico Cilliers (modeling): https://polyhaven.com/a/weed_plant_02
- Fern 02 — Rob Tuytel (scanning), Rico Cilliers (modeling): https://polyhaven.com/a/fern_02
- Dry River Pebbles — Amal Kumar: https://polyhaven.com/a/dry_river_pebbles
- Coast Sand Rocks 02 — Rob Tuytel: https://polyhaven.com/a/coast_sand_rocks_02

Plant transparency was absent from the archive's JPEG color maps. Corresponding 1K alpha masks were retrieved from the original Poly Haven asset API and combined into RGBA WebP atlases; no guessed black-key masks were used. Selected geometry variants were rooted at their local origin, compacted, optionally simplified and embedded with their textures in GLBs. Textures use 1K color/alpha and 512px normal/roughness maps. Existing rock/pebble geometry is reused with 512px surface maps; the dense material-preview spheres were deliberately excluded.

Preparation tools, audit and generation instructions are in tools/river-pack/ and OPTIONAL_RIVER_PACK.md. These are growth-form visual assets; no claim is made that every pictured plant is a surveyed local northern species. No Poly Haven endorsement is implied.
