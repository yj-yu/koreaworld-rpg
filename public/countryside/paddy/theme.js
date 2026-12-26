// The paddies as a theme of the countryside: a module of sites without sites, as ../birds/theme.js. The look round twice a second is their clock.
import { createPaddies } from './index.js';

export const id = 'paddy';
export const R = 0;

let paddies = null;

export function sites(data, x, z, r, env) {
  const { scene, streamer, st } = globalThis.__game;
  paddies ||= createPaddies(env, scene);
  paddies.tick(x, z, streamer?.mats?.road?.emissive, st?.pos?.y);
  return [];
}

/** The player is back in Seoul: the ground is drawn as before */
export function away() {
  paddies?.dispose();
  paddies = null;
}

export function* build() {}
