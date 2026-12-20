# Kayak mechanics and seated paddler upgrade

**Hand visual update:** the initial primitive hand construction described by early captures was replaced with the photographic anatomical asset in [HAND_ASSET_UPGRADE.md](HAND_ASSET_UPGRADE.md). Mechanics and IK remain unchanged. The later asset adds texture cost; the original 64-texture count below is a historical measurement.

## Audit and preservation

Inspected the existing boat model, paddle animation, fixed-step input/physics loop, four-probe buoyancy, local water solver, current model, collision records, camera, audio and Studio conversion before editing. Retained the original 4.45 m cedar kayak, 2.24 m carbon paddle, existing water/reflection/refraction/surface solver, controls, audio assets, day/night cycle and Studio boat traversal. No replacement forest, mountains, terrain or downloaded assets.

Previously, forward force came from a timed sinusoidal drive regardless of wetness, lateral current directly translated the hull, heading had an artificial ±0.95-radian limit and obstacle contact used one small cockpit circle. The changes below upgrade those mechanisms rather than layering an independent kayak controller on top.

## Mechanics

### Actual blade forces

`Kayak.step` is still called by the existing 60 Hz fixed-step loop. The catch, draw, extraction and recovery trajectory supplies the same transformed paddle vertices used for rendering and water events. Three span samples estimate blade immersion against the live displaced surface, rejecting exposed ground, riverbed penetration and solid obstacle interiors. A finite-difference world-space blade velocity, relative to local current, drives quadratic normal pressure and lower tangential resistance. Coefficient corresponds approximately to water density 1000 kg/m³, blade area 0.055 m² and drag coefficient 1.15. Partial immersion and a modest turbulence/aeration factor reduce effectiveness. Force and torque are bounded for stability; these coefficients are approximations, not a calibrated sports-science model.

There is no timed forward-force envelope. Dry strokes produce no drive. Blade reaction supplies translation, yaw torque, and limited vertical/roll loading. Faster paths produce greater drag reaction; Shift increases cadence, and analogue trigger effort varies it. The shaft feathers around its own local axis rather than twisting the whole paddle along an incorrect Euler axis. S uses a reversed actual stroke path, decelerating then backing the kayak through water; an in-progress stroke normally completes before the next input-selected stroke begins.

### Hull and current

Horizontal velocity is stored in world coordinates; hull-aligned forward and sideways motion are measured, not imposed. Linear/quadratic forward drag acts relative to current. Separate bow/stern cross-flow resistance creates sideslip drag and yaw from current shear. Angular inertia and hydrodynamic damping replace instant steering and centreline-heading assistance. There is no artificial forward-facing heading limit; the hull can face and travel upstream. No-input drifting emerges from drag rather than a direct lateral-position increment.

The existing position-dependent bend/eddy/obstacle field remains an authored bounded kinematic approximation, not CFD. Chute velocity was increased within its existing 2.4 m/s cap. No global uniformly turbulent water was added.

### Contacts

`hullContacts.ts` uses ten overlapping variable-width sections along the actual hull extent, including the bow, instead of a cockpit-only circle. Four contact-projection iterations handle static obstacle and bank overlap. Closing point velocity includes yaw; finite mass/inertia, low restitution and Coulomb-limited friction produce deceleration, angular deflection and scraping. Rock/log/bank reactions have separate contact material settings and shared event cooldowns. This is a discrete multi-section hull proxy, not continuous mesh collision detection or a full rigid-body engine. Extremely narrow impossible gaps or pathological overlapping obstacles are not guaranteed solvable.

E / PUSH remains the existing reach-gated assisted push-off control, upgraded from position teleportation to a bounded velocity impulse. It is not an independently simulated paddle-versus-rock contact constraint, and its special brace does not yet aim the visible blade at the support point. No claim is made that this assist follows the same blade hydrodynamics as ordinary strokes.

### Rapids and buoyancy

The existing local water field now expresses stronger, still bounded flow-energy-dependent medium waves in chutes/wakes. These are visible displaced water, with matching local gradients, caustic sampling and frozen surface conversion—not camera-only oscillation. Buoyancy samples more of the actual local displacement while retaining long-wave filtering to avoid micro-wave jitter. Blade lift/roll reactions load the four-probe spring body. Pitch/roll limits damp angular velocity to avoid integrating against hard stops.

A rising-water/clearance test at the bow emits limited hull-slap spray, sound and local disturbance in chutes. Existing wake/foam pools remain bounded. Rapids are more demanding because of current shear, actual blade wetness, wave motion and sideslip; no hidden difficulty-based force multiplier or scripted forced crash was introduced. This remains a mountain-river touring simulation, not calibrated Class V whitewater, capsize/rescue or a hydraulic-jump solver.

## Visible paddler and camera

`paddler.ts` now adds two continuous photo-textured anatomical hand surfaces, adapted from the licensed LibHand model, plus wet-weather sleeves/cuffs. They replace the initial primitive construction. This is not a newly captured skin scan, motion capture or a full-body skinned character. They live in world space, receive day/night lighting and appear in the existing Studio boat traversal. See HAND_ASSET_UPGRADE.md for provenance and current costs.

