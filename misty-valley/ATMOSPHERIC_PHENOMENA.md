# Northern atmospheric phenomena

## Setting and calendar

The astronomical scene is now a fictional **62°N, 125°W northern mountain wilderness**, using fixed UTC−7 civil time. This replaces the previous 48.4°N September-only astronomical location; no terrain, forest or river geometry was rebuilt. The **Living sky → Season / date** control selects a calendar date. Time advances through successive dates during normal play, so actual solar elevation and lunar/stellar directions respond to both latitude and season. Long summer twilight is intentional.

### Circumhorizontal-arc constraint

A true circumhorizontal arc requires a solar elevation near or above 58°. At 62°N the maximum solstitial solar elevation is only about 51.4°. The prism-refraction renderer is implemented and tested with synthetic eligible geometry, but **this event will not naturally spawn in the 62°N setting**. This is intentional scientific exclusion, not an unfinished effect. It would become eligible in an appropriately lower-latitude configuration without replacing the renderer. No ordinary rainbow is substituted.

## Integrated effects

| Effect | Rendering and occurrence |
|---|---|
| Meteors | Up to four short-lived spherical sky-direction trajectories, sub-second motion, antialiased luminous cores, warm/cool graded trails and smooth fade. Sporadic upper-hemisphere arrivals are occasional. Rare shower encounters use approximate annual Quadrantid, Lyrid, Perseid, Orionid and Geminid windows; trajectories diverge from a rotating equatorial radiant and shower enhancement requires that radiant above the horizon. |
| Alpenglow | Recurring low-sun illumination, not a rare-event roll. Material color plus a bounded scattered-skylight radiance surrogate affect exposed high relief, slope orientation and snow; lower slopes stay darker. Cloud coverage and distance extinction reduce it. |
| Circumhorizontal arc | Wavelength-dependent horizontal-plate prism refraction, red upper edge through green to blue below, only within procedural cirrus. Naturally excluded here by solar geometry. |
| Noctilucent clouds | Rare northern summer encounters, cold mesopause proxy and roughly −16° to −6° solar depression. Slowly advected, warped, crossed gravity-wave filaments glow blue/silver, preferentially sunward, behind tropospheric cloud extinction. |
| Nacreous clouds | Exceptionally rare winter encounters, cold polar-stratosphere proxy, high-latitude and twilight eligibility. Drifting lenticular density carries angularly varying pastel iridescence. |
| Belt of Venus | Occasional clear twilight encounter opposite the Sun. A soft pink band sits above an explicit blue-grey Earth-shadow extinction of the base sky. Its elevation responds to solar depression. |
| Light pillars | Rare cold, low-wind, aligned-ice encounters. Angular scattering around solar/lunar source azimuths produces soft vertical columns, not meshes or solid beams. Two optional registered artificial sources are supported; no lamps were added to the wilderness solely to demonstrate the effect. |
| Airglow | Very faint green/reddish broad non-magnetic wave bands; visible in darkness and slowly evolving. Not another bright aurora layer. |
| Aurora | Existing three dynamic curtains retained. Natural stochastic encounters now control intensity; geomagnetic variation and the activity setting modulate it. Most events are weak/moderate, a small fraction stronger. Red upper emission is restricted to stronger displays. Snow/high relief, hemisphere light and environment tint receive restrained auroral influence. |
| Calm water | Existing real-scene reflector retained. A small hydrological shelter texture identifies slow, sheltered backwaters using the existing flow/eddy field and wind. It reduces unresolved capillary normals and optical roughness there, preserving resolved waves, paddle ripples, wake, refraction, absorption, Fresnel, flow and buoyancy. No pasted reflection textures or extra reflection pass. |

## Occurrence model

`src/world/phenomenaModel.ts` is a renderer-independent seeded encounter model. Eligibility is evaluated **before** a Poisson encounter hazard. It considers latitude, season/day, solar/lunar elevation, lunar phase, cloud/cirrus coverage, humidity, temperature, wind, mesopause/stratosphere cold proxies, ice availability/alignment, annual meteor windows and geomagnetic variation.

