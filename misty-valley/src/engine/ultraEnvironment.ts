import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';

// The exact previously bundled Sunset Forest HDR. Only the optional Studio's
// 2K setting needs it; normal rendering and the standard Studio remain local.
export const ULTRA_HDR_URL='https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/sunset_forest_2k.hdr';
export const ULTRA_HDR_BYTES=7301510;
export const ULTRA_HDR_SHA256='17a84a9a9a7d355b30adbe0d587cea851d10055ced62f7aa1e1234f21bca3feb';
const CACHE='misty-studio-hdr-v1';
const CACHE_KEY='/assets/ultra/forest-2k.hdr';
const checkAbort=(signal?:AbortSignal)=>{if(signal?.aborted)throw new DOMException('Studio closed','AbortError')};

async function verified(response:Response){
 if(!response.ok||response.type==='opaque')throw new Error('HDR download was not available');
 const length=Number(response.headers.get('content-length'));if(length&&length!==ULTRA_HDR_BYTES)throw new Error('Unexpected HDR file size');
 const data=await response.arrayBuffer();if(data.byteLength!==ULTRA_HDR_BYTES)throw new Error('Unexpected HDR file size');
 if(globalThis.crypto?.subtle){const digest=await crypto.subtle.digest('SHA-256',data);const hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');if(hash!==ULTRA_HDR_SHA256)throw new Error('HDR integrity check failed')}
 return data;
}
async function obtain(report:(message:string)=>void,signal?:AbortSignal){
 checkAbort(signal);
 let cache:Cache|null=null;try{if('caches' in globalThis)cache=await caches.open(CACHE)}catch{/* Private mode may block browser storage. */}
 if(cache){try{const saved=await cache.match(CACHE_KEY);if(saved){report('Loading cached 2K Studio environment');const data=await verified(saved);checkAbort(signal);return data}}catch(e){if(signal?.aborted)throw e;try{await cache.delete(CACHE_KEY)}catch{/* Re-download if possible. */}}}
 report('Downloading the optional 2K Studio environment · 7.3 MB');
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),45000);const cancel=()=>abort.abort();signal?.addEventListener('abort',cancel,{once:true});checkAbort(signal);
 try{
  const data=await verified(await fetch(ULTRA_HDR_URL,{mode:'cors',credentials:'omit',signal:abort.signal}));
  checkAbort(signal);if(cache)try{await cache.put(CACHE_KEY,new Response(data,{headers:{'Content-Type':'application/octet-stream'}}))}catch{/* Current session remains usable without persistent storage. */}
  checkAbort(signal);return data;
 }catch{
  checkAbort(signal);
  // A developer can restore the original file locally for offline deployments.
  try{return await verified(await fetch(CACHE_KEY,{signal:abort.signal}))}catch{throw new Error('2K Studio environment unavailable. Return to the river, then reopen Studio to retry online or select Local 1K. The game is unaffected.')}
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',cancel)}
}
/** Called only after the player chooses the Studio 2K option. */
export async function loadUltraEnvironment(report:(message:string)=>void,signal?:AbortSignal){
 const bytes=await obtain(report,signal);checkAbort(signal);const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
 try{return await new HDRLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
}

/** Remove only this optional cached download, not any other game resources. */
export async function clearUltraEnvironment(){if(!('caches' in globalThis))return false;return caches.delete(CACHE)}