Hands stay at fixed shaft grip positions, allowing controlled wrist counter-rotation around the round shaft during feathering. Before pressure is evaluated, grip-reach constraints adjust the actual paddle pose to reachable arm lengths. Two-bone inverse kinematics then positions elbows/upper arms/forearms. There is no separate camera-locked paddle or disconnected propulsion animation. Lower hand visibility naturally varies with stroke side and view direction; the normal field of view is modestly widened to 66 degrees and seated gaze lowered slightly.

Camera motion comes from existing buoyant pitch/roll plus small stroke lean and damped impact response. No perpetual random camera shake was added. The hand rig remains fixed to the kayak/paddle while the player looks independently. River-life view, Studio, reset, photo and mouse/touch look remain available.

## Audio, feedback and controls

- Entry/extraction sounds and spray use actual blade crossings and relative blade speed.
- Hull-water loop follows relative water speed, not just ground speed; river intensity responds to turbulence.
- Material-dependent impact and short scraping events use actual contacts.
- Bow slaps emit recorded-water accents and existing spray/ripple feedback.
- Existing optional gamepad rumble, mute/unlock, field recordings and audio credits remain. Impact/scrape components are synthesized; paddle accents still use the existing edited water recording, not a new claimed location-specific paddle recording.
- W / ↑ or both touch paddles: alternate forward strokes.
- A / D or arrows: the existing directional stroke mappings; individual touch paddles act on their labelled sides.
- S / ↓ / touch brake: back-paddle, braking then reversing.
- Shift: stronger/faster cadence. Analogue triggers vary effort.
- E / PUSH: assisted push clear near a bank/obstacle.
- Gamepad stick steering selects a physical side stroke; it no longer adds yaw without a blade stroke.

Two effect-control persistence issues discovered during integration were repaired: user shaft visibility and caustic strength are now separate multipliers from the celestial-lighting factors, so subsequent time updates do not overwrite the slider setting.

## Cost and limits

The hands/arms add a small static set of meshes/materials and bounded IK math; there is no per-stroke geometry allocation or new external texture download. Sampled scene geometry count rose from 51 to 60; texture count stayed at 64. More player geometry is also drawn in shadows/reflections, so identical FPS is not claimed. Resource-count checks do not establish real-device frame pacing, battery usage or subjective comfort. Native WebGPU tests use software GPU rendering here, not a hardware-GPU benchmark. Physical controller feel, actual phone performance, subjective audio quality and human-scale ergonomics still need real-world playtesting.

## Verification

- `npm run build`: TypeScript and production bundle.
- `node tests/kayak-physics.mjs`: isolated blade-force, reverse, steering, drift and hull contact tests, using a lightweight no-render runner.
- `node tests/kayak-render.mjs --gpu`: native WebGPU canvas-to-GPU-buffer readback of actual strokes at noon and midnight.
- `node tests/kayak-render.mjs`: WebGL rendered stroke frames at noon and midnight.

See generated `tests/kayak-*-report.json` files for measured results and errors; no blanket claim is made that every historical test/export timeout is resolved by this upgrade.

### Completed results

- Build passed. Native WebGPU GPU-buffer readbacks and WebGL renders of actual strokes at noon/midnight passed with no captured shader/JS errors; daytime and nighttime images were inspected.
- Controlled eight-second test: normal strokes travelled about 3.2 m, stronger/faster strokes 4.2 m, dry strokes 0 m, and reverse strokes about -4.1 m. These isolate mechanics with still water; they are not real-world calibration measurements.
- Controlled 2 m/s coast slowed to 1.98 m/s after one step, 1.29 after one second and 0.118 after ten seconds. Opposite stroke sides turn oppositely; forward plus a directional stroke also steers.
- Five simulated minutes with active strokes and authored currents remained finite; sampled maximum speed was about 2.46 m/s, maximum arm-segment length error below 4e-16 m and fixed grip-position error 0. This is a no-render numerical soak, not five real minutes at hardware frame rate.
- In the sampled eight-second local-water cases, calmer hull-height range was about 3.1 cm, versus 6.2 cm in the chute; the chute emitted two bow slaps and the calmer case none.
- Rock/log contacts produced impact reactions and left a positive hull-proxy clearance in isolated tests.
- Regression checks passed for actual audio contacts, impact materials, push-off, mocked gamepad requests, Studio UI/focus/camera restoration and two frozen hand meshes in a converted Studio scene. No newly rendered path-traced still is claimed.
- Actual browser multitouch events at phone viewport size verified simultaneous paddles, release, reverse, single-side strokes and swipe look. Existing mobile Studio touch open/close also passed; these are emulated touch events, not a physical-phone test.
- Water slope/stability/decay/reset/current-bound tests passed after integration.
- User shaft/caustic multipliers persisted across live updates, including zero visibility.
