// Hot spring towns outside Seoul (온천): the sign tower with the mark of a bath, the bath house and inns in real buildings, a free foot bath, the well, and steam.
// A site module of public/countryside; its solid parts are drawn by the shared mesh, the steam is one draw call near a spring.
//   Which and where: public/data/country/springs.json, scripts/bake-country-springs.mjs. The choice of building and all open places are ESTIMATED, see there.
//   Nothing in the game says how warm a spring is or what its water holds.
import { createAreas } from '../compact.js';
import { buildHouse } from './bathhouse.js';
import { buildFootbath } from './footbath.js';
import { decodeSpring } from './format.js';
import { REACH, createSteam } from './steam.js';
import { buildTower } from './tower.js';
import { buildWell } from './wellhead.js';

export const id = 'spring';
export const R = 210;
export const FINE = 42;

const BUILD = { bath: buildHouse, inn: buildHouse, tower: buildTower, foot: buildFootbath, well: buildWell };
let steam = null;
let lamps = null;

export const load = async env => createAreas((await env.json('country/springs.json')).places.flatMap(row => decodeSpring(row).map(s => ({ ...s, k: `${Math.round(s.x)},${Math.round(s.z)},${s.role}` }))));

function breathe(areas, x, z, env) {
  const { scene } = globalThis.__game || {};
  if (!scene) return;
  const near = areas.near(x, z, REACH);
  if (!near.length) {
    away();
    return;
  }
  steam ||= createSteam(env, scene);
  lamps ||= scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null;
  steam.tick(near, x, z, lamps?.value || 0);
}

export function sites(areas, x, z, r, env) {
  breathe(areas, x, z, env);
  return areas.near(x, z, r);
}

/** No spring is near any more, or the player is back in Seoul */
export function away() {
  steam?.dispose();
  steam = null;
}

export function* build(site, env, out) {
  yield* BUILD[site.role](site, env, out);
}
