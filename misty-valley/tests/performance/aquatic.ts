import * as T from 'three/webgpu';import {AquaticLife} from '../../src/world/aquaticLife';import {AquaticLife as Reference} from './referenceAquaticLife';import {setCurrentObstacles} from '../../src/world/current';
(window as any).aquaticPerf={T,AquaticLife,Reference,setCurrentObstacles};
