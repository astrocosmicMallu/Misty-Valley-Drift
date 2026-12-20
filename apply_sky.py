from pathlib import Path
p=Path('src/world/atmosphere.ts');s=p.read_text().replace("import type {Node} from 'three/webgpu';", "import type {Node} from 'three/webgpu';\nimport {skyWeather,cloudUV,cloudDensity} from './skyWeather';")
s=s.replace('clock=uniform(0);cloudTexture=cloudNoise();','clock=skyWeather.clock;weather=skyWeather;cloudTexture=skyWeather.noise;')
s=s.replace("import {cloudNoise} from './cloudNoise';\n",'')
s=s.replace("sin, time, uv",'sin, uv')
s=s.replace('const haze=float(1).sub(h).pow(7);','const haze=float(1).sub(h).pow(7).mul(skyWeather.haze);')
s=s.replace('const base=mix(horizon,this.skyHigh,zenith).mul(rayleigh.mul(.12).add(.90));',"const base=mix(horizon,this.skyHigh,zenith).mul(rayleigh.mul(.12).add(.90));\n const duskBand=color('#dd785d').mul(this.twilight).mul(float(1).sub(h).pow(5)).mul(mu.mul(.4).add(.6)).mul(.12);")
a=s.index(' // Two virtual cloud decks');b=s.index(' const pole=',a)
s=s[:a]+''' // World-space virtual layers: low cumulus, mid-level stratus, high cirrus.
 // Density advection and independent domain erosion share one simulation clock.
 const p=cloudUV(cameraPosition,dir,1800,0),q=p;
 const density=cloudDensity(p,0).toVar();
 const forward=cloudDensity(p.add(LIVE_SUN.xz.mul(.024)),0,false);
 const edge=density.sub(forward).mul(3.8).clamp(0,1);
 const horizonFade=smoothstep(.008,.13,h);
 const thickness=density.mul(2.1).mul(skyWeather.thickness);
 const transmittance=thickness.mul(horizonFade).negate().exp();
 const moonUp=moonDirection.y.smoothstep(-.02,.15);
 const shadow=mix(color('#060b16'),mix(color('#6d829b'),color('#9c8889'),warmth.mul(.48)),dayLight);
 const lit=mix(color('#23324e').mul(moonUp.mul(.45).add(.35)),mix(mix(color('#fff8ec'),color('#ffd4a1'),warmth.mul(.6)),color('#efae9c'),this.twilight.mul(.4)),dayLight);
 const silver=mu.max(0).pow(24).mul(edge).mul(.6);
 const cloudColor=mix(shadow,lit,edge.mul(.60).add(float(1).sub(density).mul(.35)).add(.12).clamp(0,1)).add(lit.mul(silver));
 const wisps=cloudDensity(cloudUV(cameraPosition,dir,8500,2),2).toVar();
 const stratus=cloudDensity(cloudUV(cameraPosition,dir,3400,1),1).mul(.78).toVar();
 const n=(q:Node<'vec2'>)=>texture(this.cloudTexture,q).r;
''' +s[b:]
s=s.replace('const twinkle=sin(this.clock.mul(.65).add(hash.mul(600))).mul(.10).add(.90);',"const twinkle=sin(this.clock.mul(.91).add(hash.mul(600))).mul(sin(this.clock.mul(.23).add(hash.mul(143))).mul(.5).add(.5)).mul(float(1).sub(h).mul(.055).add(.015))).add(.95);")
a=s.index(' // Folded auroral');b=s.index('\n this.sky=',a)
s=s[:a]+''' // Emissive sheets sampled as curved magnetic field curtains, not billboards.
 // Longitude-dependent footpoints give naturally vertical, correlated rays;
 // each layer has independent drift, travelling folds and non-periodic erosion.
 const aurP=dir.xz.div(h.add(.055));
 const north=aurP.x.negate(),along=aurP.y,t=this.clock;
 const aurN=(v:Node<'vec2'>)=>texture(this.cloudTexture,v);
 const broad=aurN(vec2(along.mul(.043).add(t.mul(.00071)),t.mul(.00029))).g;
 let aurora=vec3(0);
 for(let layer=0;layer<3;layer++){
 const offset=layer*.43;
 const drift=along.add(t.mul(.019+layer*.004));
 const warp=aurN(vec2(drift.mul(.12).add(layer*.31),t.mul(.0011))).b.sub(.5);
 const bend=sin(drift.mul(1.17).add(offset)).mul(.27)
 .add(sin(drift.mul(3.83).sub(t.mul(.077)).add(offset*4)).mul(.10))
 .add(warp.mul(.40)).add(broad.sub(.5).mul(.32));
 const foot=float(1.35+layer*.72).add(bend).add(h.mul(.18));
 const distance=north.sub(foot);
 const width=float(.065+layer*.022).add(h.mul(.12)).add(auroraActivity.mul(.025));
 const sheet=distance.div(width).pow(2).mul(-1.4).exp();
 const fringe=distance.sub(.105).abs().mul(-13).exp().mul(.12);
 const rayUV=vec2(along.mul(1.7).add(warp.mul(.22)).add(t.mul(.011+layer*.003)),t.mul(.0033).add(layer*.23));
 const rayNoise=aurN(rayUV).a.mul(.65).add(aurN(rayUV.mul(vec2(3.17,.71))).g.mul(.35));
 const fine=sin(along.mul(93).add(warp.mul(11)).add(t.mul(.32)).add(offset)).mul(.5).add(.5).pow(3).mul(.22);
 const rays=rayNoise.smoothstep(.23,.75).pow(1.5).mul(.95).add(.15).add(fine);
 const lower=float(.095+layer*.025).add(warp.mul(.030)).add(sin(drift.mul(2.3)).mul(.017));
 const length=float(.24).add(rayNoise.mul(.24)).add(auroraActivity.mul(.15));
 const vertical=h.smoothstep(lower,lower.add(.035)).mul(float(1).sub(h.smoothstep(lower.add(length.mul(.48)),lower.add(length))));
 const baseEdge=h.sub(lower).div(.034).pow(2).negate().exp();
 const upper=h.sub(lower).div(length).clamp(0,1);
 const green=mix(color('#32ec89'),color('#37bfc9'),upper.smoothstep(.15,.65));
 const tint=mix(green,color('#7152b1'),upper.smoothstep(.47,1)).add(color('#e451a8').mul(baseEdge).mul(auroraActivity.smoothstep(.4,1)).mul(.42)).add(color('#a34360').mul(upper.pow(4)).mul(.16));
 const pulse=sin(t.mul(.13).add(along.mul(.7)).add(offset*3)).mul(.10).add(.90);
 aurora=aurora.add(tint.mul(sheet.add(fringe)).mul(rays).mul(vertical).mul(pulse).mul(1/(1+layer*.65)));
 }
 const dark=nightLight.pow(1.4);
 aurora=aurora.mul(dark).mul(auroraActivity).mul(skyWeather.auroraEnvelope).mul(1.5);
 const clear=base.add(halo).add(duskBand).add(stars).add(lunar).add(lunarHalo).add(aurora);
 const cirrusTransmission=wisps.mul(1.7).add(stratus.mul(2.3)).mul(horizonFade).negate().exp();
 const cirrus=mix(lit.mul(.77),clear,cirrusTransmission);
 const clouds=mix(cloudColor,cirrus,transmittance);
 // All luminous sky phenomena, including the lunar halo, are behind clouds.
 const disk=smoothstep(.999986,.999991,mu).mul(12).mul(transmittance).mul(cirrusTransmission).mul(LIVE_SUN.y.smoothstep(-.015,.015));
 skyMat.colorNode=clouds.add(lit.mul(disk));
''' +s[b:]
s=s.replace('this.clock.value=t;', 'skyWeather.update(t);')
# Keep all terrain outside the sky sphere, but never let camera motion distort its angular sky.
s=s.replace('this.sky.position.set(center(s),0,-s);','this.sky.position.copy(camera.position);')
p.write_text(s)
p=Path('src/engine/journeyLighting.ts');s=p.read_text().replace("import {positionWorld,texture,vec2,uniform}","import {positionWorld,uniform}")
s="import {skyWeather,cloudLightTransmission} from '../world/skyWeather';\n"+s
s=s.replace('private radiance=uniform(new T.Color());','private radiance=uniform(new T.Color());private lunarRadiance=uniform(new T.Color());')
a=s.index(' // Advected solar');b=s.index(' scene.userData.dayNight',a)
s=s[:a]+''' // Shared cloud-plane extinction for direct light, including the moon.
 (sun as T.DirectionalLight & {colorNode:unknown}).colorNode=this.radiance.mul(cloudLightTransmission(positionWorld,atmosphere.sunVector));
 (this.moon as T.DirectionalLight & {colorNode:unknown}).colorNode=this.lunarRadiance.mul(cloudLightTransmission(positionWorld,moonDirection));
'''+s[b:]
s=s.replace('this.distance=s;this.elapsed=elapsed;', 'skyWeather.update(elapsed);this.distance=s;this.elapsed=elapsed;')
s=s.replace('moonRadiance.value.copy(this.moon.color).multiplyScalar(this.moon.intensity);','moonRadiance.value.copy(this.moon.color).multiplyScalar(this.moon.intensity);this.lunarRadiance.value.copy(moonRadiance.value);')
s=s.replace('this.ambient.intensity=.20+day*.585+twilight*.10;',"this.ambient.intensity=(.20+day*.585+twilight*.10)*(1-skyWeather.coverage.value*.19);this.ambient.color.lerp(new T.Color('#adb6c4'),skyWeather.coverage.value*day*.20);")
s=s.replace('this.scene.environmentIntensity=.075+day*.67;', 'this.scene.environmentIntensity=(.075+day*.67)*(1-skyWeather.coverage.value*.30);')
s=s.replace('fog.fogDensity.value=j.fog*(1+gold*sunUp*.22);','fog.fogDensity.value=j.fog*(1+gold*sunUp*.22)*skyWeather.haze.value;')
s=s.replace('fog.heightDensity.value=.0014*j.mist*(1+gold*sunUp*.5);','fog.heightDensity.value=.0014*j.mist*(1+gold*sunUp*.5)*skyWeather.haze.value;')
s=s.replace('this.rays.visibility.value=sunUp*this.sun.intensity/4.2;', 'this.rays.visibility.value=sunUp*this.sun.intensity/4.2*(1-skyWeather.coverage.value*.65);')
s=s.replace("const weather=document.querySelector('.weather small');if(weather)weather.textContent='24-HOUR LIVING SKY';", "const weather=document.querySelector('.weather small');if(weather)weather.textContent=skyWeather.coverage.value>.73?'OVERCAST · LIVING SKY':skyWeather.coverage.value<.24?'CLEAR · LIVING SKY':'CHANGING CLOUDS · LIVING SKY';")
s=s.replace('<small>Aurora is', '<label>Weather <select id="world-weather" aria-label="Weather"><option value="auto">Evolving weather</option><option value="clear">Clear</option><option value="partly">Partly cloudy</option><option value="overcast">Overcast</option></select></label><small>Aurora is')
s=s.replace("panel.querySelector<HTMLInputElement>('#world-hour')!", "panel.querySelector<HTMLSelectElement>('#world-weather')!.onchange=e=>skyWeather.setPreset((e.target as HTMLSelectElement).value as 'auto'|'clear'|'partly'|'overcast');\n panel.querySelector<HTMLInputElement>('#world-hour')!",1)
p.write_text(s)
p=Path('src/world/mountains.ts');s=p.read_text();s="import {skyWeather,cloudLightTransmission} from './skyWeather';\n"+s
s=s.replace('const cloudUV=positionWorld.xz.mul(.00018).add(vec2(time.mul(.00042),time.mul(-.00015)));\n const cloudShade=texture(cloud,cloudUV).r.smoothstep(.46,.67).mul(.24).mul(dayLight);', 'const cloudShade=cloudLightTransmission(positionWorld,LIVE_SUN).oneMinus().mul(.27).mul(dayLight);')
# Mountain mist now uses same simulation time; only import spelling changes, no mist layout changes.
s=s.replace('sin,time,uv','sin,uv');s=s.replace("import type {Assets}","const time=skyWeather.clock;\nimport type {Assets}")
p.write_text(s)
p=Path('src/world/water.ts');s=p.read_text();s="import {cloudLightTransmission} from './skyWeather';\n"+s
s=s.replace('const sunlight=this.solarRadiance.mul(', 'const sunlight=this.solarRadiance.mul(cloudLightTransmission(positionWorld,LIVE_SUN)).mul(')
s=s.replace('const moonlight=moonRadiance.mul(', 'const moonlight=moonRadiance.mul(cloudLightTransmission(positionWorld,moonDirection)).mul(')
p.write_text(s)
