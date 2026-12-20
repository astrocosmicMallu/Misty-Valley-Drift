# Compact interface and sky controls

## Changes
- Three persistent top entries: Sky, Phenomena, Controls. Controls unfolds existing buttons rather than duplicating their handlers: river life, Studio, photo, sound, quality, restart and field guide.
- Secondary hints and decorative labels fade five seconds after readiness or starting. Journey distance/speed, clock, essential touch paddles and the primary welcome/start action remain available.
- Drawers support close buttons, Escape, outside clicks and mutual exclusion; interactive targets are at least 44px high. Reduced-motion preferences disable the unfold animation. Existing sky tabs, optional resources and keyboard shortcuts remain available.
- Mouse/drag look now permits looking high into the sky and turning farther around. Preview aiming restores the previous look, river-life view and FOV on return.
- Phenomena provides ten explicit previews: aurora, noctilucent clouds, nacreous clouds, light pillar, Belt of Venus, airglow, alpenglow, ice halo/sun dogs, corona, zodiacal light. Previews bypass occurrence probability; they are labelled and remain active until Return to natural is selected. A persistent return badge prevents a hidden preview mode. Previous date/hour/celestial pause/weather settings are restored. No precipitation/storm effects or geographically impossible arcs were fabricated.
- Existing cloud advection was already implemented, but its simulation clock advanced by at most .05 seconds per frame. Slow devices therefore made motion hard to see. Normal rendering now supplies independent wall-time-based weather progression (pauses while hidden or in Studio; long interruptions capped at ten seconds per frame). Physics retains its fixed-step/capped integration. Deterministic test mode retains explicit time inputs.
- Cloud motion slider: .25–12x, default 3x for visible drift. 1x represents original natural drift. Motion time is integrated continuously, so changing speed does not jump cloud offsets. Shared sky, water reflection and cloud-shadow sampling use the same evolving field. This is the existing layered procedural cloud renderer, not a new volumetric weather solver.

## Validation
- Production TypeScript/Vite build passes.
- `tests/compact-ui.mjs` passes with no captured page/console errors: existing button uniqueness, drawer/Escape behavior, ten persistent previews, sky-setting restoration, timed hint fading, adjustable cloud displacement and top-control layout bounds at 320/390/800/1280px.
- `tests/compact-ui-report.json` records results. An additional browser-compositor screenshot attempt timed out under software rendering; it is not counted as visual validation. No hardware frame-rate claim is made.
- Runtime server remains on port 5173. No new downloads or external services.
