# Asset provenance

## Poly Haven — CC0 1.0 Universal / public-domain dedication

License: https://creativecommons.org/publicdomain/zero/1.0/

Downloaded via https://api.polyhaven.com/files/{asset_id}. Albedo/normal/roughness JPGs were downloaded at 1K and converted locally to WebP quality 86–90. The title-menu recording is streamed from Internet Archive; see the menu recording note below.

| Local files | Source |
| --- | --- |
| rock-color.webp, rock-normal.webp, rock-rough.webp | https://polyhaven.com/a/mossy_rock — Rob Tuytel |
| ground-color.webp, ground-normal.webp, ground-rough.webp | https://polyhaven.com/a/forest_ground_04 — see source for contributor credits |
| bark-color.webp, bark-normal.webp, bark-rough.webp | https://polyhaven.com/a/bark_willow |
| forest.hdr | https://polyhaven.com/a/sunset_forest — 1K Radiance HDR; replaces the earlier open-field dawn lighting |
| scans/rocks.gltf, scans/rock_moss_set_01.bin, scans/*.webp | https://polyhaven.com/a/rock_moss_set_01 — scanned mossy rock geometry and 1K PBR maps |
| riverbed/color.webp, riverbed/normal.webp, riverbed/rough.webp | https://polyhaven.com/a/ganges_river_pebbles — 1K PBR river-pebble surface |
| fern/fern.gltf, fern/fern_02.bin, fern/*.webp | https://polyhaven.com/a/fern_02 — 1K glTF model and maps; image references rewritten to local WebP files |

## Generated / authored assets

- `trees.webp`: two AI-generated photographic-style tree images (Douglas fir and silver birch), isolated against black, background-keyed locally, resized and combined into an alpha atlas. These are generated imagery, not photographs downloaded from Poly Haven and not represented as CC0 source assets.
- `water-normal.png`: authored periodic random-phase spectral height field, differentiated in Fourier space to create an integrable wind-wave normal texture. No rock textures are used to represent water waves in v2.
- Kayak wood/normal/roughness maps: generated locally in code using Canvas 2D grain and seam patterns.
- Kayak, river/terrain, rock, trunk and grass geometry: procedural code.
- Mist sprites: generated radial alpha texture.
- Procedural Web Audio is used for some effects; the game also uses recorded nature sounds. See the audio license notes and the title-menu recording section below.

Poly Haven does not endorse this project. No assets from the referenced commercial visual-benchmark games are included.

## Optional revision 3 high-resolution pack

`ultra/` contains the 2K variants of the same CC0 Poly Haven ground (`forest_ground_04`), river pebbles (`ganges_river_pebbles`), bark (`bark_willow`), scanned rock maps (`rock_moss_set_01`) and 2K `sunset_forest` HDR. They are loaded only for the studio's optional 2K asset setting. Source JPGs were converted to WebP quality 90, maintaining 2048 × 2048 source-map resolution. Total optional payload is approximately 20.76 MB. `tests/ultra-assets-report.json` records sizes, resolutions and HTTP checks.

## Ray-tracing software

- three-gpu-pathtracer 0.0.28, Garrett Johnson and contributors — MIT; https://github.com/gkjohnson/three-gpu-pathtracer
- three-mesh-bvh, Garrett Johnson and contributors — MIT; https://github.com/gkjohnson/three-mesh-bvh

The compact GGX/dielectric BSDF and scene snapshot/export integration are project code. The library Reference material kernel is optional and was not successfully rendered in the memory-limited software sandbox.

## Reference-driven boat material revision

`boat/color.webp` (2K) and `boat/normal.webp`, `boat/rough.webp` (1K) derive from Poly Haven **lacquered_cherry_wood**, CC0: https://polyhaven.com/a/lacquered_cherry_wood . Original file manifest: https://api.polyhaven.com/files/lacquered_cherry_wood . Maps are rotated to align longitudinal grain; the tangent-space normal XY axes are rotated accordingly. Color is exposure/saturation adjusted and given subtle strip brightness variations and two decorative inlay lines. These are photographic wood source maps, not a scanned kayak or a claim of species-correct cedar. Local payload is approximately 1.3 MB.

Construction/shape references (viewed for study only; photographs are NOT redistributed in the app):
- https://www.instructables.com/Making-Petrel-Play-a-Strip-built-Wood-Kayak/
- https://www.instructables.com/Building-a-Cedar-Strip-Kayak/
- https://craftisian.com/projects/12702-cedar-strip-kayak

The deck is now tessellated before deformation, with a real crown, smoothed analytic normals and recessed cockpit transition. The flush hatch is cut into and conforms to that curved surface. This supersedes the earlier generated-grain/flat-deck implementation.

## River fish

Fish meshes, 2K canvas skin atlases, scale/spot/fin-ray patterns and animation are authored procedural project assets (`src/world/fish.ts`), not photographic scans. Brown trout behaviour/anatomy references: Wild Trout Trust https://www.wildtrout.org/content/trout-lifecycle and Animal Diversity Web https://animaldiversity.org/accounts/Salmo_trutta/ . Internet reference images were viewed only and are not bundled. Small fish are generic minnow-style approximations, not an asserted exact species.

## Recorded soundscape revision

All clips below are locally bundled, edited, and encoded to 96 kbps MP3. Source pages list CC0. Sources are real recordings, replacing the old synthetic noise bed and oscillator bird chirps.

- `audio/birds.mp3`: **Ambient Bird Sounds**, isaiah658, CC0. https://opengameart.org/content/ambient-bird-sounds ; source https://opengameart.org/sites/default/files/birds-isaiah658_0.ogg . ~28 s; high-pass/low-pass, loudness normalization, fades, resampling. Bird species/location are not asserted to match the fictional valley.
- `audio/river.mp3`: **Sea and river wave sounds**, RandomMind, CC0, recorded on the Vistula river. https://opengameart.org/content/sea-and-river-wave-sounds ; source https://opengameart.org/sites/default/files/VistulaShort_0.mp3 . 30 s excerpt, filtered, loudness normalized and faded. Also reused as a filtered speed-controlled hull-water layer. This is edited river-wave audio, not a new kayaking field recording.
- `audio/splash.mp3`: **Water Waves**, transitking (submitted by qubodup), CC0. https://opengameart.org/content/water-waves ; source https://opengameart.org/sites/default/files/wave_01_cc0-11505__transitking__wavesound.flac . Filtered and normalized; short envelopes, rate/offset variation and left/right panning create paddle-entry and exit water effects. This is an approximation using recorded water, not a claim that this source captured a paddle.

Full source downloads are not retained in the saved workspace. Total encoded runtime audio is under 0.8 MB.

## Wind/rustling recording — CC BY-SA 4.0 (not CC0)

`audio/wind-leaves.mp3` is adapted from **Wind - Autumn Wind with Leaves Rustling**, Gregor Quendel (https://www.gregorquendel.com), from **Free General Ambience Sounds**: https://opengameart.org/content/free-general-ambience-sounds . Original: https://opengameart.org/sites/default/files/wind_-_autumn_wind_with_leaves_rustling.mp3 .

License: **Creative Commons Attribution-ShareAlike 4.0 International**, https://creativecommons.org/licenses/by-sa/4.0/ . The adapted wind audio file is distributed under that same license. Changes: 24-second excerpt, high/low-pass filtering, loudness normalization, fade-in/out, resampling to 32 kHz stereo and MP3 encoding at 80 kbps. Attribution/license are also linked from the in-game field guide. This license notice applies to this audio adaptation, not an assertion that all project assets have the same license. No endorsement is implied.

## Solar and caustics implementation

Project-authored solar calculation follows NOAA/Meeus equations and approximate refraction, with independent Astral numerical cross-check during development. Reference: https://gml.noaa.gov/grad/solcalc/calcdetails.html . No astronomy service is queried at runtime. Refracted-ray caustic maps and resolved water geometry are generated locally at runtime; no downloaded caustic footage or textures are bundled. These are bounded real-time approximations, not full path-traced caustics or a geographic terrain-horizon model.


## Local rendering code / procedural ecology revision
`src/engine/riverGodrays.js` is derived from Three.js GodraysNode, MIT; copyright/license is preserved in `src/engine/THREE-LICENSE.txt`. Local modifications implement approximate heterogeneous fog. New aquatic foliage, rounded pebble geometry, insect proxies and fish-skin revisions are procedural; no external photographic animal/plant assets were downloaded. Research links and explicit limits are in README.md.

Background mountain relief and paddle carbon-weave maps are newly authored procedural geometry/texture code. No external DEM or branded paddle model is embedded. A later mountain surface revision adds an archive-sourced rock texture, documented below. NASA terrain, paddling technique and volumetric rendering research links are recorded in README.md. Three.js-derived volumetric node retains its MIT license as previously credited.

## Habitat-driven live riverbed
New tiled bathymetry, stone variations, sediment/biofilm masks and habitat distributions are authored procedural code. Rock and fine-gravel appearance reuse the previously credited local CC0 Poly Haven maps. User-uploaded reference photos were analysed only and are not bundled or redistributed. USGS/NPS habitat research and rendering limits are listed in README.md.

## Birch chapter canopy
`birch-canopy.webp`: AI-generated birch-like canopy cutout created for this project, with black background keyed to alpha and cropped locally. It is synthetic imagery, not a photograph, botanical scan or third-party CC0 asset. Trunks/branches and bark markings are authored procedural geometry/shading. The raw generation is not required at runtime. Chapter blending and current-field code are authored approximations, not a licensed third-party physics package.

## Tactile and studio upgrade
No additional external audio or texture files were added. Obstacle rush noise, material impact tones, spray/foam shading and lens droplets are authored procedural approximations. Physical aperture rays and radiance clamping reuse the pinned three-gpu-pathtracer implementation; no OIDN weights, downloaded denoiser or motion-capture data are included.

## Riparian vegetation pass
`cedar-frond.webp`: AI-generated botanical-style cedar spray, alpha isolated and resized locally; not a photographic scan. Used on small oriented branch sprays, not as a whole-tree billboard. Procedural branching, folded broad leaves, sedge/grass geometry and litter authored for this app. Existing bark/ground sources remain as credited above.
Ecological art direction: USDA NRCS Portland Basin Riparian Forest (https://edit.sc.egov.usda.gov/catalogs/esd/002X/AX002X02X008), Washington riparian habitat guidance (https://wdfw.wa.gov/sites/default/files/publications/00029/wdfw00029.pdf), USDA PNW GTR-692 (https://www.fs.usda.gov/pnw/pubs/pnw_gtr692.pdf). This is an imagined ecosystem, not a surveyed botanical reconstruction.

## Source-model tree replacement (supersedes the procedural near/distant trees)
- **Fir Sapling Medium**, Poly Haven, CC0: https://polyhaven.com/a/fir_sapling_medium . Source credits: Rob Tuytel (photography), Rico Cilliers (modeling), verified through https://api.polyhaven.com/info/fir_sapling_medium . Two source wood architectures, photographed twig diffuse/alpha/normal/ARM textures. Wood simplified; foliage reconstructed with source-volume sampling onto compact photographed-sprig cards. Not a complete photogrammetry tree scan.
- **Tree Small 02**, Poly Haven, CC0: https://polyhaven.com/a/tree_small_02 . Source wood structure, branch/trunk maps and photographed leaf atlas/official matching alpha. Broadleaf species is not asserted to be an exact birch specimen. Foliage reconstructed and geometry normalized for the imagined river.
- License: https://polyhaven.com/license (CC0 assets). Download metadata: https://api.polyhaven.com/files/fir_sapling_medium and https://api.polyhaven.com/files/tree_small_02 . No remote runtime requests are required; optimized derivatives are in `real-trees/`.
- Distant impostors are original local renders of those derivatives, not additional stock photographs. Two matched views per tree variant. Near trees use true branched wood and small foliage cards, not whole-tree pictures.
- Meshoptimizer (MIT), used offline for wood simplification: https://github.com/zeux/meshoptimizer . The runtime does not require that build tool.
- Previously generated cedar spray, old canopy and tree atlas remain as legacy source/placement resources but are no longer rendered as trees. They have not been relabeled as photographed/scanned assets.

### Current tree selection — restored original forest
At the user's request the original atlas conifers and generated alpha birch crowns are active again. The source-model replacement and procedural cedar tree experiments above are historical/inactive. `real-trees/` files are retained but no longer requested at startup or used by the active scene/snapshot. Existing original texture credits remain applicable; these original tree images are not claimed as full scans.

## Anatomical hands — LibHand (CC BY 3.0)

The hand surface and photographic skin texture are adapted from the **LibHand 3D Hand Model**, LibHand project / Marin Saric and contributors.
- Source: https://github.com/libhand/libhand/tree/d4e85aea22cd4e591e97befb3a24ab37dcd05664/hand_model
- Model licence: **Creative Commons Attribution 3.0 Unported**, https://creativecommons.org/licenses/by/3.0/
- Original licence notice: `/assets/hands/LICENSE.txt`.
- Changes: posed to a 28 mm paddle shaft; resized/reoriented; moderately simplified; left hand mirrored from the source; texture resized/compressed; subtle normal/roughness maps artistically derived from the photograph (not measured skin maps). Fingers are a continuous imported surface, not the superseded sphere/cylinder construction. The baked closed grip retains wrist/arm animation; it is not live finger tracking.

Only the model/texture are redistributed. LibHand rendering-library code is not used.

## Sleeve fabric
Rough Linen by Poly Haven, CC0: https://polyhaven.com/a/rough_linen
Source maps: https://api.polyhaven.com/files/rough_linen . Runtime files in
`arms/` are resized WebP derivatives; albedo is desaturated and level-adjusted
for jacket tinting. Woven linen detail is an artistic fabric reference, not a
scan of waterproof paddling clothing. Sleeve geometry and pose-driven folds
are authored procedurally for this project.

## Anatomical paddler arms and seated body
MakeHuman Community bundled base mesh (`hm08`), default rig reference/weights,
and young lightskinned male skin texture. Bundled assets are **CC0**, distinct
from the AGPL MakeHuman application code. Copyright holders named in source:
Data Collection AB, Joel Palmius, Jonas Hauquier. The historical material
metadata contains an older AGPL notice; the official 2020 licence clarification
explicitly places bundled meshes/textures under CC0 regardless of acquisition.
- https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md
- https://static.makehumancommunity.org/makehuman/releases/releases_120.html
- https://download.tuxfamily.org/makehuman/assets/1.2/base/skins/textures/young_lightskinned_male_diffuse.png
Runtime crops, canonical arm coordinates, subdivision, seated body posing and
WebP/derived microrelief maps: `tools/prepare_paddler_body.py`.
Sources and hashes: `body/PROVENANCE.json`. No MakeHuman application code is
bundled. Hands remain the separately credited **CC BY 3.0 LibHand** derivative.
User-supplied kayaking photos and the Smilar YouTube video are visual/motion
references only; their pixels/video are not redistributed as runtime assets.

## Retired arm/hand runtime assets
The rejected anatomical arms, hands, skin maps and sleeve runtime assets have
been removed. Earlier arm/hand credits above describe historical work and
retained authoring originals under tools/, not current game downloads. The
CC0 fabric normal now in body/woven-normal.webp remains in use for the seated
clothes. Seated torso/leg geometry and its CC0 attribution remain active.

## Seasonal wildlife recordings and coupled forest wind

The three new clips below total 269,784 bytes. These are real animal recordings,
not oscillator imitations or generated voices. Existing recorded birds, river,
paddle-water and CC BY-SA wind remain in use; the old constant birds bed is removed.

- `audio/crickets.mp3`: **cricket sounds**, syncopika, **CC0**,
  https://opengameart.org/content/cricket-sounds . Original:
  https://opengameart.org/sites/default/files/cricketsounds090613_0.mp3 .
  Backyard recording, species/location not identified by this project. Changes:
  24-second excerpt starting at 12 seconds, mono, 1400–9000 Hz bandpass,
  32 kHz resample, peak normalization, edge fades and MP3 encoding.
- `audio/deer.mp3`: **Elkbellow**, **U.S. Fish and Wildlife Service**, public-domain
  official US federal government recording. Source and status:
  https://commons.wikimedia.org/wiki/File:Elkbellow.ogg . Original FWS reference:
  http://video.fws.gov/sounds/52elkbellow.mp3 . This is specifically an elk/wapiti
  (deer family) bellow, NOT a claim to be a white-tailed deer or a verified animal
  at the fictional coordinates. Changes: mono, 90–4200 Hz bandpass, normalization,
  32 kHz resample, edge fades and MP3. Runtime uses low level, low-pass filtering,
  lateral placement and a small delayed reflection to suggest distance. Sparse
  autumn eligibility is an artistic regional approximation, not a range survey.
- `audio/frogs.mp3`: **wood frog (Rana sylvatica) call**, **USGS Upper Midwest
  Environmental Sciences Center**, public-domain US federal work. The USGS page
  explicitly credits its photographs and sound recordings to USGS UMESC:
  https://www.umesc.usgs.gov/terrestrial/amphibians/armi/frog_calls.html . Original:
  https://www.umesc.usgs.gov/terrestrial/amphibians/armi/frog_calls/woodfrog.wav .
  Changes: first six seconds, mono, 180–6500 Hz bandpass, normalization,
  32 kHz resample, edge fades and MP3. Used for intermittent spring-thaw wetland
  calls rather than a year-round generic tropical frog loop.

No endorsement by USGS, USFWS, source authors or host sites is implied. Preparation
script and exact source/runtime SHA-256 hashes are retained in
`tools/seasonal-audio/prepare.py` and `tools/seasonal-audio/provenance.json`.
Recordings are hosted locally at runtime. Audio audition presets are explicitly
opt-in; natural activity follows the fictional world's sun, season, weather and
habitat, not the user's actual clock or location.

## Opening presentation

- Misty Valley opening landscape: AI-generated illustration created for the game interface, resized and compressed for web delivery.

## Interface typography

- **Cormorant Garamond**, by Christian Thalmann and the Cormorant Project Authors, is used for titles and editorial headings. Source: https://github.com/google/fonts/tree/main/ofl/cormorantgaramond . The bundled variable regular and italic fonts are subset and converted to WOFF2. Copyright 2015 the Cormorant Project Authors. SIL Open Font License 1.1: `fonts/Cormorant-OFL.txt`.
- **Manrope**, by Mikhail Sharanda and the Manrope Project Authors, is used for interface text. Source: https://github.com/google/fonts/tree/main/ofl/manrope . The bundled variable font is subset and converted to WOFF2. Copyright 2018 the Manrope Project Authors. SIL Open Font License 1.1: `fonts/Manrope-OFL.txt`.

The fonts are hosted locally at runtime; unavailable glyphs use system fallback fonts.

## Game icon (2026)
The Misty Valley application icon was AI-generated for this project; the game icon is an illustration, not a gameplay screenshot. The 192-pixel runtime version is `game-icon-192.png`; larger versions are in the project's `release/misty-valley-promo-assets.zip` archive; the original-sized image is encoded losslessly as WebP.

## Cinematic menu type
**Barlow Condensed** by Jeremy Tribby / The Barlow Project Authors, local Latin subset converted to WOFF2, SIL Open Font License 1.1. Source: https://github.com/google/fonts/tree/main/ofl/barlowcondensed ; license: `fonts/Barlow-OFL.txt`.

## GoldRock Studios startup and menu score

- The GoldRock Studios geometric mountain emblem is an original inline vector drawn for this project. It is not a third-party engine or publisher logo.
- The title-menu music is an original, code-generated ambient chord sequence in `src/audio/menuMusic.ts`; it uses four Web Audio oscillators, not a third-party composition or streamed recording. It uses the existing master/mute and a separate saved menu-music level. It fades out when the journey begins.
- The game uses Three.js; the original Three.js license is retained in `src/engine/THREE-LICENSE.txt`. Other artwork, audio, fonts and optional middleware retain the separate credits and licenses listed in this file and their respective license files.


### GoldRock Studios vector identity
The original GoldRock Studios emblem was created for this game. Its outlined wordmark is derived from the locally supplied Manrope font (SIL Open Font License 1.1); see the Manrope license in `assets/fonts/`. No external font is needed to render the SVG.


## Mountain rock texture

`mountain/gray-rocks-color.webp` is derived from **Gray Rocks**, Dimitrios Savva / Poly Haven, CC0 1.0: https://polyhaven.com/a/gray_rocks ; license https://polyhaven.com/license . It was downloaded from Cell_Mode’s Internet Archive collection: https://archive.org/download/Nature_assets_textures/gray_rocks_1k.gltf.zip . Source ZIP verified against Archive metadata: 5,480,801 bytes, MD5 `c93160f10cffe976b41e57eaa9d16866`; extracted 1,024×1,024 diffuse JPEG SHA-256 `4c3b6fada26a9b564ca110ad47bca5921eceefc611d970159ce559c3c50728a0`. Converted locally to 1,024×1,024 WebP quality 90; SHA-256 `f535456f6d4649ade82ac7864c4909f52c07ac40bc6e836d66c4620d79115f2a`. This is a rocky ground photograph adapted to distant mountain shading, not a photographic mountain survey. No source preview model or normal map is used.

## Title-menu recording (streamed)

“birds chirping calm” by zehendrew, original listing: https://pixabay.com/sound-effects/birds-chirping-calm-173695/ . The recording is streamed from the user-supplied Internet Archive item https://archive.org/details/calm_music_202612 . The Archive item labels it CC0, but the original listing identifies the Pixabay Content License, so the CC0 claim is not verified. See https://pixabay.com/service/license-summary/ and the linked full terms. The recording is not bundled or redistributed by this project. Playback requires a network connection to Internet Archive and may use data.
