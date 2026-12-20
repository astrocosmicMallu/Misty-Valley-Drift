# Wind-driven forest and seasonal recorded wildlife

## Use

Start the river normally to unlock browser audio; headphones are recommended.
The existing sound button still mutes/unmutes the whole mix. The world’s Living
sky hour/date/weather drive natural activity, NOT the user's real-world location
or clock. The accelerated day/night cycle does not accelerate audio call rates.

Open **Field guide → Wind & wildlife sound** for labelled audio-only auditions:
Dawn, quieter noon, sunset, warm summer night, spring wood frogs, or distant autumn
elk. Choose **Return to natural** when finished. These presets do not change the
world's date, weather, sky or physics. The recordings start immediately for the
cricket/frog/deer auditions; bird activity still uses intermittent scheduling.

In the default cold northern early-autumn world, do not expect a tropical frog
chorus or continuous summer crickets. Set a suitable season/hour in Living sky,
or use the explicit audio auditions.

## Existing systems improved, not duplicated

- Original conifers, birch crowns and flexible upper birch trunks, near-bank
  shrubs and sedges, grass/ferns, and optional riverbank foliage use one shared
  direction/strength field derived from the existing weather wind.
- Travelling world-space gust envelopes produce different responses across the
  forest. Height-squared bending pins plant bases; smaller crown/tip flutter
  prevents rigid whole-tree rocking. Calm wind removes shader displacement.
- Wind/rustling recording gain follows the gust sampled near the kayak, with
  smoothed gain changes. The existing cloud/weather wind remains authoritative.
- No new tree populations, per-frame instance-matrix updates, geometry buffers,
  gameplay wind force, water shader or kayak handling changes were introduced.
- Existing constant bird ambience was removed. Recorded bird passages now use
  independent near/middle/far scheduling, quiet gaps, variable stereo positions,
  distance filtering, and activity-dependent call frequency and level.
- Dawn/dusk have substantially greater bird activity than noon. Strong wind and
  severe cold suppress activity; daytime birds cease at night.
- Crickets use occasional 10–18-second recorded bouts with gaps, favouring warm
  summer nights. Wood frogs use short, occasional spring-thaw wetland calls.
  Deer-family audio is specifically a sparse autumn elk/wapiti bellow, not a
  continuous forest roar or a claim of a white-tailed deer at these coordinates.
- Every species has its own eligibility, random hazard and cooldown. Activity
  decreases fade active wildlife buses rather than abruptly cutting them. No
  more than one active added wildlife source per category is allowed. Existing
  master limiter, mute, suspension, river and paddle-contact audio remain intact.
- Distant calls use quieter levels, low-pass filtering, lateral placement and a
  small filtered delayed reflection. This is an acoustic approximation, not
  full ray-traced sound propagation or a geographically verified species survey.

## Files and payload

`src/world/forestWind.ts`: shared CPU/GPU gust field and vertex deformation.
`src/audio/wildlifeModel.ts`: pure eligibility/activity model.
`src/audio/soundscape.ts`: existing recorded-audio scheduler and new wildlife.
Existing landscape/birch/riparian/optional-pack shaders and main update wiring
were updated in place. Field-guide auditions are secondary expandable controls.

Added local MP3 payload: **269,784 bytes** (~263 KiB): crickets 174,528; elk 46,836;
wood frogs 48,420. Recordings are fetched on sound unlock, not remotely streamed.
No AI sound generation, speech synthesis or oscillator animal imitations.

Sources:
- Crickets: syncopika backyard recording, OpenGameArt, CC0.
- Elk: US Fish and Wildlife Service official recording, public domain.
- Wood frog: USGS Upper Midwest Environmental Sciences Center, public domain.

Full source URLs, authors, processing, hashes and build script are in
`public/assets/CREDITS.md` and `tools/seasonal-audio/`. The pre-existing wind audio
retains its separate Gregor Quendel / CC BY-SA 4.0 attribution.

## Validation

- TypeScript and production build pass.
- `tests/wind-wildlife.mjs`: full app initialization, eligibility/rate comparisons
  for dawn/noon/dusk/night, cold and winter suppression, spring frogs, autumn elk,
  canyon/strong-wind suppression; spatial/temporal gust variation; zero-wind
  strength; decoded non-silent bird/cricket/frog/elk buffers; individual audition
  events; audio suspension. Report has no runtime errors.
- `tests/nature-shader.mjs` on WebGL2 and `--gpu` WebGPU: real GPU target readback
  of an isolated instanced wind-deformation fixture at two phases. Both report
  **688 changed pixels** with no shader/runtime errors. Cone probes test the
  shader, not forest-art realism.
- `tests/studio-tactile.mjs`: existing camera/focus/lighting and kayak contact,
  collision, foam/spray, audio-event and mocked gamepad checks pass with no errors.
- `tests/optional-pack-guard.mjs`: stable, sustained slow, 2 FPS and installation
  cases pass.
- Full-world software-renderer screenshot readback exceeded the sandbox budget;
  it was stopped. The isolated shader and full-app audio/model tests were then
  run separately. No hardware FPS claim, subjective listening validation, exact
  species-location claim or comprehensive final forest image comparison is made.

Re-run sequentially with the existing Vite server at port 5173:

```sh
npm run build
node tests/nature-shader.mjs
node tests/nature-shader.mjs --gpu
node tests/wind-wildlife.mjs
node tests/studio-tactile.mjs
node tests/optional-pack-guard.mjs
```
