// The farm animals as a theme of the countryside: a module of sites without sites. They have a mesh of their own, because they move, and the look round that every
// theme gets twice a second is their clock.
import { createCountryAnimals } from './index.js';

export const id = 'animals';
export const R = 0;

let animals = null;
let lamps = null;

export function sites(data, x, z, r, env) {
  const { scene } = globalThis.__game;
  animals ||= createCountryAnimals(env, scene);
  lamps ||= scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null;
  animals.tick(x, z, lamps?.value || 0);
  return [];
}

/** The player is back in Seoul */
export function away() {
  animals?.dispose();
  animals = null;
}

export function* build() {}
