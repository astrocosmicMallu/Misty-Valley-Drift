# Sky and moving clouds

Replaced only the existing sky shader in `src/world/atmosphere.ts`; added `src/world/cloudNoise.ts`. Existing forest, terrain, water, fog fields, sun direction/intensity and journey-lighting source remain unchanged.

## Research
- NOAA core cloud forms: https://www.noaa.gov/jetstream/clouds/four-core-types-of-clouds
- NOAA Clouds Outside My Window: https://www.noaa.gov/sites/default/files/2023-03/CloudsOutMyWindow.pdf

These distinguish low rounded cloud masses from stretched high ice-cloud filaments. The rendering is an artistic real-time approximation of these cues, not meteorological simulation.

## Implementation
- Scattering-inspired horizon/zenith gradient with Rayleigh-like angular weighting, directional aerosol-like halo and low-sun warmth.
- Approximate 0.53-degree solar disc replaces the broad additive sprite. Existing astronomical live sun direction retained.
- Broken lower cloud deck: domain-warped multiscale density, approximate optical-depth opacity, sampled sunward density for shaded interiors and highlights.
- Separate thinner, anisotropically stretched high layer moving at a different wind rate.
- Simulation-clock-driven wind translation, weak camera-position parallax and horizon fade. No per-frame CPU texture generation; a deterministic 256-square periodic mipmapped noise texture is generated once.
- Same TSL shader on WebGPU and WebGL, using the existing sky mesh, no extra fullscreen passes or cloud geometry. Adds about 256 KiB uncompressed base texture plus mipmaps and additional fragment sampling/ALU.

## Verification
Production build passed. Native WebGPU direct GPU-buffer readback and WebGL rendered cloud frames at simulation seconds 0 and 120. Both backend images were visually inspected and agree in appearance; temporal native pixel differences and WebGL image differences confirm animation. No captured JavaScript/shader console errors. Test views tilt upward to expose sky normally hidden by the valley walls. Automated scripts: tests/sky-pixels.mjs and tests/sky-webgl.mjs.

## Limits
This is a 2-D cloud-layer approximation, not volumetric ray marching or physically integrated multiple scattering. Lower clouds suggest soft masses but do not model real cumulus towers/flat-base volumes. Sunward shading and extinction are approximations. Cloud motion is deliberately slow; route-based scenic sun progression remains separate from wind time. The procedural texture repeats over a large angular range. No terrain cloud shadows, no new dynamic sunlight attenuation of the whole landscape, and no Studio/path-traced cloud parity claimed. Existing valley mist and fog were preserved, not replaced with a new volumetric atmosphere. Real hardware FPS, mobile visual testing and long-duration performance remain unmeasured.
