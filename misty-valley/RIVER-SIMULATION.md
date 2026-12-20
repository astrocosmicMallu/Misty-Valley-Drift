# Coupled river, kayak and weather

Enable **Hybrid weather** in the in-game optional settings and choose **Storm** (or use automatic weather). Weather is still optional and off by default. Conditions develop over several seconds; turning the feature off clears its added effects. Existing controls are unchanged.

## Shared simulation

- `riverConditions.ts` holds the current weather snapshot and a single surface-velocity query in world x/downstream coordinates. It combines the existing obstacle-aware current, small bounded wind drift and wave orbital motion. The hull, paddle sample points, near-water foam transport and floating leaves use that same query; fish still use the underlying current for their underwater swimming.
- Two bounded wind-aligned waves use the same time, direction, phase and amplitudes in the water shader, CPU surface and buoyancy queries. Their gradients are included in local caustics. The surface is attenuated in existing sheltered cells. The near-field solver retains its own wakes and contact impulses.
- Four buoyancy probes respond to the surface's height and vertical velocity. The paddle estimates partial wetness at three blade locations, rejects bed and obstacle intersections and computes pressure relative to their immersion-weighted water velocity. Actual entry and exit crossings drive the existing effects. Two-section hydrodynamic drag and yaw remain relative to local water. Storm wind adds bounded, distributed exposed-hull forces and yaw.
- Ten overlapping hull sections share a common bank/rock/log impulse and friction response. Contact point leverage includes the actual off-centre contact and friction uses the velocity after the normal impulse. This remains a discrete proxy rather than a continuous mesh solver.
- Heavy weather increases fog and precipitation, causes fish to seek nearby cover or deeper/sheltered water, suppresses optional bird flights until conditions improve, sends visible dippers away, and hides butterflies and optional dragonflies in heavy rain/wind. These are deliberately simplified game behaviours, not predictions of a particular animal's behaviour. Fish resume their normal states as conditions clear.

## Verification and limitations

- `npm run build`.
- `node tests/kayak-physics.mjs`: existing still-water paddling, dry stroke, reverse, shear yaw, impacts and five-minute numerical soak.
- `node tests/river-coupling/numerics.mjs`: storm versus calm water and hull response, weather onset/clearing, fish shelter/recovery, bird suppression/recovery and contacts across all ten hull sections.
- `node tests/river-coupling/render.mjs` and `--gpu`: actual water shader rendering plus matching CPU wave-height changes under software WebGL and WebGPU.
- `node tests/river-coupling/world.mjs`: full-game WebGL storm, fog, fish, hull and off-state recovery. Full-game WebGPU and real-device performance have not been validated.

This is a bounded real-time approximation, not a fluid dynamics solver, hydrological forecast, calibrated kayak dynamics model, capsize/rescue simulation or species-specific ecological model. The local water field is updated at rendering cadence; fixed-step buoyancy samples its most recent state. Very fast impacts and impossible gaps can still defeat discrete collision projection. Manual playtesting on real devices is needed for control feel and comfort.
