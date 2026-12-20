> **Current tree selection: original fuller forest restored at the user’s request.** The later procedural/source-model tree experiments described below are historical, not active rendering. Original atlas conifers, original alpha birch crowns, original tree density and original near-bank offsets are active again. Source-model/impostor files are retained but no longer loaded at startup or used in snapshots. River, Studio/touch controls, audio and non-tree bank improvements remain intact.

# Misty Valley Drift
### Revision 3 — Genuine path-traced stills + real-time kayaking

A playable, WebGPU-first river kayaking mini-game built with Three.js 0.187, TypeScript, TSL and Vite. All runtime assets are bundled locally. No CDN, external font, analytics, remote audio, or external texture requests are required.

Made by DEEJU
## New in revision 3: real path tracing

**Press P or select the sun/ray icon in the top toolbar.** The light-transport studio pauses gameplay and freezes a bounded snapshot of the current view. Choose settings, then select **Build scene & begin tracing**.

- Actual **WebGPU compute path tracing** using `three-gpu-pathtracer` 0.0.28 and `three-mesh-bvh`, not screen-space reflections labeled as ray tracing.
- BVH-accelerated triangle intersections, HDR environment importance sampling, shadow rays, and progressive multi-bounce Monte Carlo light transport.
- A closed, displaced **IOR 1.333 water volume** with real boundary refraction/reflection and distance attenuation. No raster reflection or refraction framebuffer is used for this mode.
- 640 / 1280 / 1920 / 3840 pixel output-width choices; 64–4096 spp targets and 4 / 8 / 12 bounce choices. These are settings, **not validated performance promises** at those sizes.
- An optional **2K PBR + 2K forest HDR** pack (about 20.76 MB) is loaded only when chosen. Regular play retains its smaller local asset set.
- PNG export tone-maps the **actual accumulated radiance texture** into an offscreen target and reads it back. It does not export a raster preview with a misleading filename.
- Pause/resume accumulation and return to the original game with P, Escape, or Return to river.
- On WebGL2 fallback, the studio explains that WebGPU is required and does not pretend to trace rays.

### The two material kernels

**Compact (default, successfully tested):** a custom, lower compiler-memory Lambert + isotropic GGX/Smith opaque-surface BSDF and Fresnel-selected delta dielectric reflection/refraction for water. It still traces actual multi-bounce rays. It does **not** implement every layered glTF extension, rough dielectric scattering, vegetation SSS, or full layered clearcoat. Its clearcoat response is an effective roughness/F0 approximation.

**Reference (experimental, hardware required):** the library's full layered glTF physical material kernel. In this 2 GB software-rendering sandbox, compilation exhausted memory and the GPU process was killed. It is exposed as an optional renderer path, but **was not successfully validated here**. The default was changed to Compact as a result. If a device is lost, reload and use Preview width, 1K assets and Compact.

### What was actually verified

`tests/pathtrace-report.json` records a genuine 96 × 60 WebGPU render of 3,645 instanced objects, reaching at least one sample at every pixel, with no captured errors, actual radiance-to-PNG readback, and a successful return to gameplay. A longer, low-resolution accumulation is recorded separately in `tests/pathtrace-quality-report.json`. These are noisy **verification renders**, not final ultra-realistic 4K showcase images. Do not confuse a sample budget or export option with a completed high-resolution render.

All ordinary gameplay browser checks were also rerun after adding the studio and the physics changes.

### Important remaining limits

This is **not a fully path-traced moving game**. Normal kayaking remains WebGPU rasterized (or WebGL2 fallback). The still mode trades movement for convergence. Path tracing does not upgrade the topology or source quality of the scene: trees remain crossed alpha impostors, some distant terrain remains simplified, and prelit foliage textures are not ideal path-tracing albedos. Raster-only wind deformation, screen-space AO, fake mist cards and bloom shafts are not copied as if they were physical light transport. Full caustic transport and a dedicated modern denoiser are not implemented; noise can require long accumulation.

**No motion-capture animation has been added.** There is no visible humanoid character; paddle motion is procedural. No recorded mocap data is being claimed or bundled. Reaching the requested commercial-game benchmark still requires production vegetation/character assets, animation work, substantial scene art direction, denoising and real GPU/device validation.

## Play

Use the running **Misty Valley · River Kayak** preview, then select **Step into the stillness**. HTTPS or localhost is required for WebGPU. When WebGPU is unavailable, Three.js's WebGL2 backend is used and identified in the lower-right corner. If neither backend works, a readable compatibility message is shown.

### Controls

| Desktop | Action |
| --- | --- |
| W / Up | Alternating paddle strokes |
| A D / Left Right | Steer left / right using opposite-side strokes |
| S / Down | Brake, then reverse |
| Click-drag | Look around |
| Double-click | Attempt pointer lock; drag remains available if blocked |
| Esc | Release pointer lock |
| P / sun-ray button | Open or close the genuine path-traced still studio |
| H / camera button | Download a clean PNG and hide UI; H or a canvas tap restores it |
| R / reset button | Restart the journey |

Touch devices automatically show left/right paddle buttons and a brake. Hold both paddles to travel straight. A single-side stroke turns the boat away from that side, as with a real kayak. Swipe the river to look around. The field-guide button includes a quality toggle, including on narrow phones.

## Run and deploy

Node 20.19+ or Node 22.12+ recommended.

```sh
npm ci
npm run dev
# production:
npm run build
npm run preview
```

Deploy the contents of `dist/` to an HTTPS static host. The v3 source archive omits a duplicate built site to avoid bundling the optional texture pack twice; run the production build command above. Earlier release archives included a `site/` build. It must be served over HTTP(S), not opened as a `file://` URL. Root-relative asset paths assume deployment at the domain root.

## Implemented

- WebGPURenderer with automatic WebGL2 compatibility backend.
- TSL depth-aware river refraction: opaque framebuffer sampling, animated dual normal layers, Beer–Lambert absorption, Fresnel mixing, and a lower-resolution planar scene reflection pass.
- Animated boat wake/stroke disturbances and riverbed caustic-like light patterns.
- A local 1K CC0 forest HDR processed through PMREM for image-based lighting.
- Locally bundled 1K ground, mossy rock, river-pebble and bark albedo/normal/roughness maps; photogrammetric mossy-boulder geometry and a sourced fern model.
- Instanced conifers, birches, trunks, grasses, ferns, stones, pebbles, logs, pollen and mist.
- TSL foliage wind, exponential height/distance fog, directional shadows, ACES, high-quality bloom, ground-truth ambient occlusion, shadow-based raymarched sun shafts and vignette.
- A fixed 420 m world window. Deterministic instance slots wrap downstream while retained instances stay in place; terrain rows are regenerated on aligned 65 m boundaries.
- Fixed 60 Hz physics integration, mass-scaled paddle forces, current-relative linear/quadratic drag, steering inertia, obstacle response, and a four-probe spring/damper buoyancy body with heave, pitch and roll integration. This is a reduced rigid-body approximation, not a Navier–Stokes fluid or full displaced-volume solver.
- A modeled timber kayak, deck cords, cockpit, and animated double-ended paddle, with procedural wood grain textures.
- Keyboard, drag/pointer lock and simultaneous multi-touch input.
- User-gesture-unlocked procedural stream/wind/bird/paddle audio, mute, and visibility pause.
- Local PNG export without HUD; current distance and speed; restart and field guide.
- Touch-aware pixel-ratio, shadow and foliage settings plus manual High/Balanced switching. Slow frame rates trigger an initial automatic downgrade.
- Canvas scroll/selection prevention, orientation resizing, progress/loading UI, device-loss notice, and a 0.05 s maximum simulation frame delta.

## Honest fidelity and performance scope

This is a **playable visual prototype**, not a claim of PS5/AAA parity or a production-certified 60 FPS release on every phone.

- Trees use AI-generated photographic-style alpha impostors on crossed planes, mixed with textured geometry. They are not full scanned branching tree meshes. This is an intentional payload/foliage-cost compromise and can be visible at oblique angles. The impostor images are **not** sourced CC0 photographs; see asset credits.
- High quality now adds depth-based GTAO contact shading and shadow-map raymarched sun shafts. Balanced omits these effects. Fog remains a height/distance model with mist cards; there is no full multi-scattering atmosphere or physically solved vegetation subsurface scattering.
- **Normal gameplay water** uses screen-space refraction and a planar reflection, not ray tracing. The separate v3 studio performs genuine dielectric path tracing. Its caustics and wakes are visual approximations, not a coupled fluid solver. Refraction can exhibit screen-edge artifacts. Multi-probe spring buoyancy is not a displaced-volume hydrodynamic solver.
- Nearby forest batches are instanced, but the **strict <30 total draw calls including all offscreen, shadow and post-processing passes is not met**: the sampled initial frame used 63 calls on High, and approximately 47 on Balanced. Main-view object batching is substantially smaller than the multi-pass total.
- The current quality adaptation is a single automatic initial downgrade, not a thermal or GPU-memory pressure controller. Shadow-map and reflection tuning still need real mobile profiling.
- Runtime assets are approximately **8.25 MB**; built JavaScript is approximately **0.99 MB raw / 0.27 MB gzip**, plus about 9 KB CSS. This base-game payload is below the original 15 MB target. Selecting the optional v3 2K path-tracing pack adds approximately 20.76 MB and intentionally exceeds that target; it is not part of the fast initial download.
- The prototype includes a winding river and variable-width banks, not a handcrafted explorable cove network.

