# Deep alpine mountain landscape

## Scope
Replaces the existing three mountain meshes in place; no photographic skybox,
no extra stack of primitive peaks. River terrain, tree assets/placements,
water shaders, gameplay, sky/cloud generation and the 24-hour lighting controller
are preserved. Camera far plane extends from 650 m to 10 km so real distant
geometry is visible; the near plane remains 0.12 m.

## Landforms
Three different seeded 2-D massifs, 3.4 / 5.6 / 8.8 km wide and 1.5 / 2.4 /
3.3 km deep. Their anchor distances are 1.4 / 2.85 / 4.9 km. Actual generated
summits are approximately 595 / 908 / 1450 m above river datum. Wandering
ridgelines, uneven buttresses, offset glacial passes, cirque excavation,
domain-warped crags and irregular inclined benches replace the old shallow,
piecewise-linear skyline strips.

A one-time downhill drainage accumulation cuts connected channels; three
limited thermal-relaxation passes redistribute steep talus. This is an
art-directed erosion approximation, not a geological age or fluid simulation,
and the landscape is not surveyed real-world elevation data. Glacial design
reference: [NASA North Cascades landscape explanation](https://science.nasa.gov/earth/earth-observatory/north-cascades-national-park-6528/).

## Surfaces and habitat
Two scales of existing triplanar rock, mineral tint, disrupted inclined
lithological coloration, drainage staining, rough bump detail. Height/slope
and patch fields blend forest, alpine meadow, bare cliff and retained summit
snow. Near mountain slopes have 2400 instanced atlas conifers (1000 mobile),
rooted to the generated surface, excluded from cliffs/high summits. These are
separate mountain-only instances; approved riverside tree geometry, density,
textures, normal scale, placements and crowns are unchanged.

## Lighting and atmosphere
Standard PBR responds to existing sun, moon, environment and day/night cycle.
Eight baked terrain-horizon directions are evaluated against the live solar
or lunar direction for broad moving valley shading. This is directional
horizon occlusion, not a full shadow-map/ray-traced interreflection solution.
Moving noise gives soft approximate cloud-light modulation; it is not an
exact shadow projection of every existing sky cloud.

Atmospheric extinction uses shared chapter/weather fog tint and density,
distance and terrain height. Distant terrain has coarser geometry and softer
surface relief. Six soft depth-tested moving mist/low-cloud wisps occupy
spaces within/between the massifs; real terrain depth hides portions behind
ridges. They are layered transparent impostor fog, not volumetric raymarching.
The original sky/cloud system is untouched.

## Budgets and limitations
Desktop mountain terrain: 139,267 vertices / 275,776 triangles, vs previous
87,723 / 172,800. Mobile: 50,414 / 99,172. Distance-tiered tessellation is
static because the scenic backdrop retains its existing travel anchoring;
this is not a streaming clipmap or an explorable entire mountain world.
Near/mid/far triangle budgets: 187,200 / 64,000 / 24,576 desktop. Seven added
draws (one instanced forest plus six wisps), one generated 256px mipmapped
noise texture, no additional asset downloads or full-screen render passes.
Terrain, erosion, habitat and horizon fields are computed once at startup;
measured isolated software-browser generation ~1.94 s desktop / 0.71 s mobile
configuration in this sandbox. These timings are not real-device FPS figures.

Studio freezes improved geology/habitat vertex colors with rock texturing;
TSL horizon shading and transparent mist are intentionally not copied into
the physically traced snapshot, consistent with its existing exclusions.

## Validation files
- `tests/mountains-geometry.mjs`: finite geometry/normals, cliffs, forest/snow,
  decreasing distance detail, mobile reduction, bounded terrain budget.
- `tests/mountains-realism.mjs [--gpu]`: actual backend identity, noon/night
  render capture, geometry/lighting/memory/grip diagnostics and browser errors.
- Existing kayak physics and water numerical regressions.
- `tests/mountain-upgrade-rollback/`: pre-upgrade source copies.

Software Chromium rendering validates compatibility, not smooth performance
on a specific phone or graphics card. No hardware FPS guarantee is made.
