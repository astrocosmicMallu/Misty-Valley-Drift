from pathlib import Path
p=Path('src/engine/solar.ts');s=p.read_text();a=s.index('export const SCENE_SOLAR=');b=s.index('\nconst az=',a)
s=s[:a]+"export const SCENE_SOLAR={date:'2026-09-22T07:30:00-07:00',latitude:62,longitude:-125,forwardBearing:90,timezone:'UTC-07:00',...solarPosition(new Date('2026-09-22T07:30:00-07:00'),62,-125)};"+s[b:];p.write_text(s)
p=Path('src/world/atmosphere.ts');s=p.read_text();s="import {skyPhenomena} from './skyPhenomena';\nimport {atmosphericRadiance,circumhorizontalRadiance} from './phenomenaShader';\n"+s
s=s.replace('sidereal=uniform(0);','phenomena=skyPhenomena;sidereal=uniform(0);')
s=s.replace('const pole=vec3(-.664,.748,0)', 'const pole=vec3(-Math.cos(SCENE_SOLAR.latitude*Math.PI/180),Math.sin(SCENE_SOLAR.latitude*Math.PI/180),0)')
s=s.replace('SUN_DIRECTION,LIVE_SUN}', 'SUN_DIRECTION,LIVE_SUN,SCENE_SOLAR}')
s=s.replace('.add(auroraActivity.mul(.17))','.add(skyPhenomena.aurora.mul(.17))').replace('auroraActivity.smoothstep(.4,1)', 'skyPhenomena.aurora.smoothstep(.4,1)')
s=s.replace('.mul(auroraActivity).mul(skyWeather.auroraEnvelope)', '.mul(skyPhenomena.aurora).mul(skyWeather.auroraEnvelope)')
s=s.replace("color('#a34360').mul(upper.pow(4)).mul(.16)","color('#a34360').mul(upper.pow(3)).mul(skyPhenomena.aurora.smoothstep(.55,1)).mul(.4)")
s=s.replace('.add(lunarHalo).add(aurora);','.add(lunarHalo).add(aurora).add(atmosphericRadiance(dir));')
s=s.replace('const cirrus=mix(lit.mul(.77),clear,cirrusTransmission);','const cirrus=mix(lit.mul(.77),clear,cirrusTransmission).add(circumhorizontalRadiance(dir,wisps));')
s=s.replace('skyWeather.update(t);(this.mist', 'skyWeather.update(t);skyPhenomena.updateSources(camera.position);(this.mist')
p.write_text(s)
p=Path('src/engine/journeyLighting.ts');s=p.read_text();s="import {skyPhenomena} from '../world/skyPhenomena';\n"+s
s=s.replace('chapter=journeyAt(0);',"sceneDate='2026-09-22';chapter=journeyAt(0);")
s=s.replace(' setCycleMinutes(minutes:number)'," setDate(iso:string){if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(iso)||!Number.isFinite(Date.parse(iso)))return;this.sceneDate=iso;this.startHour=this.hour;this.anchor=this.elapsed;this.update(this.distance,this.elapsed)}\n setCycleMinutes(minutes:number)")
s=s.replace('new Date(Date.UTC(2026,8,22,7)+unwrapped*3600000)',"new Date(Date.parse(this.sceneDate+'T07:00:00Z')+unwrapped*3600000)")
s=s.replace('this.atmosphere.moonPhase=phase;', 'this.atmosphere.moonPhase=phase;\n skyPhenomena.update(elapsed,date,SCENE_SOLAR.latitude,SCENE_SOLAR.longitude,elevation,Math.asin(moonDirection.value.y)*180/Math.PI,phase,auroraActivity.value);')
s=s.replace("this.ambient.color.lerp(new T.Color('#adb6c4'),skyWeather.coverage.value*day*.20);", "this.ambient.color.lerp(new T.Color('#adb6c4'),skyWeather.coverage.value*day*.20);this.ambient.color.lerp(skyPhenomena.auroralTint.value,skyPhenomena.auroralLight.value*.08);this.ambient.intensity+=skyPhenomena.auroralLight.value*.025;")
s=s.replace("this.environmentTint.value.set('#536b9a').lerp(new T.Color('#e0ecff'),day).lerp(new T.Color('#ffb4a0'),twilight*.45);", "this.environmentTint.value.set('#536b9a').lerp(new T.Color('#e0ecff'),day).lerp(new T.Color('#ffb4a0'),twilight*.45).lerp(skyPhenomena.auroralTint.value,skyPhenomena.auroralLight.value*.08);")
s=s.replace('PDT`','UTC−7`')
s=s.replace('<label>Time of day', '<label>Season / date <input id="world-date" aria-label="Scene date" type="date" value="2026-09-22"></label><label>Time of day')
s=s.replace('<small>Aurora is an artistic geomagnetic-activity setting; visible only under dark skies.</small>', '<small>62°N · northern mountain wilderness. Aurora activity sets the ceiling, not a guaranteed display. Rare discoveries depend on season and weather.</small>')
s=s.replace("panel.querySelector<HTMLSelectElement>('#world-weather')", "panel.querySelector<HTMLInputElement>('#world-date')!.onchange=e=>this.setDate((e.target as HTMLInputElement).value);\n panel.querySelector<HTMLSelectElement>('#world-weather')",1)
p.write_text(s)
p=Path('src/world/mountains.ts');s=p.read_text();s="import {skyPhenomena} from './skyPhenomena';\n"+s
needle='surface=surface.mul(terrainLight.mul(.46).add(.54)).mul(cloudShade.oneMinus());'
s=s.replace(needle,needle+'''
 // Secondary twilight illumination, strongest on exposed high snowy ridges;
 // not emissive whole-mountain paint. Local horizon still suppresses valleys.
 const summit=q.y.smoothstep(c.height*.42,c.height*.86);
 const orientation=normalLocal.xz.dot(LIVE_SUN.xz.normalize()).mul(.5).add(.5).clamp(0,1);
 const alpine=skyPhenomena.alpenglow.mul(summit).mul(orientation.mul(.7).add(.3)).mul(cloudShade.oneMinus());
 surface=surface.add(mix(color('#bf6659'),color('#edaa80'),LIVE_SUN.y.smoothstep(-.04,.045)).mul(alpine).mul(hab.x.mul(.45).add(.22)));
 surface=surface.add(skyPhenomena.auroralTint.mul(skyPhenomena.auroralLight).mul(summit.mul(.4).add(.15)).mul(hab.x.mul(.75).add(.08)).mul(.035));''')