## Verification performed

`npm run build` passed TypeScript checking and production bundling.

`tests/report.json` records **18 passing browser checks** using Chromium's software WebGL2 fallback:

- loading and local asset responses;
- start, keyboard paddling, click-drag look, reset and quality switching;
- PNG download and HUD hiding/restoration;
- touch detection, simultaneous real touch contacts and forward paddling;
- swipe look without document scrolling, landscape resizing and canvas input CSS;
- recycling through 10 km without increasing allocated geometry or texture counts;
- no JavaScript or shader console errors and no HTTP error responses during the run.

`tests/webgpu-report.json` records successful **WebGPU initialization, TSL/WGSL shader submission and GPU queue completion with no captured errors**, using software Vulkan. The sandbox could not composite WebGPU canvases, including a separate minimal cube test, so visual screenshots and interaction verification used the WebGL2 backend. This is **not** complete real-hardware WebGPU visual validation.

Screenshots: `tests/desktop-final.png`, `tests/mobile-final.png`, and the actual exported `tests/photo-capture.png`.

Not verified here: sustained hardware FPS, thermal behavior, Safari/iOS devices, Android devices, hardware-specific WGSL behavior, pointer lock inside all host embedding policies, or long-duration byte-level VRAM usage. Geometry/texture counts are allocation-count checks, not a VRAM profiler.

To rerun the browser checks while Vite is running:

```sh
npx playwright install --with-deps chromium
node tests/verify.mjs
node tests/verify-webgpu.mjs
```

The `?test=1` query freezes after one rendered frame and enables deterministic stepping through the `window.valley` diagnostics interface. Normal play does not use this mode.

## Structure

```text
src/
  engine/setup.ts          Renderer, local assets, PMREM, lighting, quality defaults
  world/landscape.ts       River profile, terrain, instancing and deterministic recycling
  world/water.ts           TSL refraction, absorption, reflections and wakes
  world/atmosphere.ts      Sky, haze, pollen and mist
  game/input.ts            Desktop and multitouch input
  game/kayak.ts            Kayak model, stroke animation and fixed-step physics
  audio/soundscape.ts      Gesture-safe procedural Web Audio
  ui/hud.ts               Responsive interface and loading state
  ui/style.css            Local, dependency-free interface styles
  main.ts                 Game loop, post effects, capture and lifecycle
public/assets/            Local textures, HDR and fern model; provenance in CREDITS.md
```

## Revision 2 rendering changes

- Replaced rock-driven water bumping with a periodic random-phase spectral wind-wave normal field and analytic long-wave slopes.
- Water Fresnel now uses the dielectric reflectance for IOR 1.333 (F0 ≈ 0.02037), rather than an exaggerated baseline.
- Removed the saturated cyan/turquoise contribution. Absorption now produces restrained natural green/tannin depth colours, with a visible pebbled shallow bed.
- Increased planar-reflection resolution (0.85 desktop / 0.45 touch), enabled reflection mipmaps, and softened opaque-buffer sampling.
- Reworked the stroke disturbances and directional trailing wake; narrowed the solar highlight.
- Fixed reversed streamed-terrain winding. The terrain had been backface-culled from above, undermining the riverbed and bank appearance.
- Added CC0 photogrammetric moss-covered rock geometry with height-controlled wet albedo, roughness and clearcoat.
- Replaced open-field IBL with a forest HDR; reduced the flat hemisphere fill, introduced cooler shadows and retained warm directional sunlight.
- Added GTAO and lower-resolution raymarched directional-light godrays to High.
- Concentrated bank vegetation, enlarged sourced ferns, deepened the channel, and retuned atmospheric layering so distant ridges remain visible.
- Delayed the automatic quality assessment until after a 90-frame warm-up to avoid mistaking shader compilation/loading for sustained poor performance.

All 18 browser checks were rerun after this revision. WebGPU shader submission and queue completion were also rerun in High mode without captured errors. These remain software-renderer checks, not a promise of hardware FPS or AAA parity.

## Revision 3 physics details

`src/game/buoyancy.ts` models a 95 kg boat/rider system with four spring-damped flotation probes, gravity-balanced preload, pitch/roll moments and separate inertias. Paddle force follows a smooth finite-duration pulse (200 N peak), rather than applying an instantaneous velocity jump. Current-relative drag has linear and quadratic components; strokes and turning apply roll moments. The boat and raster water use the same long-wave height function and simulation clock. A reversed hull winding was also corrected so physical ray hits see outward-facing wood surfaces.

The simplified collision shapes, fluid-current model and procedural paddle animation remain approximations. No claim of coupled two-way fluid simulation or mocap is made.

## Boat-detail revision

The kayak now uses a separately modeled cedar-strip deck and curved hull, a triangulated open cockpit, laminated coaming, recessed seat/backrest, rigging anchors and fasteners, thinner deck cords, oval hatch and carry handle. The procedural wood color texture is 1024 × 2048 with a separate seam normal and finish roughness map; it is authored/generated, not a claimed photographic scan. The slim paddle has curved spoon blades and ferrules. Static pieces are merged by material (6 hull/deck batches and 2 paddle batches). The physics and input mapping are unchanged; there are no mocap hands or a simulated human.

After this revision all 18 gameplay checks passed. A fresh-server low-resolution WebGPU path-tracing smoke test also completed accumulation and PNG export without captured errors. Earlier attempts exhausted sandbox GPU-process memory; no new real-device performance or high-resolution convergence guarantee is made. Generated build folders and test PNGs are removed after verification to keep the saved workspace small.

## Reference-driven boat revision (latest)

Supersedes the previous boat-material description: the drawn wood atlas has been replaced with locally bundled CC0 photographic lacquered-cherry PBR maps (2K color, 1K normal/roughness, ~1.3 MB combined), with adjusted exposure and subtle strip/inlay variation. This is not a scanned kayak or species-accurate cedar. The deck is tessellated before displacement to give it actual compound curvature, analytic smooth normals and a recessed cockpit transition. The hatch has a real cutout and curved flush cover rather than a floating cylinder. Thin rigging follows the deck, and varnish has a separate clearcoat response. Sources and modifications are recorded in assets/CREDITS.md.

Build and all 18 gameplay regression checks passed for this revision. A fresh-server 96 × 60 WebGPU path-tracing smoke test accumulated 1–2 spp and exported radiance to PNG successfully. A previous attempt in the same session exhausted GPU-process memory: path tracing remains demanding, and no high-resolution convergence or real-hardware FPS claim is made. Gameplay remains rasterized. No motion capture or two-way fluid simulation was added. Added geometry/materials mean identical performance is not claimed, although batching and streaming regression checks are retained.

## River fish (latest revision)

The fictional conifer/rocky temperate river now contains 8 resident brown-trout-style fish (27–46 cm) and 28 small generic minnow-style fish (8.5–13 cm) in three loose groups; mobile uses 18 minnows. These numbers are a bounded scene budget spread over roughly 70–85 m of nearby river, **not an asserted natural population census or Kerala-native species survey**. They are deliberately camouflaged and subtle from above. Look down and to either side of the bow; paddle slowly to observe them.

Features: countershaded 3D bodies, authored 2048 × 1024 scale/spot atlases, eyes, gill/mouth lines, separate fin shapes/ray markings, a trout adipose fin (absent on the generic minnows), phase-continuous rear-body/tail waves, and pectoral fin movement. These assets are authored procedural approximations, not photogrammetry, motion capture, or proof of ultra-photorealistic anatomy. Fin membranes use double-sided opaque PBR geometry, not full biological translucency. Two instanced material batches cover the moving population; normal accuracy under body bending remains approximate. Fish share the same water refraction/absorption as the bed rather than rendering as an overlay.

Trout hold generally upstream, make short feeding excursions and separate from neighbours. Minnows use local alignment/cohesion/separation and avoid nearby trout. Both react to kayak proximity and paddle splashes, with bounded turning, recovery from alarm, depth/bed/bank constraints and nearby surface-obstacle avoidance. Behaviour is an artificial-life approximation, **not a validated hydrodynamic, ecological or fish-muscle simulation**. The river currently has no fully spatial fluid velocity/eddy field, visibility-based predator sensing or spawning lifecycle.

A paused physical snapshot bakes body/fin deformation into triangles and includes the fish for path tracing. Standard studio assets downsample the fish atlas to 1K/512; the 2K option keeps the full atlas. **The fish-inclusive native snapshot built but failed compute compilation in this sandbox because the GPU process exhausted RAM; no current high-quality traced-fish image or PNG export is claimed.** Normal raster gameplay passed all 18 regression checks, and tests/fish.mjs passed count, hold, escape, splash, depth, frozen-geometry, recycling and stable-GPU-allocation checks. Build passes; real-device FPS is unmeasured.

Biological references used for design (not rigid population parameters):
- Wild Trout Trust, Trout Lifecycle: https://www.wildtrout.org/content/trout-lifecycle
- Animal Diversity Web, Salmo trutta: https://animaldiversity.org/accounts/Salmo_trutta/

