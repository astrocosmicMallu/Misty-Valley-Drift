# Graphics presets and runtime optimization

Open **Controls → Quality → Graphics quality**. Choose:

| Choice | Rendering behavior |
| --- | --- |
| Auto | Starts High on larger/non-touch layouts, Balanced on touch/small layouts. Uses sustained frame intervals to step down under load; two fast windows are required before stepping up. Manual selections never adapt. |
| Low | Pixel ratio capped at 0.8; 512px sun/moon shadow maps; 0.25-scale scene reflections; existing reduced decorative density. Ambient occlusion, bloom and light-shaft passes are omitted. |
| Balanced | Pixel ratio capped at 1; 1024px shadows; 0.45-scale reflections; existing reduced decorative density; lower-resolution, 24-step shafts. AO and bloom passes are omitted. |
| High | Retains the previous High settings: pixel ratio up to 2 desktop / 1.5 touch; 2048px desktop / 1024px touch sun shadows; 0.85 desktop / 0.45 touch reflections; full existing forest detail; AO, bloom and original High shaft settings. |

Pixel ratio also respects the device's native pixel ratio. Scene reflections remain real scene reflections in every preset. All choices retain water waves, refraction, currents, kayak buoyancy and collisions, wildlife behavior, moving clouds and the celestial cycle. Reduced decorative density reuses the pre-existing landscape quality controls; it is not a change to collision obstacles or simulation.

The selected preference is saved in browser local storage when available. If storage is blocked, session selection still works. WebGPU/WebGL2 backend choice remains automatic; these are graphics presets, not a renderer/device replacement. Path-traced Studio keeps its separate existing controls.

## Optimization work

- Balanced previously mixed expensive post effects with a zero contribution. The new output graphs exclude unused AO/bloom dependencies entirely; Low also excludes shaft processing. Effects are not merely made invisible after computing them.
- Three preset output graphs are reused, rather than allocating a new composition on each repeated selection. Reapplying the same effective tier does not rebuild rendering settings.
- Reflection scale, shadow resolution and render pixel ratio respond to the selected profile without reloading the app or recreating gameplay systems.
- Weather profile interpolation now reuses vector targets instead of allocating two Vector4 instances on each update.
- Frequently updated gameplay HUD nodes are cached, and unchanged text is not repeatedly written to the DOM.
- Auto uses warm-up, sustained sampling, a 15-second cooldown and separate down/up thresholds. It is a frame-interval heuristic—not GPU timing—and excludes very long single-frame interruptions. Auto's maximum on touch/small layouts is Balanced; High remains manually selectable.

## Validation

`tests/graphics-quality.mjs` exercises High → Low → Balanced → High, checks reflection/shadow/pixel-ratio/detail settings, renders each tier, checks stable scene geometry across the round trip, verifies the saved selection through the startup preference reader, and exercises Auto downshift/recovery. It runs separately on WebGL2 and WebGPU. `tests/compact-ui.mjs` retains the existing interface and Phenomena regression checks.

No real-hardware FPS improvement is claimed from software-renderer tests. Lower presets intentionally trade rendering fidelity for lower rendering cost; High retains the previous High configuration. No textures, models, audio, physics or weather features were removed to achieve these presets. Production output is build-checked and then deleted as regenerable output, preserving the previous storage cleanup.

A full-page software-browser reload check timed out after successful preset renders; persistence is instead checked by reading the saved selection through the same preference reader used at startup. This is not counted as a completed reload test.

## Completed results

- Production TypeScript/Vite build: PASS. Generated `dist` was removed after validation.
- Preset rendering on WebGL2 and WebGPU: PASS, no captured page/render errors. High/Low/Balanced/High round trips keep 67 scene geometries in the test setup. Skipped effects produce fewer draw submissions in the test callbacks; this is not an FPS benchmark.
- Automatic downshift/recovery and saved-preference reader checks: PASS.
- Existing compact interface / ten Phenomena previews / responsive layout regressions: PASS.
- Kayak physics: PASS. Bundled asset hashes remain unchanged.
- Legacy tests that used the old quality toggle were updated for the selector and syntax-checked; those broader legacy suites were not all rerun.
- Summary: `tests/graphics-optimization-summary.json`. No screenshots or large new assets were generated.
