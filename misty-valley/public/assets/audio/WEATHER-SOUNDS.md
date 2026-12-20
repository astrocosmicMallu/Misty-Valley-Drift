# Thunder sound and privacy

When optional hybrid weather reaches heavy rain, a thunderstorm or a storm with lightning enabled and audio has been started, the game automatically downloads a 67,272-byte MP3 preview; no additional dialog is shown. It is “Distant Thunder 3” by Fission9, a field recording released under CC0 1.0: https://freesound.org/people/Fission9/sounds/581124/ and https://creativecommons.org/publicdomain/zero/1.0/ . Source URL: https://cdn.freesound.org/previews/581/581124_9395330-lq.mp3 . SHA-256: `eab90b5350d17ab6ccd20bd2cbaa6c51c282f2556d2d94517dd71525f8ee8f73`.

The host can see the browser's IP address. No account information or gameplay data is included. Downloads are length- and hash-checked, then stored in a dedicated browser cache if permitted. Use **Living sky → Optional → Hybrid weather → Remove cached thunder recording** to delete it; synthesized fallback is used until the weather changes or is enabled again. Later heavy rain or a storm may download the recording again. Turning off the lightning switch stops lightning, crackle and thunder, and prevents this download while it remains off. Offline, blocked, decoding or integrity failures use a synthesized fallback and do not affect the original soundscape. Thunder follows the existing master mute and pause controls. The time from flash to thunder is an approximation based on the simulated strike distance.

Rain recordings are separate; see [River sound details](RIVER-SOUNDS.md).

A short electric crackle is synthesized locally at each strike and uses the effects and master volume controls. It requires no download.