No reference photographs are redistributed; no new external runtime requests or downloaded fish models are required. Build folders and generated test screenshots are deleted after verification.

## Water contact, visibility, wind and recorded-audio revision (latest)

- Fish now occupy shallower nearby stations (roughly 0.4–0.53 m below the surface at rest), with resident trout lengths 36–52 cm and trout shadows enabled. Removing refraction mip blur preserves their silhouettes; visibility is still naturally angle-dependent and fish flee from disturbance. This supersedes prior size/depth ranges. No glowing fish overlay or HUD target markers are used.
- The wake is aligned with boat heading and scales from zero with boat speed. Its origin is near the bow, with spreading crest/slope cues along the visible hull. Six reusable expanding ripple events preserve consecutive paddle disturbances. This remains a procedural height/normal/crest model, not a fluid-dynamics solver.
- Paddle endpoints are transformed into world space during the actual procedural stroke. Crossing the water plane triggers entry and exit events, ripples, fish disturbance and stereo recorded-water transients. `tests/feedback-report.json` verifies no early splash, an entry event followed by an exit event, speed-coupled wake and nonzero decoded recording data. There are no particle-sheet splashes or volumetric spray claims.
- Tree sway uses original geometry height to pin roots (instead of mistakenly using instance-transformed height). Spatially phased broad gusts and smaller crown flutter animate the foliage cards. Trees still use impostor geometry, not independently simulated 3D branches.
- Local CC0 bird and river recordings replace oscillator chirps and noise synthesis. The audio graph layers crossfaded river/bird beds, speed-controlled filtered hull water and alternating-side entry/exit transients, with a master compressor and mute control. Audio still requires the initial user gesture and pauses with visibility/photo-studio changes. Source credits and editing details are in assets/CREDITS.md.

Build and all 18 desktop/mobile gameplay checks passed after this revision. The additional feedback test verified recorded-audio loading, decoded non-silent PCM, contact timing, event counts, mute toggling, fish depth and speed coupling. These are objective integration checks; subjective listening quality and real-device frame rate are not verified in the sandbox. Fish-inclusive path tracing retains the previously documented software-GPU memory limitation; this revision does not claim to solve it.

## Explicit crests, audible distance and wind (latest)

The earlier optical-normal wake/ripple implementation proved too subtle. It is now supplemented with one fixed-allocation 3,504-vertex surface-crest batch: expanding paddle rings and speed-dependent V wake ribbons at the visible bow/hull. Soft cross-ribbon opacity and varying arc intensity reduce diagram-like hard outlines. These are approximate surface crests, not coupled fluid dynamics, spray particles or a fluid-volume solver. They add geometry/draw work; identical FPS is not claimed. Fish-inclusive path-tracing memory limits remain unchanged.

Tree crown gust amplitude has been increased, and a dedicated simulation-clock uniform drives sway consistently (including diagnostic advances). Original geometry height pins the roots. Grass bending also uses geometry height instead of transformed world height. These remain foliage cards, not a branch/leaf physics simulation.

Audio now has separately timed near/middle/far recorded-bird excerpts, with progressive level reduction (0.46 / 0.20 / 0.085) and low-pass cutoffs (10 kHz / 4.6 kHz / 2.3 kHz), plus varied stereo direction. This is perceptual distance treatment, not full geometric acoustic propagation or a species/location simulation. A much quieter bird bed remains. River wash was reduced, hull-water level reduced, and intermittent filtered recorded-water lapping added. The new 24 s wind/leaves field recording is blended at low level with a slow gust envelope. **The wind file is CC BY-SA 4.0, not CC0**; attribution and adaptation/license details are in assets/CREDITS.md, audio/WIND-LICENSE.md and the in-game field guide. Other audio retains its existing CC0 provenance.

Build and all 18 gameplay checks passed. tests/distance-audio-report.json verifies all three independently scheduled bird layers fired, the filtering/level hierarchy, wind decoding, lap events, and crest alpha/geometry at rest/moving/contact. tests/feedback-report.json verifies water-contact timing and decoded recording data. A rendered on/off inspection confirmed visible surface rings. No subjective listening verification or real-hardware FPS validation is claimed. Generated review screenshots and duplicate builds were removed afterward.

## Solar morning, scattering, caustics and resolved ripples (latest)

The imagined scene now explicitly represents **22 September 2026, 07:30 AM PDT** (2026-09-22T14:30Z), latitude 48.4°, longitude -121°35′. River-forward (-Z) is declared to bear east (90°), so the morning sun lies slightly right of the river's forward view. This is an explicit fictional scene convention, not a claim that generated terrain matches a real mapped river.

`src/engine/solar.ts` computes NOAA/Meeus solar position plus standard approximate refraction. Results: geometric elevation 5.248334588°, apparent elevation 5.402594673°, azimuth 95.700380999°. These were cross-checked against a separate Astral calculation and agree within 0.01°. The directional light, sky-glow/sprite direction, water's solar glint and the physical-photo sun use the same direction. The HDR environment is still the bundled forest capture, not an atmosphere/IBL recomputed for this date. No DEM-based mountain-horizon occlusion, local weather measurements or high-precision atmospheric refraction model is claimed. The clock is deliberately a frozen scene time, not the user's local time.

Morning light scattering uses the real-time shadow-aware screen-space GodraysNode ray marcher, now composited in **both High and Balanced**, with more visible scattering and bank-biased mist. It is a single-scattering-style visual approximation, not measured Tyndall/Mie coefficients or multiple-scattering participating-media path tracing. A quality-toggle bug that discarded the shadow-map reference before the godray node could rebuild was fixed by allowing Three's shadow node to resize its own target.

### Caustics

The old emissive sine-grid was removed. `src/world/caustics.ts` sends a periodic grid of rays through a three-component analytic water-normal field using Snell refraction at IOR 1.333 and splats the ray concentrations into a 128 × 128 receiver texture at a representative 1.7 m depth. Two receiver maps are interpolated between 10 Hz updates. The water's short-wave height and slope use the same spectral components, and the sun direction is shared. Submerged riverbed PBR color is modulated by the animated focusing map, with depth attenuation; it is not an emissive underwater light source.

This is **approximate real-time refracted-ray caustics**, not full scene/path-traced caustic transport: receiver depth is representative, surface self-occlusion is simplified, concentration contrast is art-directed, and the albedo modulation can also affect ambient response. It is not included as a fake baked glow in the physical photo snapshot. The previous fish-inclusive path-tracing memory limitation remains.

### Main ripple fix

The original ~2 m water-grid spacing could not geometrically resolve paddle waves. A 20 × 32 m near-boat surface now uses 160 × 256 subdivisions on desktop (41,377 vertices) and 96 × 160 on mobile. Coarser outer water strips leave an actual opening for it, avoiding a duplicate coplanar surface. Short waves and paddle wavefronts now displace this mesh, with matching optical slope changes. This adds real render cost; real-device FPS is not measured.

The paddle now plants forward and pulls back, instead of contacting water mostly beside/behind the visible camera area. Neutral view is tilted modestly farther down. Visible crest events retain 16 entry/exit events instead of overwriting old waves after only three strokes; rings last up to 6 s. The optical/geometric near-field shader retains six recent impulses as a bounded approximation. The visible-crest batch keeps a longer approximate trail. Expanding crests supplement displaced geometry; neither is a Navier–Stokes fluid or a volumetric splash system.

`tests/lighting-water-report.json` checks the independently calculated solar angles, common light direction, 41k-vertex patch, changing/nonuniform caustics texture, and actual paddle-entry projection inside the default camera. Contact/audio checks and all 18 desktop/mobile gameplay checks passed after the changes. Rendered review showed clear surface undulation, changing solar highlights, a visible paddle ring near the side and animated floor-light patterns. Subjective visual quality and hardware performance remain unverified on the user's device.

Solar method reference: https://gml.noaa.gov/grad/solcalc/calcdetails.html (NOAA notes atmospheric variability and that its online calculator is no longer actively maintained).

## Explicit morning-effect visibility revision (latest)

This experimental camera-facing-shaft revision was rejected and has been removed. Its old visibility measurements are historical and do not describe the current medium.

## River ecology / heterogeneous scattering revision