Rates below are **game encounter calibration per eligible play-hour at full eligibility**, not measured climatological probabilities or astronomical forecasts. Partial eligibility reduces the rate further. They deliberately differ by orders of magnitude. Ordinary views remain common; selecting a season or clearing the weather does not force an event.

| Encounter | Maximum hazard / eligible play-hour | Nominal duration (play seconds) |
|---|---:|---:|
| Nacreous | 0.005 | 100–300 |
| Circumhorizontal arc | 0.025 | 45–140 |
| Light pillars | 0.12 | 50–180 |
| Noctilucent | 0.30 | 120–400 |
| Peak-season shower episode | 0.30 | 140–480 |
| Aurora | 8 | 90–420 |
| Belt of Venus | 18, limited to brief eligible twilight | 25–100 |

Alpenglow and airglow are environmentally driven rather than rare-event lotteries. Sporadic meteor rate is about 0.004/second over the upper hemisphere in fully dark clear conditions, not per camera viewport. Moon/daylight/cloud conditions reduce visibility.

Encounter lengths, peaks and cooldowns are randomized. Smooth attack/release and environmental visibility prevent pop-in. Competing exceptional optical/cloud events have their hazard suppressed to 3.5% while another such event is active; physically plausible overlaps remain possible. There is no repeating showcase timetable. State is session-seeded; reloads do not replay a fixed demonstration.

Weather and upper-atmosphere properties are smoothly varying procedural **proxies**, not measured meteorology. Altitude layers are represented analytically rather than by full 3D thermodynamics. Nacreous iridescence is a visual diffraction-inspired approximation, not spectral particle transport. Alpenglow's added radiance represents low-angle scattered skylight, not physically emitting rocks. General material IBL still adapts the forest HDR; the water reflects the actual live scene. No path-tracing/full atmospheric simulation claim is made.

## Performance and preservation

No downloads, dependencies, sprite sheets or new decorative sky meshes are required. Rare shader blocks are uniform-gated when inactive. Meteor budget is four, optional local-source budget two. The new shelter field is 32×64 bytes and updates at bounded intervals. Existing main/reflection rendering paths are reused. Actual FPS depends on device; software-browser checks do not establish hardware performance guarantees.

Forest assets/layout, mountain geometry, seated body/paddles, kayak physics, resolved wave spectrum, refraction/absorption and local contact-water simulation are preserved. Lighting/material edits are limited to the intended atmospheric integrations. See the integrity report for source/asset hashes.

## Validation and diagnostics

- `node tests/phenomena-model.mjs`: deterministic CPU eligibility, seasonal exclusion, daylight/overcast exclusion, different hazards, bounded intensity, seeded replay and a long exceptionally rare-event reachability run.
- `node tests/phenomena-render.mjs` and `--gpu`: WebGL and **native WebGPU** rendering, ordinary-night reference and individual phenomenon previews, temporal pairs, actual river views, source pillars and prism optics.
- `node tests/phenomena-integration.mjs`: real DOM date/weather controls, mouse and touch aurora slider operation, calm-backwater lookup and meteor expiration.
- Existing day/night mouse/touch and kayak-physics regressions are also run.

The renderer tests use the explicit `skyPhenomena.setPreview()` developer API to inspect rare phenomena without waiting days of play. **These overrides are never called by the gameplay UI or normal loop.** An arc optical-model test supplies synthetic solar geometry; it does not claim that an arc occurs at 62°N. Test screenshots are diagnostics, not evidence of natural encounter frequency.

Existing artificial lights can opt in with `skyPhenomena.registerLight({position, color, intensity})`; it returns an unregister function. Position is a mutable world-space Vector3. No automatic light-source fabrication occurs.

## Scientific references

- Hong Kong Observatory, *Circumhorizontal Arc*: https://www.hko.gov.hk/en/education/weather/clouds/00499-circumhorizontal-arc.html
- Atmospheric Optics, *Noctilucent Clouds*: https://www.atoptics.org.uk/highsky/nlc1.htm
- NOAA Space Weather Prediction Center, *Aurora Tutorial*: https://www.spaceweather.gov/content/aurora-tutorial
