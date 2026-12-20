from pathlib import Path
p=Path('src/engine/celestial.ts');s=p.read_text().replace('export const moonRadiance=', 'export const moonVisibility=uniform(1),lunarIllumination=uniform(.5);\nexport const moonRadiance=');p.write_text(s)
p=Path('src/engine/journeyLighting.ts');s=p.read_text().replace('dayLight,nightLight,solarPower,','dayLight,nightLight,solarPower,moonVisibility,lunarIllumination,');s=s.replace("sceneDate='2026-09-22';", "moonMode:'natural'|'full'|'new'|'hidden'='natural';\n sceneDate='2026-09-22';")
s=s.replace('const phase=(1-SUN_DIRECTION.dot(moonDirection.value))*.5;', "if(this.moonMode==='full')moonDirection.value.copy(SUN_DIRECTION).negate();\n if(this.moonMode==='new')moonDirection.value.copy(SUN_DIRECTION);\n moonVisibility.value=this.moonMode==='hidden'?0:1;\n const phase=(1-SUN_DIRECTION.dot(moonDirection.value))*.5*moonVisibility.value;lunarIllumination.value=phase;")
s=s.replace("this.environmentTint.value.set('#536b9a')", "this.environmentTint.value.set('#536b9a')")
needle=' const biome=document.querySelector'
s=s.replace(needle," // Match broad indirect radiance to the same live sky colors; retain HDR detail.\n this.environmentTint.value.lerp(this.atmosphere.skyLow.value,.24).lerp(this.atmosphere.skyHigh.value,.12);\n"+needle)
p.write_text(s)
p=Path('src/ui/skyObservatory.ts');s=p.read_text();s=s.replace('<div class="sky-action-row"><button id="find-sun">','<label for="moon-mode">Moon</label><select id="moon-mode"><option value="natural">Natural orbit & phase</option><option value="full">Full moon · preview</option><option value="new">New moon · preview</option><option value="hidden">Moonless · hide moon & moonlight</option></select><small>Natural follows the date. Preview modes override lunar geometry, not the sun or clock.</small><div class="sky-action-row"><button id="find-sun">');s=s.replace(" const sync=()=>", " el.querySelector<HTMLSelectElement>('#moon-mode')!.onchange=e=>{lighting.moonMode=(e.target as HTMLSelectElement).value as typeof lighting.moonMode;lighting.update(0);toast('Lunar lighting and phase updated')};\n const sync=()=>")
s=s.replace("const d=name==='sun'?SUN_DIRECTION:moonDirection.value,alt=", "const d=name==='sun'?SUN_DIRECTION:moonDirection.value,alt=")
s=s.replace(" const find=(name:'sun'|'moon')=>{", " const find=(name:'sun'|'moon')=>{if(name==='moon'&&lighting.moonMode==='hidden'){status.value='Moonless mode: moon and moonlight are disabled.';toast(status.value);return}")
p.write_text(s)
p=Path('src/world/atmosphere.ts');s=p.read_text().replace('dayLight,nightLight,moonDirection,auroraActivity','dayLight,nightLight,moonDirection,moonVisibility,lunarIllumination,auroraActivity');s=s.replace('const moonUp=moonDirection.y.smoothstep(-.02,.15);','const moonUp=moonDirection.y.smoothstep(-.02,.15).mul(moonVisibility);')
s=s.replace('edgeLight=mu.max(0).pow(18).mul(.15);', 'edgeLight=mu.max(0).pow(24).mul(float(1).sub(normal.dot(dir).abs()).pow(2)).mul(.85).mul(dayLight);')
s=s.replace('.add(lit.mul(edgeLight));', ".add(mix(lit,color('#ffcf96'),.32).mul(edgeLight));")
s=s.replace('const stars=mix(', 'const moonWash=lunarIllumination.mul(moonUp).mul(.72),darkAdapt=nightLight.pow(2).mul(float(1).sub(moonWash));\n const stars=mix(').replace('.mul(star.mul(twinkle).mul(nightLight).mul(2.5));','.mul(star.mul(twinkle).mul(darkAdapt).mul(h.smoothstep(.01,.18)).mul(2.5));')
needle=' // Angular lunar surface'
mw=''' // Faint sidereal galactic band with broad star clouds and absorbing dust lanes.
 // Fixed in the stellar frame, not a camera-facing texture; illustrative, not a star catalog.
 const galPole=vec3(.31,.47,.826).normalize(),galLat=stellar.dot(galPole),galQ=vec2(stellar.x.add(stellar.z.mul(.4)),stellar.y.sub(stellar.z.mul(.3)));
 const galNoise=n(galQ.mul(2.3).add(.37)),galFine=n(galQ.mul(9.7).add(.13));
 const band=galLat.div(.14).pow(2).negate().exp(),dustLane=galLat.add(galNoise.sub(.5).mul(.085)).div(.025).pow(2).negate().exp();
 const milkyWay=mix(color('#8295b7'),color('#c4b79f'),galNoise).mul(band).mul(galNoise.mul(.55).add(.3)).mul(float(1).sub(dustLane.mul(.72))).mul(galFine.mul(.22).add(.78)).mul(darkAdapt.pow(2)).mul(h.smoothstep(.01,.20)).mul(.045);
'''
s=s.replace(needle,mw+needle).replace('.add(stars).add(lunar)', '.add(stars).add(milkyWay).add(lunar)')
p.write_text(s)
