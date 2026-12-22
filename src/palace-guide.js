import {RingGeometry} from 'three';
import { landmarkModule } from './model-module.js';
import {SEOUL_ORIGIN} from './districts.js';
import entries from './palace-entrances.json';
async function loadFence(){
  const [{getGltfLoader},{loadHeritage}]=await Promise.all([
    landmarkModule(), import('./landmarks/palace-detail.js')
  ]);
  return loadHeritage(getGltfLoader,'fence');
}
export async function createPalaceGuide(options){
  const api=await import(/* @vite-ignore */ new URL('palaces/guide.js',document.baseURI).href);
  const {routes,tours,sideTours}=api.palaceSites(SEOUL_ORIGIN);
  return api.createPalaceGuide(options,routes,{...tours,...sideTours},RingGeometry,entries,tours,sideTours,loadFence);
}
