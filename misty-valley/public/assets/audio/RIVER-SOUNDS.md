# Automatically downloaded river sound details

The additional sounds download automatically after starting the journey, with no new confirmation dialog. Six CC0 MP3s total **1,038,478 bytes (about 1.04 MB)**. They are fetched over HTTPS from a pinned GitHub revision of the Shengjing soundscape player, verified against exact byte length and SHA-256, and cached in the browser where available. No recordings are bundled in the saved project. Cache, codec, integrity, or network failures leave the original soundscape running. Disable, retry and remove the browser cache in Sky settings → Resources. Removing disables them for the current session; enabling them downloads again. GitHub receives the network request, including the browser’s IP address; no account or gameplay data is sent in the download URL. A first-time download needs internet; the host may be unreachable, and private browsing can prevent persistent caching.

Sources: all recordings below are CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/), hosted as already edited MP3 excerpts by https://github.com/kennyzhu2013/myNoise/tree/54814cc808cc14b620a4051871b021940d359b0a ; source metadata at https://github.com/kennyzhu2013/myNoise/blob/54814cc808cc14b620a4051871b021940d359b0a/lib/audio/stems.ts . At runtime, the game downmixes, limits each bed to eight seconds, and crossfades loop boundaries; water/rain layers are gently filtered and mixed dynamically.

- Riffle: “water_forest_stream_00_l.wav”, teadrinker, https://freesound.org/s/403049/ (close stream recording, used as a riffle approximation).
- Pool: “Ambiance_River_Flow_Medium_Loop_Stereo.wav”, Nox_Sound, https://freesound.org/s/479322/ (medium-flow recording, low-passed as an approximate deeper pool).
- Distant waterfall: “Waterfall_Small”, Brikaro, https://freesound.org/s/855677/ (off-screen ambient suggestion; no waterfall object or physical source is simulated).
- Rain: “Rain Loop 3”, richwise, https://freesound.org/s/584943/ (filtered twice to approximate rain near water and on the hull; not recorded on a kayak). The rain layer follows the optional hybrid weather system. Its water and hull sounds are approximations; the sound details must be enabled and their download available. The hybrid weather switch is off by default.
- Exposed wind: “Cold wind blowing outside”, Lewisounds, https://freesound.org/s/686064/ (a building-exterior wind recording, subtly mixed as an open-terrain approximation).
- Evening insects: “Crickets chirping at Night 001”, Borgory, https://freesound.org/s/751468/ (fades in on warm summer evenings).

The hull creak and shallow pebble scrape are quiet procedural approximations, not authentic kayak recordings; the latter uses proximity to the authored bed, not a separate ground-contact physics solver. Nearby splashes can trigger a short response and lull from the existing generic recorded bird chorus; it is not a species-specific alarm call. Existing wildlife pack sounds and the original ambience remain independent. All details share the existing audio master/mute and pause behavior.

## Pinned files and SHA-256

| Mirror file | Bytes | SHA-256 |
|---|---:|---|
| creek-close.mp3 | 126,373 | `c19673bf3662282eaea7ed20a3876d8e50b172af81864277ef774eb2ebcfdd3b` |
| river.mp3 | 190,320 | `cd7a0608939bb9361402aa6727fad22ed1cbd2464cae54d66ca28e05934792e8` |
| fall-side.mp3 | 175,901 | `44288b58d4666ddaa9203050d4aac3435538dc838ed95db92fd97cc1fc625162` |
| night-rain.mp3 | 194,082 | `9dc1d06b4de6afa1b8de6548f40b9162b405cc09ed03a3e107c9671accba4830` |
| wind-field.mp3 | 175,901 | `d4e0892ac1e866ba7c1988f475dd3f23baaddb5efbdab4cd51d64fc333b6b854` |
| insects-crickets.mp3 | 175,901 | `16d3126d613eb1f3be5c002c37d996d67b8f5568a0190a7186943c3ce531723d` |

Small loops and infrequent updates limit the added workload, but memory use and performance vary by device.
