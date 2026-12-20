# Expedition interface and optional upgrades

## Interface

The existing game HUD is progressively enhanced, not replaced with a new application. Original control IDs, input handlers, graphics modes, photo capture, sound, field guide and **single Studio button** are preserved.

- Refreshed toolbar, journey card, weather strip, typography, focus states and touch targets.
- Living sky now has **Sky / Discover / Optional / Resources** tabs.
- Sky retains date, hour, day length, celestial pause, aurora activity and weather.
- Discover explains natural viewing conditions and rarity rather than offering a forced-effects showcase.
- Responsive, scrollable panels for narrow phones and short landscape screens; close buttons and Escape dismissal; mutually exclusive sky/help panels.
- Keyboard-accessible tabs (Left/Right, Home/End), ARIA state and labelled controls.
- Form keyboard input no longer bubbles into game shortcuts such as P/F.
- A quiet-interface preference hides decorative journey/shortcut labels without hiding gameplay controls. It is session-only, as are optional effects.
- Correct 62°N / 125°W coordinates and procedurally modelled temperature replace stale location/temperature copy. Time readouts avoid floating-point minute underflow and follow the live clock when not being edited.

## Optional sky effects

All three families are **off by default**. Enabling one grants permission to render it; it does not force an occurrence, override weather, change the established rare-event rates or enable a demonstration mode.

1. **Ice halos and sun dogs:** an angular approximately 22° spectral halo around the Sun/Moon, with parhelia enhanced at the source elevation for low solar angles. Visibility is modulated by a slowly varying aligned-ice/cirrus window and cloud coverage.
2. **Solar diffraction corona:** small wavelength-dependent rings close to the Sun, modulated by thin-cloud density, humidity and a changing optical window. This is a compact diffraction-inspired approximation, not spectral droplet transport.
3. **Zodiacal light:** faint, sunward ecliptic-plane radiance. The plane is transformed from the ecliptic pole into local sky coordinates. Darkness, cloud, moonlight, season and viewing geometry suppress visibility. It is deliberately subtle, not another aurora curtain.

These are shader radiance integrated behind normal cloud extinction and into the existing scene water reflection—not image cards. No new render target, sky mesh, dependency or texture asset is required for these effects.

True circumhorizontal arcs still cannot naturally occur at 62°N. Rainbows, lightning and precipitation are explicitly **not implemented**: a consistent storm/rain system would be required. They are not silently represented by decorative substitutes.

## Optional downloadable resources

Open **Resources** to browse CC0 texture/HDR resource catalogs in an external tab. Nothing downloads automatically. Choose resources yourself on the provider's site and import a local file if desired. Existing bundled assets remain the default and are never overwritten on disk.

### Water normal map

- Import a seamless tangent-space PNG, JPEG or WebP normal map.
- Limits: 24 MB, 4–4096 pixels per side.
- The existing sampled texture object is updated, preserving all material references and existing wrap/filter configuration.
- Resolved waves, wake, paddle contacts, foam, refraction, absorption, Fresnel and buoyancy are unchanged.
- **Restore bundled water detail** restores the original image and invalidates pending uploads.

### HDR environmental lighting

- Import a Radiance `.hdr` environment; maximum 32 MB and 4096 × 2048 pixels.
- Header/dimension checks reject unsupported or oversized input before environment generation.
- A PMREM is generated on explicit import and applied through the same time/weather-tinted environment node.
- Water still reflects the actual world, not the imported panorama. The sky is still the procedural sky.
- **Restore bundled environment** restores the original environment; replaced custom render targets and temporary source textures are disposed.

Imports remain in the current browser session. They are not uploaded, persisted, auto-downloaded, or bundled into a saved project. High resolution costs GPU memory and may run worse on mobile. A poorly chosen texture/HDR can look worse; there is no guaranteed quality gain. Both restore controls remain available after an invalid input. These are optional resources, not prerequisites for the default visuals.

## Checks

- `tests/expedition-ui.mjs`: actual desktop mouse drag/mobile touch on controls, 390/320 px phones and short landscape layout bounds, keyboard tabs/Escape, exclusive panels, quiet mode, optional reset, valid/invalid local imports, restore and no automatic external requests.
- `tests/expedition-ui-gpu.mjs`: native WebGPU UI/import test, explicitly renders/awaits GPU completion with imported normals and HDR, then restores and rerenders.
- `tests/optional-render.mjs` and `--gpu`: explicit optical-model diagnostic captures for each family on WebGL/native WebGPU. These deliberately set diagnostic shader strengths; they do not assert natural encounter frequency.
- Existing day/night mouse/touch controls and kayak physics regressions.
- Build and source/asset integrity report: `tests/ui-options-integrity.json`.

The procedural environment remains an artistic physically inspired approximation, not measured meteorology or a full atmospheric light-transport simulation.
