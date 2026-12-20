# Environmental background replacement

The existing project had one image-based UI landscape (`public/assets/valley-opening.webp`) used by three screens. It has been retained, but those screens now use separate, locally served images derived from the uploaded PNGs:

| Existing screen | Uploaded source | Optimized game asset |
| --- | --- | --- |
| Main menu | `N3.png` — forest river and kayak | `public/assets/backgrounds/forest-river-menu.webp` |
| Loading screen | `N.png` — waterfall valley | `public/assets/backgrounds/waterfall-loading.webp` |
| Cinematic opening | `N1.png` — alpine lake and kayak | `public/assets/backgrounds/alpine-lake-intro.webp` |

The reference images remain in `/home/user/uploads/` as pixel-identical lossless WebP files (`N.webp`, `N1.webp`, `N2.webp` and `N3.webp`). The original PNG encodings were removed to reduce workspace usage; original file and decoded-pixel hashes are recorded in `LOSSLESS-REFERENCES.json`. The game assets are 1344 × 756 WebP copies encoded at quality 94; their total is about 1.23 MiB. `N2.png` was not assigned because the other existing screens use solid-color interface panels or the live 3D game world rather than image backgrounds; no new screen or decorative background was invented. The old opening asset was not deleted.

Existing gradients, text, buttons, styles, transitions, loading progress, gameplay and navigation remain unchanged. CSS `cover` maintains image proportions; focal positions are adjusted to retain the scenery on narrow screens, although some horizontal cropping is unavoidable in portrait orientations.

## Checks

- `npm run build`; production preview returned all three images as WebP, and its loading screen referenced the correct file.
- `node tests/backgrounds/screens.mjs`: image decoding, correct screen mapping, visible menu controls and About navigation across six desktop, tablet, portrait and landscape sizes; cinematic image and Skip.
- `node tests/loading/fixture.mjs`, `node tests/loading/bootstrap.mjs`, `node tests/presentation/layout.mjs`, `node tests/presentation/cinematic.mjs`: loading, responsive layouts, existing progress, errors and intro controls.
- `node tests/presentation/integration.mjs`, `node tests/loading/game.mjs`: full-game mobile menu, settings, pause/resume, and real loading/error flow in Chromium/SwiftShader.
- Desktop and phone-sized screenshots of each screen were inspected. Physical devices were not tested.