- **Light:** `src/engine/riverGodrays.js` derives from Three's MIT GodraysNode (license alongside it). Each shadow-tested sample now uses world-space, slowly advecting density patches, a bank/height envelope, approximate Beer–Lambert extinction and a forward-scattering phase term. No luminous beam-card meshes remain. Transmittance uses a local-density approximation, not an integrated heterogeneous extinction field; there is no multiple scattering or measured aerosol distribution. Real shafts are conditional on sun/shadow geometry: subtle haze is preferable to invented bright cones. Existing bank mist sprites remain approximate.
- **Caustics:** periodic background plus a non-repeating 12 × 16 m world-space near-boat ray receiver. Shared paddle events perturb the Snell input normals, and a speed-dependent bow wake bends rays. Two receiver maps are interpolated at 8 Hz; depth/area attenuation varies PBR modulation on the bed, smooth stones and submerged rocks. Still representative 1.7 m transport depth, not arbitrary receiver intersections or energy-conserving full-scene caustics; fish/plants are not caustic receivers. Normals match the principal short waves/paddle envelopes, not every optical micro-normal. Tile transitions have a feathered boundary.
- **Stones:** 650 rounded, varied river-pebble meshes use smooth normals, subdued wet clearcoat, small-scale normal texture, and varied mineral colours rather than jagged boulder geometry.
- **Fish:** previous introduced brown trout / generic minnows are superseded by coastal-cutthroat and juvenile-rainbow approximations. Small fish have silver/pink flanks, parr bars, dark spots; cutthroat have warm olive/gold tones and jaw-slash markings. These are procedural, not surveyed populations or exact biological models. Adults 30–42 cm, juveniles 12–18.5 cm. Default view keeps realistic scale; **F / fish icon** gives a closer downward view beside the left bow. Fish remain genuinely refracted/occluded, not highlighted overlays. Nearest adult homes are near 4.3 m ahead, outside the strongest central glare; moving water can still obscure them. There is no claim every fish is readily visible from every viewpoint.
- **Behaviour:** station holding, feeding excursions, loose juvenile groups and bounded escape; alarmed fish seek nearby vegetation cover points and settle near the bed before recovering. This is a behavioural approximation, not collision-validated passage beneath individual rock overhangs or a true local flow solver.
- **Flora:** 340 moss patches + 180 divided-leaf submerged plant patches on desktop (180 + 100 mobile), anchored to the bed, with root-stable/tip-biased current sway. Fontinalis-like attached moss and water-buttercup growth forms use procedural foliage, not botanically exact scan assets. Patch locations are deterministic and stream with the scene.
- **Invertebrates:** 48 tiny benthic insect/case proxies and 14 small flying/emerging adults on desktop (24/8 mobile), at millimetre/centimetre scale. These are deliberately difficult to resolve from a seated kayak, not giant insects. No claim to model microscopic organisms or infer measured dissolved oxygen from scenery.
- **Evidence:** `tests/caustic-response-report.json` compares ray-receiver arrays at identical time: wake changes 17,831 summed 8-bit levels; adding one paddle event changes 28,327. This proves coupling, not photometric accuracy. `tests/ecology-report.json` records fish camera projections and plant counts; rendered views were inspected. All 18 gameplay checks passed with no JS/shader or missing-asset errors. Screenshot inspection used WebGL2 fallback; performance and visual equivalence on real WebGPU/mobile hardware remain unmeasured. No new photogrammetry, mocap or moving path tracer has been added. Paused path-studio limitations remain.

### Research / implementation references
- https://www.pugetsound.edu/puget-sound-museum-natural-history/biodiversity-resources/fish/freshwater-fishes-washington — regional native/introduced fish context.
- https://npshistory.com/publications/noca/brochures/fishing-guide-2009.pdf — native trout identification; not permission to stock a particular stream.
- https://fortress.wa.gov/ecy/gisresources/lakes/AquaticPlantGuide/descriptions/fonant.html — attached aquatic moss, flowing-water habitat, insect habitat.
- https://s3.wp.wsu.edu/uploads/sites/2054/2014/04/WA-Native-aquatic-garden-plants.pdf — native aquatic growth forms, including water moss and water-buttercup.
- https://www.nps.gov/sitk/learn/nature/stream-ecology-the-aquatic-insects.htm — pollution sensitivity varies among mayflies, stoneflies and caddisflies; not all insects imply pristine water.
- https://home.nps.gov/noca/learn/nature/bio-diversity2.htm — North Cascades aquatic insect habitat.
- https://diglib.eg.org/items/07d33179-3056-49d8-b404-c13be46c8baf — shadow-mapped single-scattering ray integration; conceptual reference, not that paper's complete algorithm.

## Background relief, touring paddle and visible scattering revision

### Research and scope
- NASA's North Cascades terrain discussion describes glacial U-shaped troughs, sharp arêtes and cirques: https://science.nasa.gov/earth/earth-observatory/north-cascades-national-park-6528/ . The new relief is a fictional regional interpretation, **not an accurate named peak, downloaded DEM, geological erosion simulation or a scan**.
- Forward-stroke reference: plant near the feet, draw towards the hip and extract before the blade strikes the hull: https://brooklynkayakcompany.com/blogs/our-blog-2/basic-strokes-of-paddling-a-kayak . The animation uses procedural constrained transforms, not motion capture or arm IK.
- Shadowed single scattering reference: http://gautron.pascal.free.fr/publications/SIGGRAPH2009Sketch/volumetricShadowMapping.pdf . Conceptual reference for visibility-weighted medium integration, not a claim to implement that paper's complete light-space algorithm.

### Implementation
`src/world/mountains.ts` replaces all four flat strips with three true heightfield relief meshes (17,157 vertices each desktop / 5,973 mobile). Six ridged-noise octaves, warped crests and incised fall-line gullies produce surface normals and silhouette detail. Steeper rock, lower vegetated slopes and small high-altitude snow patches use vertex coloration and the existing local rock texture. Distance tint is explicit and avoids applying the generic scene fog a second time. A low central glacial trough opens towards the nominal morning sun. This is compressed scenic terrain recycled with the river, not geographically fixed parallax or a full terrain-horizon visibility solution. Relief meshes do not cast distant terrain shadows.

The old paddle measured about 3.42m. The revised double blade measures 2.24m, with a slimmer 1.42m shaft, 44cm spoon blades, split joint, drip rings and authored carbon-weave canvas texture. The blade reference follows an outside-gunwale path; shaft translation is solved backwards from blade orientation/target. The aerial return raises it rather than rotating the old low centre pivot through the deck. Boat motion/roll still affects its world pose; this is not a general contact solver for arbitrary future boat shapes.

The medium now integrates up to 140m using quadratic sample spacing (more samples close to the viewer), exact per-step interval lengths, cumulative optical depth, Beer–Lambert step-scattering and sun-shadow visibility. Density/height falloff were retuned to show the illuminated mist at the treeline. Steps are 72 High/desktop, 32 mobile. It remains additive single-scattering composition with artist-chosen density/phase coefficients; it is not measured atmospheric radiometry, multiple scattering, a fog fluid simulation or a path-traced moving frame. Bank mist sprites remain supplemental approximations. No camera-facing luminous shaft ribbons are used. Expect broad oblique illuminated mist/shadow bands for this low sun, not arbitrarily placed vertical spotlights.

### Checks
`tests/mountain-paddle-report.json`: both sides at 69 stroke-time samples, conservative 0.37m local deck plane, vertices sampled across all paddle meshes within the hull outline. Zero tested intersections, minimum clearance ~0.145m. This is sampled geometric regression, not continuous collision proof for every roll/wave combination. Same-camera scattering on/off images changed the sampled treeline region by ~40.87 mean 8-bit RGB levels (94,410 pixels changed by >5); it demonstrates visible influence, **not proof of photorealism**. Rendered reviews used WebGL2/SwiftShader. Build and contact/audio regression passed. Hardware frame rates and WebGPU visual equivalence are not asserted.

Final clean-session `tests/verify.mjs` rerun: **all 18 desktop/mobile checks passed**, including quality switching, photo capture, multi-touch, orientation resize, recycling, no JavaScript/shader errors and no missing assets. The software-rendered screenshot tests took several minutes; this is not a hardware performance result.

## Reference-guided mountains and real slider interaction fix

### Controls
The earlier explanation of the slider bug was a diagnosis only: the HUD inherited `pointer-events:none`, and only buttons/links opted back in. This revision makes the field guide an interactive, scrollable island and explicitly enables range inputs, with touch gestures isolated from camera look. It also releases pointer lock on opening the guide, adds live numeric strength readouts, and lets arrow keys adjust focused sliders without paddling. Both shaft and caustic controls are covered.

`tests/sliders-mountains.mjs` uses actual mouse down/move/up and CDP touch gestures, **not input.value assignment or dispatched synthetic input events**. It checks min/max range, native keyboard increments, matching shader uniform values/readouts, no look-drag leakage, and reachable controls in a scrolling mobile panel. It renders a scene after the mouse input check. Direct rendering-value tests alone were insufficient to catch the original UI bug.

### Uploaded visual references and geology
The three user-provided photographs inform structure rather than serving as embedded backdrops: broad exposed headwalls, irregular connected peaks/cols, horizontal bedding, talus aprons, forest below exposed rock, patchy retained snow and aerial separation. They depict different landscapes/lighting; this revision does not claim all are Washington geology, recreate a named mountain, alter the sun to match all three, or copy a watermarked photograph into the scene.

Research:
- https://www.nps.gov/glac/learn/education/a-waterton-glacier-story-the-work-of-ice.htm — glacial troughs, cirques, arêtes and truncated spurs. Conceptual regional landform reference, not an erosion solver.
- https://www.nps.gov/articles/glaciers-and-perennial-snowfields-research-in-rocky-mountain-national-park.htm — snow/ice persistence in high shaded terrain and accumulation from wind and avalanches. The shader's slope/altitude masks are deliberately much simpler than those processes.

