"""Offline build helper, never used by the game. Requires requests.
Downloads only selected CC0 inputs from the user's archive. Set RIVER_ASSET_SOURCE
for the staging directory; delete that directory after prepare.py + build.mjs.
"""
from pathlib import Path
import os, requests, io, zipfile, hashlib
root=Path(os.environ.get('RIVER_ASSET_SOURCE','/home/user/river-assets-source')).resolve()
names=['moss_01_2k','grass_medium_01_2k','weed_plant_02_2k','fern_02_2k','dry_river_pebbles_1k','coast_sand_rocks_02_1k']
meta=requests.get('https://archive.org/metadata/River_assets',timeout=30);meta.raise_for_status();files={f['name']:f for f in meta.json()['files']}
for name in names:
    filename=name+'.gltf.zip'
    response=requests.get('https://archive.org/download/River_assets/'+filename,timeout=120);response.raise_for_status();data=response.content
    expected=files[filename].get('md5')
    if expected and hashlib.md5(data).hexdigest()!=expected:raise ValueError('Checksum mismatch: '+filename)
    target=(root/name).resolve();target.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        for entry in archive.infolist():
            dest=(target/entry.filename).resolve()
            if not dest.is_relative_to(target):raise ValueError('Unsafe archive member')
        archive.extractall(target)
    print(filename,len(data))
