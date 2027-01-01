// The sounds as a theme of the countryside: a module of sites without sites, as ../birds/theme.js. The look round twice a second is their clock.
import { createCountrySound } from './index.js';

export const id = 'sound';
export const R = 0;

let sound = null;

export function sites(data, x, z, r, env) {
  sound ||= createCountrySound(env, globalThis.__game.scene);
  sound.tick(x, z);
  return [];
}

/** The player is back in Seoul, where public/sfx/street.js has all there is to hear */
export function away() {
  sound?.dispose();
  sound = null;
}

export function* build() {}
