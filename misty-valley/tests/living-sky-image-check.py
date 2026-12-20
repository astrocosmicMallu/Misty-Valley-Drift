"""Run after node tests/living-sky.mjs [--gpu]. Fixed camera motion evidence."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
root=Path(__file__).parent

def image(backend,name):
    return np.asarray(Image.open(root/f'living-sky-{backend}-{name}.png').convert('RGB'),dtype=float)

def compare(a,b):
    diff=np.abs(a-b)
    return {'meanAbsoluteRGB':float(diff.mean()),'pixelsChangedOver3':float((diff.max(axis=2)>3).mean())}

report={'backends':{},'notes':['Motion captures use an identical camera and frozen celestial time.', 'Deformation comparison also has identical wind offsets.', 'Render-call timings are CPU submission times, not hardware frame-rate benchmarks.']}
for backend in ['gl','gpu']:
    stats=json.loads((root/f'living-sky-{backend}-report.json').read_text())
    assert not stats.get('errors') and not stats.get('failure'),stats
    frames={f['name']:f for f in stats['frames']}
    assert frames['day-evolved']['offset']==frames['day-evolved-2']['offset']
    assert frames['day-evolved']['hour']==frames['day-evolved-2']['hour']
    checks={}
    for name,a,b in [('cloudTravel','day-0','day-12'),('cloudDeformationWithFrozenWind','day-evolved','day-evolved-2'),('auroraSixSeconds','aurora-0','aurora-6'),('auroraEighteenSeconds','aurora-0','aurora-18'),('auroraActivity','aurora-18','aurora-off'),('weatherContrast','clear','overcast')]:
        checks[name]=compare(image(backend,a),image(backend,b))
        assert checks[name]['meanAbsoluteRGB']>.15,(backend,name,checks[name])
        assert checks[name]['pixelsChangedOver3']>.005,(backend,name,checks[name])
    # Green/cyan excess is an emission proxy, not a photometric calibration.
    def excess(a):return float(np.maximum(0,(a[:,:,1]+a[:,:,2])*.5-a[:,:,0]).mean())
    clear=excess(image(backend,'aurora-18'));overcast=excess(image(backend,'aurora-overcast'))
    checks['auroraCloudOcclusion']={'clearCyanExcess':clear,'overcastCyanExcess':overcast,'ratio':overcast/max(clear,.001)}
    assert overcast<clear*.65,checks['auroraCloudOcclusion']
    report['backends'][backend]=checks
report['backendParity']={}
for name in ['day-0','aurora-0','overcast','moon']:
    check=compare(image('gl',name),image('gpu',name));report['backendParity'][name]=check
    assert check['meanAbsoluteRGB']<6,(name,check)
(root/'living-sky-image-report.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2));print('PASS image motion, wind-independent deformation, auroral cloud occlusion and backend parity')
