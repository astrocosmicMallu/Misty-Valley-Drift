# Water Realism 2.0 — implementation and verification

## Audit performed before editing

Inspected water.ts, caustics.ts, current.ts, flowCues.ts, tactileWater.ts, surfaceCrests.ts, riverProfile.ts, riverbed.ts, kayak.ts, buoyancy.ts, audio/obstacles.ts, audio/soundscape.ts, engine/setup.ts, main.ts and traceSnapshot.ts.

The starting renderer already provided a real planar reflector, screen-space refraction, Beer–Lambert absorption, water-IOR Fresnel, spectral detail, a resolved near-water patch, six analytic ripple slots, sixteen visible contact events, explicit crest geometry, current-driven drift, Snell-ray caustics, obstacle foam, gravity-driven spray and a closed dielectric Studio volume. These were retained, not replaced by a simpler water plane.

The integration gaps were mismatched optical/geometric derivatives, a chapter-independent power-function solar lobe, depth-boundary refraction dragging, static obstacle foam, and long-wave-only buoyancy/snapshot sampling.

## Implemented

- `waveField.ts`: numeric shared long/short spectrum; raster geometry and analytic gradients use the same coefficients. Buoyancy deliberately filters short waves to avoid rigid-body jitter. Long waves and local disturbances influence the existing four-probe body.
- `localWater.ts`: fixed 20 × 32 m damped 2-D wave-equation patch. Desktop 49 × 81 samples, mobile 33 × 49. Fixed 60 Hz substeps, bounded catch-up, damping, absorbing edge/shore masks, finite height/velocity limits and world-grid recycling. Entry/exit contacts, bow/stern and turning forces excite it. This is NOT a shallow-water momentum solver, Navier–Stokes or full CFD.
- Local packed texture carries height gradients, displacement and foam potential. Foam transport uses semi-Lagrangian backtracing through the sampled current. Flow-aligned resolved perturbations and bounded standing-wave targets make local water vary with velocity and obstacle exposure.
- `current.ts`: retains authored bend runs, jets and sheltered eddies, adding bounded separation, side acceleration and downstream wake disturbances around at most sixteen nearby exposed obstacles. Physics and visual cues use the same registered neighbourhood. This remains kinematic flow, not incompressible CFD.
- `water.ts`: corrected derivative-based resolved normals; coherent bow/wake/ripple slopes; retained two fine normal layers; direct GGX dielectric solar BRDF driven by the live sun colour/intensity, rather than fixed power-lobe brightness. Retained water F0/IOR and green/tannin absorption. Reflection mip sampling softens the planar reflection. Shallow-water fade and candidate-depth rejection limit refraction dragging across foreground boundaries. Screen-space methods still have off-screen/disocclusion limitations.
- Existing foam instances now form broken, fading downstream patches, with exposure/flow gating and log support rather than permanent rock outlines. Existing flow flecks, gravity spray, collisions and lens drops remain. Lower, less opaque crest ribbons follow the live surface.
- Actual world-space paddle contact callbacks trigger entry/exit disturbances and spray even at low boat speed; the existing audio and fish-disturbance callbacks remain synchronized. Blade immersion follows the sampled moving surface.
- Existing Snell-ray caustics include shared long-wave and local-field gradients in the near receiver. The periodic background retains its periodic short spectrum to avoid introducing texture seams. Representative-depth caustics remain an approximation, not full volumetric light transport.
- Studio freezes live surface time, ripple/wake and local displacements into its existing closed dielectric volume. Its existing grid is redistributed toward the kayak to resolve nearby detail without adding triangles or overlapping water sheets. Existing physical attenuation/IOR material is preserved. Geometry conversion was tested; a completed path-traced still was not rendered in this task, and the Studio material is not claimed to reproduce every raster BRDF detail.

## Tests completed

- TypeScript + Vite production build: passed.
- WebGL2 and native WebGPU integration: startup, active keyboard paddling, paddle contacts/spray, distances 52/55/160/520/990, chapter-dependent solar radiance, Balanced switching and snapshot conversion passed, with no collected JS/shader errors or failed asset responses.
- Three simulated seconds of paddling yielded about 3.76 m travel, 9 contact events and 11 spray events on each backend.
- Both native fish species remain in the tested scenes. Visibility was reviewed in forward GPU captures, not quantitatively assessed for every fish/depth combination.
- Live versus frozen top-surface height error: less than 0.000002 m in sampled vertices; water IOR remains 1.333.
- Numerical analytic-slope error: about 1e-10 versus finite differences.
- Numerical impulse: 0.03275 m peak; residual 8.62e-8 m after 20 simulated seconds, below the 0.08 m height clamp. Teleport reset, bounded flow and deeply submerged obstacle exclusion passed. This is a focused stability test, not a proof for all inputs.
- Mobile Studio touch open/close: passed using touch emulation, not a physical phone.
- Existing caustic regression: distinct wake and paddle responses passed.
- Final native WebGPU canvas-to-buffer readbacks produced nonblank cedar/canyon frames, visually inspected at 400 × 275 High quality. These are software renders, not a matched pre/post benchmark or a guarantee of appearance on every device.

The first native integration attempt timed out waiting for the animated Start button to become stable under software rendering. The rerun dispatched the UI click with Playwright's force option; it passed. This does not constitute a new input-latency or touch-paddling benchmark.

## Budget, preservation and limits

Water mesh allocations and original desktop/mobile resolutions are unchanged; no new water meshes, effect particle pools, rendering passes or external asset downloads were added. New local texture payload is 15,876 bytes desktop / 6,468 bytes mobile, plus bounded CPU arrays. Observed complete-scene resource counts during chapter checks stayed at 52 geometries / 61 textures. The earlier baseline recorded 59 textures; the upgrade adds local-field/depth-sampling resources. Texture counts are not a VRAM measurement.

An isolated warmed desktop solver test measured about 0.7 ms median and 4.8 ms p95 per update in this sandbox. Obstacle layout, grid movement, browser, GC and hardware can change cost. There is additional CPU and GPU work: identical FPS, startup time or phone battery consumption is NOT established. No quality reduction was used to hide the added work; a real-device performance comparison is still required.

Source-integrity checks confirm runtime asset files, approved forest, mountains, terrain/riverbed profiles, renderer setup and audio source were not modified. Only the listed water integration, buoyancy/paddle contact and snapshot files changed, with two new water modules. A small rollback source set is kept under tests/water2-rollback.

Not delivered/claimed: full-river CFD, simulated sediment transport, underwater volumetric multiple scattering, an underwater-camera post stack, real-phone or hardware-GPU FPS validation, a long-duration active gameplay soak, a new completed path-traced still, or a fix/validation of the previously observed long-sequence PNG-download timeout. The request received ended in section 8 at “Better visibility”; no missing later sections were assumed.

## Useful checks

- `node tests/water2-numerics.mjs`
- `node tests/water2-integration.mjs`
- `node tests/webgpu-pixels.mjs`
- `node tests/caustic-response.mjs`
- `node tests/mobile-studio-button.mjs`

The older fixed-gain 7→6 water comparison script is a historical experiment and is superseded by the GGX sunlight implementation; it is not a current regression test.
