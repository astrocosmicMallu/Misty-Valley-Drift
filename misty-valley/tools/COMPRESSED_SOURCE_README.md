# Losslessly compressed offline source assets

The original MakeHuman mesh, rig and weight sources in `body-source` and the source star catalog are stored as gzip files to save workspace space. They are not game runtime assets. The preparation scripts read the gzip files directly. To recover an original file byte-for-byte, use `gzip -dk path/to/file.gz`.

SHA-256 values of the uncompressed MakeHuman files are in `public/assets/body/PROVENANCE.json`; all original sizes and hashes are in `tools/compressed-source-checksums.json`. No in-game textures, geometry, settings or optional packs were altered.

## Archived experimental forest

The rejected `real-trees` experiment is not imported by the current game. Its historical archive was removed at the user's request to save workspace space. The current forest and the optional dense-forest pack are unaffected. The experimental assets are no longer available locally for historical tests or rebaking.

## Offline skin source

The retired skin generator source (`body-source/skin-source.webp`) is not stored locally; the current game does not use it. To restore it only when needed, run `python3 tools/restore-retired-skin.py`. This explicitly downloads the original CC0 MakeHuman PNG, checks its size and SHA-256, verifies the RGB pixel checksum, and creates a pixel-identical lossless WebP for `prepare_paddler_body.py`. This requires network access only for the offline restoration tool; the game never fetches it. The URL and checksums remain in `body-source/skin-source-checksums.json` and `public/assets/body/PROVENANCE.json`. Upstream availability is not guaranteed.

## Historical test reports and reference screenshots

Eighty-six previous generated `tests/*report*.json` outputs are stored byte-for-byte in `tests/archive/previous-test-reports.tar.xz`. They are not runtime assets; tests can create fresh reports normally. Reports read by the living-sky image checker, and before/baseline files, remain in place. To inspect or restore the archived reports without overwriting newer results:

```sh
tar -tJf tests/archive/previous-test-reports.tar.xz
tar --skip-old-files -xJf tests/archive/previous-test-reports.tar.xz
```

Six historical PNG reference screenshots were losslessly recompressed. Their dimensions, color mode and all decoded pixel bytes were verified identical; they are not used by game rendering.
