import {clearUltraEnvironment,loadUltraEnvironment,ULTRA_HDR_URL,ULTRA_HDR_BYTES,ULTRA_HDR_SHA256} from '../../src/engine/ultraEnvironment';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
(window as any).storageTest={clearUltraEnvironment,loadUltraEnvironment,ULTRA_HDR_URL,ULTRA_HDR_BYTES,ULTRA_HDR_SHA256,HDRLoader};
