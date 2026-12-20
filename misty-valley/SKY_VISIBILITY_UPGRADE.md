# Sky visibility upgrade — supersedes procedural-star notes in SKY_REALISM_UPGRADE.md

## What changed after inspecting rendered images
The wide 66° discovery camera made the sun and moon only a few pixels across. The aurora preview also aimed largely east rather than toward the northern curtains. Prior existence/compilation tests did not establish adequate visible detail.

- Find Sun / Find Moon now uses a 12° observation view; River view restores the previous FOV and orientation. Ordinary play remains wide angle. True angular size, enhanced 2.2× (default) and cinematic 4× apparent-size choices are explicitly labelled; enhanced sizes are not physically correct.
- Moon uses a real 2K LROC lunar albedo texture with spherical near-side projection, solar phase shading, horizon occultation and cloud extinction. A full/new preview still overrides the orbit deliberately. Natural and moonless modes remain available. This is not precise lunar libration or topographic crater-shadow rendering.
- Sun retains a high-radiance disk and gains a stronger near-source atmospheric glow, with existing full-scene bloom at High quality. No photographic solar surface is pasted into daylight: a normal-exposure Sun is bright, not a visible fireball with resolved solar flares.
- Replaced the artificial galactic band with a NASA 4K Milky Way panorama. Replaced the generated star lattice with a raster of 5,044 catalog stars. Horizontal-to-equatorial mapping uses the same date-dependent sidereal time and 62°N location as the scene clock. Stars and galactic structures rise/set and rotate coherently, not independently random each frame. Radiance/point sizes are display-adjusted, not photometrically calibrated. No planets were added.
- Milky Way & catalog stars is now an explicit Phenomena preview: it selects clear, moonless night and aims a wide 76° view at the Cygnus field. Return to natural restores the saved lunar mode, date, hour, pause and weather settings. This is not forced on in natural skies.
- Aurora has session-seeded placement, slowly migrating magnetic heading and curtain altitude as well as existing travelling folds and rays. It remains geographically northern rather than wandering arbitrarily around the entire sky. Preview now aims toward its actual seeded sector.
- Existing three-altitude cloud translation, different layer winds and high-cloud/special-cloud advection remain shared with illumination. Low-cloud proxies now have more extinction, surface variation and less uniformly smooth outlines. They remain analytic volume proxies, not a full multiple-scattering cloud ray marcher. Halo/pillar positions remain tied to their physical light sources rather than randomly moving.
- Removed the duplicate motion slider: one Weather motion selector controls the shared weather clock.

## Reflection/light integration
All new sky radiance is inside the existing sky material and behind shared cloud transmittance, so the existing planar river reflector includes the textured Moon, stars, Milky Way and moving aurora. Existing sun/moon directional lights, cloud attenuation, shadow maps and water specular terms still follow the celestial directions. No second sky, second reflection renderer or separate celestial clock was added. Existing indirect-light HDR tint is retained rather than claimed to be a fully recaptured dynamic-sky environment map.

## Assets and cost
Approximately 3.6 MB added sky image files. These add texture memory and sky shading work; low-cloud refinements also add noise reads. No claim of identical FPS, and this is not a hardware benchmark. Quality tiers remain available. See public/assets/sky/README.md for asset provenance. No physics or kayak handling source was changed.

## Verification
- `tests/sky-visible.mjs`: seven 640×440 rendered sky views per backend: sun detail, textured full Moon, Milky Way, two aurora epochs and two cloud epochs. Moon detail image uses 12° and Sun diagnostic uses 24°. WebGL2 and WebGPU shader/render checks passed without captured errors; actual GL images were opened and inspected.
- `tests/sky-visible-motion-report.json`: nonzero image differences across 30-second fixed-camera cloud/aurora pairs on both backends. Phase-correlation translation is low-confidence because these are deforming, multilayer fields, not rigid image translations; do not use it as a measured physical wind speed.
- `tests/sky-observatory.mjs`: cloud/lunar/motion/apparent-size controls, body discovery, compact layouts.
- `tests/compact-ui.mjs`: Milky Way preview, existing ten previews, return to natural and compact controls. Motion test moved the shared cloud origin approximately 701 metres across its test interval at 8×.
- Production TypeScript/Vite build passes. Generated dist removed after build.

This is a visible rendering upgrade, not a claim that the whole sky is now photorealistic or astronomy-observatory accurate.
