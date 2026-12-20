# Forest, mist and river light upgrade

The existing project and live preview are retained. Tree imagery, the sky and the custom river remain in use; no textures, procedural branches or heavy tree models were added.

## Changes

- Cedar and birch foliage now uses three intersecting textured cards with normals baked into the cards' existing normal attribute. Each crown has a softly fading grazing angle, shaded spherical-style normals, darker lower foliage and sun-facing warm backlighting. Cedar and birch instance counts are unchanged. Existing birch branch geometry is retained, not expanded.
- Existing instances are redistributed into overlapping, varied clusters with smaller foreground saplings. The bank ground and trunk bases are darker to help connect the woods to the lower slopes. Existing terrain, mountain silhouettes and biome transitions remain in place.
- Mist cards reuse the same viewport depth node already used by the water and fade against scene depth; a radial envelope removes rectangular boundaries. The existing mist opacity, day/night color and shared sun texture remain in use. No new depth texture was added for mist. The shared depth snapshot reflects the renderer's current opaque-depth capture, not a separate transparent-object depth pass.
- The existing ray-splat caustic maps use a richer shared water spectrum, stratified ray origins, a smoother receiver reconstruction and a modest broad-map distortion to reduce visible repetition. A channel-and-depth mask keeps the effect off dry banks. The local boat map remains unwarped so wakes and paddle events still affect it. Caustics remain an approximate refracted-light model; a six-metre periodic background still exists and may remain noticeable in some views.

## Resource and performance notes

- No additional texture images, depth targets, render passes, tree instances or draw calls were introduced. The four existing 128×128 RGBA caustic textures remain 262,144 bytes without mipmaps. Mist refers to the pre-existing water viewport-depth node.
- Cedar card geometry changed from 66 vertices / 80 triangles to 63 / 72; birch crowns from 96 / 126 to 54 / 60. Instance matrix capacity is unchanged. These are per geometry, multiplied by instances for submitted triangles. Shader code and uniforms can still differ in size, so this is not a claim of identical total GPU memory.
- Caustic ray counts were reduced from 112² to 80² on mobile and 176² to 128² on desktop to offset the extra wave calculations. An isolated browser CPU microbenchmark of the broad-map fill reported median after/before ratios of 0.976 mobile and 0.992 desktop in this environment (`tests/forest-cpu-report.json`). Timings are noisy, exclude local boat-map work and full-scene rendering, and are not a guarantee of unchanged FPS on a user's hardware. The new shading and depth sampling can cost GPU time; full-world hardware performance remains unverified.

## Checks

- `npm run build` passed (TypeScript and production build).
- `node tests/forest-river.mjs` and `node tests/forest-river.mjs --gpu` rendered the foliage, mist and caustic receivers in isolated WebGL2 and WebGPU fixtures. Reports and visual proofs are under `tests/forest-river-*`. The fixtures are simplified and do not substitute for an end-to-end visual review of every biome.
- `node tests/caustic-response.mjs` passed on the full loaded scene: wake and paddle perturbations changed the local caustic data by 13,827 and 19,368 summed byte units, respectively.
- `node tests/optional-pack-guard.mjs` passed. The existing preview was responding on port 5173.
