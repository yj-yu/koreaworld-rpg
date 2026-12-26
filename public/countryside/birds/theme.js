// The birds as a theme of the countryside: a module of sites without sites. They have a mesh of their own, because they fly, and the look round that every
// theme gets twice a second is their clock.
import { createCountryBirds } from './index.js';

export const id = 'birds';
export const R = 0;

let birds = null;
let lamps = null;

export function sites(data, x, z, r, env) {
  const { scene } = globalThis.__game;
  birds ||= createCountryBirds(env, scene);
  lamps ||= scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null;
  birds.tick(x, z, lamps?.value || 0);
  return [];
}

/** The player is back in Seoul */
export function away() {
  birds?.dispose();
  birds = null;
}

export function* build() {}