`src/world/mountains.ts` now combines authored asymmetric summit/col profiles, buttressed headwalls, incised drainage channels and broad lower aprons. These supersede the earlier mostly noise-driven smooth ridge strips. Desktop relief uses 29,241 vertices per layer; mobile 8,685. Geometry includes small bedding ledges and multi-scale weathering. Three-axis rock sampling replaces XZ-only mapping stretched down cliffs, with texture-derived micro-bump, darkened concave cuts, mineral bedding seams, lower vegetation coloration and altitude/slope-dependent snow pockets. Aerial tint is applied after mineral/snow coloration rather than being darkened by the vertex colour a second time. All assets remain local; no extra external texture pack is required.

Limits: scenic procedural terrain, not a surveyed DEM, measured geology, real snow accumulation simulation, new photogrammetry or photographic realism. Lower forest colour on the mountain material is not a population of individually modelled distant trees. Terrain still recycles with the river and does not cast distant mountain shadows. User-device rendering performance remains unmeasured.

Final evidence for this revision: `tests/sliders-mountains-report.json` records desktop mouse 0/1.5 endpoints, native keyboard 1.45 value/uniform, mobile touch 0.30 for both controls and zero camera movement/errors. Clean sequential rerun of all 18 `tests/verify.mjs` checks passed, including keyboard/multitouch, quality changes, photos, resize, streaming allocations and no shader/asset errors. Rendered review used WebGL2 fallback, not a measured real-device/WebGPU benchmark.

## Habitat-driven underwater bed (reference-guided revision)

The two user-supplied photos are visual references only. Useful cues: dense mixtures of particle sizes, partly buried/overlapping cobbles, darker interstitial spaces, mixed mineral hues, occasional larger rounded rocks, depth-dependent visibility and patches of exposed finer sediment. Their tropical riparian vegetation, boat design and overhead/midday lighting are not transplanted into the Washington morning setting. No reference image is embedded as a texture.

### Research
- https://pubs.usgs.gov/wri/wri984052/pdf/wri98-4052.pdf — stream geomorphic units: shallow riffles generally coarser than pools/runs; gravel–cobble riffles versus mixed cobble–sand runs. Particle classes are physical sizes, not arbitrary differently coloured floor tiles.
- https://www.nps.gov/articles/000/secn-wadeable-stream-monitoring.htm — field habitat observations distinguish pools, riffles, runs, substrate and bank materials.
- https://pubs.usgs.gov/of/1996/0655a/report.pdf — riffle/pool erosion, deposition and bed-material sorting. General process reference; this is **not** a calibrated hydrodynamic/sediment transport solver and does not reproduce that study's regional geology.

### Spatial habitats, not unrelated global biomes
`src/world/riverProfile.ts` supplies shared CPU bathymetry and five connected underwater habitat labels: **cobble riffle, gravel run, boulder pool, sand margin, moss shelf**. Longitudinal fields transition smoothly while sheltered margins vary laterally. They are artist-authored habitat approximations, not a measured river survey or true spatially solved flow velocities. Five habitat names do not imply five complete world biomes or independently simulated ecosystems.

- Riffle reaches are shallower and have a coarser cobble appearance.
- Pools are deeper, with larger exposed boulders and more optical attenuation.
- Runs retain mixed fine gravel and scattered cobble.
- Fine-sediment margins expose irregular sandy patches with much lower stone density.
- Mossy shelves add restrained upper-surface biofilm and habitat-weighted moss placement. Submerged plant placement favours sheltered/marginal substrate instead of an even distribution across the bed.

`src/world/riverbed.ts` streams **seven 12m tiles**, each with an upward-facing higher-resolution bed mesh. Desktop uses 33,271 near-bed vertices and budgets **4,368 small stones + 1,456 cobbles + 112 boulders**. Mobile uses 11,571 bed vertices and **2,016 + 672 + 70** stone instances. Actual visible nonzero-scale counts depend on sediment gaps and quality. The older sparse far-bed pebbles remain outside this detail budget. Quality does not imply a measured frame-rate guarantee.

Each stone batch has a distinct rounded/weathered geometry; transforms vary aspect, tilt and placement, mineral colour, embed depth and finish. Fine gravel texture fills below the true silhouettes. Darkened undersides approximate interstitial contact darkening, while large near-bed rocks cast real shadows; tiny stones do not each cast shadow-map shadows. This is not nonintersecting physical grain packing, photogrammetry or a rigid-body sediment simulation. Some overlap deliberately suggests embedded/imbricated substrate. No individual grain is added at literal millimetre scale.

Bed materials blend mixed gravel, grainy muted sand and restrained moss masks with world-space fields, less repetitive texture scales, local caustic modulation and substrate-dependent roughness. The existing refractive water and shared boat/paddle disturbance are retained. Exact caustic receiver intersections at each stone depth remain approximate. The homogeneous optical water model is not a suspended-sediment simulation.

The coarse terrain sits 14cm below the detailed wet substrate so the high-resolution surface does not z-fight with it. The detailed patches share `groundY` with stones/plants/fish constraints. A small journey readout names the habitat under the kayak; F still gives the downward river-life view. All new material inputs reuse bundled local assets: no additional photographic downloads are required.

**Paused studio limit:** the explicit physical snapshot converter still uses its simpler original bed/pebble representation; it does not automatically translate these new TSL habitat blends and dense tile batches. This revision targets the live interactive river. Existing fish-inclusive path-tracing GPU-memory limits are unchanged; no new traced output is claimed.

### Evidence
`tests/riverbed-report.json`: five habitats sampled; centre-depth range 1.564–3.258m; 5,273 active initial desktop near-bed stones, all embedded under the conservative ellipsoid-bottom test; shared patch/bathymetry error below 0.000001m. Streaming over 10km reused instance geometries/materials and retained **43 geometries / 58 textures** before and after in the test browser. This is allocation stability, not constant GPU memory bytes or real-device 60FPS proof. Rendered forward and downward views were inspected using WebGL2 fallback. Build and mouse/touch slider regressions passed.

Final habitat revision validation: all 18 desktop/mobile gameplay checks and actual mouse/touch slider regressions passed, with no JavaScript/shader or missing-asset errors. Temporary rendered-review PNGs and production output were removed after inspection.

## Scenic journey chapters and current-reading gameplay

### Distance-driven chapters
`src/world/journey.ts` continuously blends three scenic states over a repeating **1,440m** route cycle:
- 0–180m: misty cedar/conifer morning.
- 180–480m: 300m smooth transition into the sunlit birch gorge; birch-dominant plateau to 650m.
- 650–950m: 300m transition into the golden canyon; canyon plateau to 1,130m.
- 1,130–1,440m: smooth scenic return to the starting palette/time.

This deliberately compresses and reverses scenic time on the return leg; it is **not literal elapsed time, a geographically surveyed succession, or a meteorological forecast**. The HUD explicitly labels accelerated journey light. Each route position has deterministic weights, so reversing/returning does not randomly change the scene. Nearby foliage uses its own world station, allowing mixed vegetation at transition boundaries instead of changing every tree at once.

`src/engine/journeyLighting.ts` evaluates the existing NOAA/Meeus solar routine for the blended local hour (07:30 / 13:30 / 18:00 PDT anchors on the scene date). The same live uniform/vector drives directional shadows, procedural sky glow, sun sprite, water glint, CPU caustic refraction and the shadow-marched scattering phase. Fog colour/density, height haze, bank mist and sun colour/intensity interpolate with the chapter. User shaft visibility remains a separate multiplier; no slider is overwritten by the scenic density setting.

The fixed bundled HDR is still an approximation: this is not a dynamically rebuilt atmospheric IBL or terrain-horizon model. Dynamic surface light does not make the entire renderer path traced. The paused snapshot uses the current live sun but still has its simpler background/bed/atmospheric material translation.

Birch stands use three crossed alpha-cutout canopy planes, branched 3D trunks and procedural pale bark markings, reusing one locally stored canopy texture; they are not individually modelled leaves or scanned botanical specimens. The canopy texture is AI-generated and alpha-keyed, explicitly credited in assets/CREDITS.md. Canyon reaches raise rocky banks, reduce conifers/ferns/grass, retain sparse sheltered shrubs and warm the rock/foliage palette. Existing mountain relief remains procedural scenery.

### Flow zones
`src/world/current.ts` is a deterministic, bounded **kinematic vector field**, not incompressible CFD. It combines:
- channel-tangent downstream flow that follows the existing gentle S-bends;
- narrower centre jets at chute stations, with locally narrowed channel width;
- elongated sheltered margin eddies with rotational cross-current and much lower drift speed;
- small smooth time-varying perturbations.

The kayak's existing drag now uses water velocity projected onto its heading rather than a fixed 0.7m/s. The field's lateral component advects the boat; the old arbitrary centreline-sideways drift is removed. This makes route choice affect actual travel, not merely a speed label. It is not a full 6-DOF fluid-force or lateral-inertia solver. Existing low-amplitude buoyancy remains unchanged.

The water shader adds stronger short rippling inside jet lanes. `src/world/flowCues.ts` advects sparse surface flecks/glints using the exact gameplay field, so calmer/rotating margins and faster central lanes have readable motion without giant arrows. These are authored visual cues, not a foam or sediment simulation. The HUD names the local flow zone and reports water-current speed separately from kayak speed.

