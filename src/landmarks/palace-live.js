// The part of palace-grounds.js that walking needs from the first step. It stays apart so the pond plans and
// platforms load with the landmarks, not in the first download.
// Share one streamed module between the landscape, collision and walking loops.
let grounds;
export async function prepareGrounds(resident){
  // Direct play already has this exact module on disk.
  return grounds ??= resident ?? await import(/* @vite-ignore */ new URL('palaces/grounds.js',document.baseURI).href);
}
export const avoidPalaceProps=p=>grounds?.avoidPalaceProps(p);
export const pavingHeight=(x,z,h)=>grounds?.pavingHeight(x,z,h)??-Infinity;
export const ready=()=>!!grounds;
export const swap=(...args)=>grounds.swap(...args);
export const connect=(...args)=>grounds.connect(...args);
export const surround=(...args)=>grounds.surround(...args);
export const offload=parser=>grounds?.offload(parser);
