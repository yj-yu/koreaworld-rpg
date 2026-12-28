// People at work and at rest as a theme of the countryside: a module of sites without sites, as ../animals/theme.js. They have a mesh of their own, because
// they move, and the look round that every theme gets twice a second is their clock.
import { createSpots } from '../harbour/spots.js';
import { createCountryPeople } from './index.js';

export const id = 'people';
export const R = 0;

let people = null;
let lamps = null;

export const load = async env => createSpots(await env.json('country/harbours.json'));

export function sites(spots, x, z, r, env) {
  const { scene } = globalThis.__game;
  people ||= createCountryPeople(env, scene, spots);
  lamps ||= scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null;
  people.tick(x, z, lamps?.value || 0);
  return [];
}

/** The player is back in Seoul */
export function away() {
  people?.dispose();
  people = null;
}

export function* build() {}
