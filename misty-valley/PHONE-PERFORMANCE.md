# Phone and low-end performance pass

## What changed

- Riverbed height queries avoid calculating habitat fields that do not affect the height. Terrain and riverbed mesh generation reuse the channel centre and width for each row. Bank-habitat queries reuse the same values for the three cross-channel samples. All height, bank-suitability, terrain vertex and UV results are unchanged in the comparison tests.
- Current and hull-contact loops skip distant obstacles before calculating a distance. The same nearby contacts and impulses remain, with no change to boat or paddle controls.
- Fish update vectors are reused rather than allocated repeatedly. The same fish, animation, swimming states and shelter behaviour are retained.
- No renderer effects, physics steps, world geometry budgets, weather behaviour or manual graphics tiers were removed or secretly reduced. Existing adaptive Auto and the saved manual choice remain unchanged.

## Choosing quality

Open **Settings → Graphics quality** on the title screen, or **Controls → Quality** while playing. Choices are **Auto**, **Very Low**, **Low**, **Medium**, **High** and **Very High**. Auto adjusts the active tier based on sustained frame timing; manual choices stay fixed and are saved in browser storage when available. A graphics selector is also available during loading.

## Checks

- `npm run build`
- `node tests/performance/run.mjs`: 20,000 deterministic ground/current samples against the pre-change reference; exact equality in the tested values and flow classifications.
- `node tests/performance/bank-equality.mjs`, `fish-equality.mjs`, `hull-equality.mjs`: exact comparisons for bank habitat, fish simulation through fear/storm/recovery, and 10,000 hull contact cases.
- `node tests/performance/quality-world.mjs`: emulated phone; all choices, browser persistence and in-game setting sync, plus full terrain and riverbed vertex/UV comparison with the reference.
- `node tests/graphics-quality.mjs`: rendered full-game WebGL tier changes; Auto adaptation, draw-pass reduction on Low and no geometry growth over tier changes. Two obsolete test expectations were corrected to match the existing Auto timing and Medium reflection scale.
- `node tests/kayak-physics.mjs`, `tests/water2-numerics.mjs`, `tests/river-coupling/numerics.mjs`, `tests/river-coupling/render.mjs` and `--gpu`, `tests/opening/layout.mjs`.

A small software-rendered, phone-sized browser benchmark (`baseline.json` and `optimized.json`) measured the median CPU time of six terrain-rebuild samples at approximately 123 ms before and 81 ms after; median near-water updates were approximately 0.3 ms and 0.2 ms. This is an indicative microbenchmark, not a real-device FPS measurement or a guarantee: device, thermal state, GPU and browser can change results. Counts were 50 render calls, 75 geometries and 57 textures in the comparable Very Low test. Full-game WebGPU, physical-device frame pacing, thermals and battery have not been measured here.
