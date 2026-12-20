# Living atmosphere upgrade

> This describes the earlier sky stage. The subsequent northern calendar and natural-event scheduler supersede its always-available aurora controls; see `ATMOSPHERIC_PHENOMENA.md`. Temporal rendering tests now use an explicit diagnostic preview, not normal gameplay occurrence.

## What changed

The previous atmosphere already received simulation time. Its visible motion was subdued: a slowly translated repeat-noise field, small domain perturbations, and a single narrow auroral ribbon. Ground extinction and mountain cloud shade sampled different patterns/clocks. This upgrade replaces those calculations rather than adding an animated overlay.

- `src/world/skyWeather.ts`: shared deterministic weather state, integrated changing wind, independent layer offsets, smooth automatic coverage/haze evolution, and clear/partly-cloudy/overcast presets. A seeded, mipmapped RGBA density texture is generated once (256 square); independent channels, rotated incommensurate sampling scales and time-dependent warps create advection **and** deformation.
- `src/world/atmosphere.ts`: world-anchored low cumulus, middle stratus and high cirrus with distinct heights and wind trajectories. Four bounded samples through a 540 m cloud slab integrate optical depth and approximate directional self-shadowing. Continuous solar-angle sky colors, dusk scattering band, cloud-extinguished sun/moon/stars, restrained twinkle and three independently folding auroral curtains share the simulation clock. Auroral ray density, footpoints, height, color and intensity vary in time. The sky sphere follows the camera to avoid finite-dome distortion during travel.
- `src/engine/journeyLighting.ts`: existing astronomical day/night clock retained. Shared cloud extinction now modulates both directional lights. Weather changes fog/haze and ambient radiance. The existing forest HDR retains local directional detail but now has a time-of-day tint and weather-dependent intensity. Added weather preset selector to the existing Living sky panel; existing time/aurora sliders unchanged.
- `src/world/mountains.ts`: removed unrelated surface cloud-noise pattern; the same world-projected density drives broad mountain cloud shade. Mountain mist uses simulation time instead of renderer wall time. Mountain geometry, vegetation and placement are unchanged.
- `src/world/water.ts`: direct solar and lunar specular radiance receives the shared cloud transmission. The existing real scene reflector continues to reflect the live atmosphere; no substitute reflection panorama was added.

## Controls

Open **Living sky**. Select **Evolving weather**, **Clear**, **Partly cloudy**, or **Overcast**. Presets ease toward their target rather than popping. For an obvious aurora demonstration choose a dark hour, clear weather, raise aurora activity, and look north (scene -X). **Pause celestial time** holds the sun/moon clock while clouds and aurora continue moving. Studio/hidden-tab simulation pause still freezes the atmosphere along with the game.

## Rendering scope and limits

This is an analytic scattering-inspired sky with a bounded 2.5D cloud optical-depth approximation and procedural emissive magnetic-curtain shapes. It is **not** a full 3D weather simulation, multi-scattering atmosphere solver, measured geomagnetic forecast, or path-traced sky. World-space cloud shadows match the broad cloud field; tiny erosion detail is omitted from shadow queries to keep their shader cost bounded. General material IBL adapts the retained forest HDR; it is not a newly captured all-scene dynamic cubemap. Water does use the actual reflected scene.

No external assets or dependencies were added. One shared density texture replaces duplicate atmosphere/shadow sampling sources. No additional reflection passes, render targets, cloud meshes or luminous shaft cards were introduced. Performance still depends on hardware; software-browser render-call timing is not a device FPS benchmark.

## Verification

`tests/living-sky.mjs` runs separately in WebGL and native WebGPU, verifies the actual selected backend, and captures fixed-camera frames. Civil time is frozen for motion comparisons; a separate cloud comparison also freezes wind, proving shape evolution independent of texture translation. It includes automatic-weather and 24-hour color/direction continuity assertions, clear/overcast, moon, aurora-off and full river views.

`tests/living-sky-image-check.py` measures saved-image differences and checks backend parity. Reports are retained in `tests/living-sky-*-report.json` and `tests/living-sky-image-report.json`. Screenshot fixtures are regenerable with the test command.

Existing `tests/daynight-controls.mjs` checks mouse drag, mobile touch, time speed/pause and lunar continuity. `tests/kayak-physics.mjs` checks the retained physics. Arm-removal native-WebGPU regression was also rerun: zero limb meshes, seated legs retained, no retired asset requests.

Only atmosphere, journey lighting, mountain atmospheric shading and water light extinction were edited. Runtime asset files, riverbed/wave/flow/contact simulation, forest source and kayak/paddle implementation remain unchanged; see `tests/living-sky-integrity.json`.