p.write_text(s)
p=Path('src/world/water.ts');s=p.read_text();s="import {CalmWaterField} from './calmWater';\n"+s
s=s.replace('local:LocalWater;', 'calm=new CalmWaterField();calmOrigin=uniform(new THREE.Vector2());local:LocalWater;')
s=s.replace('const microStrength=float(1).sub(localFoam.mul(.30));', '''const calmUV=wp.sub(this.calmOrigin).div(vec2(48,96));
 const calmBorder=calmUV.x.smoothstep(0,.06).mul(calmUV.y.smoothstep(0,.06)).mul(calmUV.x.oneMinus().smoothstep(0,.06)).mul(calmUV.y.oneMinus().smoothstep(0,.06));
 const shelter=texture(this.calm.texture,calmUV.clamp(0,1)).r.mul(calmBorder).mul(localFoam.oneMinus());
 const microStrength=float(1).sub(localFoam.mul(.30)).mul(shelter.mul(-.88).add(1));''')
s=s.replace('localFoam.mul(.09).add(.18)', 'localFoam.mul(.09).add(mix(float(.18),float(.045),shelter))')
s=s.replace('if(obstacles)this.obstacles=obstacles;this.local.update', 'if(obstacles)this.obstacles=obstacles;this.calm.update(x,s,t);this.calmOrigin.value.copy(this.calm.origin);this.local.update')
p.write_text(s)
p=Path('src/ui/style.css');s=p.read_text();s+='\n/* Keep seasonal controls scrollable on short/touch viewports. */\n#world-time>div{max-height:calc(100dvh - 185px);overflow-y:auto}#world-date{max-width:120px;background:#182d37;color:#eee;border:1px solid #ffffff38;border-radius:3px;font:10px Arial}\n';p.write_text(s)
