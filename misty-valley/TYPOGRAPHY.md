# Typography system

Misty Valley Drift uses locally hosted fonts. The 2026 menu update adds **Barlow Condensed** (regular local Latin subset) for the main-menu actions, logo and settings headings; the descriptions below record the earlier two-family system:

- **Cormorant Garamond** for the game title, cinematic display text, editorial headings and loading titles. The bundled regular and true italic faces preserve the existing title's contrast without relying on a synthetic slant.
- **Manrope** for menus, buttons, settings, body copy, captions and HUD labels. Its variable weight supports a consistent hierarchy without adding separate files for every weight.

The three subset WOFF2 files total 225,068 bytes (about 220 KiB). They cover Latin and Latin Extended text plus selected punctuation and symbols; unsupported glyphs use the original system-font fallbacks. Both font families are served from `public/assets/fonts/` with `font-display: swap`, so the interface remains usable if the fonts are slow or unavailable. No font service is contacted at runtime.

Source projects, authors, conversion notes and the SIL Open Font License texts are recorded in `public/assets/CREDITS.md` and `public/assets/fonts/`. The original font files were subset and converted to WOFF2 for delivery. Loading-screen font declarations are included in `index.html` so they work before the main JavaScript; the same declarations in `src/ui/style.css` support the game and standalone fixtures.

## Checks

- `npm run build` and production-preview checks passed; the built loading/bootstrap page loaded the local regular, italic and interface fonts without external requests.
- `node tests/typography/run.mjs`: fonts fully loaded, normal and same-session resume button layouts, settings and field guide at seven sizes from 320 × 480 to 1280 × 720 and 360 × 240; blocked-font fallback remained usable.
- `node tests/loading/fixture.mjs`, `tests/presentation/cinematic.mjs`, `tests/presentation/integration.mjs`, `tests/cinematic-upgrade/game.mjs` and `tests/performance/run.mjs` passed. The full-game checks used Chromium and software WebGL; physical devices and real-device performance were not measured.
- Desktop, phone and short-landscape loading, menu and settings screenshots were inspected after the custom fonts loaded.
