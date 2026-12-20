import {forestBend} from './forestWind';
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {positionGeometry,positionLocal,positionWorld,sin,mix,color,uniform,vec3,texture,uv} from 'three/tsl';
/** Restored original crossed-alpha crowns and branched birch trunks. */
export function buildBirches(scene:T.Scene,clock:ReturnType<typeof uniform<'float'>>,canopy:T.Texture){
 const parts:T.BufferGeometry[]=[];for(let i=0;i<3;i++){const g=new T.PlaneGeometry(4.6,5.4,3,7);g.translate(0,5,0);g.rotateY(i*Math.PI/3);parts.push(g)}const crownG=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());
 const leafTint=uniform(new T.Color('#b5c5a0'));const leaves=new T.MeshStandardNodeMaterial({map:canopy,alphaTest:.42,side:T.DoubleSide,roughness:.96});leaves.colorNode=texture(canopy,uv()).rgb.mul(leafTint);leaves.opacityNode=texture(canopy,uv()).a;leaves.positionNode=positionLocal.add(forestBend(clock,7,.55,.055));
 const crown=new T.InstancedMesh(crownG,leaves,420);crown.castShadow=crown.receiveShadow=true;
 const trunkParts:T.BufferGeometry[]=[];const main=new T.CylinderGeometry(.045,.14,6.6,8,6);main.translate(0,3.3,0);trunkParts.push(main);
 for(let i=0;i<5;i++){const start=new T.Vector3(0,2+i*.48,0),end=new T.Vector3(Math.sin(i*2.4)*1.45,4.4+i*.48,Math.cos(i*2.4)*1.1),v=end.clone().sub(start);const g=new T.CylinderGeometry(.015,.045,v.length(),5);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...start.clone().add(end).multiplyScalar(.5).toArray());trunkParts.push(g)}
 const trunkG=mergeGeometries(trunkParts)!;trunkParts.forEach(g=>g.dispose());const bark=new T.MeshStandardNodeMaterial({roughness:.9});const scars=sin(positionGeometry.y.mul(28).add(sin(positionGeometry.x.mul(23)))).abs().smoothstep(.95,.995);bark.colorNode=mix(color('#c9c9b6'),color('#41443a'),scars.mul(.55));bark.positionNode=positionLocal.add(forestBend(clock,7,.50,0));const trunks=new T.InstancedMesh(trunkG,bark,420);trunks.castShadow=trunks.receiveShadow=true;scene.add(crown,trunks);return {crown,trunks,leafTint};
}