### Validation and remaining limits
`tests/journey.mjs` samples the three anchors, measures blend continuity and velocity bounds, checks calmer eddies/faster jets and compares passive kayak drift. Rendered chapter views were reviewed in WebGL2 fallback. Current-field sampling found speeds approximately 0.033–1.745m/s in the tested domain, with no abrupt chapter-weight steps (largest 1cm sample difference <0.00005). Exact extrema over all positions/times are not claimed. No real-device performance claim is made.

Final journey evidence: five seconds of no-paddle integration travelled **4.733m in the sampled chute versus 0.155m in the sampled sheltered eddy**. Chapter/material views were reviewed at 0m, 520m and 990m. All 18 desktop/mobile gameplay regressions passed, along with actual slider interaction checks in the chapter validation pass. Final triplanar-bank/UI polish and near-terrain shadow casting were separately rendered without JS/shader errors. Nearby terrain now casts shadow-map shadows; distant mountain-horizon occlusion/DEM astronomy is still not solved. The post-polish production build passed.

## Studio, tactile-water, obstacle-audio and controller upgrades

### Audit: reuse rather than duplicate
Existing systems retained: progressive compute path tracing, resolution/spp/bounce/material-kernel choices, accumulated-radiance PNG export, glossy filtering, paused snapshot conversion, four-probe buoyancy, paddle entry/exit timing, refractive water, visible wakes/rings, journey currents, recorded ambience, spatial bird layers and first-gesture audio unlock. The pinned path-tracer library already provides physical-camera aperture rays and direct/indirect radiance clamps (its indirect clamp defaults to 10); this revision **exposes/configures those native mechanisms**, not a second fake blur or duplicate denoiser.

### Studio controls (P)
`src/engine/studioRig.ts` adds a pre-build framing rig to the paused source view:
- FOV 30–90°, local 10cm nudges and 1° pivot-orbit buttons, bounded within 3m of the opening camera. Closing restores the original gameplay camera/FOV. This is a micro-rig, not unbounded flight beyond the 420m streamed view.
- f/1.4–f/22, manual 0.25–210m focus distance and a seven-blade aperture. The snapshot starts from the library's actual `PhysicalCamera`; its WebGPU shim generates stochastic aperture rays, not post-process DOF. A readiness check prevents silently falling back to pinhole rays if that shim is missing.
- Click **Pick focus**, then an unobstructed point outside the setup panel. Standard Three raycasting samples opaque geometry in the frozen source scene and records forward-axis focus distance, bounded to 210m. It skips transparent water/mist. This does **not** refract the picking ray through water or perform alpha-tested per-leaf intersection, and the physical snapshot converter still simplifies some live materials/bed geometry; manually refine underwater focus if needed.
- HDR azimuth −180°…180°, separate sun-azimuth offset −180°…180° and sun intensity 0…8. These are **render-only overrides** applied to the owned physical snapshot, not permanent changes to the route's lighting. HDR rotation alone does not change directional-sun shadow angles. Framing previews in raster; aperture/bokeh and override lighting are evaluated when tracing begins.
- Radiance clamp 0…30: native indirect clamp uses that threshold; direct clamp uses twice it. Zero disables both. This suppresses fireflies by introducing bias/dimming high contributions; it is **not** OIDN, temporal reconstruction or guaranteed denoising at 64 spp. No denoising model downloads were added.

Exports still read the tracer's accumulated radiance buffer, so native aperture rays and contribution clamping are included in the exported image. Pre-build controls are hidden/locked during accumulation; changing framing requires returning/rebuilding rather than mixing camera samples. The studio remains disabled for native compute tracing under WebGL2 fallback. Vite explicitly prebundles the shared physical camera/tracer entries to avoid a first-open dependency-optimizer reload. Existing heavy-scene/fish-inclusive GPU memory limits remain; this change does not prove that every target GPU can render the full snapshot.

### Tactile river effects
`src/world/tactileWater.ts` uses fixed budgets: 96 short-lived ballistic spray flecks and up to 72 soft obstacle-foam patches (36 on mobile). Hard paddling emits modest bow/paddle spray; actual collision callbacks emit spray at the approximate rock/log contact. Foam follows exposed-rock waterlines and scales with the existing current field. It is procedural opacity/kinematics, **not two-phase fluid simulation or physically transported foam**.

Brief lens droplets appear on harder impacts/fast chutes, with cooldown and a cap of eight DOM droplets. CSS gradients, slight backdrop blur/contrast and sliding fade approximate wet glass; they are **not a physically refracting lens renderer**. Lens overlays are hidden in the studio and clean photo mode.

**E / touch PUSH / gamepad X** performs a nearby paddle brace. A proximity test (1.45m hull-to-rock/bank reach) adds a bounded away-from-surface displacement, impulse and yaw, with a braced paddle pose and cooldown. This helps escape wedges but is **not a solved blade/rock friction constraint or contact-force model**. Below-water collision obstacles are filtered by approximate exposed height. Existing visible logs now have coarse circular collision proxies/material tags, not full drifting-log rigid bodies or capsule-accurate collision.

### Audio and controller support
`src/audio/obstacles.ts` adds one looped procedural filtered-noise layer, whose gain, frequency and stereo pan depend on the nearest exposed obstacle and boat-relative direction. It sits under the existing recorded river ambience, obeys the same master mute/context suspend and requires the same initial user gesture. There are **no new external sound files**. This is distance/stereo spatialization, not HRTF/occlusion-aware acoustic propagation.

Hull/rock impact uses a brighter, higher resonant procedural knock; log impact uses a lower, shorter dull thud. Both scale by closing speed and use a collision cooldown. These are synthetic approximations, not measured wooden-hull Foley.

Standard-mapped Gamepad API controls:
- A / left stick up: forward; B / stick down: brake/reverse.
- Left/right triggers or bumpers: individual paddle strokes; both together: forward.
- Left stick horizontal: gentle steering; right stick: camera look.
- X: paddle push-off.

Start the experience with its normal user gesture first. Optional `dual-rumble` pulses scale with strokes, current jet strength and impacts, with bounded magnitudes/durations and throttling. Missing controllers/actuators, rejected vibration promises and iframe/browser Gamepad permission failures safely fall back to keyboard/touch with no exception. No claim of tested real-controller rumble is made from this sandbox.

### Checks
`tests/studio-tactile-report.json` covers near-bank push displacement, rock/log collision audio events, spray/foam/droplet generation, mocked standard-gamepad input and rumble requests, SecurityError fallback, an actual studio nudge/focus click, physical-camera shim readiness and seven-blade bokeh parameters, environment/sun/clamp values, camera restoration and honest WebGL2 tracing disablement. This validates wiring and bounded behaviours; it is **not a rendered WebGPU DOF image, subjective listening test or physical controller test**. The production build passed. Existing WebGPU sandbox/driver and snapshot-memory limitations remain explicitly unverified rather than presented as successful native still renders.

Final upgrade validation: production build passed; `tests/studio-tactile.mjs` passed with zero JS/shader errors, followed by **all 18 `tests/verify.mjs` checks** (desktop/mobile controls, quality changes, photos, 10km allocation stability, orientation resize and asset responses). GPU compute DOF/bokeh output and physical gamepad rumble remain explicitly unverified on this software-rendered test host.

### Phone Studio shortcut
The existing `#pathtrace` control now has a distinct aperture icon and becomes a labelled **Studio** touch button above the paddle controls on phones/coarse-pointer devices. It reuses the same open/close handler—no duplicate studio or keyboard requirement. Desktop retains the toolbar icon and P shortcut. `tests/mobile-studio-button.mjs` verified a visible, on-screen ≥44px touch target at 390×780 and actual touch open/close with no page errors. Production build passed. Native compute tracing still requires WebGPU support on the phone.

## Riparian vegetation realism pass

### Ecological study and art direction
This remains an **imagined temperate mountain river**, not a surveyed site or a botanical reconstruction. Clear water alone does not identify a biome or prove water quality. Existing cedar / birch / canyon journey chapters are preserved. The following research informs the bank structure, not exact species claims:
- USDA NRCS Portland Basin riparian reference: alder/cottonwood overstory, willow and swordfern understory, disturbance openings, exposed roots and downed wood: https://edit.sc.egov.usda.gov/catalogs/esd/002X/AX002X02X008
- Washington riparian habitat guidance: gravel bars support willow/alder/cottonwood, mountain ravines support cedar, birch and fern-rich layers; mosses/lichens occur on older trees, woody debris contributes structure: https://wdfw.wa.gov/sites/default/files/publications/00029/wdfw00029.pdf
- USDA Forest Service synthesis: shade, roots, leaf litter, sediment filtering and large wood connect bank vegetation to aquatic habitat: https://www.fs.usda.gov/pnw/pubs/pnw_gtr692.pdf

Implementation therefore adds a wet-margin sedge belt, willow-like fine-leaf shrubs, litter and fuller near-bank trees alongside existing ferns/logs. Grass is broken into variable-height patches rather than uniformly sized lawn. Vegetation is strongly reduced in the dry canyon chapter. No indiscriminate cattail marsh, tropical species, extra fish species or invasive-species simulation was added. Fern placement and moss are artistic approximations, not a moisture/competition model; bank roots do not dynamically stabilize sediment.

