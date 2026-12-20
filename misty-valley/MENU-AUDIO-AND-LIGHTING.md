# Menu ambience and volumetric lighting

## Menu audio

The main menu streams the requested 10:36 recording, “birds chirping calm” by zehendrew, from the supplied Internet Archive item. It is a nature recording rather than a musical score. The browser streams it through the existing music and master buses instead of decoding the whole file into an AudioBuffer. It loops on the menu, stops when gameplay starts, restarts on return, and respects the music volume, master mute and pause-on-unfocus setting. Settings report an unavailable stream and another menu interaction retries. Internet Archive receives the request; playback requires network access and uses data. No copy is bundled for offline use.

Source and licensing: https://archive.org/details/calm_music_202612 labels the item CC0; the original creator's listing https://pixabay.com/sound-effects/birds-chirping-calm-173695/ instead names the Pixabay Content License. Attribution and both sources are in `public/assets/CREDITS.md`; the Archive CC0 label is not asserted as verified. Review the applicable license and hosting terms before redistribution or public release.

## Sun shafts

The game already had shadow-aware raymarched participating media, but its Low and Very Low graphics presets omitted the pass entirely. It is now included at all presets. Very Low now uses a 10.5%-linear-resolution target and 10 base raymarch steps; Low uses 15% and 14 steps; Medium remains 18% and 20 steps. See `SHARPER-LOW-END-UPDATE.md` for the subsequent resolution and performance trade-offs. The lowest profiles trade sharpness and stability for cost and are not identical in quality to higher tiers. At the same input resolution, the nominal raymarch pixel-times-step budgets for Very Low and Low are about 17% and 49% of Medium, respectively; this excludes the blur, shadow-map and other render costs. Actual performance has not been measured on physical low-end devices. The existing field-guide Light shafts slider remains available; the effect also varies with the sun, clouds and atmospheric conditions and can disappear at night.

## Storm lightning

Lightning bolts, brief flashes and delayed thunder are a separate optional weather effect and are not limited by graphics tier. From the Living sky panel, enable Hybrid weather and select Thunderstorm or Storm. Storms build up before strikes; they do not flash continuously. Weather remains off by default because flashes can affect photosensitive players. Thunder may download its small recording, with a synthesized fallback if offline.

## Checks

- Production build/typecheck passed; existing large chunk, three-mesh-bvh namespace and dynamic-import warnings remain.
- Production Chromium software WebGL2: boot, recorded-menu routing, stop on play, save and return-to-menu passed. Default-strength sun-shaft render-target pixels changed on both Very Low and Low, and their then-current 8/12-step settings were active (now 10/14). Test audio was routed to a local short sample for repeatability.
- Real Internet Archive audio playback also started in a separate Chromium test. Volume, mute, persisted preferences, pause/resume, stop/restart, blocked-network error/retry and stop while loading passed with controlled responses.
- Isolated WebGL2 and WebGPU tests rendered visible, shadow-sensitive shafts on Very Low, Low and Medium; isolated storm bolts rendered and disappeared on both backends. Weather state and adaptive-tier tests passed.
- A broader full-game graphics-quality test timed out while loading in software rendering. Full-game WebGPU and physical devices were not validated; no claim is made that all devices are error-free or that these settings meet a particular frame rate. One repeated production run also timed out awaiting menu audio, then a subsequent run passed; the cause was not established.
