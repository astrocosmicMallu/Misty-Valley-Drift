# Procedural distant-mountain upgrade

## What changed

The existing three massifs were upgraded in place. No downloaded mountain images,
new density images, additional meshes, larger grids, render targets, or render
passes were added to the live game.

### Relief

- Replaced the old absolute-fBm term with a true ridged multifractal: squared
  ridges, octave-to-octave feedback weights, decreasing amplitude and increasing
  frequency. Existing warped spines, glacial troughs and cirques remain.
- Strengthened the existing downslope-accumulation erosion channels. Thermal
  relaxation is less aggressive so it does not round off every crest.
- Removed excessive unresolved crag octaves rather than generating sub-grid
  noise/spikes. Height, normals, drainage, talus and eight-direction terrain
  horizons are baked once, not recomputed in the frame loop.

### Procedural rock, canopy and peaks

- Replaced six image-based rock reads plus dedicated density-image reads with
  arithmetic-only world-aligned triplanar rock noise, tilted/folded strata,
  darker seams, canopy variation, pale upper granite and existing slope/height
  snow eligibility.
- Desktop near/middle ranges use three 2-D value-noise evaluations. Desktop's
  finest micrograin uses one cheap 3-D hash and a derivative footprint fade so
  unresolved detail does not sparkle. Far-range detail falls back to the baked
  geology rather than evaluating noise nobody can resolve.
- The mobile tier bakes broad triplanar noise into one existing terrain UV lane
  at generation time. It does not add a vertex buffer or image;
  the original UV coordinate is unnecessary for procedural terrain. Rock strata
  and near cliff normal perturbation remain shader-driven. Mobile middle/far
  ranges omit unnecessary bump/grain work. This is an explicit distance/device
  LOD, not a promise of desktop microdetail at all distances.
- Projection uses metre-scaled world axes minus the massif's recentering origin.
  There is no image UV stretching, and moving the distant mountains with the
  kayak does not slide an unrelated texture across their faces.
- Modest normal perturbation is strongest on cliffs; silhouettes, true geometry
  normals and the existing directional terrain horizons do the major lighting
  work. No tessellation/displacement pass was introduced.

### Mist and aerial perspective

- Reused the same two depth-tested mist layers per range, moved down into lower
  elevations, with arithmetic procedural density and stronger low-height opacity.
  There is no new volume, 3-D texture, fullscreen pass or extra draw call.
- Low gaps have stronger height-dependent extinction than exposed summits.
- Aerial perspective mixes **lit radiance** with the existing dynamic
  `journeyFog.fogTint`, rather than mixing fog into rock albedo and relighting it
  as stone. Mist and slope-tree haze use the same live tint. Existing dynamic
  sun/moon, alpenglow, cloud shadows and auroral eligibility remain.
- These are height-fog/plane approximations, not physically integrated volumetric
  scattering or fluid-simulated fog. Terrain is authored, not a surveyed DEM.

## Resource budgets

Before/after isolated mountain fixture, including the existing conifer stands
and six mist planes:

| Tier | Geometry/instance attribute bytes | Submitted triangles | Draws |
|---|---:|---:|---:|
| Desktop, before and after | 14,659,804 | 285,388 | 10 |
| Mobile, before and after | 4,906,928 | 103,184 | 10 |

The dedicated 256×256 RGBA mountain-density texture was removed: approximately
**349,524 bytes of mipmapped GPU image storage** and its **262,144-byte CPU pixel
array** are no longer allocated by this system. No replacement image is generated.

The existing slope-tree atlas and shared sky cloud-shadow noise remain. They
already belong to the game; no additional image is downloaded. Rock images remain
necessary for riverside rocks elsewhere, so removing mountain rock sampling does
NOT mean their whole-game texture allocations disappear. The isolated comparison
shows seven versus five initialized textures because its new variant also no
longer initializes a stand-alone rock image; the game-wide guaranteed removal is
only the mountain-owned density image.

## Verification and performance limits

- TypeScript and production build pass.
- Existing desktop/mobile geometry checks pass: finite relief/normals, forest and
  snow eligibility, steep faces, three ranges, existing stand capacities and
  distance LOD.
- `tests/mountain-procedural.mjs` and `--gpu`, with/without `--mobile`, render the
  actual complete mountain system using both WebGL2 and WebGPU. All four variants
  compile and render without recorded errors. Before/after geometry bytes,
  triangles and draw counts are asserted equal; initialized image count decreases.
- Actual GPU target readbacks include a changed sky tint, demonstrating that the
  atmosphere is dynamically connected. Images use an isolated, simply lit scene;
  they are not screenshots of the entire river/postprocessing pipeline.
- Existing Studio/tactile regression passed, including camera restoration,
  collisions, push-off, foam/spray and audio/gamepad events. Optional-pack guard
  cases passed. River/water/kayak/physics/audio source systems were not altered.
- The Studio snapshot inherits the sharper geometry and baked geology/forest/snow
  vertex colours without an unnecessary rock image map. It does not evaluate the
  live TSL fragment detail; that snapshot hook was type/build checked, not a new
  full-world path-traced convergence test.

The final deterministic-weather comparison produced these median after/before
ratios (lower is faster):

| Software backend | Desktop tier | Mobile tier |
|---|---:|---:|
| WebGL2, including readback completion | 0.850 | 0.772 |
| WebGPU, queue completion | 0.827 | 0.824 |

Thus no slowdown was measured in these final isolated cases. These ratios are
**not hardware FPS gains** and should not be extrapolated to the whole river.

Exact timing samples are in `tests/mountain-procedural-*-report.json`. WebGPU
measurements wait for submitted work. Final WebGL measurements also force full
render-target readback, since asynchronous command-submission timings were noisy
and produced contradictory sub-millisecond comparisons. Readback overhead is not
gameplay cost. These are software-renderer microbenchmarks, not Android/Windows
hardware FPS measurements or a universal no-slowdown guarantee. The implementation
preserves allocation/geometry budgets and lowers costly detail on mobile, but
unchanged FPS on every driver cannot honestly be guaranteed.

## Files / repeat

- `src/world/mountains.ts`: relief, mobile bake, surface integration and fog.
- `src/world/mountainSurface.ts`: texture-free shader noise/projection/grain.
- `src/engine/traceSnapshot.ts`: retain baked procedural-terrain colours without
  mapping an image through the mobile data lane.
- `tests/reference/mountains-pre-procedural.ts`: pre-change implementation used
  ONLY by the comparison fixture, not imported by the game build.

```sh
npm run build
node tests/mountains-geometry.mjs
node tests/mountain-procedural.mjs
node tests/mountain-procedural.mjs --gpu
node tests/mountain-procedural.mjs --mobile
node tests/mountain-procedural.mjs --gpu --mobile
node tests/studio-tactile.mjs
node tests/optional-pack-guard.mjs
```

Run browser checks sequentially in the small sandbox. Before/after renders and
reports are saved under `tests/mountain-procedural-*`.