### Geometry, materials and quality
- `vegetationGeometry.ts`: tapered 3D trunks, root flares, primary and secondary branchlets; folded individual broad leaves; curved, pointed sedge blades. The procedural fallback fern leaflets now taper instead of rectangular slabs; the app continues to use its existing loaded fern mesh/material when that asset is available. Grass has 11 oriented curved blades per clump instead of seven parallel blades. Root-pinned gust animation is retained.
- `riparian.ts`: fixed shared geometry and instancing for **56 near-bank cedar-like trees**, **120 willow-like shrubs**, **2,400 sedge tussocks** and **1,600 litter leaves**. Balanced/phone budgets: **28 / 60 / 1,100 / 700**. All remain bounded/recycled with the existing 420m world strip.
- Near conifers use actual branched wood with individually oriented alpha-cut **branch spray** textures, not crossed pictures of entire trees. `cedar-frond.webp` is a generated botanical-style asset with processed alpha, **not a photograph, photogrammetry scan or exact botanical specimen**. Different spray angles/tier jitter and instance scale/rotation break regularity, though shared geometry repetition remains visible on close inspection.
- Existing light distant-tree atlas meshes remain beyond the near-bank band (18m+ inland) for performance. This is static spatial detail tiering, not full screen-error/continuous LOD.
- Birch crowns changed from three full-crown crossed planes to 375 individual folded leaf meshes per tree, plus extra wood twigs. Foliage is procedural and not scan-level geometry. Bark retains existing PBR maps on near conifers; birch bark remains procedural.
- Grass colour/wind uses geometry-local height so recycled world elevation does not turn the entire clump into tip colour. Tiny leaves/fans are double-sided rough surfaces, not a full spectral leaf-transport model.
- Physical snapshots include the new branch/leaf meshes, sedges and litter with explicit physical foliage colours and branch-spray alpha; shader wind is frozen/simplified. Native WebGPU path-traced output after this change has not been verified on physical hardware.

### Validation and limitations
`tests/riparian.mjs` samples cedar/birch/canyon and 10km positions, checks finite instance transforms, stable geometry/texture allocations, actual multi-leaf crown geometry, Balanced budgets and JS/shader console errors. `tests/riparian-visual.mjs` captures a rendered WebGL2 fallback view and successfully exports an actual PNG photo at 800×550. Earlier denser prototypes stalled software-rendered screenshots/photos; spray density and near-tree counts were reduced before that successful check. No real-device phone FPS or claim of guaranteed “ultra” photographic realism is made. The goal is a richer, layered real-time riverbank within the existing application, not an offline scanned forest.

WebGL2 compatibility now uses a separate lighter vegetation cap (High/Balanced): near trees 28/16, shrubs 70/40, sedges 1,000/500, litter 700/350, birches 180/100, grass 7,000/3,500 and existing ferns 700/350. WebGPU detail budgets remain unchanged. This caps additional alpha/triangle work on compatibility devices; it is not a promise of a measured phone frame rate.

Final validation status for this pass: production TypeScript/Vite build and the final riparian structural/route/allocation tests passed (zero collected JS/shader errors). A rendered 800×550 PNG and clean photo export succeeded before the compatibility-budget reduction. **The full `tests/verify.mjs` suite is NOT green:** desktop load, start, paddling, mouse look, 10km allocation stability, reset and quality toggle passed, but PNG download after the combined teleport/reset/quality-change sequence timed out on SwiftShader, including after lower compatibility budgets. That failure remains unresolved; do not infer real-hardware WebGPU validation or a passing full regression suite from earlier reports. Phone-only checks run separately in `tests/riparian-mobile.mjs` so the photo timeout does not mask their results.
Phone-only final result: all nine checks passed (automatic Balanced, visible paddles, simultaneous touch, propulsion, swipe look, orientation resize, no-scroll canvas, no JS/shader errors, no failed asset responses). See `tests/riparian-mobile-report.json` and `tests/riparian-mobile.png`.

## Follow-up audit / polish pass

### Findings acted on
1. **Plants ignored much of the bank shape.** New `bankHabitat.ts` evaluates a deterministic artistic suitability field using cross-bank/along-bank ground gradients, elevation above water, distance inland, patch noise and existing chapter weights. Sedges now favour lower, gentler wet margins; grass and shrubs thin on steep canyon rock. Leaf litter conforms to a sampled surface normal instead of floating horizontally through slopes. This is not a measured water table, groundwater simulation or species-distribution model.
2. **Willow crowns had a single short pole below disconnected-looking leaves.** Shared branched wood now reaches the deterministic crown clusters, with tapered limbs and secondary twigs. Existing counts and world-streaming remain bounded; no extra per-tree draw calls.
3. **Quality changes could retain bounds computed for fewer instances.** Vegetation bounding spheres are now invalidated after quality/count changes so expanded populations are recullable with fresh bounds. Existing per-strip transform updates still recompute bounds normally.
4. **Vibration lacked an explicit opt-out.** The help panel now has a 44px-row Controller vibration checkbox. It suppresses new rumble requests immediately and persists the preference when localStorage is available; blocked storage safely falls back to a session preference. Real actuator cancellation/feel remains hardware-dependent.
5. **Quality switching rebuilt the compositor node graph.** It now uses a stable graph and a quality uniform. Balanced uses quarter-resolution AO/bloom and four AO samples instead of twelve; the muted detailed branch still computes, so this is a stability/consistency trade-off, not a claim that AO/bloom work is eliminated. The isolated quality-switch + PNG test passed after this change.

### Research consulted
- NRCS willow/sedge riparian reference explicitly associates willow/sedge communities with near-surface water tables and floodplain mosaics: https://edit.sc.egov.usda.gov/catalogs/esd/043B/R043BY011ID . Used only as a moisture-zonation principle, not as a claim that the imagined river is this Idaho site.
- Existing USDA/WA bank-layer, woodland, flood-disturbance and woody-debris sources remain listed in the vegetation pass above.
- Three InstancedMesh API/local implementation checked for cached bounding sphere and count-update behaviour: https://threejs.org/docs/#InstancedMesh . Instancing reduces submissions but does not automatically provide per-instance culling or eliminate alpha/shadow cost; no such claim is made.

### Known issue: keep the distinction
The isolated quality-switch photo test passed, but **the full long-teleport → reset → quality-toggle → photo regression still timed out** in software Chromium. A direct-render capture experiment also failed that combined case and was reverted. It is not honest to call photo export completely fixed or the full verification suite green. No new raster photo approximation was left enabled. Native WebGPU tracing and real-phone FPS remain unmeasured here.

`tests/audit-polish.mjs` checks the moisture/slope response, shrub twig geometry, quality-bound invalidation and a mocked haptic opt-out/store interaction. Other regression reports retain their individual scopes; earlier report files must not be interpreted as a passing new full suite.

Follow-up final checks: production build passed; `audit-polish.mjs`, `riparian.mjs`, all nine phone checks, `studio-tactile.mjs` and the isolated `audit-photo.mjs` quality-switch export completed successfully. The isolated export returned a 959,610-byte PNG blob on the final run. The combined full verify sequence remains a timeout as described above. Do not conflate isolated export success with a resolved full-sequence regression.

## Source-model forest replacement — realism with phone budgets
The earlier procedural tree pass was rejected as visibly artificial. This revision replaces **all rendered old tree layers**, not just their colours. `land.trees/trunks`, `land.birches.crown/trunks` and `land.riparian.cedars/wood` are now hidden (and do not cast shadows); their deterministic matrices/counts are retained only as placement pools. The old generated tree geometry is not being presented as a realistic scan.

### Studied problems and method
The recurring problems were regular branch tiers, sparse/disconnected-looking leaves, repeated generic crown shapes and unmatched distant tree silhouettes. The source approach uses Poly Haven's **Fir Sapling Medium** (two wood architectures) and **Tree Small 02** with its source wood and photographed foliage atlases. Sources/licences/creators are in `public/assets/CREDITS.md`. These are source-model derivatives, **not full scanned trees**. The broadleaf model is a general broadleaf stand-in within the existing birch chapter, not a species-accurate botanical reconstruction.

The original fir/broadleaf meshes contain hundreds of thousands to millions of foliage triangles and are inappropriate to repeat directly on phones. The offline pipeline therefore retains/simplifies their branch/trunk meshes and **samples the original foliage triangle volumes** to place small, oriented photographed twig/leaf cards. Official matching alpha maps are combined with diffuse colour; source bark, foliage normal and roughness/ARM textures are retained. Main diffuse maps are up to 1K, non-colour maps up to 512px, with local WebP storage. No giant tree geometry or remote source download is loaded by the app.

