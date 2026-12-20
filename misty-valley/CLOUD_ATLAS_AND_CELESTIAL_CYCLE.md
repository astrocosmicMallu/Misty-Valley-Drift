# Cloud atlas and observable celestial cycle

## Inspection before implementation

The app already had a Three.js TSL sky, a geographic solar/lunar clock, stars, cloud advection and scene lighting. The principal gaps were:

1. Clear/partly/overcast mostly changed coverage, not cloud morphology. High cloud remained present even under the previous clear preset.
2. Celestial time still followed capped physics elapsed time, making sun movement much slower on low-frame-rate devices.
3. The forward camera looked down, and the original 07:30 low sun could be behind mountains or outside the view. Small solar/lunar disks also needed pixel-aware antialiasing.
4. There were no cloud-family choices or straightforward ways to locate either real celestial body.

Existing river shaders, currents, physics, forest placement, assets, Phenomena eligibility and resource controls were inspected and retained.

## Implemented cloud families

- Clear: zero cloud-layer amounts and zero target cloud coverage.
- Cirrus (Ci): high, thin, wind-stretched, warped filaments.
- Cirrocumulus (Cc): fine high-altitude cloudlets with irregular, jittered placement and patch-scale breakup.
- Altocumulus (Ac): larger mid-level cloudlets and rounded patches.
- Cumulus (Cu): separated rounded volumes above a common base.
- Cumulonimbus (Cb): deep convective-looking columns with upper lobes and a broad high anvil layer. This is cloud appearance only, not rain, lightning or a validated convective-weather model.
- Stratocumulus (Sc): broad, shallow, overlapping low-cloud volumes.
- Cumulus humilis: sparse, smaller, shallow fair-weather puffs.

A crypto-seeded initial choice is made on a fresh page load, along with varied layer offsets. Ordinary conditions receive more weight; Cb has a 4% initial visual weight, not a meteorological probability. Automatic evolution selects related neighbouring families roughly every 2.5–5.5 active minutes, blending parameters with a 22-second time constant. Coverage evolves independently and wind shear moves the layers at different rates. Manual family choices hold that family while allowing motion and coverage variation. “Apply selection now” explicitly skips the blend; “New random sky” makes a fresh seeded choice and resumes automatic evolution.

## Cloud rendering approach and limits

Low-cloud genera now use bounded analytic chord integration through irregular, overlapping ellipsoidal density proxies, with a clipped base, different vertical extents, sun-dependent shading and continuous noise-driven erosion/growth. This avoids the clearly visible stacked slices found during the first render review. High and middle clouds use procedural advected density fields; cloudlets no longer use a regular visible grid. Cloud density/coverage data also drives an approximate shared projected direct-light transmission field, used by the sun, moon and river lighting.

This is a custom procedural volume approximation, **not** Three.js Sky/SkyMesh, Sky Pro, a voxel weather simulation, full multiple scattering, or a full high-step raymarched volumetric package. Rounded low-cloud lobes can remain visibly procedural on close inspection. The projected cloud shadow field approximates volume extinction; it is not exact lobe-by-lobe light transport. Wind/erosion clocks are independent of celestial pause. Existing cloud motion speed remains adjustable, default 3× with 1× original natural drift.

## Sun, moon and lighting

- Default full day length: six active real-time minutes, with existing 24-minute, one-hour and real-time options retained.
- Normal play uses active wall time for the celestial and weather clocks, independently of the capped/fixed physics integration. Hidden tabs and Studio pause this progression; unusually long single-frame interruptions are capped at ten seconds. Deterministic test mode still accepts explicit clock inputs.
- Starting civil hour is now 09:00 instead of 07:30. The default forward view is slightly less downward, exposing more sky without removing the kayak. Weather still starts randomly, so cloud cover can legitimately obscure the sun.
- NOAA/Meeus-style sun position and approximate orbital lunar position remain at the fictional 62°N, 125°W setting. Seasons, sunrise/set, star rotation and moon phase still follow the date. Neither body is artificially moved above terrain or the horizon.
- Solar/lunar masks use derivative-aware edges. Disks are displayed at 1.65× their previous angular radius for screen readability; this is an explicit artistic enlargement, not an astronomical angular-size claim.
- Existing sun/moon directional lights, actual scene-caster shadows, warm twilight light, blue night ambient/environment, fog, mountain coloring, river reflections and sun/moon water highlights remain connected to the moving celestial directions.

## Controls

