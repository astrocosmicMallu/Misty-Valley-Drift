import * as THREE from 'three/webgpu';
import {Landscape} from '../../src/world/landscape';
import * as profile from '../../src/world/riverProfile';
import {journeyAt} from '../../src/world/journey';
import * as referenceBank from './referenceBank';
const mesh=(count:number)=>new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),count);
const land=Object.create(Landscape.prototype) as Landscape;
Object.assign(land,{riparian:{update(){}},bed:{update(){}},bankRock:{value:0},birches:{leafTint:{value:new THREE.Color()},crown:mesh(420),trunks:mesh(420)},canyonLeafTint:new THREE.Color('#c6a66c'),instanceTint:new THREE.Color(),mountains:[],start:-9999,obstacles:[],terrain:new THREE.Mesh(new THREE.PlaneGeometry(1,1,110,168)),trees:mesh(620),trunks:mesh(620),rocks:mesh(240),pebbles:mesh(650),grass:mesh(15500),ferns:mesh(1400),logs:mesh(12)});
(window as any).landscapeFixture={THREE,land,profile,journeyAt,referenceBank};