`RealForest` provides:
- Two evergreen forms plus a source broadleaf form, with per-instance width/height/depth and restrained tint variation.
- Near 3D source wood and dense textured foliage; mid-distance lower-density 3D foliage. Root-pinned, modest leaf movement; source wood itself is static.
- Far two-view crossed impostors **baked from the new high-detail tree derivatives**, not the previous unrelated atlas. These trade parallax/dynamic self-shadowing for phone performance; whole-tree images are not used in the near tier. Far trees are unlit baked views with scene fog, not physical leaf scattering. No smooth LOD crossfade is claimed.
- Near thresholds roughly 54m High / 38m Balanced, a far tier beyond 105m, and inexpensive inland forest using the baked tier. Selection updates at ~4m travel increments; source positions still recycle with the existing strip.
- Fixed pools: at most 56 near conifer placements and 140/80 source broadleaf placements (High/Balanced), further restricted by existing compatibility budgets and range; distant conifer candidates 192/112, not all necessarily visible. Nearby source wood/foliage cast shadows; far impostors do not. Fixed shared geometry/materials and instancing, not one draw call per tree.
- Snapshot export now copies the new forest parts and omits all retired tree layers. Wind is simplified/frozen; distant impostors retain their baked-light limitation. Native WebGPU compute still rendering after this replacement remains unverified on real hardware.

The asset folder is about 6MB (see actual folder size for the final build), rather than the ~170MB raw fir/broadleaf binaries plus source maps. First-load transfer size and GPU memory are different: decoded textures, reflection buffers, shadow maps and shader compilation still cost memory. No measured phone FPS is claimed. A high-resolution multichapter software-renderer test exhausted this sandbox's 2GB working headroom; route-transform checks are therefore separated from the initial visual render rather than falsely reported as a full high-resolution multichapter rendering pass.

### Rebuilding derivatives (offline, not part of runtime)
1. Install Python numpy, Pillow and requests; `npm install --prefix /tmp/tree-tools meshoptimizer`.
2. Run `python tools/build-real-trees.py`. It downloads original sources into `/tmp/tree-tools/source` (large, temporary), invokes the saved `tools/simplify-tree.mjs`, and emits only compact derivatives under `public/assets/real-trees`.
3. With Vite running on 5173, run `node tools/bake-tree-impostors.mjs`. This renders six transparent views with local Three/GLTFLoader. It then stitches each `/tmp/tree-tools/{fir-0,fir-1,broadleaf}-{front,side}.png` pair side-by-side (front left), and encodes RGBA WebP at quality 90 as `public/assets/real-trees/impostor-{species}.webp` using Pillow. Near model modifications require rebaking to keep distant silhouettes consistent.
4. Run `npm run build` and the forest/phone tests. No runtime imports of the offline npm/Python tools were added.

### Validation scope
`tests/real-forest.mjs` captures an actual initial rendered tree view, checks active source-tree materials/parts, then checks deterministic finite transforms, retired-layer invisibility and expected species activity at cedar, broadleaf, canyon and 10km positions **without queuing a full GPU render at every position**. `tests/real-tree-closeup.mjs` produced actual source-tree close-up and broadleaf views during visual iteration. These are not reference-image comparisons or real-device benchmarks. Existing software readback/photo-after-long-reset limitations remain separate and unresolved.

Final replacement checks: production build passed (206 modules); the forest render/route-transform test passed; all nine phone touch/orientation/asset/shader checks passed; the labelled mobile Studio button opened/closed successfully by touch. No new runtime 404s or JS/shader errors were collected. The old tree layers are hidden across all three journey chapters. High-resolution multichapter software rendering, real-controller hardware and real-phone FPS are not claimed as validated.

## Approved minimal forest material adjustment
After explicit approval, only the conifer foliage material's existing `normalScale` was reduced from `(0.04, 0.04)` to `(0.02, 0.02)` in `src/world/landscape.ts`. This is deliberately subtle; no new assets, tree counts, placements, branch/trunk geometry, birch crowns, distant-tree systems or vegetation architecture were changed. `tests/forest-normal-source-integrity.json` verifies that undoing this one parameter edit reproduces the saved baseline source hash; birch/setup/main source hashes remain identical to that baseline.

`forest-normal-comparison.html` is a self-contained before/after divider viewer. Both paired captures use the saved baseline camera transform/FOV, High quality, 900×650, pixel ratio 1 and identical wind time. This is a software WebGL2 comparison, not a hardware WebGPU benchmark. Visual review found no obvious loss of the approved fullness; the shading difference is very small and is not presented as a realism redesign. Revert by restoring both normal-scale components to `.04`.

Final error checks on the restored forest with this edit: production build, all 18 gameplay checks, the touch Studio-button test and studio/tactile checks passed. No collected JS/shader errors or failed HTTP asset responses. Importantly, the formerly failing combined long-travel/reset/quality-switch/PNG-export check **passed on this run**; no additional photo code change was required or made. This supersedes the earlier failure status for this particular verified run, not a guarantee that every graphics driver/device is free of readback issues. Native WebGPU still rendering and physical gamepad hardware remain outside this validation.


### Mountain realism polish — original mesh budget
Reworked only `src/world/mountains.ts`: three distinct angular crest profiles, asymmetric faces, warped branching relief, authored cirque hollows, slope-sensitive scree/mineral colouring and patchy sheltered snow. Removed regularly spaced shader bedding bands. All relief is baked at construction, not animated erosion. Same three mountain meshes, same desktop/mobile subdivisions, same three triplanar rock-colour samples and shared journey fog; no extra runtime assets or render passes. Approved forest, riverbank terrain and water untouched.

Study: https://www.nps.gov/noca/learn/nature/geologicformations.htm and https://www.npshistory.com/publications/noca/stehekin-valley-geology/index.htm . These inform artistic landforms, not surveyed topography or physical erosion. Reference image viewed for study only, not used as a game texture.

Validation: build passed; WebGL2 and native WebGPU checks at cedar/birch/canyon passed without collected JS/shader errors. Desktop mountain counts verified at 29,241 vertices and 57,600 triangles per layer, unchanged. Native WebGPU before/after GPU-buffer readbacks retained as small PNGs (`mountain-before/after-0` gameplay view, `-1` elevated inspection camera), 400x275 High, seeded random. These are software-rendered visual checks, not hardware FPS or exact pixel-isolated comparisons (simulation timing not locked). No claim of identical initialization time or measured hardware frame times.


### Water Realism 2.0
See [WATER_REALISM_2.md](WATER_REALISM_2.md) for the audit, integration, bounded local wave solver, backend/snapshot validation and explicit performance limits. Both raster backends retain the advanced water renderer. No runtime asset or forest/terrain changes.

### Living sky — 24-hour cycle

The current renderer supersedes the older route-driven scenic clock: time now advances continuously while stationary, default 24 minutes per simulated day. Open **Living sky** to scrub time, change day length, pause celestial time or set auroral activity. Sunlight, twilight, ambient/fog, cloud lighting and shadows, stars, phase-lit moon/moon shadows, northern auroral curtains and water lighting follow the cycle on WebGPU and WebGL. See [DAY_NIGHT.md](DAY_NIGHT.md) for implementation, verification and explicit approximations/Studio limits. No new asset downloads or forest/terrain changes.

### Kayak mechanics and seated paddler

Added visible shaft-gripping hands and two-bone arms, actual immersed-blade pressure propulsion/steering, inertial sideways/forward motion, distributed current drag, full-length multi-section hull contacts, material impact/scrape reactions, restrained seated-body camera response and stronger resolved chute waves. Existing kayak/paddle geometry, water renderer, day/night sky, controls and Studio remain. Shift increases cadence; S back-paddles; W plus A/D selects directional strokes. See [KAYAK_REALISM.md](KAYAK_REALISM.md) for mechanics, measured checks and explicit simulation/ergonomics/performance limits. The E/PUSH control remains an assisted push-off, not a fully constrained visible paddle-rock brace.


### Hand visual replacement
The rejected primitive hands have been removed from production rendering and replaced by a continuous anatomical LibHand surface with photographic skin colour, restrained relief/roughness maps and refitted cuffs. Paddle mechanics and arm/grip constraints are unchanged. Licence, attribution, reproduction steps and limits: [HAND_ASSET_UPGRADE.md](HAND_ASSET_UPGRADE.md).

### Deep alpine backdrop
The existing three mountain ranges now use full-depth eroded terrain, two-scale
triplanar rock, slope-aware alpine habitat, separate mountain conifer stands,
directional sun/moon horizon shading and moving depth-tested valley mist.
Distance-tiered geometry and reduced mobile budgets keep the work bounded;
no mountain photo backgrounds or new asset downloads are required.
See `MOUNTAIN_LANDSCAPE_UPGRADE.md` for implementation, budgets and limitations.

### Current paddler: anatomical shared-skin rig
The sleeve-only implementation has been superseded. Anatomical bare arms and
photographic hands now share skinned shoulder/elbow/forearm/wrist transforms,
with a boundary-matched wrist graft and grip roll solved around the shaft.
Seated clothed legs/torso and a closed cockpit interior are included. Look down
to inspect the seated legs. `PADDLER_BODY_UPGRADE.md` documents sources, motion
checks, costs and the remaining gap to production AAA character art.

### Current presentation: arms and hands removed
The rejected arm/hand rendering system, skin/graft code and served limb assets
have been removed. Seated clothes/legs, cockpit, kayak and paddle remain.
`src/game/paddleMotion.ts` retains only the invisible paddle-motion envelope
needed to preserve blade contacts and propulsion; it creates no visual limbs
and loads no character assets. The retained body is independently loaded by
`src/game/seatedBody.ts`. Arm authoring originals and historical rollback
sources are not part of the deployed game.
