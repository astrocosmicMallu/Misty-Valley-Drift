# Living northern river

## What changed

This extends the existing water, bathymetry, current, vegetation, fish, shadow and caustic systems. It does not replace the forest or kayak physics.

- The actual scene reflector remains the source of forest, mountain and sky reflections. Habitat shelter now damps ambient wind waves in geometry, optical normals, CPU surface queries and local caustic projection. Hull wakes and paddle waves remain active in sheltered water.
- Shared RGBA near-field habitat data encodes shelter, local flow and an optical sediment proxy. Extinction varies with substrate, depth and suspended material. Shallow paddle entries create a small expanding, decaying plume, approximately advected by local flow.
- Water sun radiance samples the directional sun's actual shadow map and moving cloud transmission. Finite-aperture glints use pixel-derivative attenuation to reduce sparkling aliasing. Night lighting still comes from the existing celestial system.
- Existing bounded current sampling now adds circular-obstacle potential-flow deflection, exposed-solid masks, depth-dependent speed and time-varying wake shedding. Fully buried rocks have no extra wake; submerged obstacles can affect the current according to exposure. Foam and surface tracers avoid solid footprints.
- Existing recycled substrate tiles retain their stone populations and layout, with a more varied mineral palette and fine sand ridges. Existing Snell receiver caustics now also modulate submerged fish, flora, roots and small animals, with depth, solar, cloud and sun-shadow coupling.
- Aquatic flora use per-instance sampled current vectors and stem-height-pinned bending instead of a uniform direction. Existing habitat placement and populations remain intact.
- Fish are regionally directed Arctic-grayling and lake-chub approximations with current-aware holding, bed-relative homes, grayling dorsal emphasis, shadows, cover avoidance and kayak/paddle disturbance. This is generalized procedural anatomy, not species-grade scanned morphology.
- A separate root layer adds exposed/submerged cut-bank networks with wet/dry bark and moss response. It does not alter approved trunks, crowns or forest density.
- Real-metre procedural agents add water striders, seasonal tadpoles, benthic amphipods, mourning-cloak butterflies, occasional American-dipper visits and rare red-squirrel visits. State machines cover resting, foraging, gliding, arrival, drinking/bathing and departure. Kayak proximity and paddle/hull disturbances cause flight or scatter. Eligibility precedes occurrence checks; visible counts are not guaranteed.
- Striders follow local water height and slope, with sparse capillary-normal rings. Bathing birds create separate small optical rings. These millimetre-scale cues do not inject unrealistic buoyancy forces.
- Studio freezes new actors' shader poses and deformed roots into owned triangles. Bed-stone instances are included. Capillary-normal glints are not separate ray-traced geometry.

## How to see it

Use the existing river-life view, stop paddling, and look along shallow margins. Summer warmth enables tadpoles, striders and butterflies; the default late-September date deliberately does not showcase all summer species. Dippers and squirrels are intermittent visitors and may leave before a close approach. In daylight compare sheltered margins with faster riffles, then paddle in a shallow sandy patch. Existing time, season, weather, quality, resource and Studio controls remain available.

## Budgets and preservation

Small-screen / larger-screen instance ceilings: striders 8/14, tadpoles 14/24, amphipods 20/36, butterflies 3/6, dippers 2, squirrel 1; root networks 20/36. These are rendering ceilings, not ecological densities. Habitat fields and plant flow updates are throttled; meshes and agent populations are reused.

No additional assets were downloaded and no external service is required. Existing optional resource choices are unchanged. New animals are procedural growth-form approximations. Forest placement code is unchanged; landscape edits are limited to shared caustic registration/transmission and bed sand normals. Kayak mechanics, body design, controls, atmosphere eligibility and UI resource systems are retained.

## Deliberate limits

This is an interactive visual approximation, not CFD, a sediment-transport solver or a biological survey. Currents use circular gameplay footprints rather than resolved mesh boundaries. Sediment is a habitat/weather optical proxy plus a single decaying paddle plume, not conserved material. Caustics reuse the existing projected Snell receiver maps, not full volumetric light transport. Shadows are the real scene shadow map within its coverage/resolution. Seasonal agents do not imply a newly simulated frozen river or measured weather climatology. Small wildlife is intentionally subtle and not a permanent showcase.

## Validation artifacts

- `tests/river-ecosystem.mjs`: habitat/season gates, strider movement and disturbance, visitor departure, fish bed safety, solid-flow boundary, sediment plume, sheltered-wave damping, finite Studio triangles and eight rendered views per backend. Animal closeups explicitly position diagnostic subjects; they do not demonstrate natural visit frequency.
- `tests/river-pipeline-smoke.mjs`: focused pipeline capture, separate from direct scene diagnostics.
- `tests/water2-numerics.mjs`: spectral-gradient accuracy, bounded currents, obstacle exposure and local-solver decay/recycling.
- Existing fish, water integration and kayak-physics suites retain their behavioral/count/safety assertions. Fish diagnostic keys now use regional names; the numerical test now distinguishes a buried obstacle from an exposed submerged one.
- `tests/river-realism-before.json`: pre-change SHA256 baseline. `tests/river-realism-integrity.json`: changed/added files and preserved assets/mechanics.

Software-renderer results are compatibility/regression evidence, not real-hardware FPS claims. Render-call counts are not frame-rate measurements.

## Regional reference

The Northwest Territories fish guide describes Arctic grayling, its sail-like dorsal fin and its mainland/Mackenzie distribution: https://www.gov.nt.ca/ecc/sites/ecc/files/resources/2025_sportfishingguide_en_web.pdf . This informed regional art direction; it is not a validation of simulated habitat or population counts.

## Results from this implementation pass

- Production TypeScript/Vite build: PASS (existing bundle-size/mixed-import warnings remain).
- Kayak physics and water numerical suite: PASS. Maximum sampled current 2.4 m/s; spectral slope error approximately 9.94e-11; solver impulses decay and recycled fields remain finite.
- Eight-view ecosystem suite: PASS on WebGL2 and WebGPU, zero captured rendering/page errors. A separate WebGPU pipeline smoke capture also passes. Software-rendered screenshots were inspected; animal geometry remains visibly procedural rather than photographic.
- Existing full water integration: WebGL PASS, including 620 conifers / 420 birches, paddle contacts, spray, recycling, quality switching and Studio water surface error below 1.5e-6 m. The longer desktop WebGPU integration run was stopped after prolonged software rendering and is NOT counted as a pass; dedicated WebGPU ecosystem/pipeline coverage did finish.
- The older fish suite initially reached its behavior assertions but its redundant full-resolution reload/screenshot timed out. That image step was removed in favor of the dedicated ecosystem image suite; startup allowance was increased for software rendering. Cover-seeking/hiding now counts as a valid threat response alongside open-water escape, while displacement, depth safety, population, triangles and allocation checks are retained.
- Legacy lighting-water regression was not completed in this pass. Do not interpret the completed checks as exhaustive hardware, all-weather or 24-hour image validation.
- Fish suite rerun: PASS, 8 grayling / 28 chub, holding and threat response, bed safety, paddle fear, 36 frozen fish, real triangles, stable allocations and 2,124 recycles.
