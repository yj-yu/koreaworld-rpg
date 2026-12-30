// Greenhouse parks, sheds and ponds outside Seoul, seen over the fields. The first of three site modules of the group: only what is large, with a long
// reach. theme.js has what stands between them, bays.js the inside of the greenhouses.
//   MEASURED (OpenStreetMap through Overture, ODbL): the outlines of greenhouse parks, farmyards and ponds. ESTIMATED: every house and shed in them.
//   Which and where: public/data/grounds/farms_*.bin, scripts/bake-grounds-farms.mjs. The bare ground of the farms is part of the ground of the game: scripts/paint-farms-ground.mjs.
//   standards.js sizes   climate.js curtains, quilts, lamps by hour   skin.js, houses.js the greenhouses   sheds.js   fish.js tanks   pond.js   moving wheels: ../motion/machines/aerators.js
import { frame } from '../../countryside/hill/frame.js';
import { stand } from '../../countryside/works/ground.js';
import { versionOf as movingVersion } from '../motion/claims.js';
import { HOUSES, TALL } from './format.js';
import { tanks } from './fish.js';
import { glass, multi, nowOf, tunnel, versionOf } from './houses.js';
import { frozen, pond, running } from './pond.js';
import { store } from './real.js';
import { cowshed, henhouse, isCold, machines, manure, pighouse } from './sheds.js';

export const id = 'farms-skyline';
export const R = 390;
export const FINE = 28;

const PLAIN = [100, 130]; // metres: a single house comes with its whole shape nearer than the first and loses it beyond the second

const HOUSE = { tunnel, multi, glass };
const SHED = { cowshed, pighouse, henhouse, manure, machines, tanks };

export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};

export function sites(_, x, z, r, env) {
  return store.near(x, z, r).filter(s => {
    if (!TALL.has(s.kind)) return false;
    if (HOUSES.has(s.kind)) {
      if (s.kind === 'tunnel') s.plain = Math.hypot(s.x - x, s.z - z) - s.r > PLAIN[s.plain ? 0 : 1];
      s.version = versionOf(nowOf(s, env)) + (s.plain ? 'p' : '');
    }
    else if (s.kind === 'pond') s.version = movingVersion(s, `${running(env.day, env.hour)}${frozen(env.day, s.z)}${Math.floor(env.day / 20)}`);
    else if (s.kind === 'cowshed') s.version = isCold(env.day);
    return true;
  });
}

/** Draws a thing with a hand that stands level at its place, or nothing where the game has something else */
export function* stood(site, env, out, draw) {
  const h = yield* stand(site, env, out);
  if (!h) return;
  const { look, long, wide, count, rows, herd } = site;
  yield* draw(Object.assign(h, { look, long, wide, count, rows, herd }), env);
}

export function* build(site, env, out) {
  if (SHED[site.kind]) yield* stood(site, env, out, SHED[site.kind]);
  else if (site.kind === 'pond') yield* pond(site, frame(site, env), env, out);
  else yield* HOUSE[site.kind](site, frame(site, env), env, out);
}
