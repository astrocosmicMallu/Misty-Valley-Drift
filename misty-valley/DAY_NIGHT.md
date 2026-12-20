# Living sky — continuous day/night system

## Integration and controls

The game now uses elapsed simulation time instead of river distance for celestial lighting. The default is **24 real minutes per simulated day**, starting at 07:30 PDT on 22 September 2026 at the existing fictional North Cascades location. River chapters still select biome names and mist/fog amounts; they no longer force the hour or sun colour. The simulation freezes in hidden tabs and Studio as before. Clock speed follows the game's clamped simulation delta during stalls, so it is not a wall-clock time service.

Open **Living sky** in the HUD to scrub the hour, change the day length (6 minutes, 24 minutes, 1 hour, real time), pause celestial time, or change auroral activity. Scrubbing intentionally jumps to a chosen hour; normal playback is continuous. Pausing celestial time does not stop cloud wind or gameplay. Controls work without starting paddling and do not change existing keyboard/touch bindings.

## Rendering

- Existing NOAA/Meeus-style solar positioning and approximate refraction drive the directional sun and its existing object shadow map. The real scene latitude/date means noon is not arbitrarily forced to zenith.
- Solar-elevation curves continuously vary sunlight intensity, warm low-angle colours, twilight horizon colours, ambient hemisphere colour/intensity, HDR environmental intensity, fog colour/density and mist. There are no morning/noon/night material swaps.
- The existing depth/shadow-map ray-marched, Beer–Lambert single-scattering godray pass is retained, not replaced with luminous beam cards. Its visibility follows actual sun elevation and irradiance. Existing objects provide occlusion; the game does not contain a city/building system, and no buildings were invented for this feature.
- The TSL sky retains the original two-deck procedural cloud work and adds broader stratus coverage. Low broken masses, high stretched filaments and thin sheets use separate scales/velocities, mipmapped periodic density noise, evolving domain warping, horizon fade, optical-depth opacity and approximate sunward shading.
- Cloud attenuation is projected from a virtual 2.2 km deck into the sun's actual direct-light colour node. This produces moving soft irradiance shadows on existing lit surfaces without dark ground cards or a new fullscreen pass. It approximates the broad lower cloud coverage, not exact volumetric shadow transport; grazing-angle projection is bounded.
- Night sky includes an antialiased procedural star field with brightness/colour variation, subtle twinkle and approximate sidereal rotation. Stars are not a mapped real constellation catalogue.
- The lunar direction uses low-precision elliptical orbital elements; the small lunar disc has procedural albedo variation and illumination from the sun direction. This is a phase-lit shader disc, not a photographic texture or observatory-grade ephemeris. No eclipses/parallax/terrain-horizon refraction for the moon are simulated.
- A separate cool moon directional light casts object shadows. Nighttime fill is deliberately lifted for navigation rather than claiming physically calibrated human dark adaptation.
- Northern auroral curtains have animated folds, green lower emission, purple upper colour and added pink at high activity. Activity is an artistic geomagnetic setting, default subtle, not a forecast. Aurora fades with daylight, is concentrated northward, and may be hidden by terrain/clouds. It does not appear as a ribbon mesh in the valley or cast significant scene light.
- Water retains its existing planar sky/scene reflections, refraction, wave solver, foam, paddle and buoyancy systems. Live solar radiance follows time; an additional GGX moon highlight follows the moon. Water in-scattering, crest fill, spray and surface flecks dim at night. Solar caustics follow solar power and stop sampling below the horizon.
- Studio snapshot lighting now copies live sun/moon intensity and environmental intensity rather than always imposing daylight. The path tracer still uses its existing HDR environment and plain background; animated procedural raster sky, aurora/cloud layers and ray-marched fog are **not** translated to path-traced volumetrics or a matching star environment.

## Approximation and performance boundaries

This is a cohesive real-time system, not a full atmosphere multiple-scattering LUT solution, volumetric weather fluid simulation or auroral plasma simulation. Cloud masses are layers, not fly-through volumes; cloud shadows approximate lower-deck density and do not reproduce every cirrus detail. Ambient HDR directions remain the existing forest capture while intensity and hemisphere colour vary. The ray pass remains finite-resolution single scattering with the existing shadow-map coverage limits. Shadow lengths follow light direction, but filter softness is a fixed raster approximation, not contact-hardening solar-disc tracing.

An extra 1024-square moon shadow map and more sky/light shader work add cost. The main water geometry, forest placements, terrain and particle pools were not enlarged. Software-rendered checks are not a claim of real-phone FPS, battery life or unchanged hardware performance. No external downloads are required.

## Sources

- NOAA solar/refraction details: https://gml.noaa.gov/grad/solcalc/calcdetails.html
- NOAA cloud structure: https://www.noaa.gov/jetstream/clouds/four-core-types-of-clouds
- NOAA cloud educational guide: https://www.noaa.gov/sites/default/files/2023-03/CloudsOutMyWindow.pdf

## Verification

Test scripts and captures live under `tests/daynight*`. Captures use real WebGL pixels and native WebGPU GPU-buffer readback, not just backend detection. `tests/daynight.mjs` samples sunrise, noon, sunset and midnight, sky and river views; it samples celestial/colour continuity over the full day and checks time advances while stationary. Reports record render errors, sun/moon intensity, water solar radiance and renderer resources. Read the final generated reports for pass/fail status; software renders do not establish hardware performance.

### Completed checks

- Production TypeScript/Vite build passed.
- WebGL sunrise/noon/sunset/midnight river+sky captures and native WebGPU full-cycle readbacks passed with no collected errors. Final native night rerun also passed after readability/aurora adjustments.
- Full-day samples spaced 0.02 hours had maximum linear RGB horizon-colour step 0.011 and maximum sun-direction vector step 0.0071. These are parameter-continuity checks, not a frame-pacing benchmark.
- Clock advances while stationary; hour selection, speed selection and pause assertions passed on both backend integration runs.
- Observed resource counts stayed at 51 geometries / 64 textures through each sampled run; this is bounded sampled allocation, not a long-duration soak or VRAM guarantee.
- Water numerical slope/stability/decay/teleport/obstacle-flow tests passed unchanged.
- Existing mobile Studio touch open/close passed.
- Source hashes confirm approved forest, mountains, riverbed/terrain profiles, renderer setup, audio source and all runtime asset files remain unchanged.

Moon and aurora inspection captures can use different viewing directions/hours from the forward gameplay view; trees and valley walls naturally obscure low celestial objects. High-activity aurora captures explicitly use the activity slider at 1, not the subtler default 0.35.

Final control test additionally exercised actual mouse dragging and touchscreen tapping of the time slider, day-length selection, pause and narrow-screen panel bounds. A 1,440-sample lunar-direction test remained unit length within 2.3e-16 and stepped by less than 0.0041 per minute. Sidereal angle is reduced modulo one turn before GPU upload to avoid large-angle float precision stepping. The elevated moon inspection frame is a diagnostic view above the trees, not the normal kayak camera.
