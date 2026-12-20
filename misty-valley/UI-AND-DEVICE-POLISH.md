# UI, controls and device polish

## Interface and settings

The existing menu and in-game controls retain their original actions and graphics choices. The controls drawer, header buttons and touch paddles now use more legible, consistent surfaces and pressed states. The settings panel includes a compact keyboard, touch and gamepad reference, plus the existing persistent gamepad vibration control. The settings toggle and the field-guide toggle update each other and operate the same underlying preference. There is still no separate music slider because the game does not have a separate music bus. Graphics, audio, fullscreen, About, Credits, pause, optional packs and the other existing panels remain available.

Escape now closes an open compact drawer without also opening Pause from the same keystroke. Touch buttons track each held pointer separately and clear on cancellation, lost capture or input reset. Space and Enter can operate a focused paddle control. These changes do not alter boat physics or stroke calculations.

## Performance scope

- Removed live backdrop blurs from the persistent compact controls, touch paddles and the relevant compact drawers, replacing them with opaque-tinted surfaces. This avoids those UI blur effects; game rendering effects and scene graphics are unchanged.
- Refresh the displayed river flow/habitat readouts at most four times per second instead of every frame. Actual river flow, physics, audio and environmental simulation continue to update on their existing paths and timesteps. The diagnostic manual advance still refreshes the display immediately.
- No renderer resolution, shadows, world detail, effects budgets, automatic-quality rules, or manual graphics tiers were reduced. Auto can still adjust quality as before; choose a manual tier if a fixed level is preferred.

## Validation

- `npm run build` passed.
- `tests/ui-polish/run.mjs`: settings and synchronized vibration controls at six sizes from 320 × 480 through 360 × 240, plus pointer cancellation, multi-pointer handling, keyboard operation and input clearing.
- `tests/presentation/integration.mjs`: settings persistence, graphics controls, actual pause, confirmation and menu return, and Escape closes a drawer without also pausing.
- `tests/kayak-touch.mjs`: real emulated multi-touch forward paddling, braking, individual strokes and camera swipe against the full game.
- `tests/compact-ui.mjs`: drawers, preview controls and sky restoration, and top controls at four widths.
- `tests/presentation/layout.mjs`, `tests/performance/run.mjs`, `tests/performance/fish-equality.mjs`, `tests/performance/hull-equality.mjs` passed; the numerical tests reported no differences in their sampled physics/river/fish comparisons.

Tests used Chromium and, for the game, software WebGL plus phone emulation. These changes reduce specific UI and readout work, but no physical-device FPS, GPU, battery or thermal measurements were made, so an across-device performance improvement or absence of regressions cannot be guaranteed. Full-game WebGPU was not verified in this pass.
