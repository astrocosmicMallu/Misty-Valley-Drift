#!/usr/bin/env python3
"""Explicitly restore the retired, offline-only MakeHuman skin source.

No game code uses this. Downloads only when this tool is run by the user.
"""
import argparse
import hashlib
import io
import json
import pathlib
import urllib.request
from PIL import Image

root = pathlib.Path(__file__).resolve().parents[1]
source = root / 'tools/body-source'
meta = json.loads((source / 'skin-source-checksums.json').read_text())
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--input', type=pathlib.Path, help='Use an existing original PNG rather than download it')
parser.add_argument('--output', type=pathlib.Path, default=source / 'skin-source.webp')
args = parser.parse_args()
if args.output.exists():
    raise SystemExit(f'Refusing to overwrite {args.output}')
if args.input:
    data = args.input.read_bytes()
else:
    with urllib.request.urlopen(meta['original_source'], timeout=60) as response:
        data = response.read(meta['original_png_bytes'] + 1)
if len(data) != meta['original_png_bytes'] or hashlib.sha256(data).hexdigest() != meta['original_png_sha256']:
    raise SystemExit('Source download failed its original size/SHA-256 verification.')
image = Image.open(io.BytesIO(data)).convert('RGB')
if list(image.size) != meta['dimensions'] or hashlib.sha256(image.tobytes()).hexdigest() != meta['rgb_pixel_sha256']:
    raise SystemExit('Decoded source pixels failed verification.')
output = io.BytesIO()
image.save(output, format='WEBP', lossless=True, quality=100, method=6, exact=True)
with Image.open(io.BytesIO(output.getvalue())) as check:
    check = check.convert('RGB')
    if hashlib.sha256(check.tobytes()).hexdigest() != meta['rgb_pixel_sha256']:
        raise SystemExit('Restored image pixels failed verification.')
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_bytes(output.getvalue())
print(f'Restored {args.output} with verified identical RGB pixels.')