All additions stay inside **Sky** to preserve the compact HUD:

1. Choose **Cloud family**, or leave **Random start · evolving sky**.
2. Use **New random sky** or **Apply selection now** when desired.
3. Use **Sunrise / Noon / Sunset / Night** to inspect lighting. Sunrise and sunset choose low-sun times appropriate to the selected date rather than hard-coding an equatorial schedule. At high-latitude seasonal extremes the nearest available elevation is used.
4. **Find Sun / Find Moon** aims the camera toward the real body. A below-horizon body is reported rather than fabricated. Terrain and thick clouds can still hide a body above the mathematical horizon. The camera does not lock onto it; movement remains observable and drag-look remains available.
5. **River view** restores the previous view. Phenomena preview and natural-sky restoration remain available in their own drawer.

## Validation artifacts

- `tests/cloud-atlas.mjs`: seeded startup distribution over 10,000 seeds, independent celestial progression and pause, smooth family blending, true-clear amounts, eight genus images, drift and wind-frozen shape evolution, sun/moon/star views and complete river noon/sunset/night rendering on WebGL2 and WebGPU.
- `tests/sky-observatory.mjs`: eight UI selections, shuffle/evolving mode, time presets, sun/moon aiming, below-horizon handling, view restoration and responsive panel bounds.
- `tests/compact-ui.mjs`: existing compact controls, all ten Phenomena previews/restoration, hint fading, cloud motion control and 320/390/800/1280px control layout.
- `tests/sky-diversity-baseline/hashes.json`: hashes of pre-change integration files.

Rendered diagnostics isolate the sky for morphology inspection; the river cases restore scene visibility and use the presentation pipeline. Aimed solar/lunar images deliberately center those bodies; they do not prove that the ordinary forward river view always contains them. Software renderer tests are compatibility evidence, not real-device frame-rate benchmarks. Final pass/fail evidence is stored in the accompanying JSON reports, rather than inferred from shader parameter names alone.

## Completed results

- Production TypeScript/Vite build: PASS (existing bundle-size/mixed-import warnings remain).
- WebGL2 and WebGPU: PASS, 18 diagnostic renders each, no captured page/render errors. All eight cloud genera produce measurably different images. The wind-frozen shape cases preserve exactly equal offsets yet change visible cloud pixels, confirming more than simple scrolling.
- Active celestial time advances two civil hours over 30 active seconds at the six-minute day setting; pausing holds the civil hour exactly. Sampled solar direction changes about 0.524 radians during that interval.
- Sky observatory UI and existing compact UI/Phenomena regressions: PASS. Tested panel/control widths include 320, 390, 800 and 1280px.
- Kayak physics regression: PASS. No new assets, external services or cloud packages were downloaded.
- Reports: `tests/sky-diversity-validation.json`, `tests/cloud-atlas-{gl,gpu}-report.json`, `tests/cloud-atlas-pixel-validation.json`, `tests/sky-observatory-report.json`.

Visual differences and software rendering success do not certify meteorological fidelity, every weather/date combination, exact volumetric shadows or hardware performance.

## Original layered sky retained alongside the atlas

**Sky → Cloud family → Original layered sky** restores the earlier mixed cloud style: low cumulus-like coverage, mid-level stratus-like sheets and high cirrus-like wisps. A reconstructed layered density model with four low-layer samples runs inside the existing sky shader; it is not recovered historical source. It retains the improved celestial clock, sun/moon visibility, compact interface and graphics presets.

The original style is an additional ninth sky state, not a replacement for the eight atlas choices. It has a 12% initial random-selection weight; previous starting weights share the remaining 88% (so the Cb initial visual weight is now approximately 3.52%). Automatic evolution can move between the original style and related atlas states. The original style also supports the existing Clear / Partly / Overcast coverage presets.

A shared blend uniform smoothly switches density styles. Inactive low-cloud/density paths are guarded by uniform branches rather than running two independent sky scenes or clocks. During transitions both density contributions are briefly evaluated within the same shader. Shared projected light extinction, reflections and weather motion continue to use the same clock/offsets. This restores the original **style**, not a bit-for-bit reproduction of an old screenshot: current lighting, pixel-aware disks and current horizon handling remain.

Targeted checks: `tests/original-layered.mjs` and `tests/original-layered-{gl,gpu}-report.json`; updated `tests/sky-observatory.mjs` includes the ninth selection. These checks avoid writing new screenshot files to preserve the storage cleanup.
