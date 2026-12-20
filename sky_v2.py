from pathlib import Path
p=Path('src/engine/setup.ts');s=p.read_text().replace(" const scans=await", " await Promise.all(['moon-lroc.jpg','milkyway-nasa.webp','stars-catalog.webp'].map(async name=>{const t=await loader.loadAsync('/assets/sky/'+name);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;assets[name]=t}));\n const scans=await");p.write_text(s)
p=Path('src/main.ts');s=p.read_text().replace('new Atmosphere(scene)','new Atmosphere(scene,assets)');s=s.replace('camera.fov=66;camera.updateProjectionMatrix();const yaw=', 'camera.fov=32;camera.updateProjectionMatrix();const yaw=');p.write_text(s)
p=Path('src/world/atmosphere.ts');s=p.read_text().replace('Fn, If }','Fn, If, atan2, asin }');s=s.replace('phenomena=skyPhenomena;', 'bodyScale=uniform(2.2);nightExposure=uniform(1.7);auroraPlacement=uniform(new THREE.Vector2((skyWeather.seed%1009)/1009*1.1-.55,(skyWeather.seed%307)/307));\n phenomena=skyPhenomena;');s=s.replace('constructor(scene:THREE.Scene){','constructor(scene:THREE.Scene,assets:Record<string,THREE.Texture>){')
a=s.index(' const pole=');b=s.index(' // Angular lunar surface',a)
s=s[:a]+''' // Horizontal -> equatorial frame, with NASA maps centered at RA 0, increasing left.
 const latitude=SCENE_SOLAR.latitude*Math.PI/180,declination=asin(dir.y.mul(Math.sin(latitude)).sub(dir.x.mul(Math.cos(latitude))).clamp(-1,1));
 const hourAngle=atan2(dir.z,dir.y.mul(Math.cos(latitude)).add(dir.x.mul(Math.sin(latitude))));
 const rightAscension=this.sidereal.sub(hourAngle),catalogUV=vec2(float(.5).sub(rightAscension.div(Math.PI*2)).fract(),declination.div(Math.PI).add(.5));
 const moonWash=lunarIllumination.mul(moonUp).mul(.85),darkAdapt=nightLight.pow(2).mul(float(1).sub(moonWash));
 const starTex=texture(assets['stars-catalog.webp'],catalogUV).rgb;
 const scintillation=sin(this.clock.mul(1.7).add(rightAscension.mul(431))).mul(sin(this.clock.mul(.73).add(declination.mul(991)))).mul(float(1).sub(h).pow(2).mul(.13).add(.015)).add(1);
 const stars=starTex.mul(5).mul(scintillation).mul(darkAdapt).mul(h.smoothstep(.005,.14)).mul(this.nightExposure);
 const milkyWay=texture(assets['milkyway-nasa.webp'],catalogUV).rgb.mul(darkAdapt.pow(2)).mul(h.smoothstep(.005,.20)).mul(.65).mul(this.nightExposure);
'''+s[b:]
s=s.replace('mr=.00465*1.65','mr=this.bodyScale.mul(.00465)')
s=s.replace(' const craters=n(tangent.xz.mul(.7).add(.31)).mul(.35).add(.65);\n const lunar=color', ''' const moonEast=vec3(0,1,0).cross(moonDirection).normalize(),moonNorth=moonDirection.cross(moonEast).normalize();
 const mx=tangent.dot(moonEast).clamp(-1,1),my=tangent.dot(moonNorth).clamp(-1,1),mz=float(1).sub(mx.mul(mx).add(my.mul(my))).max(0).sqrt();
 const lunarUV=vec2(atan2(mx,mz).div(Math.PI*2).add(.5),asin(my).div(Math.PI).add(.5));
 const craters=texture(assets['moon-lroc.jpg'],lunarUV).rgb;
 const lunar=color''')
s=s.replace("color('#d7deeb').mul(moonDiffuse.mul(craters).mul(1.9).add(.018))", "craters.mul(moonDiffuse.mul(2.6).add(.008))")
s=s.replace(' const along=dir.z.div(dir.x.negate().max(.12)),t=this.clock;\n const northMask=dir.x.negate().smoothstep(.03,.4);', ''' const t=this.clock,heading=this.auroraPlacement.x.add(sin(t.mul(.0031).add(this.auroraPlacement.y.mul(6.28))).mul(.24)),magneticX=dir.x.mul(cos(heading)).sub(dir.z.mul(sin(heading))),magneticZ=dir.z.mul(cos(heading)).add(dir.x.mul(sin(heading)));
 const along=magneticZ.div(magneticX.negate().max(.12)).add(this.auroraPlacement.y.mul(17));
 const northMask=magneticX.negate().smoothstep(.03,.4);''')
s=s.replace('const foot=float(.16+layer*.105).add(bend.mul(.16));','const foot=float(.13+layer*.105).add(bend.mul(.20)).add(sin(t.mul(.008).add(this.auroraPlacement.y.mul(9))).mul(.065));')
s=s.replace('float(.00465*1.65).sub(sunAA),float(.00465*1.65).add(sunAA)', 'this.bodyScale.mul(.00465).sub(sunAA),this.bodyScale.mul(.00465).add(sunAA)')
s=s.replace('skyMat.colorNode=clouds.add(lit.mul(disk));', '''const sunRadius=this.bodyScale.mul(.00465),solarHalo=sunDistance.div(sunRadius.mul(3.5)).pow(2).negate().exp().mul(.75).add(sunDistance.div(sunRadius.mul(10)).pow(2).negate().exp().mul(.055)).mul(transmittance).mul(cirrusTransmission).mul(LIVE_SUN.y.smoothstep(-.015,.03));
 skyMat.colorNode=clouds.add(lit.mul(disk)).add(mix(color('#fff3d2'),color('#ffac65'),warmth).mul(solarHalo));''')
p.write_text(s)
p=Path('src/ui/skyObservatory.ts');s=p.read_text().replace('<label for="sky-motion">','<label for="sky-body-scale">Sun / Moon apparent size</label><select id="sky-body-scale"><option value="1">True angular size</option><option value="2.2" selected>Enhanced visibility · 2.2×</option><option value="4">Cinematic · 4×</option></select><small>Find Sun / Moon now zooms to 32°. Enhanced sizes are artistic visibility aids, not physical scale.</small><label for="sky-motion">');s=s.replace(' const sync=()=>', " el.querySelector<HTMLSelectElement>('#sky-body-scale')!.onchange=e=>{skyWeather;const a=(window as unknown as {valley:{atmosphere:{bodyScale:{value:number}}}}).valley.atmosphere;a.bodyScale.value=Number((e.target as HTMLSelectElement).value)};\n const sync=()=>")
p.write_text(s)
