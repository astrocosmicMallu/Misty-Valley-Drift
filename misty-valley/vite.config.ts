import { defineConfig } from 'vite';
export default defineConfig({optimizeDeps:{include:['three-gpu-pathtracer/src/objects/PhysicalCamera.js','three-gpu-pathtracer/webgpu']},server:{host:'0.0.0.0',allowedHosts:true},preview:{host:'0.0.0.0',allowedHosts:true}});
