# Living sky refinement

## Controls
Living sky → Sky now includes Weather motion (real-time wind / 3× / 8×) and Moon (Natural / Full preview / New preview / Moonless). Natural remains the default. Moonless suppresses the lunar disk, halo, direct light and phase contribution to phenomenon eligibility. Full/new previews deliberately override lunar geometry; they are not ephemeris results for the selected date.

Use Noon then Find Sun to aim above the river view. Night then Full preview and Find Moon is an easy lunar visibility check. Natural moonrise and moonset differ from sunset/sunrise. Terrain and optically thick clouds can still occult either body; the controls do not defeat occlusion. New moon is naturally almost invisible. Both bodies continue to move on the existing six-minute day (or selected day length).

## Rendering
- Existing world-space low/middle/high cloud wind advection, changing wind headings, erosion and smooth family transitions retained. Motion speed is now explicit; the pre-existing default was already 3×. Shared density coordinates continue to drive projected cloud-light attenuation.
- Existing three-layer auroral travelling folds, curtain drift, ray evolution, source motion and natural eligibility retained, not replaced with static artwork.
- Modern low clouds gain a view-normal-dependent, warm forward-scattering edge term near the sun without extra density sampling.
- Stars have deterministic per-cell positional jitter, warm/cool variation, atmospheric twinkle, horizon attenuation, sidereal rotation and lunar washout.
- A faint procedural Milky Way band adds star-cloud mottling and absorbing dust lanes, rotates in the stellar frame and fades in daylight, moonlight, at the horizon and behind clouds. This is an illustrative galactic field, not a measured sky atlas or catalog. No planets were added in this pass.
- Existing river planar reflection renders the dynamic sky, clouds and celestial effects directly. Existing water solar/lunar highlights and directional shadow maps remain shared with celestial directions. Broad environment radiance tint now additionally follows live skyLow/skyHigh uniforms, while retaining the forest HDR directional detail; this is not per-frame full dynamic-sky PMREM recapture.

## Performance scope
No extra render passes, shadow maps, sky meshes, downloads or texture assets added. Milky Way uses two extra reads of the existing packed noise texture per sky shading evaluation; stars add arithmetic and cloud edges reuse existing normals. This is a modest GPU cost, not a zero-cost guarantee. Existing quality tiers are retained; no claim of measured hardware FPS parity. Physics and water simulation are unmodified.

## Validation
TypeScript, production build, targeted WebGL/WebGPU daytime/night rendering and compact Sky UI tests. The observatory test covers all four lunar modes, full/new phase endpoints, zero moonlight in new/hidden modes and motion selection. Render smoke checks establish shader compilation and scene rendering, not a calibrated photometric or astronomy validation.
