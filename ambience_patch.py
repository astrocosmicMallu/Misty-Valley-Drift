from pathlib import Path
p=Path('src/main.ts');s=p.read_text();s="import {RiverAmbience} from './world/riverAmbience';\n"+s;s=s.replace('const fish=new RiverFish(scene,mobile);', 'const fish=new RiverFish(scene,mobile);const ambience=new RiverAmbience(scene,boat,water,fish,mobile);');s=s.replace('atmosphere.update(boat.s,elapsed,camera);', 'atmosphere.update(boat.s,elapsed,camera);ambience.update(boat.s,elapsed,camera.quaternion);');s=s.replace('assets,boat,land,fish,aquatic,ecology,water,', 'assets,boat,land,fish,aquatic,ecology,ambience,water,');p.write_text(s)
p=Path('src/world/riverAmbience.ts');s=p.read_text().replace("document.querySelector('#sky-section-sky')?.append(label);", "queueMicrotask(()=>document.querySelector('#sky-section-sky')?.append(label));");p.write_text(s)
p=Path('src/engine/setup.ts');s=p.read_text().replace('THREE.ACESFilmicToneMapping','THREE.AgXToneMapping');p.write_text(s)
p=Path('src/world/water.ts');s=p.read_text();s="import {bowLightPosition,bowLightRadiance} from './riverAmbience';\n"+s
# Depth intersection foam reuses the existing optical water depth and wave normal.
idx=s.index(' const surface=mix(transmission')
s=s[:idx]+''' const lampVector=bowLightPosition.sub(positionWorld),lampDistance=lampVector.length().max(.25),lampDirection=lampVector.div(lampDistance),lampHalf=view.add(lampDirection).normalize();
 const practicalLight=bowLightRadiance.mul(normal.dot(lampHalf).max(0).pow(120)).mul(normal.dot(lampDirection).max(0)).div(lampDistance.mul(lampDistance).add(1)).mul(.22);
'''+s[idx:];s=s.replace('.add(glitter).add(moonlight);','.add(glitter).add(moonlight).add(practicalLight);')
# locate existing depth name
p.write_text(s)
p=Path('src/world/landscape.ts');s=p.read_text();s=s.replace('ground.colorNode=mix(', 'const wetBank=float(1).sub(positionWorld.y.smoothstep(.015,.38));\n ground.colorNode=mix(',1);s=s.replace('this.bankRock),shoreline).mul(float(1)', 'this.bankRock),shoreline).mul(mix(float(1),float(.65),wetBank)).mul(float(1)',1);s=s.replace("ground.roughnessNode=mix(float(.76).add(sand.mul(.15)),texture(a['ground-rough'],groundUV).r,shoreline);", "ground.roughnessNode=mix(mix(float(.76).add(sand.mul(.15)),texture(a['ground-rough'],groundUV).r,shoreline),float(.22),wetBank.mul(.8));")
p.write_text(s)
p=Path('src/world/atmosphere.ts');s=p.read_text();s=s.replace("import {skyPhenomena}", "import {skyPhenomena}",1)
old="(this.mist.material as THREE.Material & {opacity:number}).opacity=.075*this.mistStrength;"
new="const conditions=skyPhenomena.conditions,dawn=(conditions.sun>-7&&conditions.sun<12&&new Date(conditions.day*86400000).getTime()>=0)?Math.max(0,1-Math.abs(conditions.sun-2)/10):0;const morning=(this as unknown as {morning?:boolean}).morning!==false?dawn:0;(this.mist.material as THREE.Material & {opacity:number}).opacity=(.045+morning*.11)*this.mistStrength;"
# use solar sun direction east = -z morning az sun z negative -> morning criterion sun z<0
new="const conditions=skyPhenomena.conditions,dawn=SUN_DIRECTION.z<0?Math.max(0,1-Math.abs(conditions.sun-2)/10):0;const morning=dawn*(.6+conditions.humidity*.4);(this.mist.material as THREE.Material & {opacity:number}).opacity=(.045+morning*.11)*this.mistStrength;"
s=s.replace(old,new)
s=s.replace("center(s+d)+(i%2?1:-1)*(halfWidth(s+d)+rand(i+111)*4)+Math.sin(t*.04+i)*3,.6+rand(i+44)*1.1,-s-d", "center(s+d)+(i%2?1:-1)*(halfWidth(s+d)+rand(i+111)*4)*(1-morning*.85)+Math.sin(t*.04+i)*3,.25+rand(i+44)*(.9-morning*.65),-s-d+Math.sin(t*.019+i)*2")
s=s.replace("this.obj.scale.set(1+rand(i)*1.7,.6+rand(i+19),1)", "this.obj.scale.set(1+rand(i)*1.7,(.6+rand(i+19))*(1-morning*.70),1)")
p.write_text(s)
