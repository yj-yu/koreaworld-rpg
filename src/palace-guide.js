import {RingGeometry} from 'three';
import { landmarkModule } from './model-module.js';
import {SEOUL_ORIGIN} from './districts.js';
async function loadFence(){
  const [{getGltfLoader},{loadHeritage},{prepareGrounds}]=await Promise.all([
    landmarkModule(), import('./landmarks/palace-detail.js'), import('./landmarks/palace-grounds.js')
  ]);
  const fence=await loadHeritage(getGltfLoader,'fence');
  // Its pictures go to the graphics card now, not in the frame that first shows the wall, and leave main memory.
  await (await prepareGrounds()).warm(globalThis.__game?.renderer,fence);
  return fence;
}
export async function createPalaceGuide(options){
  const api=await import(/* @vite-ignore */ new URL('palaces/guide.js',document.baseURI).href);
  const {routes,tours,sideTours}=api.palaceSites(SEOUL_ORIGIN);
  return api.createPalaceGuide(options,routes,{...tours,...sideTours},RingGeometry,api.entrances,tours,sideTours,loadFence);
}
